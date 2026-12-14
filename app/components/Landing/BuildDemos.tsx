"use client";

/**
 * Small interactive demos for the "How it's built" cards.
 *
 * Every one is a scripted illustration, labeled as such, and mirrors how the
 * real feature behaves: the assistant asks for confirmation before changing
 * the library, the MCP demo uses the server's real tool names, and the cover
 * card shows real generated covers. Nothing here calls an API.
 */

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

const Chip = ({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    className={`rounded-full px-3 py-1 text-[12px] font-medium transition-colors hover:cursor-pointer ${
      active
        ? "bg-mk-ink text-white"
        : "text-mk-gray bg-white ring-1 ring-black/10 hover:ring-black/20"
    }`}
  >
    {children}
  </button>
);

const GRADS = [
  "linear-gradient(135deg,#2F9E6E,#B2E6C5)",
  "linear-gradient(135deg,#7048B6,#D0A9EE)",
  "linear-gradient(135deg,#3B5BDB,#74C0FC)",
  "linear-gradient(135deg,#C2255C,#FF9FB6)",
  "linear-gradient(135deg,#1A1512,#CC5500)",
  "linear-gradient(135deg,#CC5500,#F2B36B)",
];

/* ---------------- AI assistant ---------------- */

const MOODS = {
  rainy: {
    label: "Rainy Sunday",
    prompt: "Something for a rainy Sunday morning",
    picks: ["Coffee Shop Jazz", "Soft Rain Acoustic"],
  },
  drive: {
    label: "Late night drive",
    prompt: "Moody synths for a late night drive",
    picks: ["Midnight Outrun", "Neon Noir Chill"],
  },
  gym: {
    label: "Gym energy",
    prompt: "Loud stuff to get through leg day",
    picks: ["140 BPM Sprint", "Heavy Bass Circuit"],
  },
} as const;
type Mood = keyof typeof MOODS;

export function AssistantDemo() {
  const [mood, setMood] = useState<Mood>("rainy");
  const [pending, setPending] = useState<string | null>(null);
  const [added, setAdded] = useState<string[]>([]);
  const m = MOODS[mood];

  return (
    <div className="bg-mk-soft rounded-3xl p-4">
      <div className="mb-3 flex flex-wrap gap-1.5">
        {(Object.keys(MOODS) as Mood[]).map((k) => (
          <Chip
            key={k}
            active={mood === k}
            onClick={() => {
              setMood(k);
              setPending(null);
            }}
          >
            {MOODS[k].label}
          </Chip>
        ))}
      </div>
      <div className="flex flex-col gap-3">
        <div className="bg-brand ml-auto max-w-[85%] rounded-2xl rounded-br-md px-4 py-2.5 text-[14px] text-white">
          {m.prompt}
        </div>
        <div className="max-w-[94%] rounded-2xl rounded-bl-md bg-white px-4 py-3 text-[14px] ring-1 ring-black/5">
          {pending ? (
            <div>
              <p className="text-mk-ink font-medium">
                Subscribe Friday Rotation to {pending}?
              </p>
              <p className="text-mk-gray mt-0.5 text-[12.5px]">
                New songs from it will land there every week.
              </p>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAdded((a) => [...a, pending]);
                    setPending(null);
                  }}
                  className="bg-brand rounded-full px-3.5 py-1 text-[12.5px] font-medium text-white hover:cursor-pointer"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setPending(null)}
                  className="text-mk-gray rounded-full px-3.5 py-1 text-[12.5px] font-medium ring-1 ring-black/10 hover:cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <>
              <p className="text-mk-ink">Here are a few that fit:</p>
              <div className="mt-2.5 flex flex-col gap-2">
                {m.picks.map((name, k) => {
                  const done = added.includes(name);
                  return (
                    <div key={name} className="flex items-center gap-2.5">
                      <span
                        className="h-7 w-7 shrink-0 rounded-md"
                        style={{ backgroundImage: GRADS[(k + (mood === "drive" ? 1 : mood === "gym" ? 3 : 0)) % GRADS.length] }}
                      />
                      <span className="text-mk-ink min-w-0 flex-1 truncate text-[13px] font-medium">
                        {name}
                      </span>
                      {done ? (
                        <span className="text-ok-text text-[12px] font-semibold">
                          Subscribed
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setPending(name)}
                          className="text-brand text-[12px] font-semibold hover:cursor-pointer hover:underline"
                        >
                          Subscribe
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------- MCP server ---------------- */

const TOOLS = {
  create_subscription: {
    ask: "Add Fresh Finds to Friday Rotation",
    result: ["Subscribed Friday Rotation to Fresh Finds", "Syncs weekly"],
  },
  trigger_sync_now: {
    ask: "Sync Friday Rotation now",
    result: ["Sync started for Friday Rotation", "New songs land in a minute or two"],
  },
  list_managed_playlists: {
    ask: "What playlists are you managing for me?",
    result: ["Friday Rotation, weekly", "Sunday Chill, daily"],
  },
} as const;
type Tool = keyof typeof TOOLS;

export function McpDemo() {
  const [tool, setTool] = useState<Tool>("create_subscription");
  const [step, setStep] = useState(3);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const run = (t: Tool) => {
    timers.current.forEach(clearTimeout);
    setTool(t);
    setStep(0);
    timers.current = [1, 2, 3].map((s) => setTimeout(() => setStep(s), s * 380));
  };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const d = TOOLS[tool];
  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-1.5">
        {(Object.keys(TOOLS) as Tool[]).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => run(t)}
            aria-pressed={tool === t}
            className={`rounded-md px-2 py-1 font-mono text-[11px] transition-colors hover:cursor-pointer ${
              tool === t ? "bg-brand text-white" : "bg-mk-soft text-mk-gray hover:text-mk-ink"
            }`}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="bg-mk-ink min-h-[150px] rounded-2xl p-4 text-[12.5px] leading-relaxed text-white/85">
        <p className="text-white/45">You, in an AI chat</p>
        <p className="mt-0.5">{d.ask}</p>
        <div className={`mt-3 transition-opacity duration-300 ${step >= 1 ? "opacity-100" : "opacity-0"}`}>
          <p className="flex items-center gap-2 font-mono text-[11.5px] text-white/60">
            <span className="bg-brand h-1.5 w-1.5 rounded-full" />
            playlistfox · {tool}
          </p>
        </div>
        {d.result.map((line, i) => (
          <p
            key={line}
            className={`mt-1 transition-opacity duration-300 ${step >= i + 2 ? "opacity-100" : "opacity-0"} ${
              i === 0 ? "text-ok" : "text-white/55"
            }`}
          >
            {line}
          </p>
        ))}
      </div>
      <p className="text-mk-gray mt-2 text-[12px]">Example session. These are the server&apos;s real tool names.</p>
    </div>
  );
}

/* ---------------- Mood search ---------------- */

const SEARCHES = {
  mellow: {
    label: "mellow & sad",
    query: "mellow, late night, a little sad",
    hits: [["Glasshouse", 94], ["Paper Satellites", 89], ["Slow Burn Summer", 86]],
  },
  upbeat: {
    label: "upbeat indie",
    query: "upbeat synth indie, dance",
    hits: [["Electric Youth", 92], ["Neon Weather", 84], ["Ferris Wheel", 71]],
  },
  focus: {
    label: "ambient focus",
    query: "ambient, instrumental, focus",
    hits: [["Still Water", 95], ["Glasshouse", 73], ["Paper Satellites", 66]],
  },
} as const;
type Search = keyof typeof SEARCHES;

export function MoodDemo() {
  const [q, setQ] = useState<Search>("mellow");
  const s = SEARCHES[q];
  return (
    <div className="bg-mk-soft rounded-2xl p-3">
      <div className="text-mk-ink rounded-xl bg-white px-3 py-2 text-[13px] ring-1 ring-black/5">
        {s.query}
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {(Object.keys(SEARCHES) as Search[]).map((k) => (
          <Chip key={k} active={q === k} onClick={() => setQ(k)}>
            {SEARCHES[k].label}
          </Chip>
        ))}
      </div>
      <div className="mt-3 flex flex-col gap-2.5 px-1">
        {s.hits.map(([title, pct]) => (
          <div key={title}>
            <div className="flex items-center justify-between text-[13px]">
              <span className="text-mk-ink truncate font-medium">{title}</span>
              <span className="text-brand shrink-0 font-semibold tabular-nums">{pct}%</span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/[0.07]">
              <div
                className="bg-brand h-full rounded-full transition-[width] duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        ))}
      </div>
      <p className="text-mk-gray mt-3 px-1 text-[12px]">Sample results</p>
    </div>
  );
}

/* ---------------- Cover art ---------------- */

// `prompt` is the art director's prompt exactly as the pipeline wrote it
// (minus the brand rules appended to every one). Only covers made after
// prompts were saved to S3 have one; the rest just have a summary.
const COVERS: { file: string; name: string; shows: string; prompt?: string }[] = [
  {
    file: "rave-prep",
    name: "Rave Prep",
    shows: "A glowing, angular fox with burning orange eyes on a rooftop over a neon city.",
    prompt: "A sleek, angular fox, its form illuminated by glowing lines, stands poised on the edge of an abstract, futuristic cityscape that pulsates with rhythmic energy. The art style blends retro-futurism with fluid digital brushstrokes, creating an electrifying atmosphere. Deep, cosmic blues and vibrant magentas define the night, while an intense, warm burnt-orange (#CC5500) emanates from the fox's eyes and hints of distant light sources, creating dramatic backlighting and casting sharp, dynamic shadows. The square composition centers the fox, a solitary, expectant figure on the brink of an exhilarating sonic journey.",
  },
  {
    file: "cloud-nine",
    name: "Cloud Nine Chill",
    shows: "A fox curled up asleep on a cloud, with a warm sunset glowing over a hazy city.",
  },
  {
    file: "stargazer",
    name: "Stargazer",
    shows: "A sleepy blue fox wrapped in a swirl of stars, galaxies and drifting petals.",
  },
  {
    file: "garage-anthems",
    name: "Garage Rock",
    shows: "A fox in a leather jacket shredding a flying V under purple stage lights.",
  },
];

// Grey pills run in the app, orange ones on AWS.
const PIPELINE: { step: string; aws?: boolean }[] = [
  { step: "Playlist" },
  { step: "SQS", aws: true },
  { step: "Lambda", aws: true },
  { step: "Art director", aws: true },
  { step: "Image model", aws: true },
  { step: "S3", aws: true },
  { step: "Spotify cover" },
];

export function CoverDemo() {
  const [sel, setSel] = useState(0);
  const c = COVERS[sel];
  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {COVERS.map((cv, i) => (
          <button
            key={cv.file}
            type="button"
            onClick={() => setSel(i)}
            aria-pressed={sel === i}
            className="group min-w-0 text-left hover:cursor-pointer"
          >
            <Image
              src={`/covers/${cv.file}.jpg`}
              alt={`Cover art PlaylistFox generated for ${cv.name}`}
              width={480}
              height={480}
              sizes="(min-width: 1024px) 200px, 30vw"
              className={`aspect-square w-full rounded-2xl object-cover shadow-[0_10px_30px_-12px_rgba(0,0,0,0.35)] transition-all ${
                sel === i ? "ring-brand ring-[2.5px] ring-offset-2" : "ring-1 ring-black/5 group-hover:-translate-y-0.5"
              }`}
            />
            <span className="text-mk-ink mt-2 block truncate text-[12.5px] font-medium">
              {cv.name}
            </span>
          </button>
        ))}
      </div>

      <div className="bg-mk-soft mt-4 rounded-2xl px-4 py-3">
        <p className="text-mk-gray text-[11px] font-medium tracking-wide uppercase">
          What the fox painted
        </p>
        <p className="text-mk-ink mt-1 text-[13.5px] leading-snug">{c.shows}</p>
        {c.prompt && (
          // keyed so switching covers closes it again
          <details key={c.file} className="group mt-2">
            <summary className="text-brand-deep cursor-pointer text-[12px] font-medium select-none">
              <span className="group-open:hidden">Read the full prompt</span>
              <span className="hidden group-open:inline">Hide the prompt</span>
            </summary>
            <p className="text-mk-ink/80 mt-2 text-[12.5px] leading-relaxed">
              {c.prompt}
            </p>
            <p className="text-mk-gray mt-2 text-[11.5px]">
              Every prompt also gets the same brand rules: one fox drawn in the
              scene&apos;s style, a burnt-orange accent, and no text.
            </p>
          </details>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-1.5 text-[12px]">
        {PIPELINE.map(({ step, aws }, i) => (
          <span key={step} className="flex items-center gap-1.5">
            <span
              className={`rounded-full px-2.5 py-1 font-medium ${
                aws
                  ? "bg-brand/10 text-brand-deep"
                  : "text-mk-ink bg-white ring-1 ring-black/10"
              }`}
            >
              {step}
            </span>
            {i < PIPELINE.length - 1 && <span className="text-mk-gray">›</span>}
          </span>
        ))}
      </div>
    </div>
  );
}

