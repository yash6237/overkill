const whole = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const cents = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

/** Shows cents only when they matter. */
export function formatUsd(value: number): string {
  const rounded = Math.abs(value) < 0.005 ? 0 : value;
  return Math.abs(rounded) < 100 && rounded !== 0 ? cents.format(rounded) : whole.format(rounded);
}

/** Per-token prices, e.g. $0.075, $2.50 or $10. */
export function formatRate(value: number): string {
  return `$${value.toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(value) ? 0 : 2, maximumFractionDigits: 4 })}`;
}

export function formatCount(value: number): string {
  return compact.format(value);
}

export function formatPercent(share: number): string {
  return `${Math.round(share * 100)}%`;
}
