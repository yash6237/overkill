import type { Report } from "@/lib/engine/types";

/**
 * Today's bill as an isometric block. The part the levers remove lifts off the top, glowing, in the
 * stripes used for removed spend everywhere else, and leaves a dashed outline where it was.
 * Decorative: the same numbers are in text beside it.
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
      className="bill-block h-auto w-full max-w-[20rem] overflow-visible"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <pattern
          id="bill-stripes"
          width="12"
          height="12"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="12" height="12" fill="#064e3b" />
          <rect width="5" height="12" fill="#34d399" />
        </pattern>
        <radialGradient id="bill-floor">
          <stop offset="0" stopColor="#10b981" stopOpacity="0.45" />
          <stop offset="1" stopColor="#10b981" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="bill-left" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1f2a3d" />
          <stop offset="1" stopColor="#0c1322" />
        </linearGradient>
        <linearGradient id="bill-right" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2c3a52" />
          <stop offset="1" stopColor="#141d2e" />
        </linearGradient>
        <filter id="bill-glow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="7" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <ellipse cx="150" cy="366" rx="140" ry="16" fill="url(#bill-floor)" />

      {/* Where the removed spend used to sit. */}
      <g
        className="bill-ghost"
        fill="none"
        stroke="#34d399"
        strokeOpacity="0.45"
        strokeWidth="1.5"
        strokeDasharray="4 5"
      >
        <polygon points={slab.left} />
        <polygon points={slab.right} />
      </g>

      {/* What stays: the optimised bill. */}
      <g stroke="rgb(255 255 255 / 0.22)" strokeWidth="1.5" strokeLinejoin="round">
        <polygon points={base.left} fill="url(#bill-left)" />
        <polygon points={base.right} fill="url(#bill-right)" />
        <polygon points={base.top} fill="#3b4a63" />
      </g>

      {/* What the levers remove, lifting away. */}
      <g
        className="bill-slab"
        filter="url(#bill-glow)"
        stroke="#a7f3d0"
        strokeWidth="1.5"
        strokeLinejoin="round"
      >
        <polygon points={slab.left} fill="url(#bill-stripes)" />
        <polygon points={slab.right} fill="url(#bill-stripes)" opacity="0.8" />
        <polygon points={slab.top} fill="#6ee7b7" />
      </g>
    </svg>
  );
}
