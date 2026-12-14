import { SignInButton } from "@clerk/nextjs";
import React from "react";
import Image from "next/image";
import { ChevronRight, Plus, Sparkles } from "lucide-react";
import { Reveal } from "./Reveal";

/**
 * Signed-out landing page.
 *
 * Apple-style marketing layout: big centered headlines, lots of air,
 * alternating white / soft-gray / black bands, and product "shots" built from
 * real UI pieces instead of images. Copy is written in Anthony's own voice.
 * Marketing-only tokens (`mk-*`, `font-mk`) live in styles/globals.css so the
 * signed-in app keeps its own look.
 */

const CONTACT =
  "mailto:anthonysfox1@gmail.com?subject=PlaylistFox%20access%20request";
const GITHUB = "https://github.com/anthonysfox/spotify-playlist-subscribe-v2";
const SITE = "https://anthonyfox.dev";

// Stand-in cover art: gradients, so the mocks read as real playlists without
// shipping image assets.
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

const Dot = ({ className }: { className: string }) => (
  <span className={`h-2 w-2 shrink-0 rounded-full ${className}`} />
);

/** Apple-style pill button that opens Clerk sign-in. */
const GetStarted = ({ label = "Get started" }: { label?: string }) => (
  <SignInButton>
    <button className="bg-brand hover:bg-brand-deep rounded-full px-6 py-3 text-[17px] font-medium text-white transition-colors hover:cursor-pointer">
      {label}
    </button>
  </SignInButton>
);

/** Apple-style text link with a trailing chevron. */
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

/* ------------------------------------------------------------------ */
/* How it works                                                         */
/* ------------------------------------------------------------------ */

const STEPS = [
  {
    title: "Pick the playlists you love.",
    body: "Any playlist you follow works. One of yours, a friend's, or a big public one.",
  },
  {
    title: "Choose where they land.",
    body: "PlaylistFox can start a fresh playlist for you, or fill one you already have.",
  },
  {
    title: "Hit play and walk away.",
    body: "New songs roll in on the schedule you set. Your only job is listening.",
  },
];

