import Link from "next/link";
import { SITE_NAME } from "@/lib/site";

export function SiteHeader({ children }: { children: React.ReactNode }) {
  return (
    <header className="bg-tape px-5 sm:px-8">
      <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-4">
        <Link href="/" className="wide text-xl">
          {SITE_NAME}
        </Link>
        <nav className="flex items-center gap-5 text-sm font-semibold">{children}</nav>
      </div>
    </header>
  );
}
