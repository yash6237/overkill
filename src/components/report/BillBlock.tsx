import type { Report } from "@/lib/engine/types";

/**
 * Today's bill as an isometric block. The part the levers remove lifts off the top, in the hazard
 * stripes used for removed spend everywhere else. Decorative: the same numbers are in text beside it.
 * Plain SVG and CSS, so it costs no JavaScript and draws on the server.
 */

const COS = Math.cos(Math.PI / 6);
const SIN = 0.5;
const SIDE = 118;
const MAX_HEIGHT = 200;
const ORIGIN = { x: 150, y: 245 };

type Point = [number, number, number];

function project([x, y, z]: Point): string {
  return `${(ORIGIN.x + (x - y) * COS).toFixed(1)},${(ORIGIN.y + (x + y) * SIN - z).toFixed(1)}`;
}

const polygon = (points: Point[]) => points.map(project).join(" ");

/** The three visible faces of a square block from height `bottom` to `top`. */
function faces(bottom: number, top: number) {
  const s = SIDE;
  return {
    top: polygon([
      [0, 0, top],
      [s, 0, top],
      [s, s, top],
      [0, s, top],
    ]),
    left: polygon([
      [0, s, bottom],
      [s, s, bottom],
      [s, s, top],
      [0, s, top],
    ]),
    right: polygon([
      [s, 0, bottom],
      [s, s, bottom],
      [s, s, top],
      [s, 0, top],
    ]),
  };
}

export function BillBlock({ report }: { report: Report }) {
  const share = report.currentMonthly > 0 ? report.optimisedMonthly / report.currentMonthly : 1;
  const kept = Math.max(MAX_HEIGHT * share, 8);
  const base = faces(0, kept);
  const slab = faces(kept, MAX_HEIGHT);

  return (
    <svg
      viewBox="0 0 300 380"
      className="bill-block h-auto w-full max-w-[20rem]"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <pattern
          id="bill-stripes"
          width="14"
          height="14"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="14" height="14" fill="var(--color-tape)" />
          <rect width="6" height="14" fill="var(--color-ink)" />
        </pattern>
        <radialGradient id="bill-shadow">
          <stop offset="0" stopColor="#14171f" stopOpacity="0.35" />
          <stop offset="1" stopColor="#14171f" stopOpacity="0" />
        </radialGradient>
      </defs>

      <ellipse cx="150" cy="366" rx="130" ry="12" fill="url(#bill-shadow)" />

      {/* What stays: the optimised bill. */}
      <g stroke="var(--color-ink)" strokeWidth="2" strokeLinejoin="round">
        <polygon points={base.left} fill="#14171f" />
        <polygon points={base.right} fill="#2b3140" />
        <polygon points={base.top} fill="#3a4152" />
      </g>

      {/* What the levers remove, lifting away. */}
      <g className="bill-slab" stroke="var(--color-ink)" strokeWidth="2" strokeLinejoin="round">
        <polygon points={slab.left} fill="url(#bill-stripes)" />
        <polygon points={slab.right} fill="url(#bill-stripes)" opacity="0.85" />
        <polygon points={slab.top} fill="#fff6cc" />
      </g>
    </svg>
  );
}
