import Link from "next/link";
import { SITE_NAME } from "@/lib/site";

/** Three bars, each shorter than the last: a bill getting smaller. */
function Mark() {
  return (
    <svg viewBox="0 0 28 28" className="size-7" aria-hidden="true" focusable="false">
      <rect width="28" height="28" rx="8" fill="#0c1322" stroke="rgb(255 255 255 / 0.14)" />
      <rect x="6" y="7" width="16" height="3.5" rx="1.75" fill="#a5b0c4" />
      <rect x="6" y="12.25" width="11" height="3.5" rx="1.75" fill="#34d399" />
      <rect x="6" y="17.5" width="6" height="3.5" rx="1.75" fill="#10b981" />
    </svg>
  );
}

export function SiteHeader({ children }: { children: React.ReactNode }) {
  return (
    <header className="border-b border-white/10 bg-night px-5 text-white sm:px-8">
      <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-4">
        <Link href="/" className="wide flex items-center gap-2.5 text-xl">
          <Mark />
          {SITE_NAME}
        </Link>
        <nav className="flex items-center gap-5 text-sm font-semibold text-white/85">
          {children}
        </nav>
      </div>
    </header>
  );
}
