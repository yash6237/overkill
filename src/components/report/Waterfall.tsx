import { LEVERS, type Lever, type Report } from "@/lib/engine/types";
import { formatUsd } from "@/lib/format";

const LEVER_NAMES: Record<Lever, string> = {
  downgrade: "Cheaper models",
  batch: "Batch and off-peak",
  caching: "Prompt caching",
  routing: "Routing easy requests",
};

/** Below a cent there is nothing to draw or read. */
const VISIBLE = 0.005;

/** From today's bill to the optimised one. Striped bars are the spend each lever removes. */
export function Waterfall({ report }: { report: Report }) {
  const used = LEVERS.filter((lever) => report.leverSavings[lever] >= VISIBLE);
  const unused = LEVERS.filter((lever) => report.leverSavings[lever] < VISIBLE);
  const percent = (value: number) => `${(value / report.currentMonthly) * 100}%`;

  const steps = used.map((lever, index) => {
    const removedSoFar = used
      .slice(0, index + 1)
      .reduce((total, name) => total + report.leverSavings[name], 0);
    return {
      lever,
      saving: report.leverSavings[lever],
      remaining: Math.max(report.currentMonthly - removedSoFar, 0),
    };
  });

  return (
    <div>
      <ol className="grid gap-y-4 sm:gap-y-3">
        <Row label="Today" value={formatUsd(report.currentMonthly)} strong>
          <span className="absolute inset-y-0 left-0 w-full rounded-r-sm bg-ink" />
        </Row>
        {steps.map(({ lever, saving, remaining }) => (
          <Row key={lever} label={LEVER_NAMES[lever]} value={`−${formatUsd(saving)}`}>
            <span
              className="stripes absolute inset-y-0 min-w-1 rounded-sm"
              style={{ left: percent(remaining), width: percent(saving) }}
            />
          </Row>
        ))}
        <Row label="Optimised" value={formatUsd(report.optimisedMonthly)} strong>
          <span
            className="absolute inset-y-0 left-0 min-w-1 rounded-r-sm bg-ink"
            style={{ width: percent(report.optimisedMonthly) }}
          />
        </Row>
      </ol>
      {unused.length > 0 && (
        <p className="mt-5 text-sm text-muted">
          Nothing to gain here from:{" "}
          {unused.map((lever) => LEVER_NAMES[lever].toLowerCase()).join(", ")}. Each workload below
          says why.
        </p>
      )}
    </div>
  );
}

interface RowProps {
  label: string;
  value: string;
  strong?: boolean;
  children: React.ReactNode;
}

function Row({ label, value, strong, children }: RowProps) {
  return (
    <li
      className={`grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 sm:grid-cols-[12rem_1fr_6.5rem] ${strong ? "font-bold" : ""}`}
    >
      <span>{label}</span>
      <span className="text-right tabular-nums sm:order-last">{value}</span>
      <span aria-hidden className="relative col-span-2 h-6 bg-page sm:col-span-1">
        {children}
      </span>
    </li>
  );
}
