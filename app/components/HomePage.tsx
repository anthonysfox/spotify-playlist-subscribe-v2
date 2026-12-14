import { SignInButton } from "@clerk/nextjs";
import React from "react";
import Image from "next/image";
import { ChevronRight } from "lucide-react";
import { Reveal } from "./Landing/Reveal";
import { Hero3D } from "./Landing/Hero3D";
import {
  AssistantDemo,
  CoverDemo,
  McpDemo,
  MoodDemo,
  MoodPipeline,
} from "./Landing/BuildDemos";

/**
 * Signed-out landing page (v4): v3 plus a scroll-driven three.js cover flow
 * (Landing/CoverMerge) in the hero.
 *
 * Same Apple-style look as v2, reframed: first-person hero, a "How it's built"
 * section where each feature is something Anthony wanted to learn, and a
 * "What's next" section that asks visitors to say they'd use it. Per
 * AGENTS.md the page is Spotify-first and doesn't promote Apple Music.
 * Earlier versions: Landing/HomePageV1.tsx, V2, V3.
 * Marketing-only tokens (`mk-*`, `font-mk`) live in styles/globals.css.
 */

const CONTACT =
  "mailto:anthonysfox1@gmail.com?subject=I%27d%20use%20PlaylistFox";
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

const PrimaryLink = ({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) => (
  <a
    href={href}
    className="bg-brand hover:bg-brand-deep inline-block rounded-full px-6 py-3 text-[17px] font-medium text-white transition-colors"
  >
    {children}
  </a>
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
          <div
            className="flex justify-center pt-4 md:hidden"
            aria-hidden="true"
          >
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
    title: "Pick a vibe, or don't.",
    body: "Group your chill playlists, your gym ones, or a bunch of random favorites.",
  },
  {
    title: "Choose where they land.",
    body: "A brand new playlist, or one you already have.",
  },
  {
    title: "Press play.",
    body: "New songs show up daily, weekly, or monthly. A song on two playlists only lands once.",
  },
];

/** One "I wanted to learn" card: the spark, what came of it, a visual, tags. */
const BuildCard = ({
  spark,
  title,
  body,
  tags,
  className = "",
  wide = false,
  aside,
  children,
}: {
  spark: string;
  title: string;
  body: string;
  tags: string[];
  className?: string;
  wide?: boolean;
  /** Extra content under the tags, for wide cards with room to spare. */
  aside?: React.ReactNode;
  children: React.ReactNode;
}) => (
  <div
    className={`flex h-full flex-col gap-8 rounded-[28px] bg-white p-7 sm:p-9 ${
      // Top-aligned: centred, the text slid around whenever a demo changed
      // height (a longer summary, an opened prompt).
      wide ? "lg:flex-row lg:items-start lg:gap-10" : ""
    } ${className}`}
  >
    <div className={`flex flex-col ${wide ? "lg:w-[42%]" : ""}`}>
      <p className="text-mk-gray text-[17px]">{spark}</p>
      <h3 className="mt-1 text-[26px] leading-tight font-semibold tracking-[-0.02em]">
        {title}
      </h3>
      <p className="text-mk-gray mt-3 text-[16px] leading-relaxed">{body}</p>
      <div className="mt-5 flex flex-wrap gap-2">
        {tags.map((t) => (
          <span
            key={t}
            className="bg-mk-soft text-mk-ink rounded-full px-3 py-1 text-[12.5px] font-medium"
          >
            {t}
          </span>
        ))}
      </div>
      {aside}
    </div>
    <div className="mt-auto min-w-0 flex-1 lg:mt-0">{children}</div>
  </div>
);

// The rest of the stack, each with the job it does here.
const STACK: [string, string][] = [
  ["Next.js + React", "App Router pages and API routes"],
  ["TypeScript", "End to end, strict"],
  ["PostgreSQL + Prisma", "Playlists, sync history, the song catalog"],
  ["Clerk", "Sign-in and Spotify tokens"],
  ["Vercel", "Hosting, with Fluid Compute for long syncs"],
  ["GitHub Actions", "The hourly sync and the test suite"],
  ["AWS", "Cover art on SQS, Lambda, S3 and CloudFront"],
  ["Vitest", "Unit and database integration tests"],
];

