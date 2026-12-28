import { getAppsForLauncher } from "@/lib/ecosystem-manifest";
import { selectedProducts } from "@/lib/selected-products";
import { productPreviews } from "@/lib/product-previews";
export const categories = [
  "Engineering and Productivity",
  "Career and Education",
  "Documents and Business",
  "Research and Development",
  "Games and Learning",
  "Sister Projects",
] as const;
export type ProductCategory = (typeof categories)[number];
export type ProductStatus = "live" | "beta" | "coming-soon" | "planned";
export type Release = {
  id: string;
  version: string;
  channel: "stable" | "beta" | "preview";
  platform: "Windows" | "Android";
  fileName: string;
  sha256: string;
  bytes: number;
  releasedAt: string;
  requirements: string;
  notes: string;
  access: "public" | "account" | "paid";
  externalUrl?: string;
  publisherUrl?: string;
};
export type CatalogueProduct = {
  visibility: "public" | "internal";
  id: string;
  slug: string;
  name: string;
  category: ProductCategory;
  summary: string;
  description: string;
  audience: string;
  features: string[];
  platforms: string[];
  status: ProductStatus;
  featured: boolean;
  pricing: "free" | "paid" | "unconfirmed";
  pricingNote: string;
  launch?: { url: string; checkedAt: string; scope: string };
  icon: string;
  screenshots: { url: string; caption: string }[];
  documentation: string;
  support: string;
  related: string[];
  releaseNotes: string;
  releases: Release[];
  logoUrl?: string;
  releaseFeed?: { checkedAt: string; state: "checked" | "pending" | "withdrawn" };
};
const details: Record<
  string,
  Pick<
    CatalogueProduct,
    "category" | "description" | "features" | "pricingNote"
  >
