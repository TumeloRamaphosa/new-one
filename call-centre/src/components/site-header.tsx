import Link from "next/link";
import { SampleBadge } from "./sample-badge";

export function SiteHeader({
  showSample,
  strap,
  right,
}: {
  showSample?: boolean;
  strap: string;
  right?: React.ReactNode;
}) {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-ground/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <Link href="/" className="font-headline text-xl uppercase text-accent sm:text-2xl">
            Studex
          </Link>
          <p className="font-label text-[10px] uppercase tracking-[0.14em] text-muted">
            {strap}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {showSample ? <SampleBadge /> : null}
          {right}
        </div>
      </div>
    </header>
  );
}