export const HomePage = () => {
  const year = new Date().getFullYear();

  return (
    <div className="font-mk text-mk-ink overflow-x-clip bg-white antialiased">
      {/* ---- Hero ---- */}
      <section className="px-5 pt-16 pb-12 text-center sm:px-8 sm:pt-24 sm:pb-16">
        <Reveal>
          <span className="text-mk-gray inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-[13px] ring-1 ring-black/8">
            <Dot className="bg-ok" />A personal project by Anthony Fox
          </span>
          <h1 className="mx-auto mt-6 max-w-4xl text-[clamp(2.6rem,7vw,5rem)] leading-[1.04] font-semibold tracking-[-0.035em] text-balance">
            Every playlist I love.{" "}
            <span className="text-gradient-brand">In one place.</span>
          </h1>
          <p className="text-mk-gray mx-auto mt-6 max-w-2xl text-[19px] leading-[1.45] sm:text-[21px]">
            I follow more playlists than I can keep up with, so I built a fox
            that groups them for me. My chill playlists feed one spot, my gym
            ones feed another, and some random ones just get thrown together for
            fun. For now I&apos;m its only user. If enough people want in, that
            could change.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-x-7 gap-y-4">
            <PrimaryLink href="#next">I&apos;d use this</PrimaryLink>
            <ChevronLink href="#built">See how it&apos;s built</ChevronLink>
          </div>
        </Reveal>

        <div className="mt-6 sm:mt-10">
          <Hero3D fallback={<HeroShot />} />
        </div>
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

      {/* ---- How it's built: every feature is something I wanted to learn ---- */}
      <section
        id="built"
        className="bg-mk-soft scroll-mt-12 px-5 py-24 sm:px-8 sm:py-32"
      >
        <div className="mx-auto max-w-6xl">
          <Reveal className="max-w-3xl">
            <p className="text-brand text-[17px] font-semibold">
              How it&apos;s built
            </p>
            <h2 className="mt-3 text-[clamp(2.25rem,5vw,3.5rem)] leading-[1.08] font-semibold tracking-[-0.03em]">
              Every feature started as something I wanted to learn.
            </h2>
            <p className="text-mk-gray mt-5 text-[19px] leading-relaxed">
              PlaylistFox is my playground. When a piece of tech catches my eye,
              I learn it by building it in here.
            </p>
          </Reveal>

          {/* Sized by how much is under the hood: the two biggest builds get
              the wide cards, in a checkerboard so the rows alternate. */}
          <div className="mt-14 grid grid-cols-1 gap-5 md:grid-cols-3">
            {/* Cover art */}
            <Reveal className="md:col-span-2">
              <BuildCard
                wide
                spark="I got my AWS Solutions Architect certification,"
                title="so the covers get painted in the cloud."
                body="An AI art director reads a playlist's name and songs, and an image model paints a cover to match, with a fox somewhere in the scene. Each job goes through an SQS queue to a Lambda, and finished covers are kept in S3 and served through CloudFront, all defined in Terraform. These are real covers from my playlists. Pick one to read the prompt behind it."
                tags={["AWS", "Lambda", "SQS", "S3", "CloudFront", "Terraform"]}
              >
                <CoverDemo />
              </BuildCard>
            </Reveal>

            {/* MCP */}
            <Reveal delay={100}>
              <BuildCard
                spark="I kept hearing about MCP,"
                title="so I built a server for it."
                body="With a personal access token, any AI chat that speaks MCP can search for playlists, subscribe to them, check on my library, find songs by mood and kick off a sync."
                tags={["MCP", "TypeScript"]}
              >
                <McpDemo />
              </BuildCard>
            </Reveal>

            {/* AI assistant */}
            <Reveal>
              <BuildCard
                spark="I got curious about AI assistants,"
                title="so I built one that knows my playlists."
                body="Tell it what you're in the mood for and it finds playlists that fit. It never changes your library on its own: every change shows up as a card you confirm first."
                tags={["Vercel AI SDK", "Gemini", "Tool calling"]}
              >
                <AssistantDemo />
              </BuildCard>
            </Reveal>

            {/* Mood search */}
            <Reveal className="md:col-span-2" delay={100}>
              <BuildCard
                wide
                spark="I wanted to know how vector search really works,"
                title="so you can search songs by mood."
                body="Every song gets a vibe profile written from its MusicBrainz and Last.fm tags, turned into an embedding and stored in Postgres with pgvector. Searches blend meaning with plain keywords, so something like a rainy late-night drive finds the right songs even when no tag says those words."
                tags={["pgvector", "PostgreSQL", "Embeddings", "Hybrid search"]}
                aside={<MoodPipeline />}
              >
                <MoodDemo />
              </BuildCard>
            </Reveal>
          </div>

          {/* The rest of the stack: a card like the ones above, so it reads as
              part of this section rather than as a footer. */}
          <Reveal>
            <div className="mt-5 rounded-[28px] bg-white p-7 sm:p-9">
              <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <p className="text-mk-gray text-[17px]">
                    And holding it all together,
                  </p>
                  <h3 className="mt-1 text-[26px] leading-tight font-semibold tracking-[-0.02em]">
                    the rest of the stack.
                  </h3>
                </div>
                <div className="flex flex-wrap gap-3">
                  <a
                    href={GITHUB}
                    target="_blank"
                    rel="noreferrer"
                    className="bg-mk-ink inline-flex items-center gap-1 rounded-full px-5 py-2.5 text-[15px] font-medium text-white transition-opacity hover:opacity-85"
                  >
                    See the code <ChevronRight className="h-4 w-4" />
                  </a>
                  <a
                    href={SITE}
                    target="_blank"
                    rel="noreferrer"
                    className="text-mk-ink inline-flex items-center gap-1 rounded-full px-5 py-2.5 text-[15px] font-medium ring-1 ring-black/15 transition-colors hover:ring-black/30"
                  >
                    More about me <ChevronRight className="h-4 w-4" />
                  </a>
                </div>
              </div>
              <dl className="mt-7 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
                {STACK.map(([name, job]) => (
                  <div key={name} className="border-t border-black/10 pt-3">
                    <dt className="text-mk-ink text-[15px] font-semibold">
                      {name}
                    </dt>
                    <dd className="text-mk-gray mt-0.5 text-[13.5px] leading-snug">
                      {job}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ---- What's next + footer ---- */}
      <section
        id="next"
        className="scroll-mt-12 px-5 pt-24 text-center sm:px-8 sm:pt-32"
      >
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
          <h2 className="mx-auto mt-7 max-w-3xl text-[clamp(2.25rem,5vw,3.5rem)] leading-[1.08] font-semibold tracking-[-0.03em] text-balance">
            Where it goes next is up to you.
          </h2>
          <p className="text-mk-gray mx-auto mt-5 max-w-xl text-[19px] leading-relaxed">
            Spotify keeps apps like this on a short guest list, so PlaylistFox
            is invite only for now. If enough people want it, I&apos;ll work on
            opening it up for everyone.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-x-7 gap-y-4">
            <PrimaryLink href={CONTACT}>I&apos;d use this</PrimaryLink>
            <SignInButton>
              <button className="text-brand group inline-flex items-center gap-0.5 text-[17px] font-medium hover:cursor-pointer">
                <span className="group-hover:underline group-hover:underline-offset-4">
                  Already on the list? Sign in
                </span>
                <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </button>
            </SignInButton>
          </div>
          <p className="text-mk-gray mt-5 text-[14px]">
            That button opens a quick email to me. I read every one.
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
