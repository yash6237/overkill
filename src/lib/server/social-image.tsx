import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const SOCIAL_IMAGE_SIZE = { width: 1200, height: 630 };

const INK = "#14171f";
const TAPE = "#ffd21f";

interface SocialImage {
  kicker: string;
  headline: string;
  /** Set only for savings: draws the before and after bars. */
  bars?: { before: string; after: string; remainingShare: number };
  footer: string;
}

const font = (file: string) => readFile(join(process.cwd(), "src/assets", file));

export async function socialImage({ kicker, headline, bars, footer }: SocialImage) {
  const [wide, regular] = await Promise.all([
    font("ArchivoExpanded-ExtraBold.ttf"),
    font("Archivo-SemiBold.ttf"),
  ]);
  const headlineSize = headline.length > 24 ? 84 : headline.length > 10 ? 120 : 168;
  const barWidth = 780;

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "56px 64px",
        background: TAPE,
        color: INK,
        fontFamily: "Archivo",
        fontSize: 34,
      }}
    >
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex" }}>{kicker}</div>
        <div
          style={{
            display: "flex",
            fontFamily: "Archivo Expanded",
            fontSize: headlineSize,
            lineHeight: 1,
            letterSpacing: "-0.03em",
            marginTop: 12,
          }}
        >
          {headline}
        </div>
      </div>

      {bars && (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <Bar width={barWidth} label={bars.before} />
          <Bar
            width={Math.max(barWidth * bars.remainingShare, 10)}
            cut={barWidth * (1 - bars.remainingShare)}
            label={bars.after}
          />
        </div>
      )}

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <div style={{ display: "flex", fontFamily: "Archivo Expanded", fontSize: 40 }}>
          Overkill
        </div>
        <div style={{ display: "flex", fontSize: 28 }}>{footer}</div>
      </div>
    </div>,
    {
      ...SOCIAL_IMAGE_SIZE,
      fonts: [
        { name: "Archivo", data: regular, weight: 600 },
        { name: "Archivo Expanded", data: wide, weight: 800 },
      ],
    },
  );
}

function Bar({ width, cut = 0, label }: { width: number; cut?: number; label: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", height: 60 }}>
      <div style={{ display: "flex", width, height: 60, background: INK }} />
      {cut > 0 && (
        <div
          style={{
            display: "flex",
            width: cut,
            height: 60,
            backgroundImage: `repeating-linear-gradient(-45deg, ${INK} 0px, ${INK} 6px, ${TAPE} 6px, ${TAPE} 18px)`,
          }}
        />
      )}
      <div style={{ display: "flex", marginLeft: 24 }}>{label}</div>
    </div>
  );
}
