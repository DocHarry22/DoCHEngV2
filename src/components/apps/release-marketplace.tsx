"use client";

import { useState } from "react";
import Link from "next/link";
import { ProductIcon } from "@/components/apps/product-icon";
import type { CatalogueProduct, publicReleaseDownloads as downloadsType } from "@/lib/catalogue";
import styles from "./release-marketplace.module.css";
import { AccountsReviewDownload } from "./accounts-review-download";

type Download = ReturnType<typeof downloadsType>[number];
type Listing = Pick<CatalogueProduct, "slug" | "name" | "summary" | "category" | "icon" | "logoUrl" | "launch" | "releaseFeed" | "support"> & { readiness: string; downloads: Download[]; enrolled: boolean };
type Filter = "All" | "Windows" | "Android" | "Web" | "Development";

function Icon({ name, className }: { name: string; className?: string }) {
  const paths: Record<string, React.ReactNode> = {
    Windows: <><path d="M3 5l8-1v7H3zM13 4l8-1v8h-8zM3 13h8v7l-8-1zM13 13h8v8l-8-1z" fill="currentColor" stroke="none" /></>,
    Android: <><path d="M4 16a8 8 0 0 1 16 0v4H4zM8 8 6 5m10 3 2-3M4 13h16" /><circle cx="8" cy="15" r=".8" fill="currentColor"/><circle cx="16" cy="15" r=".8" fill="currentColor"/></>,
    Web: <><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c-5 5-5 13 0 18 5-5 5-13 0-18Z"/></>,
    search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></>,
    download: <><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></>,
    external: <><path d="M14 3h7v7m0-7-10 10M11 4H4v16h16v-7"/></>,
    arrow: <path d="M4 12h15m-6-6 6 6-6 6"/>,
    shield: <><path d="m12 3 8 3v6c0 5-4 8-8 10-4-2-8-5-8-10V6l8-3Z"/><path d="m8 12 3 3 5-6"/></>,
    All: <><rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/></>,
    Development: <><path d="m8 6-6 6 6 6m8-12 6 6-6 6M14 3l-4 18"/></>,
    copy: <><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/></>,
    chevron: <path d="m6 9 6 6 6-6"/>,
  };
  return <svg className={className} width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function FeedStatus({ feed, enrolled }: { feed?: Listing["releaseFeed"]; enrolled: boolean }) {
  if (!enrolled) return null;
  const checked = feed?.state === "checked";
  return <span className={styles.feedStatus}><span className={checked ? styles.greenDot : styles.amberDot}/>{checked ? <>Publisher checked <time dateTime={feed.checkedAt}>{feed.checkedAt.slice(0,16).replace("T", " ")} UTC</time></> : feed?.state === "withdrawn" ? "Publisher has no eligible release" : "Publisher check pending · last verified file only"}</span>;
}

export function ReleaseTile({ download, feed, enrolled = false }: { download: Download; feed?: Listing["releaseFeed"]; enrolled?: boolean }) {
  const { release: r, external, href } = download;
  const [copy, setCopy] = useState("");
  async function copyChecksum() {
    try { await navigator.clipboard.writeText(r.sha256); setCopy("Checksum copied."); }
    catch { setCopy("Clipboard unavailable. Select and copy the checksum below."); }
  }
  return <div className={styles.releaseTile}>
    <div className={styles.releaseMeta}><span className={styles.platformChip}><Icon name={r.platform}/>{r.platform}</span><span className={styles.channel}>{r.channel}</span><span className={styles.version}>v{r.version}</span></div>
    <div className={styles.fileMeta}><span>{r.fileName.endsWith(".apk") ? "APK" : r.fileName.endsWith(".msi") ? "MSI" : "EXE"} installer · {(r.bytes / 1024 / 1024).toFixed(1)} MB</span><span>{r.releasedAt}</span></div>
    <a className={styles.primary} href={href} target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined} aria-label={"Download for " + r.platform}><Icon name="download"/> Download for {r.platform}<Icon name="arrow" className={styles.trailing}/></a>
    <FeedStatus feed={feed} enrolled={enrolled}/>
    <details className={styles.releaseDetails}>
      <summary><Icon name="shield"/> Release details &amp; checksum <Icon name="chevron" className={styles.chevron}/></summary>
      <div className={styles.detailsBody}>
        <p className={styles.fileName}>{r.fileName}</p><p>{r.notes}</p><p><strong>Requirements:</strong> {r.requirements}</p>
        <div className={styles.checksumBox}><div><small>SHA-256</small><button type="button" onClick={copyChecksum} aria-label={"Copy SHA-256 for " + r.platform}><Icon name="copy"/> Copy</button></div><code>{r.sha256}</code><p role="status" aria-live="polite">{copy}</p></div>
        {r.publisherUrl && <a className={styles.textAction} href={r.publisherUrl} target="_blank" rel="noopener noreferrer">Publisher release notes <Icon name="external"/></a>}
      </div>
    </details>
  </div>;
}

