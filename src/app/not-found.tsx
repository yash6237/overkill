import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";

export default function NotFound() {
  return (
    <>
      <SiteHeader>
        <Link href="/methodology" className="link">
          How it works
        </Link>
      </SiteHeader>
      <main id="main" className="px-5 py-16 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-6xl">
          <h1 className="wide text-4xl sm:text-6xl">Nothing at this link</h1>
          <p className="mt-4 max-w-xl text-lg">
            If someone sent you a report, check that the whole link was copied.
          </p>
          <Link href="/" className="button button-solid mt-8">
            Check your own bill
          </Link>
        </div>
      </main>
    </>
  );
}
