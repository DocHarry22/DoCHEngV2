import Link from "next/link";

import { cn } from "@/lib/cn";

type BrandLockupProps = {
  className?: string;
  linked?: boolean;
};

export function BrandLockup({ className, linked = true }: BrandLockupProps) {
  const content = (
    <span className={cn("docheng-brand", className)}>
      <span className="sr-only">DoCHEng — Driven by Curiosity</span>
    </span>
  );

  if (!linked) return content;

  return (
    <Link href="/" aria-label="DoCHEng home" className="inline-flex items-center">
      {content}
    </Link>
  );
}
