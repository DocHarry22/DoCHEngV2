import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { readFileSync, mkdirSync, writeFileSync, renameSync } from "node:fs";
import { join } from "node:path";
import type { CatalogueProduct, Release } from "@/lib/catalogue";
import { baseCatalogue } from "@/lib/catalogue";
import { dataDirectory } from "./database";
import { publishedCatalogue } from "./catalogue";
import { verifyApkV2Identity } from "./apk-release-identity";

export const releaseFeedSources = [
  { slug: "docheng-accounts", repo: "docheng-accounts-releases", tagPrefix:"v", platform:"Windows", floor:"0.3.0" },
  { slug: "apologia-sancta", repo:"apologiasancta-ui",tagPrefix:"android-v",platform:"Android",floor:"1.0.3" },
] as const;
type Source = typeof releaseFeedSources[number];
type Candidate = {version:string; tag:string; name:string; bytes:number; sha256:string; url:string; date:string};
type Entry = { state:"checked"|"pending"|"withdrawn"; checkedAt:number; release?:Release; androidVersionCode?:number; highestVersion?:string };
type Snapshot = Record<string,Entry>;
type Asset = {name?:unknown;size?:unknown;digest?:unknown;state?:unknown;browser_download_url?:unknown};
const HOUR=3_600_000, RETRY=5*60_000, MAX_INSTALLER=64*1024*1024;
const APKSIGNER="e39c17c56d5364a2e74f3cbe67ce5607217ad7109e768892730fe3f1609aa22f";
const PACKAGE="com.apologiasancta.live";
const SHA=/^[0-9a-f]{64}$/;
const SEMVER=/^(0|[1-9][0-9]{0,5})\.(0|[1-9][0-9]{0,5})\.(0|[1-9][0-9]{0,5})$/;
const compare=(a:string,b:string) => { const x=a.split(".").map(Number),y=b.split(".").map(Number); for(let i=0;i<3;i++)if(x[i]!==y[i])return x[i]-y[i];return 0;};
function assetName(s:Source,v:string) { return s.platform==="Android"?"apologia-sancta.apk":`DoCHEngAccounts-${v}-Setup.msi`; }
function prefix(s:Source) {return `https://github.com/DocHarry22/${s.repo}/releases/`;}
function exactUrl(s:Source,tag:string,name:string) {return prefix(s)+`download/${tag}/${name}`;}
function baseline(s:Source) {return baseCatalogue.find(p=>p.slug===s.slug)!.releases[0];}
function responseJson(b:Buffer):unknown {return JSON.parse(b.toString("utf8"));}
class Revoked extends Error {}

