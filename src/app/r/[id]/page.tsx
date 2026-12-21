import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ReportView } from "@/components/report/ReportView";
import { SiteHeader } from "@/components/SiteHeader";
import { formatUsd } from "@/lib/format";
import { env } from "@/lib/server/env";
import { getReport } from "@/lib/server/reports";
import { siteUrl } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/r/[id]">): Promise<Metadata> {
  const { id } = await params;
  const stored = await getReport(id);
  if (!stored) return { title: "Report not found", robots: { index: false } };

  const { report } = stored;
  const title =
    report.verdict === "efficient"
      ? "This LLM bill is not overkill"
      : `This LLM bill could be ${formatUsd(report.annualSavings)} a year smaller`;
  const description = `${formatUsd(report.currentMonthly)} a month today, ${formatUsd(report.optimisedMonthly)} optimised. See how, then check your own.`;
  return {
    title,
    description,
    // Reports are for people who were given the link, not for search results.
    robots: { index: false },
    openGraph: { title, description, url: `/r/${id}`, type: "article" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function ReportPage({ params }: PageProps<"/r/[id]">) {
  const { id } = await params;
  const stored = await getReport(id);
  if (!stored) notFound();

  return (
    <>
      <SiteHeader>
        <Link href="/" className="button button-solid min-h-10 px-4">
          Check your own bill
        </Link>
      </SiteHeader>
      <main id="main">
        <ReportView
          report={stored.report}
          saved={{ id, url: `${siteUrl()}/r/${id}`, meetingUrl: env.bookingUrl }}
        />
      </main>
    </>
  );
}
