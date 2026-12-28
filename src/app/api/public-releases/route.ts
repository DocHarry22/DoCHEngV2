import { catalogueWithPublicReleaseFeed } from "@/lib/server/public-release-feed";
import { publicReleaseDownloads } from "@/lib/catalogue";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function publicUrl(value:string|undefined) {
  if(!value)return undefined;
  try {const url=new URL(value);return url.protocol==="https:"&&!url.username&&!url.password&&!url.search&&!url.hash?url.toString():undefined;}catch{return undefined;}
}
export async function GET() {
  const products=await catalogueWithPublicReleaseFeed();
  return Response.json({
    schema:1,
    generatedAt:new Date().toISOString(),
    products:products.filter(p=>p.visibility==="public").map(p=>({
      slug:p.slug,name:p.name,status:p.status,
      productUrl:"https://www.docheng.co.za/products/"+p.slug,
      ...(p.launch&&publicUrl(p.launch.url)?{web:{url:p.launch.url,checkedAt:p.launch.checkedAt,scope:p.launch.scope}}:{}),
      ...(p.releaseFeed?{publisherCheck:p.releaseFeed}:{}),
      releases:publicReleaseDownloads(p).filter(({href,external})=>!external||!!publicUrl(href)).map(({release,href})=>({
        version:release.version,platform:release.platform,channel:release.channel,
        fileName:release.fileName,sha256:release.sha256,bytes:release.bytes,
        publishedAt:release.releasedAt,
        downloadUrl:new URL(href,"https://www.docheng.co.za").toString(),
        ...(publicUrl(release.publisherUrl)?{publisherUrl:release.publisherUrl}:{}),
      })),
    })),
  },{headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
}