function ListingCard({ product, filter }: { product: Listing; filter: Filter }) {
  const releases = product.downloads.filter(d => filter === "All" || d.release.platform === filter);
  const install = releases.length > 0;
  const web = product.launch && (filter === "All" || filter === "Web");
  return <article id={product.slug} className={`${styles.card} ${install ? styles.installCard : ""}`}>
    <div className={styles.cardHeading}>
      <ProductIcon slug={product.icon} imageUrl={product.logoUrl} className={styles.appIcon}/>
      <div className={styles.cardTitle}><p>{product.category}</p><h3><Link href={"/products/"+product.slug}>{product.name}</Link></h3></div>
      <span className={`${styles.readyBadge} ${install ? styles.installBadge : ""}`}>{install ? "Installer preview" : product.readiness}</span>
    </div>
    <p className={styles.summary}>{product.summary}</p>
    {install && <div className={styles.releaseStack}>{releases.map(d => <ReleaseTile key={d.release.id} download={d} feed={product.releaseFeed} enrolled={product.enrolled}/>)}</div>}
    {product.slug === "docheng-accounts" && (filter === "All" || filter === "Windows") && <AccountsReviewDownload/>}
    {web && <a href={product.launch!.url} className={styles.secondary} target="_blank" rel="noopener noreferrer"><Icon name="Web"/> {product.launch!.scope === "login-page" ? "Open sign-in" : "Open web app"}<Icon name="external" className={styles.trailing}/></a>}
    {!install && !web && <><FeedStatus feed={product.releaseFeed} enrolled={product.enrolled}/><span className={styles.unavailable}>No public installer</span><Link className={styles.secondary} href={product.support}>Enquire about access <Icon name="arrow" className={styles.trailing}/></Link></>}
    <Link className={styles.textAction} href={"/products/"+product.slug}>Product details <Icon name="arrow"/></Link>
  </article>;
}

