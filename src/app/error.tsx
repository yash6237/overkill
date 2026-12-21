"use client";

import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <>
      <SiteHeader>
        <Link href="/methodology" className="link">
          How it works
        </Link>
      </SiteHeader>
      <main id="main" className="px-5 py-16 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-6xl">
          <h1 className="wide text-4xl sm:text-6xl">We could not load this page</h1>
          <p className="mt-4 max-w-xl text-lg">
            The problem is on our side. Nothing you saved is lost. Try again in a moment.
          </p>
          <button type="button" onClick={retry} className="button button-solid mt-8">
            Try again
          </button>
        </div>
      </main>
    </>
  );
}