function StepShot({ i }: { i: number }) {
  const shell = "mt-8 flex flex-col gap-2";
  const row =
    "flex items-center gap-3 rounded-xl bg-white px-3 py-2.5 ring-1 ring-black/5";

  if (i === 0) {
    return (
      <div className={shell}>
        {["Fresh Finds", "Late Night Drive", "Deep Focus"].map((name, r) => (
          <div key={name} className={row}>
            <Cover i={r + 1} className="h-8 w-8 rounded-md" />
            <span className="text-mk-ink min-w-0 flex-1 truncate text-[13px] font-medium">
              {name}
            </span>
            <span className="bg-brand flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white">
              <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
            </span>
          </div>
        ))}
      </div>
    );
  }

  if (i === 1) {
    return (
      <div className={shell}>
        <div className="ring-brand/60 rounded-2xl bg-white p-3 ring-[1.5px]">
          <div className="flex items-center gap-3">
            <Cover i={0} className="h-10 w-10 rounded-lg" />
            <div className="min-w-0 flex-1">
              <div className="text-mk-ink truncate text-[14px] font-semibold">
                Friday Rotation
              </div>
              <div className="text-mk-gray text-[12px]">New playlist</div>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {["Fresh Finds", "Late Night Drive", "Deep Focus"].map((s, c) => (
              <span
                key={s}
                className="bg-mk-soft text-mk-gray flex items-center gap-1.5 rounded-full py-1 pr-2.5 pl-1 text-[11.5px]"
              >
                <Cover i={c + 1} className="h-4 w-4 rounded-full" />
                {s}
              </span>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const runs: [string, string, string][] = [
    ["Friday Rotation", "+7 songs", "bg-ok"],
    ["Morning Coffee", "+4 songs", "bg-ok"],
    ["Gym, Loud", "Up to date", "bg-black/20"],
  ];
  return (
    <div className={shell}>
      {runs.map(([name, n, dot]) => (
        <div key={name} className={row}>
          <Dot className={dot} />
          <span className="text-mk-ink min-w-0 flex-1 truncate text-[13px] font-medium">
            {name}
          </span>
          <span className="text-mk-gray shrink-0 text-[12px]">{n}</span>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                 */
/* ------------------------------------------------------------------ */

export const HomePageV1 = () => {
  const year = new Date().getFullYear();

  return (
    <div className="font-mk text-mk-ink overflow-x-clip bg-white antialiased">
      {/* ---- Hero ---- */}
      <section className="px-5 pt-16 pb-20 text-center sm:px-8 sm:pt-24 sm:pb-28">
        <Reveal>
          <p className="text-brand text-[17px] font-semibold sm:text-[19px]">
            PlaylistFox
          </p>
          <h1 className="mx-auto mt-3 max-w-4xl text-balance text-[clamp(2.6rem,7.2vw,5.25rem)] leading-[1.04] font-semibold tracking-[-0.035em]">
            Every playlist you love.
            <br />
            <span className="text-gradient-brand">One place to play it.</span>
          </h1>
          <p className="text-mk-gray mx-auto mt-6 max-w-2xl text-[19px] leading-[1.45] sm:text-[21px]">
            I follow way more playlists than I can keep up with. So I built a
            fox that grabs the new songs from all of them and drops them into
            one playlist for me. Now it can do that for you too.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-x-7 gap-y-4">
            <GetStarted />
            <ChevronLink href="#how-it-works">See how it works</ChevronLink>
          </div>
          <div className="text-mk-gray mt-6 flex items-center justify-center gap-3 text-[13px]">
            <span className="inline-flex items-center gap-1.5">
              <Dot className="bg-spotify" />
              Works with Spotify
            </span>
            <span className="text-black/20">·</span>
            <span className="inline-flex items-center gap-1.5">
              <Dot className="bg-apple opacity-50" />
              Apple Music back soon
            </span>
          </div>
        </Reveal>

        <Reveal delay={150}>
          <HeroShot />
        </Reveal>
      </section>

      {/* ---- Statement (dark band) ---- */}
      <section className="bg-black px-5 py-24 text-white sm:px-8 sm:py-32">
        <div className="mx-auto max-w-5xl">
          <Reveal>
            <p className="max-w-4xl text-[clamp(2rem,4.6vw,3.5rem)] leading-[1.1] font-semibold tracking-[-0.03em]">
              Set it up once.{" "}
              <span className="text-white/40">
                After that, new songs from every playlist you follow just show
                up. Daily, weekly, or monthly. Your call.
              </span>
            </p>
          </Reveal>

          <div className="mt-16 grid gap-10 border-t border-white/15 pt-10 sm:grid-cols-3 sm:gap-8">
            {[
              ["Any playlist", "Yours, a friend's, or a big public one."],
              ["Zero repeats", "Same song on two playlists? You get it once."],
              ["Your schedule", "Daily, weekly, or monthly. Change it anytime."],
            ].map(([title, body], i) => (
              <Reveal key={title} delay={i * 100}>
                <div className="text-[28px] font-semibold tracking-[-0.02em] sm:text-[32px]">
                  {title}
                </div>
                <p className="mt-2 text-[17px] leading-snug text-white/55">
                  {body}
                </p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ---- How it works ---- */}
      <section
        id="how-it-works"
        className="scroll-mt-12 px-5 py-24 sm:px-8 sm:py-32"
      >
        <div className="mx-auto max-w-6xl">
          <Reveal className="text-center">
            <h2 className="text-[clamp(2.25rem,5vw,3.5rem)] leading-[1.08] font-semibold tracking-[-0.03em]">
              How it works.
            </h2>
            <p className="text-mk-gray mx-auto mt-4 max-w-xl text-[19px] sm:text-[21px]">
              Three steps. The fox handles the rest.
            </p>
          </Reveal>

          <div className="mt-14 grid gap-5 md:grid-cols-3">
            {STEPS.map((step, i) => (
              <Reveal key={step.title} delay={i * 120}>
                <div className="bg-mk-soft flex h-full flex-col rounded-[28px] p-7 sm:p-8">
                  <span className="text-brand text-[15px] font-semibold">
                    Step {i + 1}
                  </span>
                  <h3 className="mt-2 text-[24px] leading-tight font-semibold tracking-[-0.02em]">
                    {step.title}
                  </h3>
                  <p className="text-mk-gray mt-2 text-[16px] leading-relaxed">
                    {step.body}
                  </p>
                  <div className="mt-auto">
                    <StepShot i={i} />
                  </div>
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

            {/* Cover art */}
            <Reveal>
              <div className="flex h-full flex-col rounded-[28px] bg-white p-7 sm:p-10">
                <h3 className="text-[28px] leading-tight font-semibold tracking-[-0.02em]">
                  Covers that look the part.
                </h3>
                <p className="text-mk-gray mt-3 text-[17px] leading-relaxed">
                  Every playlist the fox makes can get its own AI made cover
                  art, so your library isn&apos;t a wall of gray squares.
                </p>
                <div className="mt-8 grid grid-cols-3 gap-2">
                  {[0, 3, 5].map((g) => (
                    <div key={g} className="relative">
                      <Cover i={g} className="aspect-square w-full rounded-xl" />
                      <Sparkles className="absolute right-1.5 bottom-1.5 h-3.5 w-3.5 text-white/80" />
                    </div>
                  ))}
                </div>
              </div>
            </Reveal>

            {/* Providers */}
            <Reveal className="md:col-span-2" delay={100}>
              <div className="flex h-full flex-col justify-between gap-8 rounded-[28px] bg-black p-7 text-white sm:p-10 lg:flex-row lg:items-center">
                <div className="max-w-md">
                  <h3 className="text-[28px] leading-tight font-semibold tracking-[-0.02em] sm:text-[32px]">
                    Spotify today.
                    <br />
                    <span className="text-white/45">Apple Music next.</span>
                  </h3>
                  <p className="mt-3 text-[17px] leading-relaxed text-white/60">
                    Spotify works right now. Apple Music support is already
                    built and coming back soon.
                  </p>
                </div>
                <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
                  <span className="inline-flex items-center gap-2.5 rounded-full bg-white/10 px-5 py-3 text-[15px] font-medium">
                    <Dot className="bg-spotify" />
                    Spotify
                    <span className="text-[12px] text-white/50">Live</span>
                  </span>
                  <span className="inline-flex items-center gap-2.5 rounded-full bg-white/5 px-5 py-3 text-[15px] font-medium text-white/60">
                    <Dot className="bg-apple" />
                    Apple Music
                    <span className="text-[12px] text-white/40">Soon</span>
                  </span>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ---- Why I built it ---- */}
      <section id="story" className="scroll-mt-12 px-5 py-24 sm:px-8 sm:py-32">
        <div className="mx-auto max-w-4xl">
          <Reveal>
            <p className="text-brand text-[17px] font-semibold">
              Why I built it
            </p>
            <p className="mt-4 text-[clamp(1.75rem,3.8vw,2.75rem)] leading-[1.15] font-semibold tracking-[-0.025em]">
              Hi, I&apos;m Anthony.{" "}
              <span className="text-mk-gray">
                I love music, and I follow more playlists than I could ever keep
                up with. I wanted the good stuff from all of them in one spot,
                so I could just press play.
              </span>
            </p>
          </Reveal>
          <Reveal delay={100}>
            <p className="text-mk-gray mt-8 max-w-2xl text-[19px] leading-relaxed">
              PlaylistFox is also where I go to learn. Got curious about AI
              assistants? Added one. Heard about MCP? Built a server for it.
              Wondered how vector search works? Now the fox can find songs by
              mood. It picks up a new trick every time I do.
            </p>
            <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3">
              <ChevronLink href={SITE} external>
                More about me
              </ChevronLink>
              <ChevronLink href={GITHUB} external>
                See the code on GitHub
              </ChevronLink>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ---- Final CTA ---- */}
      <section className="bg-mk-soft px-5 py-24 text-center sm:px-8 sm:py-28">
        <Reveal>
          <span className="mx-auto flex h-20 w-20 items-center justify-center overflow-hidden rounded-[22px] bg-white shadow-[0_10px_30px_rgba(0,0,0,0.12)]">
            <Image
              src="/logo.png"
              alt=""
              width={88}
              height={88}
              className="h-[88px] w-[88px] object-cover"
            />
          </span>
          <h2 className="mt-8 text-[clamp(2.25rem,5vw,3.5rem)] leading-[1.08] font-semibold tracking-[-0.03em]">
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
      </section>

      {/* ---- Footer ---- */}
      <footer className="bg-mk-soft px-5 sm:px-8">
        <div className="text-mk-gray mx-auto flex max-w-6xl flex-col gap-3 border-t border-black/10 py-6 text-[12px] sm:flex-row sm:items-center sm:justify-between">
          <span>
            © {year} Anthony Fox. Built with Next.js and a lot of good music.
          </span>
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
        </div>
      </footer>
    </div>
  );
};
