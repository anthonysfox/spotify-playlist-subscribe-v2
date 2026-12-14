import { SignInButton } from "@clerk/nextjs";
import React from "react";
import Image from "next/image";
import { ChevronRight } from "lucide-react";
import { Reveal } from "./Reveal";

/**
 * Signed-out landing page (v2).
 *
 * Apple-style and deliberately quiet: one product shot, one idea per
 * section, five sections total. The hero explains the product; the personal
 * story lives only in "Why I built it". Per AGENTS.md the page is
 * Spotify-first and doesn't promote Apple Music.
 * Marketing-only tokens (`mk-*`, `font-mk`) live in styles/globals.css.
 */

const CONTACT =
  "mailto:anthonysfox1@gmail.com?subject=PlaylistFox%20access%20request";
const GITHUB = "https://github.com/anthonysfox/spotify-playlist-subscribe-v2";
const SITE = "https://anthonyfox.dev";

const GRADIENTS = [
  "linear-gradient(135deg,#CC5500,#F2B36B)",
  "linear-gradient(135deg,#3B5BDB,#74C0FC)",
  "linear-gradient(135deg,#2F9E6E,#B2E6C5)",
  "linear-gradient(135deg,#7048B6,#D0A9EE)",
  "linear-gradient(135deg,#1A1512,#6B5E54)",
  "linear-gradient(135deg,#C2255C,#FF9FB6)",
];

const Cover = ({ i, className }: { i: number; className: string }) => (
  <span
    className={`block shrink-0 ${className}`}
    style={{ backgroundImage: GRADIENTS[i % GRADIENTS.length] }}
  />
);

const GetStarted = () => (
  <SignInButton>
    <button className="bg-brand hover:bg-brand-deep rounded-full px-6 py-3 text-[17px] font-medium text-white transition-colors hover:cursor-pointer">
      Get started
    </button>
  </SignInButton>
);

