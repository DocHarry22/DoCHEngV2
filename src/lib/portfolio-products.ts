import type { CatalogueProduct } from "@/lib/catalogue";

// Public descriptions only. Restricted previews have no external launch URL.
// Local review builds, private repositories and pilot environments are not downloads.
const common = {
  visibility: "public" as const,
  featured: false,
  pricing: "unconfirmed" as const,
  pricingNote: "Public distribution pricing and paid access are not confirmed.",
  screenshots: [],
  documentation: "/docs",
  related: [],
  releases: [],
  releaseNotes: "Development availability does not establish public release readiness.",
};
type Entry = Pick<CatalogueProduct, "slug" | "name" | "category" | "summary" | "description" | "audience" | "features" | "platforms" | "status"> & Partial<Pick<CatalogueProduct, "launch" | "pricing" | "pricingNote" | "releaseNotes" | "related" | "featured">>;
function entry(data: Entry): CatalogueProduct {
  return { ...common, ...data, id: "app-" + data.slug, icon: data.slug, support: "/support?product=" + data.slug + "#contact-form" };
}
export const portfolioProducts: CatalogueProduct[] = [
  entry({
    slug: "engineering-workbench", name: "DoCHEng Engineering Workbench",
    category: "Engineering and Productivity", status: "live", featured: true,
    summary: "Twelve live browser calculators for engineering screening and technical learning.",
    description: "The free workbench on the parent website covers unit conversion, dosing, hydraulics, tank volume, reverse osmosis recovery and wastewater loading. Each tool provides an equation and assumptions for screening; results do not replace independent engineering design.",
    audience: "Engineering students and technical professionals", platforms: ["Web"],
    features: ["Unit conversion and chemical dosing", "Pump power, pipe velocity and pressure drop", "Tank volume, RO recovery and wastewater loading"],
    pricing: "free", pricingNote: "Free browser calculators; no checkout required.",
    launch: { url: "https://www.docheng.co.za/tools", checkedAt: "2026-12-26", scope: "Public calculator catalogue confirmed; engineering results require independent review." },
    releaseNotes: "Published web workbench. No separate native installer is offered.", related: ["desk", "compass", "nexus"],
  }),
  entry({
    slug: "dochclips", name: "DoCHClips", category: "Documents and Business", status: "beta",
    summary: "Create short, captioned videos from source footage with highlight selection, editing and export.",
    description: "The media studio combines transcript-based highlight selection, vertical editing, captions and rendering. A restricted web studio and an Android/Termux workflow are being developed. Access and compatible native updates remain controlled; the newer source builds are not public releases.",
    audience: "Video creators and editors", platforms: ["Web (restricted preview)", "Android (development)"],
    features: ["Transcript-based highlight suggestions", "Vertical clip editor and captioned exports", "Local processing workflow under development"], related: ["paperplane", "nexus"],
    releaseNotes: "Restricted studio preview available to authorized testers; no public Android installer is approved here.",
  }),
  entry({
    slug: "nexus", name: "DoCH Nexus", category: "Engineering and Productivity", status: "beta",
    summary: "A modular local AI and engineering workspace, with a dedicated Science dashboard.",
    description: "Nexus is in controlled development as an AI engine, local command centre and technical toolkit. Its Science workspace includes process calculations, simulators and local API tooling. Host-level verification is not the same as a public Android or desktop release.",
    audience: "Engineers, researchers and technical developers", platforms: ["Android / Termux (restricted preview)", "Local runtime (development)"],
    features: ["Engineering and scientific calculation dashboard", "Process simulation and local APIs", "Local AI and project-management tooling"], related: ["engineering-workbench", "dochora"],
    releaseNotes: "Restricted development runtime; no public installer or hosted API service is approved.",
  }),
  entry({
    slug: "dochora", name: "DoCHora", category: "Engineering and Productivity", status: "planned",
    summary: "A map-first travel companion with offline discovery, navigation and contextual stories in development.",
    description: "DoCHora is being developed as a mobile travel companion for landmarks, history, architecture, geology and nature. Map and voice features are candidates for controlled review; actual native performance, driving integration and production navigation acceptance are still outstanding.",
    audience: "Travelers and curious explorers", platforms: ["Android (development)", "iOS (planned)"],
    features: ["Map-first discovery and saved places", "Offline and narrated travel information in development", "Navigation and vehicle integration under review"], related: ["nexus"],
  }),
  entry({
    slug: "dochraft", name: "DoCHraft", category: "Engineering and Productivity", status: "planned",
    summary: "A developing drafting and design workspace for plans, 3D views and material estimation.",
    description: "DoCHraft is a developing plan and drafting workspace for room layouts, building components, editable drawings and visual previews. Realistic CAD workload performance and complete release acceptance remain outstanding. Engineering estimates are indicative, not certified design or fabrication drawings.",
    audience: "Home planners, designers and technical users", platforms: ["Web (development)", "Mobile (planned)"],
    features: ["Editable floor plans and 3D previews", "Material estimates and building component workflows", "CAD editing and project recovery in development"], related: ["engineering-workbench"],
    releaseNotes: "Development-only; not a public production design tool. No private project or home design is linked.",
  }),
  entry({
    slug: "ceiling-studio", name: "DoCHEng Ceiling Studio", category: "Engineering and Productivity", status: "planned",
    summary: "A specialised ceiling and floor-plan design concept with 2D editing and material estimation.",
    description: "An independent ceiling design workspace is under development, exploring 2D layouts, 3D previews and material estimating. Public workflow acceptance and release availability have not been established. It is separate from the main DoCHraft drafting product.",
    audience: "Home renovators and design planners", platforms: ["Web (development)"],
    features: ["2D ceiling layouts", "3D design previews", "Indicative material estimates"], related: ["dochraft"],
  }),
  entry({
    slug: "doch-diop", name: "DocH DiOp", category: "Engineering and Productivity", status: "planned",
    summary: "A desktop disk and project-storage management utility under development.",
    description: "DocH DiOp explores safe scanning and identification of recoverable development files and storage use. Portable operation and device recovery verification are not complete. Real cleanup and destructive file management are not advertised as ready.",
    audience: "Developers and desktop power users", platforms: ["Windows (development)"],
    features: ["Storage and project scanning", "Review-first cleanup concepts", "Portable desktop workflow in development"],
  }),
  entry({
    slug: "apologia-graph", name: "Apologia Graph", category: "Sister Projects", status: "beta",
    summary: "Explore connected theological questions, arguments and references in a visual research workspace.",
    description: "The graph is a separate Apologia Sancta research companion with 2D and 3D relationship views, linked claims and source references. Curated records and compatibility modes are not proof of completed theological review or live advanced research services.",
    audience: "Learners and researchers", platforms: ["Web"],
    features: ["Connected argument and source map", "2D and 3D visualization", "Explicit editorial review status"], related: ["apologia-sancta"],
    launch: { url: "https://mediumvioletred-kingfisher-797460.hostingersite.com/", checkedAt: "2026-12-26", scope: "Public entry page responds; interactive graph checked previously. Current advanced services are not accepted." },
  }),
  entry({
    slug: "flowstate", name: "FLOWSTATE: Control Room", category: "Games and Learning", status: "beta",
    summary: "An engineering-inspired simulation game featuring process controls, alarms and plant operation puzzles.",
    description: "A restricted browser game prototype lets players interact with a simplified tank farm and process controls. Its gameplay is for learning and entertainment; it is not plant-operating guidance or a certified process simulator.",
    audience: "Puzzle players and engineering learners", platforms: ["Web (restricted preview)"],
    features: ["Deterministic tank farm simulation", "Process controls, alarms and fault scenarios", "Puzzle scoring and daily challenges"], related: ["engineering-workbench"],
  }),
  entry({
    slug: "rainrun-kalahari", name: "Rainrun Kalahari", category: "Games and Learning", status: "beta",
    summary: "A swipe-based garden puzzle where a sliding raindrop brings flowers to life.",
    description: "A restricted playable browser prototype for touch-friendly logic puzzles. Players guide a raindrop around obstacles to water the garden. Public distribution has not been approved.",
    audience: "Casual puzzle players", platforms: ["Web (restricted preview)"], features: ["Swipe-based movement", "Garden and obstacle puzzles", "Mobile-friendly logic gameplay"],
  }),
  entry({
    slug: "rule-vault", name: "The Rule Vault", category: "Games and Learning", status: "beta",
    summary: "A logic puzzle game about testing hypotheses to unlock a secret rule.",
    description: "A restricted browser prototype with ten solo puzzles and a mode for designing a challenge. Players reason from clues and test patterns before choosing the rule. Public release is not approved.",
    audience: "Logic puzzle players", platforms: ["Web (restricted preview)"], features: ["Ten solo logic puzzles", "Hypothesis testing and clues", "Set a Trap challenge mode"], related: ["rainrun-kalahari"],
  }),
];
