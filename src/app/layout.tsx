import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import Link from "next/link";
import { SITE_NAME, siteUrl } from "@/lib/site";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--font-archivo" });

const title = "Overkill: find the LLM calls you are overpaying for";
const description =
  "Describe how you use LLM APIs. Get a free breakdown of what to switch, cache or batch, and what each change saves.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: title, template: `%s | ${SITE_NAME}` },
  description,
  openGraph: { title, description, siteName: SITE_NAME, type: "website", url: "/" },
  twitter: { card: "summary_large_image", title, description },
};

export const viewport: Viewport = { themeColor: "#060a13" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-scroll-behavior="smooth" className={`${archivo.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="sr-only z-10 bg-ink px-4 py-3 text-white focus:not-sr-only focus:absolute"
        >
          Skip to content
        </a>
        {children}
        <footer className="mt-auto border-t border-line px-5 py-8 text-sm text-muted sm:px-8">
          <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-x-10 gap-y-3">
            <p className="max-w-xl">
              Built as a hiring assignment. Meterline is a fictional company. Prices and benchmark
              scores are real and link to their sources.
            </p>
            <Link href="/methodology" className="link text-ink">
              Methodology and sources
            </Link>
          </div>
        </footer>
      </body>
    </html>
  );
}
