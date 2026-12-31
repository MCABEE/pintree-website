  import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const alt = "Pintree — People. Communities. Discovery.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const toDataUrl = (svg) =>
  `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
const readPublic = (name) =>
  readFile(join(process.cwd(), "public", name), "utf8");

const mark = toDataUrl(await readPublic("pintree-mark-white.svg"));
// The wordmark file is dark; make it white for the dark background.
const wordmark = toDataUrl(
  (await readPublic("pintree-wordmark.svg")).replaceAll("#101010", "#FFFFFF")
);
const font = await readFile(
  join(process.cwd(), "public/fonts/aeonik/Aeonik-Medium.ttf")
);

/** Preview image shown when a Pintree link is shared (WhatsApp, Facebook, X). These apps do not support SVG. */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#1A1A1A",
          color: "#CAFFA6",
          fontFamily: "Aeonik",
          fontSize: 48,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 44 }}>
          <img src={mark} alt="" width={107} height={140} />
          <img src={wordmark} alt="" width={457} height={120} />
        </div>
        <div style={{ display: "flex", marginTop: 56 }}>
          People. Communities. Discovery.
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Aeonik", data: font, weight: 500 }] }
  );
}
