import type { Metadata } from "next";
import { EmbedCalculator } from "@/components/embed/EmbedCalculator";
import { siteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Calculator",
  robots: { index: false },
};

/** Shown inside other people's pages by public/embed.js. */
export default function EmbedPage() {
  return (
    <main id="main" className="p-1">
      <EmbedCalculator siteUrl={siteUrl()} />
    </main>
  );
}
