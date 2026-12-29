/** Manual evaluation artifact. Deliberately separate from installer eligibility and automatic updates. */
export const accountsReview = {
  version: "0.5.2",
  releaseUrl: "https://github.com/DocHarry22/docheng-accounts-releases/releases/tag/v0.5.2-review.1",
  downloadUrl: "https://github.com/DocHarry22/docheng-accounts-releases/releases/download/v0.5.2-review.1/DoCHEngAccounts-0.5.2-portable-review-20261229.zip",
  sha256: "af35ac24ad39f5c8bd3b3988d319dbcae43e6c85aeef6bc9fe172d41beb563d1",
  bytes: 24841130,
} as const;

export function AccountsReviewDownload() {
  return <section aria-label="Accounts manual evaluation preview" className="min-w-0 space-y-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-2)] p-4 text-sm leading-relaxed">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span className="font-semibold">Latest manual preview · v{accountsReview.version}</span>
      <span className="rounded-md border border-amber-500/45 bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-900">Evaluation only</span>
    </div>
    <p className="text-[var(--text-subtle)]">Windows 64-bit portable ZIP · 23.7 MB. Not an installer or automatic update. The application is unsigned and native upgrade, migration and rollback are not verified.</p>
    <p className="font-medium">Use only a disposable Windows environment and synthetic books. Keep v0.3.0 for the existing update channel and retain an old-schema backup; do not open migrated books with v0.3.0.</p>
    <a className="action-button inline-flex min-h-11 w-fit max-w-full items-center px-3 py-2 text-sm" href={accountsReview.releaseUrl} target="_blank" rel="noopener noreferrer">Review release &amp; download ZIP ↗</a>
    <details className="border-t border-[var(--border-subtle)] pt-2"><summary className="cursor-pointer font-semibold">Preview file checksum</summary>
      <div className="mt-2 space-y-2"><a className="text-link" href={accountsReview.downloadUrl} target="_blank" rel="noopener noreferrer">Manual ZIP download</a><p className="break-all font-mono text-xs">SHA-256: {accountsReview.sha256}</p></div>
    </details>
  </section>;
}