> = {
  desk: {
    category: "Engineering and Productivity",
    description:
      "Bring documents, notes and technical questions into one research workspace. Desk v2 is built around separate notebooks, source ingestion and citation-led exploration. The public deployment currently reaches its sign-in screen; hosted processing and account workflows have not yet completed production acceptance testing.",
    features: [
      "Organize sources into research notebooks",
      "Explore source-grounded questions and citations",
      "Create structured study and research outputs",
    ],
    pricingNote:
      "Existing Starter R0 and Pro R149/month proposals are retained for review. Checkout and paid entitlements are not activated.",
  },
  resume: {
    category: "Career and Education",
    description:
      "CareerForge brings your résumé, cover letters and job search into one browser workspace. Build and tailor documents, check a CV against a job description, track applications, compare pay scenarios, plan your next 90 days and prepare for interviews. Drafts stay on this device; imports, checks and service exports use the document service when requested.",
    features: [
      "Live résumé builder with eight layouts and customizable sections",
      "Guided cover letters with six letterhead designs",
      "Basic, ATS and Expert résumé checks with optional job-description comparison",
      "PDF, DOCX and TXT import; PDF, DOCX, TXT and JSON export options",
      "Browser document library, résumé tailoring and version history",
      "Job search, application preparation and job tracking",
      "Salary scenario comparison, 90-day career plans and interview practice",
    ],
    pricingNote:
      "Browser career tools are free (R0). Optional cloud-backup plans are previews: Plus R19 / 30 days or R190 / 365 days; Pro R39 / 30 days or R390 / 365 days. No automatic renewal; account services and checkout are not live.",
  },
  compass: {
    category: "Career and Education",
    description:
      "CourseCompass SA is a South African academic planning pilot for programme discovery, APS guidance, funding and study pathways. The current published Sites entry is available; later saved development revisions, paid access, hosted sign-in and native applications have not completed production acceptance. The intended custom subdomains are not used as launch links.",
    features: [
      "Programme and institution discovery in the published pilot",
      "APS and admission requirement guidance",
      "Funding guidance and study planning; verify requirements with institutions",
    ],
    pricingNote:
      "Public pilot entry; the parent hub does not sell CourseCompass access. Paid tier entitlement and checkout require separate verification.",
  },
};
export const baseCatalogue: CatalogueProduct[] = [
  ...getAppsForLauncher()
    .filter((app) => app.visibility === "public")
    .map(
      (app) =>
        ({
          id: app.id,
          visibility: "public",
          slug: app.slug,
          name: app.name,
          category: details[app.slug]?.category ?? "Research and Development",
          summary: app.shortDescription,
          description: details[app.slug]?.description ?? app.longDescription,
          audience: app.audience,
          features: details[app.slug]?.features ?? [app.shortDescription],
          platforms: ["Web"],
          status:
            app.status === "live"
              ? "live"
              : app.status === "beta"
                ? "beta"
                : app.status === "coming-soon"
                  ? "coming-soon"
                  : "planned",
          featured: app.featured,
          pricing: app.slug === "resume" ? "free" : "unconfirmed",
          pricingNote:
            details[app.slug]?.pricingNote ?? "Pricing has not been verified.",
          launch: app.verifiedWeb,
          icon: app.slug,
          screenshots: [],
          documentation: "/docs",
          support: `/support?product=${app.slug}#contact-form`,
          related:
            app.slug === "resume"
              ? ["compass"]
              : ["desk", "resume"].filter((s) => s !== app.slug),
          releases: [],
          releaseNotes:
            "No downloadable release version has been verified. Product implementation and production availability are tracked separately.",
        }) as CatalogueProduct,
    ),
  ...selectedProducts,
].map((product) => ({
  ...product,
  screenshots: productPreviews[product.slug] ?? product.screenshots,
}));
/** Only explicitly public, intact release records can provide guest download CTAs. */
export function publicReleaseDownloads(product: CatalogueProduct) {
  if (product.visibility !== "public") return [];
  return product.releases.flatMap((release) => {
    if (release.access !== "public" || !/^[a-f0-9]{64}$/i.test(release.sha256) ||
        !Number.isSafeInteger(release.bytes) || release.bytes <= 0 ||
        !/^[a-zA-Z0-9._-]+$/.test(release.fileName) ||
        !/^[-a-zA-Z0-9]+$/.test(release.id) ||
        !["stable", "beta", "preview"].includes(release.channel) ||
        !["Windows", "Android"].includes(release.platform)) return [];
    if (release.platform === "Android" ? !/\.apk$/i.test(release.fileName) : !/\.(msi|exe)$/i.test(release.fileName)) return [];
    if (release.externalUrl) {
      try {
        const url = new URL(release.externalUrl);
        if (url.protocol !== "https:" || url.username || url.password) return [];
      } catch { return []; }
    }
    return [{
      release,
      href: release.externalUrl ?? "/api/downloads/" + release.id,
      external: !!release.externalUrl,
      label: "Download " + release.platform + (release.channel === "stable" ? "" : " " + release.channel) + " " + release.version,
    }];
  });
}
export type PortfolioReadiness = "live" | "beta" | "planned";
export function portfolioReadiness(product: CatalogueProduct): PortfolioReadiness {
  if (product.status === "live" && product.launch) return "live";
  if (product.status === "beta" && product.launch?.scope !== "login-page") return "beta";
  return "planned";
}
export function portfolioLabel(product: CatalogueProduct) {
  const state = portfolioReadiness(product);
  if (state === "live") return product.category === "Sister Projects" ? "Live website" : "Live";
  if (state === "beta") return product.launch ? "Public beta" : publicReleaseDownloads(product).length ? "Public installer preview" : "Restricted preview";
  return "In development";
}
export function productAction(product: CatalogueProduct) {
  if (
    (product.status === "live" || product.status === "beta") &&
    product.launch
  )
    return {
      label: product.launch.scope === "login-page" ? "Open Sign-in" : product.status === "beta" ? "Open Beta" : "Open Application",
      href: product.launch.url,
      external: true,
    };
  const download = publicReleaseDownloads(product)[0];
  if (product.status === "beta" && !product.launch && download) return { label: download.label, href: download.href, external: download.external };
  if (product.status === "beta" && !product.launch) return { label: "Enquire about preview", href: product.support, external: false };
  if (product.status === "planned")
    return { label: "View Roadmap", href: "/roadmap", external: false };
  if (product.status === "coming-soon")
    return { label: "Join Waitlist", href: product.support, external: false };
  return {
    label: "View Product",
    href: `/products/${product.slug}`,
    external: false,
  };
}
export function filterCatalogue(
  products: CatalogueProduct[],
  filters: {
    query: string;
    category: string;
    platform: string;
    status: string;
    pricing: string;
  },
) {
  const query = filters.query.trim().toLocaleLowerCase();
  return products.filter(
    (p) =>
      (!query ||
        [p.name, p.summary, p.description, ...p.features]
          .join(" ")
          .toLocaleLowerCase()
          .includes(query)) &&
      (!filters.category || p.category === filters.category) &&
      (!filters.platform || p.platforms.includes(filters.platform)) &&
      (!filters.status || portfolioReadiness(p) === (filters.status === "coming-soon" ? "planned" : filters.status)) &&
      (!filters.pricing || p.pricing === filters.pricing),
  );
}
