/**
 * The preview image shown when someone shares a link to the site (iMessage,
 * Slack, X, ...). Without one, link previewers guess and pick whichever cover
 * on the landing page they like best.
 *
 * Rendered once at build time by next/og. Images are read from /public and
 * inlined, since there's no server to fetch them from during the build.
 */

import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";

export const alt =
  "PlaylistFox: every playlist I love, in one place. A Night Shift playlist cover in front of two others.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const asDataUrl = async (file: string, type: string) =>
  `data:${type};base64,${(
    await readFile(path.join(process.cwd(), "public", file))
  ).toString("base64")}`;

const HEADLINE = ["Every playlist I love.", "In one place."];
const BRAND = "PlaylistFox";
const SUBTITLE =
  "New songs from the playlists you follow, added to yours on a schedule.";

/**
 * Inter from Google Fonts, subset to just the characters drawn here. next/og's
 * built-in font has no bold, so the headline came out thin. If the request
 * fails (offline build), fall back to the built-in font rather than break.
 */
async function loadInter(weight: number, text: string) {
  try {
    const css = await (
      await fetch(
        `https://fonts.googleapis.com/css2?family=Inter:wght@${weight}&text=${encodeURIComponent(text)}`,
      )
    ).text();
    const src = css.match(/src: url\((.+?)\) format\('(opentype|truetype)'\)/);
    if (!src) return null;
    const res = await fetch(src[1]);
    return res.ok ? await res.arrayBuffer() : null;
  } catch {
    return null;
  }
}

export default async function OpengraphImage() {
  const [semibold, regular] = await Promise.all([
    loadInter(600, HEADLINE.join("") + BRAND),
    loadInter(400, SUBTITLE),
  ]);
  const fonts = [
    semibold && { name: "Inter", data: semibold, weight: 600 as const },
    regular && { name: "Inter", data: regular, weight: 400 as const },
  ].filter((f) => !!f);

  const [logo, front, left, right] = await Promise.all([
    asDataUrl("logo.png", "image/png"),
    asDataUrl("covers/night-shift.jpg", "image/jpeg"),
    asDataUrl("covers/jazzy-mood.jpg", "image/jpeg"),
    asDataUrl("covers/peaceful-evening.jpg", "image/jpeg"),
  ]);

  const cover = (src: string, px: number, style: React.CSSProperties) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      width={px}
      height={px}
      alt=""
      style={{
        position: "absolute",
        borderRadius: px * 0.08,
        boxShadow: "0 24px 60px rgba(29,29,31,0.25)",
        ...style,
      }}
    />
  );

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background:
          "linear-gradient(135deg, #ffffff 0%, #fff9f4 55%, #fff1e6 100%)",
        fontFamily: fonts.length ? "Inter" : "sans-serif",
        color: "#1d1d1f",
      }}
    >
      {/* Left: brand and headline (the landing page's own words) */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          width: 640,
          padding: "0 0 0 80px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={logo}
            width={64}
            height={64}
            alt=""
            style={{ borderRadius: 16 }}
          />
          <span style={{ fontSize: 34, fontWeight: 600 }}>{BRAND}</span>
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            marginTop: 40,
            fontSize: 58,
            fontWeight: 600,
            lineHeight: 1.08,
            letterSpacing: -2,
          }}
        >
          <span>{HEADLINE[0]}</span>
          <span style={{ color: "#cc5500" }}>{HEADLINE[1]}</span>
        </div>
        <span
          style={{
            marginTop: 28,
            fontSize: 28,
            lineHeight: 1.35,
            color: "#6e6e73",
          }}
        >
          {SUBTITLE}
        </span>
      </div>

      {/* Right: a fanned stack of real generated covers */}
      <div style={{ display: "flex", position: "relative", width: 560 }}>
        {cover(left, 300, { left: 40, top: 130, transform: "rotate(-9deg)" })}
        {cover(right, 300, { left: 210, top: 120, transform: "rotate(8deg)" })}
        {cover(front, 360, { left: 100, top: 135 })}
      </div>
    </div>,
    { ...size, fonts },
  );
}