export function parsePublisherReleases(s:Source,payload:unknown):Candidate[] {
  if(!Array.isArray(payload)||payload.length>30)throw new Error("Invalid publisher response.");
  const out:Candidate[]=[];
  for(const r of payload) {
    if(!r||typeof r!=="object"||r.draft!==false||r.prerelease!==false||typeof r.tag_name!=="string"||!r.tag_name.startsWith(s.tagPrefix))continue;
    const version=r.tag_name.slice(s.tagPrefix.length);
    if(!SEMVER.test(version)||compare(version,s.floor)<0||!Array.isArray(r.assets)||r.assets.length>100||typeof r.published_at!=="string")continue;
    const date=new Date(r.published_at);
    if(!Number.isFinite(date.getTime())||date.getTime()>Date.now()+HOUR)continue;
    const name=assetName(s,version),url=exactUrl(s,r.tag_name,name);
    const matches=(r.assets as Asset[]).filter(a=>a?.name===name);
    if(matches.length!==1)continue;
    const a=matches[0];
    if(a.state!=="uploaded"||a.browser_download_url!==url||typeof a.digest!=="string"||!SHA.test(a.digest.replace(/^sha256:/,""))||
      !a.digest.startsWith("sha256:")||typeof a.size!=="number"||!Number.isSafeInteger(a.size)||a.size<1||a.size>MAX_INSTALLER)continue;
    out.push({version,tag:r.tag_name,name,url,bytes:a.size,sha256:a.digest.slice(7),date:date.toISOString().slice(0,10)});
  }
  return out.filter(c=>out.filter(o=>o.version===c.version).length===1).sort((a,b)=>compare(b.version,a.version));
}
function matches(c:Candidate,r:Release) {return c.version===r.version&&c.name===r.fileName&&c.url===r.externalUrl&&c.bytes===r.bytes&&c.sha256===r.sha256;}
async function boundedBody(r:Response,max:number) {
  const length=Number(r.headers.get("content-length")??0);
  if(length>max||!r.body)throw new Error("Invalid response length.");
  const reader=r.body.getReader(), bytes=Buffer.allocUnsafe(max);let total=0;
  try { for(;;) {const part=await reader.read(); if(part.done)break; if(total+part.value.length>max)throw new Error("Response exceeds limit.");bytes.set(part.value,total);total+=part.value.length;} }
  catch(error){await reader.cancel().catch(()=>{});throw error;}
  finally {reader.releaseLock();}
  return bytes.subarray(0,total);
}
async function fetchBytes(url:string,limit:number,signal:AbortSignal,fetcher:typeof fetch,asset=false) {
  let address=url;
  for(let i=0;i<4;i++) {
    const u=new URL(address);
    if(u.protocol!=="https:"||u.username||u.password||u.port||(!asset ? u.hostname!=="api.github.com" : !["github.com","release-assets.githubusercontent.com","objects.githubusercontent.com"].includes(u.hostname)))throw new Error("Unexpected publisher URL.");
    const r=await fetcher(address,{signal,redirect:"manual",cache:"no-store",headers:{"User-Agent":"DoCHEng-public-release-feed/1.0",Accept:asset?"application/octet-stream":"application/vnd.github+json"}});
    if(!asset&&r.status===404)throw new Revoked();
    if(asset&&[301,302,303,307,308].includes(r.status)) {const target=r.headers.get("location");if(!target)throw new Error("Missing redirect."); await r.body?.cancel(); address=new URL(target,address).toString();continue;}
    if(r.status!==200)throw new Error("Publisher unavailable.");
    return boundedBody(r,limit);
  }
  throw new Error("Redirect limit exceeded.");
}
function safeCached(s:Source,r:Release|undefined) {
  return !!r&&r.access==="public"&&r.channel==="preview"&&r.platform===s.platform&&SEMVER.test(r.version)&&compare(r.version,s.floor)>=0&&
  r.fileName===assetName(s,r.version)&&r.externalUrl===exactUrl(s,s.tagPrefix+r.version,r.fileName)&&r.publisherUrl===prefix(s)+"tag/"+s.tagPrefix+r.version&&
  SHA.test(r.sha256)&&Number.isSafeInteger(r.bytes)&&r.bytes>0&&r.bytes<=MAX_INSTALLER&&/^\d{4}-\d{2}-\d{2}$/.test(r.releasedAt)&&
  typeof r.notes==="string"&&r.notes.length<=1000&&typeof r.requirements==="string"&&r.requirements.length<=1000;
}
function freshRelease(s:Source,c:Candidate,checkedAt:number):Release {
  return {
    id:s.slug+"-"+s.platform.toLowerCase()+"-"+c.version.replace(/\./g,"-"), version:c.version, platform:s.platform,
    channel:"preview",access:"public",fileName:c.name,bytes:c.bytes,sha256:c.sha256,releasedAt:c.date,
    externalUrl:c.url,publisherUrl:prefix(s)+"tag/"+c.tag,
    requirements:s.platform==="Android"?"Android; confirm current publisher minimum OS and device support. APK v2 signing was checked; native installation and upgrade acceptance remain separate.":baseline(s).requirements,
    notes:`Verified file bytes against the public publisher SHA-256 on ${new Date(checkedAt).toISOString().slice(0,10)}. ${s.platform==="Android"?"APK v2 signature, pinned signer, package and version were verified; installation and service compatibility are not established.":"Windows MSI compound-file header checked; Windows publisher signing and installation are not independently verified."} Public installer preview, not production acceptance.`,
  };
}
export function isMsiCompoundHeader(bytes: Buffer) {
  if(bytes.length<512||!bytes.subarray(0,8).equals(Buffer.from("d0cf11e0a1b11ae1","hex"))||bytes.readUInt16LE(28)!==0xfffe||bytes.readUInt16LE(32)!==6)return false;
  const major=bytes.readUInt16LE(26),shift=bytes.readUInt16LE(30);
  return (major===3&&shift===9||major===4&&shift===12)&&bytes.length>=2*(1<<shift)&&bytes.length%(1<<shift)===0;
}
export async function reconcileSource(s:Source,previous:Entry|undefined,fetcher:typeof fetch=fetch,now=Date.now()):Promise<Entry> {
  if(previous&&now-previous.checkedAt<(previous.state==="pending"?RETRY:HOUR))return previous;
  const old=previous?previous.release:baseline(s);
  // Public unauthenticated APIs only. Never consult owner-private repositories.
  const highestVersion=previous?.highestVersion??old?.version??s.floor;
  const knownCode=previous?.androidVersionCode;
  let candidates:Candidate[];
  try {
    const data=await fetchBytes(`https://api.github.com/repos/DocHarry22/${s.repo}/releases?per_page=30`,512*1024,AbortSignal.timeout(20_000),fetcher);
    candidates=parsePublisherReleases(s,responseJson(data));
  } catch(error) {
    if(error instanceof Revoked)return {state:"withdrawn",checkedAt:now,highestVersion,androidVersionCode:knownCode};
    return {state:"pending",checkedAt:now,release:safeCached(s,old)?old:undefined,highestVersion,androidVersionCode:knownCode};
  }
  // Explicit withdrawal, mutation or visibility change never falls back to a stale URL.
  const current=old&&safeCached(s,old)&&candidates.find(c=>matches(c,old))?old:undefined;
  const next=candidates[0];
  if(!next)return {state:"withdrawn",checkedAt:now,highestVersion,androidVersionCode:knownCode};
  if(current&&matches(next,current))return {state:"checked",checkedAt:now,release:current,highestVersion,androidVersionCode:knownCode};
  if(compare(next.version,highestVersion)<=0) {
    // Restore only the exact historically verified baseline after a transient explicit withdrawal.
    if(highestVersion===s.floor&&matches(next,baseline(s)))return {state:"checked",checkedAt:now,release:baseline(s),highestVersion,androidVersionCode:knownCode};
    return {state:"pending",checkedAt:now,highestVersion,androidVersionCode:knownCode};
  }
  try {
    const bytes=await fetchBytes(next.url,next.bytes,AbortSignal.timeout(30_000),fetcher,true);
    if(bytes.length!==next.bytes||createHash("sha256").update(bytes).digest("hex")!==next.sha256)throw new Error("Artifact hash mismatch.");
    let androidVersionCode:number|undefined;
    if(s.platform==="Android") {
      const identity=verifyApkV2Identity(bytes);
      if(identity.certificateSha256!==APKSIGNER||identity.packageName!==PACKAGE||identity.version!==next.version||identity.versionCode<=(previous?.androidVersionCode??3))throw new Error("Incompatible Android identity.");
      androidVersionCode=identity.versionCode;
    } else {
      if(!isMsiCompoundHeader(bytes))throw new Error("Invalid MSI header.");
    }
    return {state:"checked",checkedAt:now,release:freshRelease(s,next,now),androidVersionCode,highestVersion:next.version};
  } catch {
    // A new candidate that cannot be validated does not replace the valid previous release.
    return {state:"pending",checkedAt:now,release:current,androidVersionCode:knownCode,highestVersion};
  }
}
let snapshot:Snapshot|undefined, inflight:Promise<void>|undefined;
function loadSnapshot():Snapshot {
  if(snapshot)return snapshot;
  let raw:Snapshot={};
  try {raw=JSON.parse(readFileSync(join(dataDirectory(),"public-release-feed-v1.json"),"utf8"));}catch{}
  const result:Snapshot={};
  for(const s of releaseFeedSources) {
    const e=raw?.[s.slug];
    if(e&&(!e.highestVersion||SEMVER.test(e.highestVersion)&&compare(e.highestVersion,s.floor)>=0&&(!e.release||compare(e.highestVersion,e.release.version)>=0))&&["checked","pending","withdrawn"].includes(e.state)&&Number.isFinite(e.checkedAt)&&e.checkedAt>=0&&e.checkedAt<=Date.now()&&(!e.release||safeCached(s,e.release))&&!(e.state==="withdrawn"&&e.release)&&(!e.release||s.platform!=="Android"||e.release.version===s.floor||Number.isSafeInteger(e.androidVersionCode)&&e.androidVersionCode!>3))result[s.slug]=e;
  }
  return snapshot=result;
}
function saveSnapshot(data:Snapshot) {
  snapshot=data;
  try {
    const dir=dataDirectory();mkdirSync(dir,{mode:0o700,recursive:true});
    const path=join(dir,"public-release-feed-v1.json"),temp=path+"."+randomUUID()+".tmp";
    writeFileSync(temp,JSON.stringify(data),{encoding:"utf8",mode:0o600});renameSync(temp,path);
  }catch { /* Public cache is optional; queries remain fail-safe in memory. */ }
}
function startRefresh() {
  if(process.env.NODE_ENV==="test")return Promise.resolve();
  if(!inflight) {
    const prior=loadSnapshot();
    if(releaseFeedSources.every(s=>prior[s.slug]&&Date.now()-prior[s.slug].checkedAt<(prior[s.slug].state==="pending"?RETRY:HOUR)))return Promise.resolve();
    inflight=(async()=>{let running=prior;for(const s of releaseFeedSources){const next=await reconcileSource(s,running[s.slug]);if(next!==running[s.slug]){running={...running,[s.slug]:next};saveSnapshot(running);}}})().catch(()=>{}).finally(()=>{inflight=undefined;});
  }
  return inflight;
}
export function mergePublicFeed(products:CatalogueProduct[],entries:Snapshot) {
  return products.map(p=>{
    const source=releaseFeedSources.find(s=>s.slug===p.slug),e=entries[p.slug];
    if(!source||!e||p.visibility!=="public"||p.status!=="beta")return p;
    const known=baseline(source);
    // Do not overwrite administrator-controlled releases or restore a withdrawn upload.
    const existing=p.releases.find(r=>r.id===known.id&&r.externalUrl===known.externalUrl&&r.access==="public"&&r.sha256===known.sha256&&r.bytes===known.bytes&&r.fileName===known.fileName&&r.version===known.version);
    if(!existing)return p;
    const others=p.releases.filter(r=>r!==existing);
    const eligible=e.release&&safeCached(source,e.release);
    const newerManual=eligible&&others.some(r=>r.platform===source.platform&&r.access==="public"&&SEMVER.test(r.version)&&compare(r.version,e.release!.version)>0);
    const releases=eligible?(newerManual?[...others,e.release!]:[e.release!,...others]):others;
    return {...p,releases,...(e.release&&e.release.version!==known.version&&safeCached(source,e.release)?{releaseNotes:e.release.notes}:{}),releaseFeed:{checkedAt:new Date(e.checkedAt).toISOString(),state:e.state}};
  });
}
export async function catalogueWithPublicReleaseFeed() {
  const products=publishedCatalogue();
  if(process.env.NODE_ENV==="test"||process.env.DOCHENG_PUBLIC_RELEASE_FEED==="off")return products;
  const alreadyRunning=!!inflight, active=startRefresh();
  // Cap first-visit delay; in the persistent Node host the single shared refresh
  // completes independently. All other traffic sees safe last-known metadata.
  let timeout:ReturnType<typeof setTimeout>|undefined;
  if(!alreadyRunning)await Promise.race([active,new Promise<void>(resolve=>{timeout=setTimeout(resolve,750);})]);
  if(timeout)clearTimeout(timeout);
  return mergePublicFeed(products,loadSnapshot());
}
