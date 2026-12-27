import type { CatalogueProduct } from "@/lib/catalogue";
import { portfolioProducts } from "@/lib/portfolio-products";
// This curated set was explicitly named by the owner in the upgrade request.
// Repository discovery does not add entries here; newly discovered projects remain private candidates.
const common = {
  visibility: "public" as const,
  featured: false,
  pricing: "unconfirmed" as const,
  pricingNote:
    "No verified DoCHEng software offer or checkout is configured for this product. Independent stores publish their own product prices and terms.",
  screenshots: [],
  documentation: "/docs",
  related: [],
  releases: [],
  releaseNotes:
    "Public entry-page verification is separate from full workflow and production acceptance testing.",
};
export const selectedProducts: CatalogueProduct[] = [
  ...portfolioProducts,
  {
    ...common,
    id: "app-docheng-accounts",
    slug: "docheng-accounts",
    name: "DoCHEng Accounts",
    category: "Documents and Business",
    summary: "Windows accounting and reporting software with a published installer for evaluation.",
    description: "The publisher's 0.3.0 release includes invoice credits, refunds, supplier statements, stock valuation, project profitability, expense analysis, cash-flow reports and a guarded updater. Download integrity is verified; installation, Windows signing and business workflow acceptance have not been independently tested here.",
    audience: "Small businesses and accounting teams",
    features: ["Invoicing, credits and supplier statements", "Stock and profitability reporting", "Budgets, cash-flow reports and project analysis", "Publisher-described backup and update workflow"],
    platforms: ["Windows"],
    status: "beta",
    icon: "docheng-accounts",
    support: "/support?product=docheng-accounts#contact-form",
    releaseNotes: "Public publisher release dated 19 October 2026. Listed here as an installer preview pending independent installation and workflow acceptance. The publisher notes schema 8 and a bootstrap updater; preserve backups before upgrading existing books.",
    releases: [{
      id: "docheng-accounts-windows-0-3-0",
      version: "0.3.0",
      channel: "preview",
      platform: "Windows",
      fileName: "DoCHEngAccounts-0.3.0-Setup.msi",
      sha256: "43fd25e1e92b919bbb863d46bbdfc34c4229121d46cf5327108b3f493b0e055a",
      bytes: 18998932,
      releasedAt: "2026-10-19",
      requirements: "Windows; check publisher requirements before installing. Existing users should keep a verified backup of accounting files and confirm upgrade compatibility.",
      notes: "Downloaded bytes matched the publisher's SHA-256 on 27 December 2026. Windows signer and installation have not been independently verified. This is not production acceptance.",
      access: "public",
      publisherUrl: "https://github.com/DocHarry22/docheng-accounts-releases/releases/tag/v0.3.0",
      externalUrl: "https://github.com/DocHarry22/docheng-accounts-releases/releases/download/v0.3.0/DoCHEngAccounts-0.3.0-Setup.msi",
    }],
  },
  {
    ...common,
    id: "app-paperplane",
    slug: "paperplane",
    name: "Paperplane PDF Tools",
    category: "Documents and Business",
    summary: "Organize, edit and sign PDFs, build forms, make scans searchable and save repeatable workflows. Paperplane brings 24 browser tools together in a private preview.",
    description:
      "Paperplane brings everyday PDF tasks into one workspace: page organization, editing and annotations, electronic signatures, interactive forms, local OCR and reusable workflows. Browser tools process files on your device. Additional conversions and document operations use a separate processing service when available. The app is currently an invitation-only engineering preview, with public launch and paid checkout still pending.",
    audience: "Students, professionals and small business owners",
    features: [
      "24 browser tools for organizing, converting and editing PDFs",
      "Text, images, annotations and electronic signatures",
      "Interactive PDF form creation, filling and flattening",
      "Local OCR for scans and document photos in four languages",
      "Reusable browser workflow presets and batch processing",
      "Optional processing-service tools with explicit uploads",
    ],
    platforms: ["Web"],
    status: "beta",
    pricingNote: "Free browser tools within the private preview. Draft Pro prices: R99 / 30 days or R990 / 365 days; Business: R249 or R2,490. Paid checkout is disabled. One-person passes, no automatic renewal.",
    releaseNotes: "Private preview interfaces, local PDF workflows and draft plan catalogue checked on 22 October 2026. Public workspace launch and paid checkout remain pending.",
    icon: "paperplane",
    support: "/support?product=paperplane#contact-form",
  },
  {
    ...common,
    id: "app-research-core",
    slug: "research-core",
    name: "DoCHEng Research Core",
    category: "Research and Development",
    summary:
      "A planned branch for source management and technical literature work.",
    description:
      "Research Core describes a future product direction for literature synthesis, source management and structured research. No independent application build or production deployment has been verified. Current notebook and research functionality is represented by DoCHEng Desk instead.",
    audience: "Researchers, postgraduate students and technical teams",
    features: [
      "Literature synthesis concept",
      "Source management concept",
      "Future connection to technical research workflows",
    ],
    platforms: ["Web"],
    status: "planned",
    icon: "research",
    related: ["desk"],
    support: "/support?product=research-core#contact-form",
  },
  {
    ...common,
    id: "app-apologia-sancta",
    slug: "apologia-sancta",
    name: "Apologia Sancta",
    category: "Sister Projects",
    summary:
      "Explore Catholic questions, source-linked arguments and a 3D knowledge graph. Browse the library, switch between 2D and 3D views, and discover room-based trivia in the public beta.",
    description:
      "Apologia Sancta brings Catholic learning, apologetics research and trivia together. Its separate Apologia Graph workspace connects claims, objections, responses and source references, with an interactive 3D Galaxy and a 2D view. The current bundled library contains 22 topics, 265 questions and 494 cited references. The public beta exposes the available catalogues while clearly identifying editorial review states and service-dependent learning, research and live-quiz features.",
    audience: "Learners, educators and Catholic research communities",
    features: [
      "Interactive 3D Galaxy with orbit, pan, zoom and a 2D graph view",
      "Source-linked arguments, Catholic responses and historical timelines",
      "Searchable library of 22 topics and 265 bundled questions",
      "Room-based Catholic trivia and live-quiz interface",
      "Research entry points for Timeline, Compare, Debate and saved journeys",
      "Installable web experience and published Android preview",
    ],
    platforms: ["Web", "Android"],
    status: "beta",
    pricingNote: "The public library and graph can be opened without checkout. Paid plan prices are not published. Live trivia requires an active room and connection; learning and advanced research depend on service availability.",
    releaseNotes: "Public library, trivia room selection, research hub and graph checked on 22 October 2026, including rendered 3D and 2D views. The graph uses compatibility mode; Knowledge Engine and solo practice were unavailable. Android 1.0.3 is the historically verified public preview listed here; newer native development builds are separate and do not replace it.",
    icon: "apologia-sancta",
    support: "/support?product=apologia-sancta#contact-form",
    launch: {
      url: "https://sandybrown-bear-488955.hostingersite.com/",
      checkedAt: "2026-12-26",
      scope:
        "Public landing page checked 26 December; library and graph preview previously checked. Live learning, quiz and research services remain unaccepted.",
    },
    releases: [
      {
        id: "apologia-android-1-0-3",
        version: "1.0.3",
        channel: "preview",
        platform: "Android",
        fileName: "apologia-sancta.apk",
        sha256:
          "e170aec135e1e4dcdfe38e91ac54b357a5f9a75e0a5de2099ec8ed5366925cd1",
        bytes: 7301602,
        releasedAt: "2026-08-24",
        requirements:
          "Android compatibility must be checked against the publisher release. The android-v1.0.3 publisher source declares Android API 23 minimum; binary installation is not tested here.",
        notes:
          "Public android-v1.0.3 APK. Downloaded bytes match the GitHub SHA-256 digest. Listed as a preview because installation, signing and live service workflows have not completed independent acceptance checks.",
        access: "public",
        publisherUrl:
          "https://github.com/DocHarry22/apologiasancta-ui/releases/tag/android-v1.0.3",
        externalUrl:
          "https://github.com/DocHarry22/apologiasancta-ui/releases/download/android-v1.0.3/apologia-sancta.apk",
      },
    ],
  },
  {
    ...common,
    id: "app-thasi-etoile",
    slug: "thasi-etoile",
    name: "Thasi Étoile Boutique",
    category: "Sister Projects",
    summary:
      "An independent fashion boutique with its own shopping experience.",
    description:
      "Thasi Étoile is a South African fashion boutique project with its own catalogue and visual identity. The public storefront is now available at thasi.shop. Affiliate discovery is live; direct checkout remains closed and native-app feature work is not a released APK. Store transactions, fulfilment, account security and third-party affiliate workflows are independently operated and have not been validated by this software hub.",
    audience: "Fashion shoppers and boutique customers",
    features: [
      "Independent fashion storefront",
      "Product discovery and affiliate catalogue browsing",
      "Separate store policies and customer workflows",
    ],
    platforms: ["Web"],
    status: "live",
    icon: "thasi-etoile",
    support: "/support?product=thasi-etoile#contact-form",
    launch: {
      url: "https://thasi.shop/",
      checkedAt: "2026-12-26",
      scope:
        "Live independent storefront and catalogue; direct checkout and fulfilment are not available or independently verified.",
    },
  },
  {
    ...common,
    id: "app-water-nest",
    slug: "water-nest",
    name: "Water Nest E-commerce",
    category: "Sister Projects",
    summary: "An independent store for water treatment products and equipment.",
    description:
      "Water Nest has a public water-treatment storefront at its own South African domain. Hostinger's completed deployment identifies the existing store source, and the public landing page was verified. Its store billing, invoices, fulfilment and customer data remain separate from DoCHEng software licensing; internal operating tools are not listed as public products.",
    audience: "Water treatment customers and equipment buyers",
    features: [
      "Water-treatment product storefront",
      "Independent store and customer experience",
      "Separate product pricing and order policies",
    ],
    platforms: ["Web"],
    status: "live",
    icon: "water-nest",
    support: "/support?product=water-nest#contact-form",
    launch: {
      url: "https://waternest.co.za/",
      checkedAt: "2026-12-26",
      scope:
        "Live water-treatment storefront and publicly visible catalogue; transaction and fulfilment acceptance are separate.",
    },
  },
];
