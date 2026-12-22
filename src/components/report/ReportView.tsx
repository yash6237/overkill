import Link from "next/link";
import type { Report } from "@/lib/engine/types";
import { formatPercent, formatUsd } from "@/lib/format";
import { Backdrop } from "@/components/Backdrop";
import { BillBlock } from "./BillBlock";
import { LeadForm } from "./LeadForm";
import { LineCard } from "./LineCard";
import { ShareBar } from "./ShareBar";
import { Waterfall } from "./Waterfall";

interface Props {
  report: Report;
  /** Missing when the report could not be saved. Then there is nothing to share or email. */
  saved?: { id: string; url: string; meetingUrl?: string };
}

export function ReportView({ report, saved }: Props) {
  const isEfficient = report.verdict === "efficient";
  // An unsaved report is shown inside the home page, which already has its h1.
  const Title = saved ? "h1" : "h2";
  const savedShare = report.monthlySavings / report.currentMonthly;

  return (
    <>
      <section className="stage px-5 pt-10 pb-12 sm:px-8 sm:pt-16 sm:pb-20">
        <Backdrop />
        <div className="mx-auto grid max-w-6xl items-center gap-x-12 lg:grid-cols-[1fr_17rem]">
          <div>
            {isEfficient ? (
              <>
                <Title className="wide text-5xl leading-[0.95] sm:text-8xl">Not overkill</Title>
                <p className="mt-5 max-w-2xl text-lg text-white/80 sm:text-xl">
                  This setup costs {formatUsd(report.currentMonthly)} a month and is already
                  efficient.{" "}
                  {report.monthlySavings >= 1
                    ? `We found ${formatUsd(report.monthlySavings)} a month to save, which is probably not worth your time.`
                    : "We found nothing worth changing."}
                </p>
              </>
            ) : (
              <Title>
                <span className="eyebrow flex items-center gap-2 text-accent-bright">
                  <span className="size-1.5 rounded-full bg-accent-bright glow shadow-[0_0_12px_#34d399]" />
                  Possible savings
                </span>
                <span className="wide money mt-3 block pb-2 text-6xl leading-[0.95] sm:text-8xl lg:text-9xl">
                  {formatUsd(report.annualSavings)}
                </span>
                <span className="wide block text-2xl text-white/90 sm:text-4xl">a year</span>
              </Title>
            )}
            {!isEfficient && (
              <dl className="glass mt-9 flex flex-wrap gap-x-10 gap-y-4 rounded-2xl px-5 py-4 sm:gap-x-14 sm:px-7">
                <Headline
                  label="Spend today"
                  value={`${formatUsd(report.currentMonthly)} a month`}
                />
                <Headline
                  label="Optimised"
                  value={`${formatUsd(report.optimisedMonthly)} a month`}
                />
                <Headline
                  label="Saved"
                  value={`${formatUsd(report.monthlySavings)} a month (${formatPercent(savedShare)})`}
                />
              </dl>
            )}
            {saved && (
              <div className="mt-8">
                <ShareBar url={saved.url} message={shareMessage(report)} />
              </div>
            )}
          </div>
          {!isEfficient && (
            <div className="hidden justify-center lg:flex">
              <BillBlock report={report} />
            </div>
          )}
        </div>
      </section>

      <div className="px-5 sm:px-8">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-14 py-12 sm:gap-20 sm:py-16">
          {report.monthlySavings >= 1 && (
            <section>
              <h2 className="wide text-2xl sm:text-3xl">Where the savings come from</h2>
              <p className="mt-2 max-w-2xl text-muted">
                Per month, applied top to bottom. Each step is worked out on what the one before it
                left, so nothing is counted twice.
              </p>
              <div className="card mt-6 p-5 sm:p-8">
                <Waterfall report={report} />
              </div>
            </section>
          )}

          {report.verdict === "high" && <MeterlineOffer report={report} saved={saved} />}

          <section>
            <h2 className="wide text-2xl sm:text-3xl">
              {report.lines.length === 1 ? "The workload" : "Workload by workload"}
            </h2>
            <div className="mt-6 grid gap-4">
              {report.lines.map((line, index) => (
                <LineCard key={line.line.id} result={line} index={index} reportId={saved?.id} />
              ))}
            </div>
          </section>

          {saved && (
            <section>
              <h2 className="wide text-2xl sm:text-3xl">
                {isEfficient ? "Stay efficient" : "Keep this report"}
              </h2>
              <p className="mt-2 mb-5 max-w-2xl text-muted">
                {isEfficient
                  ? "Prices change often. We will email you when a change makes a real difference to this setup."
                  : "We will email you the link. Your address never appears on this page."}
              </p>
              <LeadForm reportId={saved.id} kind={isEfficient ? "price_alert" : "report"} />
            </section>
          )}

          <section className="max-w-2xl">
            <h2 className="text-xl font-bold">How far to trust this</h2>
            <p className="mt-2">
              Costs come from official price pages, checked on {report.pricesCheckedOn}. Quality
              tiers come from public benchmarks, which cannot know your prompts. Test any switch on
              your own data first.{" "}
              <Link href="/methodology" className="link">
                See every price, score and assumption
              </Link>
              .
            </p>
          </section>
        </div>
      </div>
    </>
  );
}

function Headline({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-sm font-semibold text-haze">{label}</dt>
      <dd className="mt-0.5 text-xl font-bold tabular-nums sm:text-2xl">{value}</dd>
    </div>
  );
}

function MeterlineOffer({ report, saved }: Props) {
  return (
    <section className="stage rounded-2xl p-6 sm:p-10">
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-14">
        <div>
          <h2 className="wide text-2xl sm:text-4xl">
            Meterline can take off another{" "}
            <span className="money">{formatUsd(report.meterlineMonthly)} a month</span>
          </h2>
          <p className="mt-4 text-lg text-white/80">
            Meterline sells committed API capacity at 20% off list price, and its gateway does the
            routing for you. That is on top of the {formatUsd(report.monthlySavings)} above, and not
            included in it.
          </p>
        </div>
        {saved && (
          <div className="rounded-xl bg-white p-5 text-ink sm:p-6">
            {saved.meetingUrl ? (
              <>
                <p className="mb-4 text-lg font-bold">Go through this report with us.</p>
                <a href={saved.meetingUrl} className="button button-solid">
                  Book a call
                </a>
              </>
            ) : (
              <LeadForm reportId={saved.id} kind="call" askDetails />
            )}
          </div>
        )}
      </div>
    </section>
  );
}

function shareMessage(report: Report): string {
  return report.verdict === "efficient"
    ? "I checked our LLM bill for waste. Turns out it's not overkill."
    : `Our LLM bill could be ${formatPercent(report.monthlySavings / report.currentMonthly)} smaller. That's ${formatUsd(report.annualSavings)} a year.`;
}
