import "server-only";
import { constants, createHash, verify, X509Certificate } from "node:crypto";
import { inflateRawSync } from "node:zlib";

// Conservative subset of the Android v2 verifier. Unexpected formats (including
// v3/v3.1, signer rotation, multiple signers, ZIP64) remain review-only.
const CHUNK = 1024 * 1024;
const fail = (): never => { throw new Error("Unsupported or invalid APK identity."); };
function u32(n: number) { const b = Buffer.alloc(4); b.writeUInt32LE(n); return b; }
function lp(b: Buffer, i: number): [Buffer, number] {
  if (i + 4 > b.length) return fail();
  const end = i + 4 + b.readUInt32LE(i);
  if (end > b.length) return fail();
  return [b.subarray(i + 4, end), end];
}
function one(b: Buffer): Buffer {
  const [x, end] = lp(b, 0);
  if (end !== b.length) return fail();
  return x;
}
function endOfZip(b: Buffer) {
  for (let i = b.length - 22; i >= Math.max(0, b.length - 65557); i--) {
    if (b.readUInt32LE(i) !== 0x06054b50 || i + 22 + b.readUInt16LE(i + 20) !== b.length) continue;
    const offset = b.readUInt32LE(i + 16), size = b.readUInt32LE(i + 12), entries = b.readUInt16LE(i + 10);
    if (b.readUInt16LE(i + 4) || b.readUInt16LE(i + 6) || b.readUInt16LE(i + 8) !== entries ||
        entries === 0xffff || offset === 0xffffffff || size === 0xffffffff || offset + size !== i) return fail();
    return { offset, eocd: i, entries };
  }
  return fail();
}
function contentDigest(parts: Buffer[], algorithm: string) {
  const chunks = [];
  for (const part of parts) {
    for (let offset = 0; offset < part.length; offset += CHUNK) {
      const chunk = part.subarray(offset, offset + CHUNK);
      chunks.push(createHash(algorithm).update(Buffer.from([0xa5])).update(u32(chunk.length)).update(chunk).digest());
    }
  }
  return createHash(algorithm).update(Buffer.from([0x5a])).update(u32(chunks.length)).update(Buffer.concat(chunks)).digest();
}
function manifestBytes(b: Buffer, cd: number, eocd: number, entries: number, block: number) {
  let result: Buffer | undefined, cursor = cd;
  for (let i = 0; i < entries; i++) {
    if (cursor + 46 > eocd || b.readUInt32LE(cursor) !== 0x02014b50) return fail();
    const nameLen = b.readUInt16LE(cursor + 28), extra = b.readUInt16LE(cursor + 30), comment = b.readUInt16LE(cursor + 32);
    const next = cursor + 46 + nameLen + extra + comment;
    if (next > eocd) return fail();
    const name = b.subarray(cursor + 46, cursor + 46 + nameLen);
    if (name.equals(Buffer.from("AndroidManifest.xml"))) {
      const flags = b.readUInt16LE(cursor + 8), method = b.readUInt16LE(cursor + 10);
      const compressed = b.readUInt32LE(cursor + 20), raw = b.readUInt32LE(cursor + 24), local = b.readUInt32LE(cursor + 42);
      if (result || flags & 1 || ![0,8].includes(method) || raw > CHUNK || compressed > CHUNK ||
          local + 30 > block || b.readUInt32LE(local) !== 0x04034b50 || b.readUInt16LE(local + 8) !== method) return fail();
      const localName = b.readUInt16LE(local + 26), localExtra = b.readUInt16LE(local + 28), start = local + 30 + localName + localExtra;
      if (start + compressed > block || !b.subarray(local + 30, local + 30 + localName).equals(name)) return fail();
      const bytes = b.subarray(start, start + compressed);
      result = method === 0 ? bytes : inflateRawSync(bytes, { maxOutputLength: CHUNK });
      if (result.length !== raw) return fail();
    }
    cursor = next;
  }
  if (!result || cursor !== eocd) return fail();
  return result;
}
function readManifest(b: Buffer) {
  if (b.length < 8 || b.readUInt16LE(0) !== 3 || b.readUInt16LE(2) !== 8 || b.readUInt32LE(4) !== b.length) return fail();
  let strings: string[] | undefined, cursor = 8;
  const get = (i: number) => strings?.[i] ?? "";
  while (cursor + 8 <= b.length) {
    const type = b.readUInt16LE(cursor), hdr = b.readUInt16LE(cursor + 2), size = b.readUInt32LE(cursor + 4), end = cursor + size;
    if (hdr < 8 || size < hdr || end > b.length) return fail();
    if (type === 1) {
      if (strings || hdr < 28) return fail();
      const count = b.readUInt32LE(cursor + 8), flags = b.readUInt32LE(cursor + 16), start = cursor + b.readUInt32LE(cursor + 20);
      if (count > 50000 || cursor + hdr + 4 * count > start || start > end) return fail();
      strings = [];
      for (let i=0;i<count;i++) {
        let at = start + b.readUInt32LE(cursor + hdr + 4*i);
        const len8 = () => { if (at >= end) return fail(); const first=b[at++]; if (first < 128) return first; if(at>=end)return fail(); return ((first&127)<<8)|b[at++]; };
        if (flags & 0x100) {
          len8(); const n = len8(); if (at+n >= end || b[at+n] !== 0) return fail();
          strings.push(b.toString("utf8", at, at+n));
        } else {
          if (at+2>end) return fail(); let n = b.readUInt16LE(at); at+=2;
          if (n&0x8000) { if(at+2>end)return fail(); n=((n&0x7fff)<<16)|b.readUInt16LE(at); at+=2; }
          if (at+2*n+2>end || b.readUInt16LE(at+2*n)!==0) return fail();
          strings.push(b.toString("utf16le",at,at+2*n));
        }
      }
    } else if (type === 0x102) {
      if (!strings || hdr !== 16 || cursor+36>end || get(b.readUInt32LE(cursor+20)) !== "manifest") return fail();
      const ext = cursor+16, first = ext+b.readUInt16LE(ext+8), stride=b.readUInt16LE(ext+10), count=b.readUInt16LE(ext+12);
      if(stride!==20 || first<cursor+36 || first+count*stride>end) return fail();
      const attrs = new Map<string,string|number>();
      for (let i=0;i<count;i++) {
        const at=first+i*stride, name=get(b.readUInt32LE(at+4)), ns=get(b.readUInt32LE(at)), raw=b.readUInt32LE(at+8),
          kind=b[at+15], value=b.readUInt32LE(at+16);
        const wanted = name==="package" && !ns || ["versionName","versionCode"].includes(name) && ns==="http://schemas.android.com/apk/res/android";
        if(!wanted)continue;
        if(attrs.has(name))return fail();
        attrs.set(name,kind===3 ? get(value) : raw!==0xffffffff ? get(raw) : kind===0x10 ? value : "");
      }
      const packageName=attrs.get("package"), version=attrs.get("versionName"), code=attrs.get("versionCode");
      if(typeof packageName!=="string"||typeof version!=="string"||typeof code!=="number"||code<1) return fail();
      return {packageName,version,versionCode:code};
    }
    cursor=end;
  }
  return fail();
}
export function verifyApkV2Identity(b: Buffer) {
  const {offset,eocd,entries}=endOfZip(b);
  if(offset<32 || !b.subarray(offset-16,offset).equals(Buffer.from("APK Sig Block 42"))) return fail();
  const size=Number(b.readBigUInt64LE(offset-24)), start=offset-size-8;
  if(!Number.isSafeInteger(size)||size<24||start<0||b.readBigUInt64LE(start)!==BigInt(size))return fail();
  let v2:Buffer|undefined, i=start+8;
  while(i<offset-24) {
    if(i+12>offset-24)return fail();
    const n=Number(b.readBigUInt64LE(i)), end=i+8+n, id=b.readUInt32LE(i+8);
    if(!Number.isSafeInteger(n)||n<4||end>offset-24)return fail();
    if(id===0xf05368c0||id===0x1b93ad61)return fail();
    if(id===0x7109871a) {if(v2)return fail();v2=b.subarray(i+12,end);}
    i=end;
  }
  if(!v2||i!==offset-24)return fail();
  const signer=one(one(v2));
  const [data,a]=lp(signer,0), [signatures,c]=lp(signer,a), [publicKey,d]=lp(signer,c);
  if(d!==signer.length)return fail();
  const [digests,x]=lp(data,0),[certs,y]=lp(data,x),[attrs,z]=lp(data,y);
  if((z!==data.length && !(z+4===data.length && data.readUInt32LE(z)===0)) || attrs.length)return fail(); // no unimplemented rotation/stripping attributes
  const certificate=one(certs), sig=one(signatures), digest=one(digests);
  if(sig.length<4||digest.length<4)return fail();
  const id=sig.readUInt32LE(0);
  if(id!==digest.readUInt32LE(0)||![0x0103,0x0104].includes(id))return fail();
  const signature=one(sig.subarray(4)), expected=one(digest.subarray(4)), algorithm=id===0x0103?"sha256":"sha512";
  const cert=new X509Certificate(certificate);
  if(cert.publicKey.asymmetricKeyType!=="rsa" || !Buffer.from(cert.publicKey.export({type:"spki",format:"der"})).equals(publicKey) ||
    !verify(algorithm,data,{key:cert.publicKey,padding:constants.RSA_PKCS1_PADDING},signature))return fail();
  const end=Buffer.from(b.subarray(eocd));end.writeUInt32LE(start,16);
  if(!contentDigest([b.subarray(0,start),b.subarray(offset,eocd),end],algorithm).equals(expected))return fail();
  return { ...readManifest(manifestBytes(b,offset,eocd,entries,start)), certificateSha256:createHash("sha256").update(certificate).digest("hex") };
}
