import { catalogueWithPublicReleaseFeed, releaseFeedSources } from "@/lib/server/public-release-feed";
import { portfolioLabel, publicReleaseDownloads } from "@/lib/catalogue";
import { Section } from "@/components/ui/section";
import { ReleaseMarketplace } from "@/components/apps/release-marketplace";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Software marketplace & verified downloads",
  description: "Explore DoCHEng web applications, published Windows and Android installer previews, and verified release details.",
  alternates: { canonical: "/downloads" },
};
export default async function Downloads() {
  const products = await catalogueWithPublicReleaseFeed();
  const listings = products.filter(p=>p.visibility === "public").map(p=>({slug:p.slug,name:p.name,summary:p.summary,category:p.category,icon:p.icon,logoUrl:p.logoUrl,launch:p.launch,releaseFeed:p.releaseFeed,support:p.support,readiness:portfolioLabel(p),downloads:publicReleaseDownloads(p),enrolled:releaseFeedSources.some(source=>source.slug===p.slug)}));
  return <Section className="py-4 sm:py-8"><ReleaseMarketplace listings={listings}/></Section>;
}
