// @vitest-environment node
import { describe, expect,it,vi } from "vitest";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { baseCatalogue } from "@/lib/catalogue";
import { verifyApkV2Identity } from "@/lib/server/apk-release-identity";
import { mergePublicFeed, parsePublisherReleases, reconcileSource, releaseFeedSources } from "@/lib/server/public-release-feed";

const [accounts,apologia] = releaseFeedSources;
const accountBuild=baseCatalogue.find(p=>p.slug===accounts.slug)!.releases[0];
const apologiaBuild=baseCatalogue.find(p=>p.slug===apologia.slug)!.releases[0];
const now=Date.now();
const msi=()=>{const bytes=Buffer.alloc(1024);Buffer.from("d0cf11e0a1b11ae1","hex").copy(bytes);bytes.writeUInt16LE(3,26);bytes.writeUInt16LE(0xfffe,28);bytes.writeUInt16LE(9,30);bytes.writeUInt16LE(6,32);return bytes;};
const record=(release=accountBuild)=>({tag_name:"v"+release.version, draft:false, prerelease:false,published_at:release.releasedAt+"T00:00:00Z", assets:[{name:release.fileName,size:release.bytes,digest:"sha256:"+release.sha256,state:"uploaded",browser_download_url:release.externalUrl}]});
const androidRecord=()=>({...record(apologiaBuild),tag_name:"android-v"+apologiaBuild.version});
const api=(v:unknown)=>new Response(JSON.stringify(v),{status:200});
const mockFetch=(fn:(url:string)=>Response|Promise<Response>)=>vi.fn(fn) as unknown as typeof fetch;