const ChevronLink = ({
  href,
  children,
  external,
}: {
  href: string;
  children: React.ReactNode;
  external?: boolean;
}) => (
  <a
    href={href}
    {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
    className="text-brand group inline-flex items-center gap-0.5 text-[17px] font-medium"
  >
    <span className="group-hover:underline group-hover:underline-offset-4">
      {children}
    </span>
    <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
  </a>
);

const Dot = ({ className }: { className: string }) => (
  <span className={`h-2 w-2 shrink-0 rounded-full ${className}`} />
);

/* ------------------------------------------------------------------ */
/* Hero product shot: four source playlists flowing into one            */
/* ------------------------------------------------------------------ */

const SOURCES = [
  { name: "Fresh Finds", meta: "Updates Fridays", g: 1 },
  { name: "Late Night Drive", meta: "84 songs", g: 3 },
  { name: "Indie Sleaze Revival", meta: "120 songs", g: 5 },
  { name: "Deep Focus", meta: "Updates daily", g: 2 },
];

const TRACKS: [string, string, boolean][] = [
  ["Neon Weather", "The Kites", true],
  ["Slow Burn Summer", "Lowlights", true],
  ["Paper Satellites", "Mara June", true],
  ["Glasshouse", "Echo Park Kids", false],
  ["Ferris Wheel", "Tom Alder", false],
];

// Vertical centers of the four source cards (percent of the column height).
const SOURCE_Y = [11, 37, 63, 89];

function HeroShot() {
  return (
    <div className="relative mx-auto mt-16 w-full max-w-5xl sm:mt-20">
      {/* soft brand glow behind the shot */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 -z-0 mx-auto h-[70%] max-w-3xl -translate-y-1/2 rounded-full opacity-60 blur-3xl"
        style={{
          background:
            "radial-gradient(closest-side, rgba(204,85,0,0.22), rgba(204,85,0,0))",
        }}
      />

      <div className="relative grid grid-cols-1 items-center gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:gap-0">
        {/* Sources + connectors */}
        <div className="grid min-w-0 grid-cols-1 items-stretch md:grid-cols-[minmax(0,1fr)_96px]">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-1">
            {SOURCES.map((s) => (
              <div
                key={s.name}
                className="flex h-16 items-center gap-3 rounded-2xl bg-white px-3 shadow-[0_2px_12px_rgba(0,0,0,0.06)] ring-1 ring-black/5"
              >
                <Cover i={s.g} className="h-10 w-10 rounded-lg" />
                <div className="min-w-0 text-left">
                  <div className="text-mk-ink truncate text-[14px] font-semibold">
                    {s.name}
                  </div>
                  <div className="text-mk-gray truncate text-[12px]">
                    {s.meta}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* curved connectors (desktop) */}
          <div className="relative hidden md:block" aria-hidden="true">
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 h-full w-full overflow-visible"
            >
              {SOURCE_Y.map((y) => (
                <path
                  key={y}
                  d={`M0 ${y} C 55 ${y}, 45 50, 100 50`}
                  fill="none"
                  stroke="var(--color-brand)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeDasharray="4 6"
                  vectorEffect="non-scaling-stroke"
                  className="animate-flowdash opacity-70"
                />
              ))}
            </svg>
          </div>

          {/* straight connector (mobile) */}
          <div className="flex justify-center pt-4 md:hidden" aria-hidden="true">
            <svg width="2" height="36" className="overflow-visible">
              <line
                x1="1"
                y1="0"
                x2="1"
                y2="36"
                stroke="var(--color-brand)"
                strokeWidth="2"
                strokeDasharray="4 6"
                className="animate-flowdash"
              />
            </svg>
          </div>
        </div>

        {/* The one playlist PlaylistFox manages */}
        <div className="bg-mk-ink min-w-0 rounded-[28px] p-5 text-left text-white shadow-[0_30px_80px_-20px_rgba(0,0,0,0.45)] sm:p-6">
          <div className="flex items-center gap-4">
            <Cover i={0} className="h-16 w-16 rounded-xl" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-[20px] font-semibold tracking-tight">
                Friday Rotation
              </div>
              <div className="truncate text-[13px] text-white/55">
                Managed by PlaylistFox · 4 sources
              </div>
            </div>
            <span className="shrink-0 rounded-full bg-white/10 px-3 py-1 text-[12px] font-medium text-white/80">
              Weekly
            </span>
          </div>

          <div className="mt-4 flex items-center gap-2 rounded-xl bg-white/[0.06] px-3 py-2 text-[13px] text-white/75">
            <Dot className="bg-ok animate-softpulse" />
            Synced this morning · 3 new songs
          </div>

          <ol className="mt-3 divide-y divide-white/[0.07]">
            {TRACKS.map(([title, artist, isNew], i) => (
              <li key={title} className="flex items-center gap-3 py-2.5">
                <span className="w-4 shrink-0 text-right text-[13px] text-white/35 tabular-nums">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[14px] font-medium">
                    {title}
                  </div>
                  <div className="truncate text-[12px] text-white/45">
                    {artist}
                  </div>
                </div>
                {isNew && (
                  <span className="bg-brand shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-semibold tracking-wide text-white uppercase">
                    New
                  </span>
                )}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}

/* ---- Content ---- */

const STEPS = [
  {
    title: "Pick the playlists you love.",
    body: "Yours, a friend's, or a big public one.",
  },
  {
    title: "Choose where they land.",
    body: "A brand new playlist, or one you already have.",
  },
  {
    title: "Press play.",
    body: "New songs show up daily, weekly, or monthly.",
  },
];

export const HomePageV2 = () => {
  const year = new Date().getFullYear();

  return (
    <div className="font-mk text-mk-ink overflow-x-clip bg-white antialiased">
      {/* ---- Hero: what it is ---- */}
      <section className="px-5 pt-20 pb-24 text-center sm:px-8 sm:pt-28 sm:pb-32">
        <Reveal>
          <h1 className="mx-auto max-w-4xl text-[clamp(2.6rem,7vw,5rem)] leading-[1.04] font-semibold tracking-[-0.035em] text-balance">
            New music from every playlist you love.{" "}
            <span className="text-gradient-brand">In one place.</span>
          </h1>
          <p className="text-mk-gray mx-auto mt-6 max-w-xl text-[19px] leading-[1.45] sm:text-[21px]">
            Subscribe to the Spotify playlists you already follow, and their new
            songs land in one playlist on your schedule.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-x-7 gap-y-4">
            <GetStarted />
            <ChevronLink href="#how-it-works">How it works</ChevronLink>
          </div>
        </Reveal>

        <Reveal delay={150}>
          <HeroShot />
        </Reveal>
      </section>

      {/* ---- How it works (dark band) ---- */}
      <section
        id="how-it-works"
        className="scroll-mt-12 bg-black px-5 py-24 text-white sm:px-8 sm:py-32"
      >
        <div className="mx-auto max-w-5xl">
          <Reveal>
            <h2 className="text-[clamp(2.25rem,5vw,3.5rem)] leading-[1.08] font-semibold tracking-[-0.03em]">
              Set it up once.{" "}
              <span className="text-white/40">That&apos;s the whole job.</span>
            </h2>
          </Reveal>

          <div className="mt-16 grid gap-10 sm:grid-cols-3 sm:gap-8">
            {STEPS.map((step, i) => (
              <Reveal key={step.title} delay={i * 100}>
                <div className="border-t border-white/15 pt-6">
                  <span className="text-brand text-[15px] font-semibold tabular-nums">
                    0{i + 1}
                  </span>
                  <h3 className="mt-3 text-[24px] leading-tight font-semibold tracking-[-0.02em]">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-[17px] leading-snug text-white/55">
                    {step.body}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ---- Features bento ---- */}
      <section
        id="features"
        className="bg-mk-soft scroll-mt-12 px-5 py-24 sm:px-8 sm:py-32"
      >
        <div className="mx-auto max-w-6xl">
          <Reveal className="text-center">
            <h2 className="text-[clamp(2.25rem,5vw,3.5rem)] leading-[1.08] font-semibold tracking-[-0.03em]">
              The fox knows a few tricks.
            </h2>
          </Reveal>

          <div className="mt-14 grid gap-5 md:grid-cols-3">
            {/* Assistant */}
            <Reveal className="md:col-span-2">
              <div className="flex h-full flex-col gap-8 overflow-hidden rounded-[28px] bg-white p-7 sm:p-10 lg:flex-row lg:items-center">
                <div className="lg:w-[45%]">
                  <h3 className="text-[28px] leading-tight font-semibold tracking-[-0.02em] sm:text-[32px]">
                    Ask for a vibe.
                  </h3>
                  <p className="text-mk-gray mt-3 text-[17px] leading-relaxed">
                    Not sure what to subscribe to? Tell the assistant what
                    you&apos;re in the mood for and it&apos;ll dig up playlists
                    that fit.
                  </p>
                </div>
                <div className="bg-mk-soft flex flex-1 flex-col gap-3 rounded-3xl p-4">
                  <div className="bg-brand ml-auto max-w-[80%] rounded-2xl rounded-br-md px-4 py-2.5 text-[14px] text-white">
                    Something for a rainy Sunday morning
                  </div>
                  <div className="max-w-[90%] rounded-2xl rounded-bl-md bg-white px-4 py-3 text-[14px] ring-1 ring-black/5">
                    <p className="text-mk-ink">Here are a few that fit:</p>
                    <div className="mt-2.5 flex flex-col gap-2">
                      {["Coffee Shop Jazz", "Soft Rain Acoustic"].map(
                        (name, k) => (
                          <div key={name} className="flex items-center gap-2.5">
                            <Cover i={k + 2} className="h-7 w-7 rounded-md" />
                            <span className="text-mk-ink min-w-0 flex-1 truncate text-[13px] font-medium">
                              {name}
                            </span>
                            <span className="text-brand text-[12px] font-semibold">
                              Subscribe
                            </span>
                          </div>
                        ),
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </Reveal>

            {/* Dedupe */}
            <Reveal delay={100}>
              <div className="flex h-full flex-col rounded-[28px] bg-white p-7 sm:p-10">
                <h3 className="text-[28px] leading-tight font-semibold tracking-[-0.02em]">
                  No repeats.
                </h3>
                <p className="text-mk-gray mt-3 text-[17px] leading-relaxed">
                  If two playlists share a song, it shows up once. Even when one
                  of them calls it a remaster.
                </p>
                <div className="mt-8 flex flex-col gap-2">
                  {["Midnight Drive", "Midnight Drive (Remastered)"].map(
                    (t) => (
                      <div
                        key={t}
                        className="bg-mk-soft text-mk-gray truncate rounded-xl px-3 py-2 text-[13px] line-through decoration-black/25"
                      >
                        {t}
                      </div>
                    ),
                  )}
                  <div className="ring-brand/50 flex items-center justify-between rounded-xl bg-white px-3 py-2 text-[13px] font-semibold ring-[1.5px]">
                    Midnight Drive
                    <span className="text-brand text-[12px]">Added once</span>
                  </div>
                </div>
              </div>
            </Reveal>

            {/* Cover art: full width */}
            <Reveal className="md:col-span-3">
              <div className="flex h-full flex-col gap-8 rounded-[28px] bg-white p-7 sm:p-10 lg:flex-row lg:items-center lg:gap-12">
                <div className="lg:w-[36%]">
                  <h3 className="text-[28px] leading-tight font-semibold tracking-[-0.02em] sm:text-[32px]">
                    Covers that look the part.
                  </h3>
                  <p className="text-mk-gray mt-3 text-[17px] leading-relaxed">
                    The fox listens to what&apos;s in your playlist and paints a
                    cover to match. These are real ones it made for my
                    playlists. Every one stars a fox, so your library
                    isn&apos;t a wall of gray squares.
                  </p>
                </div>
                <div className="grid flex-1 grid-cols-3 gap-3 sm:gap-4">
                  {[
                    ["cloud-nine", "Cloud Nine Chill"],
                    ["stargazer", "Stargazer"],
                    ["garage-anthems", "Garage Rock Anthems"],
                  ].map(([file, name]) => (
                    <figure key={file} className="min-w-0">
                      <Image
                        src={`/covers/${file}.jpg`}
                        alt={`Cover art PlaylistFox generated for ${name}`}
                        width={480}
                        height={480}
                        sizes="(min-width: 1024px) 220px, 30vw"
                        className="aspect-square w-full rounded-2xl object-cover ring-1 ring-black/5 shadow-[0_10px_30px_-12px_rgba(0,0,0,0.35)]"
                      />
                      <figcaption className="text-mk-ink mt-2.5 truncate text-[13px] font-medium">
                        {name}
                      </figcaption>
                    </figure>
                  ))}
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ---- Why I built it: the only personal section ---- */}
      <section id="story" className="scroll-mt-12 px-5 py-24 sm:px-8 sm:py-32">
        <div className="mx-auto max-w-3xl">
          <Reveal>
            <p className="text-brand text-[17px] font-semibold">
              Why I built it
            </p>
            <p className="mt-4 text-[clamp(1.75rem,3.6vw,2.6rem)] leading-[1.18] font-semibold tracking-[-0.025em]">
              Hi, I&apos;m Anthony.{" "}
              <span className="text-mk-gray">
                I love music, and I follow more playlists than I could ever keep
                up with. I wanted the good stuff from all of them in one spot,
                so I could just press play.
              </span>
            </p>
            <p className="text-mk-gray mt-8 text-[19px] leading-relaxed">
              It&apos;s also where I go to learn. I got curious about AI
              assistants, so I added one. I kept hearing about MCP and wanted to
              see what the fuss was about, so I added that too. Then I wondered
              how vector search works, and now the fox can find songs by mood.
            </p>
            <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3">
              <ChevronLink href={SITE} external>
                More about me
              </ChevronLink>
              <ChevronLink href={GITHUB} external>
                See the code
              </ChevronLink>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ---- CTA + footer ---- */}
      <section className="bg-mk-soft px-5 pt-24 text-center sm:px-8 sm:pt-28">
        <Reveal>
          <span className="mx-auto flex h-16 w-16 items-center justify-center overflow-hidden rounded-[18px] bg-white shadow-[0_8px_24px_rgba(0,0,0,0.1)]">
            <Image
              src="/logo.png"
              alt=""
              width={72}
              height={72}
              className="h-[72px] w-[72px] object-cover"
            />
          </span>
          <h2 className="mt-7 text-[clamp(2.25rem,5vw,3.5rem)] leading-[1.08] font-semibold tracking-[-0.03em]">
            Let the fox handle it.
          </h2>
          <div className="mt-8 flex justify-center">
            <GetStarted />
          </div>
          <p className="text-mk-gray mx-auto mt-6 max-w-md text-[14px] leading-relaxed">
            Spotify keeps new apps on a short guest list, so{" "}
            <a
              href={CONTACT}
              className="text-brand font-medium underline-offset-4 hover:underline"
            >
              send me a quick email
            </a>{" "}
            first and I&apos;ll get you on it.
          </p>
        </Reveal>

        <footer className="text-mk-gray mx-auto mt-24 flex max-w-5xl flex-col gap-3 border-t border-black/10 py-6 text-left text-[12px] sm:flex-row sm:items-center sm:justify-between">
          <span>© {year} Anthony Fox</span>
          <div className="flex gap-6">
            <a
              href="mailto:anthonysfox1@gmail.com"
              className="hover:text-mk-ink transition-colors"
            >
              Contact
            </a>
            <a
              href={SITE}
              target="_blank"
              rel="noreferrer"
              className="hover:text-mk-ink transition-colors"
            >
              anthonyfox.dev
            </a>
            <a
              href={GITHUB}
              target="_blank"
              rel="noreferrer"
              className="hover:text-mk-ink transition-colors"
            >
              GitHub
            </a>
          </div>
        </footer>
      </section>
    </div>
  );
};
