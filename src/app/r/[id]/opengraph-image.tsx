import { formatUsd } from "@/lib/format";
import { getReport } from "@/lib/server/reports";
import { SOCIAL_IMAGE_SIZE, socialImage } from "@/lib/server/social-image";

export const size = SOCIAL_IMAGE_SIZE;
export const contentType = "image/png";
export const alt = "Overkill report showing possible savings on an LLM bill";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const stored = await getReport((await params).id);
  if (!stored) {
    return socialImage({
      kicker: "LLM cost check",
      headline: "Is your model overkill?",
      footer: "Free, no login",
    });
  }

  const { report } = stored;
  if (report.verdict === "efficient") {
    return socialImage({
      kicker: `An LLM bill of ${formatUsd(report.currentMonthly)} a month`,
      headline: "Not overkill",
      footer: "Check your own bill",
    });
  }
  return socialImage({
    kicker: "This LLM bill could be smaller by",
    headline: `${formatUsd(report.annualSavings)}/yr`,
    bars: {
      before: `${formatUsd(report.currentMonthly)}/mo`,
      after: `${formatUsd(report.optimisedMonthly)}/mo`,
      remainingShare: report.optimisedMonthly / report.currentMonthly,
    },
    footer: "Check your own bill",
  });
}