describe("allowlisted release feed",()=>{
it("matches the existing known public installer metadata",async()=>{
  const result=await reconcileSource(accounts,undefined,mockFetch(()=>api([record()])),now);
  expect(result.state).toBe("checked");expect(result.release).toEqual(accountBuild);
});
it("keeps the public Android wrapper and rejects a newer phone-test prerelease",async()=>{
  const test={...androidRecord(),tag_name:"phone-test-20261027",prerelease:true};
  const result=await reconcileSource(apologia,undefined,mockFetch(()=>api([test,androidRecord()])),now);
  expect(result.release).toEqual(apologiaBuild);
});
it.each([
  {draft:true},{prerelease:true},{tag_name:"v999.0.0/../../x"},{published_at:"bad"},{assets:[]},
  {assets:[{...record().assets[0],browser_download_url:"https://bad.example/file.msi"}]},
  {assets:[{...record().assets[0],digest:"sha256:bad"}]},
  {assets:[{...record().assets[0],state:"new"}]},
  {assets:[{...record().assets[0],size:1e10}]},
  {assets:[record().assets[0],record().assets[0]]},
])("filters invalid metadata without following a download",override=>{
  expect(parsePublisherReleases(accounts,[{...record(),...override}])).toEqual([]);
});
it("does not downgrade or follow a changed same-version file",async()=>{
  const altered={...record(),assets:[{...record().assets[0],digest:"sha256:"+"b".repeat(64)}]};
  const fetch=mockFetch(()=>api([altered]));
  expect((await reconcileSource(accounts,undefined,fetch,now)).release).toBeUndefined();
  expect(fetch).toHaveBeenCalledTimes(1);
});
it("retains last-known on transient upstream failure but withdraws on explicit missing repository or release",async()=>{
  expect((await reconcileSource(accounts,undefined,mockFetch(()=>new Response(null,{status:429})),now)).release).toEqual(accountBuild);
  expect((await reconcileSource(accounts,undefined,mockFetch(()=>new Response(null,{status:404})),now)).release).toBeUndefined();
  expect((await reconcileSource(accounts,undefined,mockFetch(()=>api([])),now)).release).toBeUndefined();
});
it("does not use a caller URL, credential or query to fetch repository data",async()=>{
  const fetch=mockFetch(()=>api([record()]));
  await reconcileSource(accounts,undefined,fetch,now);
  expect(fetch).toHaveBeenCalledWith("https://api.github.com/repos/DocHarry22/docheng-accounts-releases/releases?per_page=30",expect.objectContaining({redirect:"manual"}));
});
it("suppresses excessive refreshing within documented interval",async()=>{
  const fetch=mockFetch(()=>{throw Error("called")});const prior={state:"checked" as const,checkedAt:now,release:accountBuild};
  expect(await reconcileSource(accounts,prior,fetch,now+1000)).toEqual(prior);expect(fetch).not.toHaveBeenCalled();
});
it("validates actual bytes for a newer MSI public preview",async()=>{
  const bytes=msi();
  const release={...accountBuild,version:"0.3.1",fileName:"DoCHEngAccounts-0.3.1-Setup.msi",sha256:createHash("sha256").update(bytes).digest("hex"),bytes:bytes.length,externalUrl:"https://github.com/DocHarry22/docheng-accounts-releases/releases/download/v0.3.1/DoCHEngAccounts-0.3.1-Setup.msi"};
  const fetch=mockFetch(url=>url.startsWith("https://api.github.com")?api([record(release),record()]):new Response(bytes));
  const result=await reconcileSource(accounts,undefined,fetch,now);
  expect(result.release?.version).toBe("0.3.1");expect(result.release?.channel).toBe("preview");
  expect(result.release?.notes).toContain("not independently verified");
});
it("never resurrects a lower version after a verified newer installer is withdrawn",async()=>{
  const previous={state:"withdrawn" as const,checkedAt:now-3_600_001,highestVersion:"0.4.0"};
  const result=await reconcileSource(accounts,previous,mockFetch(()=>api([record()])),now);
  expect(result.release).toBeUndefined();expect(result.highestVersion).toBe("0.4.0");
});
it("rejects oversized publisher responses",async()=>{
  const result=await reconcileSource(accounts,undefined,mockFetch(()=>new Response("x".repeat(524289))),now);
  expect(result.state).toBe("pending");expect(result.release).toEqual(accountBuild);
});
it("rejects malicious asset redirects and preserves the verified baseline",async()=>{
  const bytes=msi();
  const release={...accountBuild,version:"0.3.1",fileName:"DoCHEngAccounts-0.3.1-Setup.msi",sha256:createHash("sha256").update(bytes).digest("hex"),bytes:bytes.length,externalUrl:"https://github.com/DocHarry22/docheng-accounts-releases/releases/download/v0.3.1/DoCHEngAccounts-0.3.1-Setup.msi"};
  const fetch=mockFetch(url=>url.startsWith("https://api.github.com")?api([record(release),record()]):new Response(null,{status:302,headers:{location:"https://127.0.0.1/private"}}));
  const result=await reconcileSource(accounts,undefined,fetch,now);
  expect(result.release).toEqual(accountBuild);expect(result.state).toBe("pending");expect(fetch).toHaveBeenCalledTimes(2);
});
it("fails closed on a new Android candidate with invalid APK signature",async()=>{
  const bytes=Buffer.from("not an apk"),newVersion="1.0.4",newUrl="https://github.com/DocHarry22/apologiasancta-ui/releases/download/android-v1.0.4/apologia-sancta.apk";
  const next={...androidRecord(),tag_name:"android-v"+newVersion,assets:[{...androidRecord().assets[0],size:bytes.length,digest:"sha256:"+createHash("sha256").update(bytes).digest("hex"),browser_download_url:newUrl}]};
  const result=await reconcileSource(apologia,undefined,mockFetch(url=>url.startsWith("https://api.github.com")?api([next,androidRecord()]):new Response(bytes)),now);
  expect(result.state).toBe("pending");expect(result.release).toEqual(apologiaBuild);
});
it("does not resurrect an administrator-removed or private product, and only augments a known public installer",()=>{
  const e={state:"withdrawn" as const,checkedAt:now};
  const products=mergePublicFeed(baseCatalogue,{[accounts.slug]:e});
  expect(products.find(p=>p.slug===accounts.slug)!.releases).toEqual([]);
  expect(products.find(p=>p.slug==="dochclips")!.releases).toEqual([]);
  expect(mergePublicFeed([],{[accounts.slug]:e})).toEqual([]);
  const restricted={...baseCatalogue.find(p=>p.slug===accounts.slug)!,visibility:"internal" as const};
  expect(mergePublicFeed([restricted],{[accounts.slug]:e})).toEqual([restricted]);
});
it("rejects corrupt APK structures",()=>expect(()=>verifyApkV2Identity(Buffer.alloc(256))).toThrow());
if(process.env.DOCHENG_APK_FIXTURE) it("checks exact known public APK identity and rejects actual-byte tampering",()=>{
  const bytes=readFileSync(process.env.DOCHENG_APK_FIXTURE!);
  expect(createHash("sha256").update(bytes).digest("hex")).toBe(apologiaBuild.sha256);
  expect(verifyApkV2Identity(bytes)).toMatchObject({packageName:"com.apologiasancta.live",version:"1.0.3",versionCode:3,certificateSha256:"e39c17c56d5364a2e74f3cbe67ce5607217ad7109e768892730fe3f1609aa22f"});
  const tampered=Buffer.from(bytes);tampered[100]^=1;expect(()=>verifyApkV2Identity(tampered)).toThrow();
});
});