const filters: Filter[] = ["All", "Windows", "Android", "Web", "Development"];
export function ReleaseMarketplace({ listings }: { listings: Listing[] }) {
  const [filter, setFilter] = useState<Filter>("All");
  const [query, setQuery] = useState("");
  const native = listings.filter(p=>p.downloads.length>0);
  const web = listings.filter(p=>p.launch);
  const development = listings.filter(p=>!p.launch&&!p.downloads.length);
  const count = (f: Filter) => f === "All" ? listings.length : f === "Web" ? web.length : f === "Development" ? development.length : listings.filter(p=>p.downloads.some(d=>d.release.platform===f)).length;
  const matchesQuery = (p: Listing) => [p.name,p.slug,p.summary,p.category,...p.downloads.map(d=>d.release.platform)].join(" ").toLowerCase().includes(query.trim().toLowerCase());
  const groups = filter === "All" ? [
    {title:"Available installers",description:"Windows and Android previews, ready for evaluation.",items:native},
    {title:"Launch in your browser",description:"Open a verified entry page; no native installation required.",items:web.filter(p=>!p.downloads.length)},
    {title:"In the laboratory",description:"In development and restricted previews. Request access; no public installer is listed.",items:development},
  ] : [{ title:filter === "Web" ? "Web applications" : filter === "Development" ? "Development and restricted previews" : filter+" installers", description:filter === "Web" ? "Verified public entry pages." : filter === "Development" ? "Follow the products still taking shape." : "Eligible public releases for this platform.",items:filter === "Web" ? web : filter === "Development" ? development : native.filter(p=>p.downloads.some(d=>d.release.platform===filter)) }];
  const visible = groups.map(g=>({...g,items:g.items.filter(matchesQuery)})).filter(g=>g.items.length);
  const results = visible.reduce((n,g)=>n+g.items.length,0);
  return <div className={styles.market}>
    <header className={styles.hero}>
      <div className={styles.orbit} aria-hidden="true"><span/><span/><span/><Icon name="download"/></div>
      <div className={styles.heroContent}><p className={styles.heroLabel}><span/> DOCHENG SOFTWARE MARKETPLACE</p><h1>Built to explore.<br/><em>Ready to discover.</em></h1><p>Explore our public installers, web apps and next-generation projects.</p><div className={styles.heroStats}><span><strong>{native.length.toString().padStart(2,"0")}</strong> Installer products</span><span><strong>{web.length.toString().padStart(2,"0")}</strong> Web apps</span><span><strong>{listings.length.toString().padStart(2,"0")}</strong> Portfolio</span></div></div>
    </header>
    <div className={styles.toolbar}><div className={styles.toolbarText}><h2>Explore software</h2><span aria-live="polite">{results} {results === 1 ? "product" : "products"}</span></div><label className={styles.search}><Icon name="search"/><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search applications…" aria-label="Search applications"/>{query && <button type="button" onClick={()=>setQuery("")} aria-label="Clear search">×</button>}</label><div className={styles.filters} aria-label="Filter applications">{filters.map(f=><button type="button" key={f} onClick={()=>setFilter(f)} aria-pressed={filter===f}><Icon name={f}/><span>{f}</span><small>{count(f)}</small></button>)}</div></div>
    {visible.map((group,index)=><section className={styles.group} key={group.title} aria-labelledby={"market-group-"+index}><div className={styles.groupHeader}><div><p className={styles.kicker}>{index === 0 && filter === "All" ? "01 / INSTALL" : filter === "All" ? `0${index+1} / EXPLORE` : "FILTERED VIEW"}</p><h2 id={"market-group-"+index}>{group.title}</h2><p>{group.description}</p></div><span>{group.items.length} {group.items.length===1?"app":"apps"}</span></div><div className={`${styles.grid} ${group.items.some(p=>p.downloads.length&&(filter!=="Web")) ? styles.installerGrid : ""}`}>{group.items.map(p=><ListingCard key={p.slug} product={p} filter={filter}/>)}</div></section>)}
    {!results && <div className={styles.empty}><Icon name="search"/><h2>No matching applications</h2><p>Try another name or choose a different platform.</p><button type="button" className={styles.secondary} onClick={()=>{setFilter("All");setQuery("");}}>Reset filters</button></div>}
    <aside className={styles.trust}><div className={styles.trustIcon}><Icon name="shield"/></div><div><h2>Transparency comes standard.</h2><p>Public release feeds are checked on visits, at most hourly when healthy. File integrity and applicable platform identity checks are required before new installers appear; native installation and production readiness are separate.</p><details className={styles.releaseDetails}><summary>How to verify an installer <Icon name="chevron" className={styles.chevron}/></summary><div className={styles.detailsBody}><p>On Windows, compare the downloaded file to its published SHA-256 with PowerShell:</p><pre>Get-FileHash -Algorithm SHA256 -LiteralPath .\installer.msi</pre><p>A checksum confirms matching bytes, not publisher signing or software safety. Stable means approved release; beta means test release; preview means early evaluation. Private or incompatible builds are never automatically promoted.</p><Link className={styles.textAction} href="/support#contact-form">Installation troubleshooting <Icon name="arrow"/></Link></div></details></div></aside>
  </div>;
}
