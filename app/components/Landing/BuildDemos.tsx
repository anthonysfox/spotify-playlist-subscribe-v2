"use client";

/**
 * Small interactive demos for the "How it's built" cards.
 *
 * Each one mirrors how the real feature behaves. The assistant and MCP demos
 * are scripted (the assistant follows the real ask-where-then-confirm flow;
 * the MCP demo shows all six real tools with their real arguments). The mood search results
 * and the covers are real, captured from my own catalog and playlists.
 * Nothing here calls an API.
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

// Mirrors the real chat: search results are preview cards with no subscribe
// button, you ask for a subscription in words, the fox asks which of your
// playlists it should go into (the real system prompt tells it to when the
// destination isn't clear), and the confirm card uses describeProposal's
// wording. Playlist names and track counts are made up.
const MOODS = {
  rainy: {
    label: "Rainy Sunday",
    prompt: "Something for a rainy Sunday morning",
    picks: [
      { name: "Coffee Shop Jazz", tracks: 62 },
      { name: "Soft Rain Acoustic", tracks: 48 },
    ],
  },
  drive: {
    label: "Late night drive",
    prompt: "Moody synths for a late night drive",
    picks: [
      { name: "Midnight Outrun", tracks: 75 },
      { name: "Neon Noir Chill", tracks: 54 },
    ],
  },
  gym: {
    label: "Gym energy",
    prompt: "Loud stuff to get through leg day",
    picks: [
      { name: "140 BPM Sprint", tracks: 90 },
      { name: "Heavy Bass Circuit", tracks: 66 },
    ],
  },
} as const;
type Mood = keyof typeof MOODS;

const MY_PLAYLISTS = ["Sunday Chill", "Friday Rotation"];

type Step =
  | { at: "results" }
  | { at: "where"; pick: number }
  | { at: "confirm"; pick: number; dest: string | null }
  | { at: "done"; pick: number; dest: string | null };

const Bubble = ({
  me,
  children,
}: {
  me?: boolean;
  children: React.ReactNode;
}) => (
  <div
    className={
      me
        ? "bg-brand ml-auto max-w-[85%] rounded-2xl rounded-br-md px-4 py-2.5 text-[14px] text-white"
        : "max-w-[94%] rounded-2xl rounded-bl-md bg-white px-4 py-3 text-[14px] ring-1 ring-black/5"
    }
  >
    {children}
  </div>
);

export function AssistantDemo() {
  const [mood, setMood] = useState<Mood>("rainy");
  const [step, setStep] = useState<Step>({ at: "results" });
  const m = MOODS[mood];
  const pick = step.at === "results" ? null : m.picks[step.pick];
  const dest = step.at === "confirm" || step.at === "done" ? step.dest : null;
  const newName = `${m.label} Mix`;

  // Fixed-height thread that scrolls itself, like a real chat, so the card
  // (and the grid row it's in) doesn't grow and shove the page down as the
  // conversation goes on. scrollTo moves only this box, never the page.
  const thread = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = thread.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [step, mood]);

  return (
    <div className="bg-mk-soft rounded-3xl p-4">
      <div className="mb-3 flex flex-wrap gap-1.5">
        {(Object.keys(MOODS) as Mood[]).map((k) => (
          <Chip
            key={k}
            active={mood === k}
            onClick={() => {
              setMood(k);
              setStep({ at: "results" });
            }}
          >
            {MOODS[k].label}
          </Chip>
        ))}
      </div>

      <div
        ref={thread}
        className="flex h-[320px] flex-col gap-3 overflow-y-auto overscroll-contain pr-1"
      >
        <Bubble me>{m.prompt}</Bubble>
        <Bubble>
          <p className="text-mk-ink">
            Here&apos;s what I found. Tap one to preview it.
          </p>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            {m.picks.map((p, k) => (
              <button
                key={p.name}
                type="button"
                disabled={step.at !== "results"}
                onClick={() => setStep({ at: "where", pick: k })}
                className="group rounded-xl p-1.5 text-left ring-1 ring-black/5 enabled:hover:cursor-pointer enabled:hover:ring-black/15"
              >
                <span
                  className="block aspect-[5/3] w-full rounded-lg"
                  style={{
                    backgroundImage:
                      GRADS[
                        (k + (mood === "drive" ? 1 : mood === "gym" ? 3 : 0)) %
                          GRADS.length
                      ],
                  }}
                />
                <span className="text-mk-ink mt-1.5 block truncate text-[12.5px] font-medium">
                  {p.name}
                </span>
                <span className="text-mk-gray block text-[11.5px]">
                  {p.tracks} tracks
                </span>
              </button>
            ))}
          </div>
          {step.at === "results" && (
            <p className="text-mk-gray mt-2 text-[11.5px]">
              Pick one to ask the fox to add it.
            </p>
          )}
        </Bubble>

        {pick && <Bubble me>Add {pick.name} to my playlists</Bubble>}

        {step.at === "where" && pick && (
          <Bubble>
            <p className="text-mk-ink">Which playlist should it go into?</p>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {MY_PLAYLISTS.map((name) => (
                <Chip
                  key={name}
                  active={false}
                  onClick={() =>
                    setStep({ at: "confirm", pick: step.pick, dest: name })
                  }
                >
                  {name}
                </Chip>
              ))}
              <Chip
                active={false}
                onClick={() =>
                  setStep({ at: "confirm", pick: step.pick, dest: null })
                }
              >
                + New playlist
              </Chip>
            </div>
          </Bubble>
        )}

        {(step.at === "confirm" || step.at === "done") && pick && (
          <>
            <Bubble me>{dest ?? `A new one called ${newName}`}</Bubble>
            <Bubble>
              <p className="text-mk-gray text-[11px] font-medium tracking-wide uppercase">
                Confirm before I change anything
              </p>
              <p className="text-mk-ink mt-1 font-medium">
                {dest
                  ? `Add ${pick.name} to ${dest}`
                  : `Create "${newName}" from ${pick.name}`}
              </p>
              <p className="text-mk-gray text-[12.5px]">
                {pick.tracks} tracks on Spotify
              </p>
              <p className="text-mk-gray text-[12.5px]">
                New tracks add weekly
              </p>
              {step.at === "confirm" ? (
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setStep({ at: "done", pick: step.pick, dest })
                    }
                    className="bg-brand rounded-full px-3.5 py-1 text-[12.5px] font-medium text-white hover:cursor-pointer"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep({ at: "results" })}
                    className="text-mk-gray rounded-full px-3.5 py-1 text-[12.5px] font-medium ring-1 ring-black/10 hover:cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <p className="text-ok-text mt-2 text-[12.5px] font-semibold">
                  Done. New songs from it land every week.{" "}
                  <button
                    type="button"
                    onClick={() => setStep({ at: "results" })}
                    className="text-mk-gray font-medium underline hover:cursor-pointer"
                  >
                    Start over
                  </button>
                </p>
              )}
            </Bubble>
          </>
        )}
      </div>
    </div>
  );
}

/* ---------------- MCP server ---------------- */

// All six tools the server registers (app/api/[transport]/route.ts), with
// their real argument names and result shapes. The vibe search results are
// real (same run as the mood demo); the playlists, ids and counts are made up.
// Ids are shortened with "…" so nobody mistakes them for working ones.
type McpCall = { ask: string; args: Record<string, unknown>; result: unknown };
const MCP_TOOLS: Record<string, McpCall> = {
  list_managed_playlists: {
    ask: "What playlists are you managing for me?",
    args: {},
    result: [
      {
        id: "cm4q…",
        name: "Friday Rotation",
        syncFrequency: "WEEKLY",
        trackCount: 148,
        sourceCount: 3,
      },
      {
        id: "cm4r…",
        name: "Sunday Chill",
        syncFrequency: "DAILY",
        trackCount: 96,
        sourceCount: 2,
      },
    ],
  },
  search_playlists: {
    ask: "Find me a lo-fi playlist for studying",
    args: { query: "lo-fi study", provider: "SPOTIFY" },
    result: [
      {
        id: "3xK…",
        name: "Lo-Fi Desk Hours",
        owner: "maya.k",
        trackCount: 120,
      },
      {
        id: "7Qd…",
        name: "Late Library Beats",
        owner: "dev_ollie",
        trackCount: 84,
      },
    ],
  },
  create_subscription: {
    ask: "Add Lo-Fi Desk Hours to Friday Rotation, 5 songs a week",
    args: {
      sourcePlaylistId: "3xK…",
      managedPlaylistId: "cm4q…",
      syncFrequency: "WEEKLY",
      syncQuantityPerSource: 5,
    },
    result: {
      managedPlaylist: { name: "Friday Rotation", trackCount: 148 },
      subscriptionId: "cm9t…",
    },
  },
  trigger_sync_now: {
    ask: "Sync Friday Rotation now",
    args: { specificPlaylistId: "cm4q…" },
    result: {
      processed: 1,
      successful: 1,
      failed: 0,
      skipped: 0,
      totalSongsAdded: 5,
      duration: 4180,
    },
  },
  get_managed_playlist: {
    ask: "What's in Sunday Chill?",
    args: { managedPlaylistId: "cm4r…" },
    result: {
      name: "Sunday Chill",
      syncFrequency: "DAILY",
      sources: [
        { name: "Coffee Shop Jazz", trackCount: 62 },
        { name: "Soft Rain Acoustic", trackCount: 48 },
      ],
    },
  },
  search_existing_tracks_by_vibe: {
    ask: "Any upbeat songs I could dance to?",
    args: { vibe: "upbeat synth indie to dance to", limit: 3 },
    result: [
      { title: "Pink Pony Club", artist: "Chappell Roan", similarity: 0.753 },
      { title: "Electric Love", artist: "BØRNS", similarity: 0.755 },
      { title: "drop dead", artist: "Olivia Rodrigo", similarity: 0.736 },
    ],
  },
};
type McpTool = keyof typeof MCP_TOOLS;

const Json = ({ value }: { value: unknown }) => (
  <pre className="font-mono text-[11px] leading-[1.55] break-words whitespace-pre-wrap">
    {JSON.stringify(value, null, 2)}
  </pre>
);

export function McpDemo() {
  const [tool, setTool] = useState<McpTool>("list_managed_playlists");
  const [step, setStep] = useState(3);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const run = (t: McpTool) => {
    timers.current.forEach(clearTimeout);
    setTool(t);
    setStep(0);
    timers.current = [1, 2, 3].map((s) =>
      setTimeout(() => setStep(s), s * 420),
    );
  };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const d = MCP_TOOLS[tool];
  const show = (s: number) =>
    `transition-opacity duration-300 ${step >= s ? "opacity-100" : "opacity-0"}`;

  return (
    <div>
      <div className="mb-3 grid grid-cols-2 gap-1.5">
        {(Object.keys(MCP_TOOLS) as McpTool[]).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => run(t)}
            aria-pressed={tool === t}
            className={`truncate rounded-md px-2 py-1.5 text-left font-mono text-[10.5px] transition-colors hover:cursor-pointer ${
              tool === t
                ? "bg-brand text-white"
                : "bg-mk-soft text-mk-gray hover:text-mk-ink"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Fixed height: switching tools never changes the card's size. */}
      <div className="bg-mk-ink relative h-[340px] overflow-hidden rounded-2xl text-white/85">
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-2 font-mono text-[10.5px] text-white/45">
          <span className="flex items-center gap-1.5">
            <span className="bg-ok h-1.5 w-1.5 rounded-full" />
            playlistfox · 6 tools
          </span>
          <span>Bearer pf_••••</span>
        </div>

        <div className="space-y-3 p-4">
          <div>
            <p className="text-[11px] text-white/45">You, in any MCP client</p>
            <p className="mt-0.5 text-[13px]">{d.ask}</p>
          </div>

          <div className={show(1)}>
            <p className="font-mono text-[11px] text-white/45">
              <span className="text-brand">→</span> tools/call{" "}
              <span className="text-white/80">{tool}</span>
            </p>
            <div className="mt-1 text-white/70">
              <Json value={d.args} />
            </div>
          </div>

          <div className={show(2)}>
            <p className="font-mono text-[11px] text-white/45">
              <span className="text-ok">←</span> result
            </p>
            <div className={`text-ok mt-1 ${show(3)}`}>
              <Json value={d.result} />
            </div>
          </div>
        </div>

        <div className="from-mk-ink pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t" />
      </div>
      <p className="text-mk-gray mt-2 text-[12px]">
        Real tool names and arguments. The vibe search results are real; the
        playlists are made up.
      </p>
    </div>
  );
}

/* ---------------- Mood search ---------------- */

// Real results: these searches were run against my catalog with the same
// hybrid query as searchTracksByVibe (lib/tracks/search.ts). `sim` is cosine
// similarity, `meaning` / `keywords` are each song's rank in the vector and
// full-text lists, and the bar is its Reciprocal Rank Fusion score as a share
// of the best possible (#1 in both lists). Re-run and update by hand if the
// catalog changes a lot.
const CATALOG = { indexed: 212, dimensions: 1536, queryMs: 50 };
const RRF_K = 60;
const RRF_MAX = 2 / (RRF_K + 1);
const rrf = (meaning?: number, keywords?: number) =>
  (meaning ? 1 / (RRF_K + meaning) : 0) +
  (keywords ? 1 / (RRF_K + keywords) : 0);

type Hit = {
  title: string;
  artist: string;
  sim: number;
  meaning?: number;
  keywords?: number;
};
const SEARCHES: Record<string, { label: string; query: string; hits: Hit[] }> =
  {
    mellow: {
      label: "mellow & sad",
      query: "mellow, late night, a little sad",
      hits: [
        {
          title: "Die on This Hill",
          artist: "SIENNA SPIRO",
          sim: 0.722,
          meaning: 1,
        },
        {
          title: "Why'd You Only Call Me When You're High?",
          artist: "Arctic Monkeys",
          sim: 0.715,
          meaning: 2,
        },
        { title: "Glimpse of Us", artist: "Joji", sim: 0.715, meaning: 3 },
        {
          title: "bloodstream",
          artist: "Alyssa Grace",
          sim: 0.713,
          meaning: 4,
        },
      ],
    },
    upbeat: {
      label: "upbeat & dancey",
      query: "upbeat synth indie to dance to",
      hits: [
        {
          title: "Pink Pony Club",
          artist: "Chappell Roan",
          sim: 0.753,
          meaning: 2,
          keywords: 1,
        },
        { title: "Electric Love", artist: "BØRNS", sim: 0.755, meaning: 1 },
        {
          title: "drop dead",
          artist: "Olivia Rodrigo",
          sim: 0.736,
          meaning: 3,
        },
        {
          title: "The Fate of Ophelia",
          artist: "Taylor Swift",
          sim: 0.727,
          meaning: 4,
        },
      ],
    },
    focus: {
      label: "calm focus",
      query: "calm instrumental music to focus",
      hits: [
        {
          title: "Light in Between",
          artist: "Abby Gundersen",
          sim: 0.715,
          meaning: 1,
        },
        {
          title: "Between Light",
          artist: "Abby Gundersen",
          sim: 0.709,
          meaning: 2,
        },
        {
          title: "Ad Libre",
          artist: "Alexandra Streliski",
          sim: 0.706,
          meaning: 3,
        },
        {
          title: "Opus 37",
          artist: "Dustin O'Halloran",
          sim: 0.704,
          meaning: 4,
        },
      ],
    },
  };
type Search = keyof typeof SEARCHES;

const RankPill = ({ label, rank }: { label: string; rank?: number }) => (
  <span
    className={`rounded-full px-1.5 py-px text-[10.5px] font-medium tabular-nums ${
      rank ? "bg-brand/10 text-brand-deep" : "text-mk-gray/60 bg-black/[0.04]"
    }`}
  >
    {label} {rank ? `#${rank}` : "–"}
  </span>
);

export function MoodDemo() {
  const [q, setQ] = useState<Search>("upbeat");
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
      <ol className="mt-3 flex flex-col gap-3 px-1">
        {s.hits.map((h) => {
          const share = rrf(h.meaning, h.keywords) / RRF_MAX;
          return (
            <li key={h.title}>
              <div className="flex items-baseline justify-between gap-3 text-[13px]">
                <span className="min-w-0 truncate">
                  <span className="text-mk-ink font-medium">{h.title}</span>
                  <span className="text-mk-gray"> · {h.artist}</span>
                </span>
                <span className="text-mk-gray shrink-0 text-[11.5px] tabular-nums">
                  similarity {h.sim.toFixed(2)}
                </span>
              </div>
              <div className="mt-1 flex items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/[0.07]">
                  <div
                    className="bg-brand h-full rounded-full transition-[width] duration-500"
                    style={{ width: `${Math.round(share * 100)}%` }}
                  />
                </div>
                <RankPill label="meaning" rank={h.meaning} />
                <RankPill label="keywords" rank={h.keywords} />
              </div>
            </li>
          );
        })}
      </ol>
      <p className="text-mk-gray mt-3 px-1 text-[11.5px] leading-snug">
        Real results from my catalog. The bar is the combined score: a song near
        the top of both lists beats one that&apos;s only close in meaning.
      </p>

      <dl className="mt-3 grid grid-cols-3 gap-2">
        {[
          [CATALOG.indexed.toLocaleString(), "songs with a vibe profile"],
          [CATALOG.dimensions.toLocaleString(), "numbers per embedding"],
          [`~${CATALOG.queryMs} ms`, "per search in Postgres"],
        ].map(([value, label]) => (
          <div
            key={label}
            className="rounded-xl bg-white px-3 py-2.5 ring-1 ring-black/5"
          >
            <dt className="sr-only">{label}</dt>
            <dd className="text-mk-ink text-[18px] leading-none font-semibold tracking-[-0.02em] whitespace-nowrap tabular-nums sm:text-[20px]">
              {value}
            </dd>
            <dd className="text-mk-gray mt-1 text-[11px] leading-tight">
              {label}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** How a song becomes searchable, shown under the mood card's text. */
export function MoodPipeline() {
  const steps = [
    [
      "Tags in",
      "MusicBrainz and Last.fm tags for each song. No titles, so the mood isn't drowned out by the words.",
    ],
    [
      "Vibe profile",
      "Gemini writes a short description of how the song feels, from the tags alone.",
    ],
    [
      `${CATALOG.dimensions.toLocaleString()} numbers`,
      "The profile becomes an embedding, stored next to the song in Postgres.",
    ],
    [
      "Two rankings, one list",
      "A search ranks songs by meaning (pgvector) and by keywords (full-text), then merges the two with rank fusion.",
    ],
  ];
  return (
    <ol className="mt-8 flex flex-col gap-4 border-t border-black/10 pt-6">
      {steps.map(([title, body], i) => (
        <li key={title} className="flex gap-3">
          <span className="bg-brand/10 text-brand-deep flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold tabular-nums">
            {i + 1}
          </span>
          <div>
            <p className="text-mk-ink text-[14.5px] font-semibold">{title}</p>
            <p className="text-mk-gray text-[13.5px] leading-snug">{body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

/* ---------------- Cover art ---------------- */

// Real covers from my playlists, all from the current prompt. `prompt` is the
// art director's prompt exactly as the pipeline wrote it, minus the brand
// rules appended to every one. Rockin Classics came back painted on a canvas
// hanging on a wall, so its image is cropped to the canvas.
const COVERS: { file: string; name: string; shows: string; prompt: string }[] =
  [
    {
      file: "peaceful-evening",
      name: "Peaceful Evening",
      shows:
        "Someone wrapped in a blanket on a lakeside porch at dusk, with the fox curled up on the step below.",
      prompt:
        "A vibrant gouache painting depicting a contemplative figure seated on a rustic wooden porch overlooking a perfectly still lake at twilight. The person is gently wrapped in a soft blanket, their back slightly turned, gazing towards the tranquil horizon where soft hills meet a fading sky. The dominant hues are deep indigos, muted lavenders, and serene cool greens, with the last vestiges of warm peach and rose light painting the distant sky, creating a strong contrast against the deepening shadows of the foreground. A hint of deep burnt orange, the color of embers, appears as a warm accent in a small detail on the porch. A sleek, russet fox is curled peacefully on a lower step of the porch, off-center, observing the quiet scene without being the primary focus.",
    },
    {
      file: "working-out",
      name: "Working Out",
      shows:
        "A flying kick through a neon training ground in retro anime style, with the fox racing alongside.",
      prompt:
        "Retro anime cel art of a powerful, gender-neutral figure mid-action, executing a dynamic martial arts kick or parkour leap through a stylized, high-tech urban training environment filled with implied motion lines and speed effects. The composition is angled and energetic, with the figure as a strong focal point off-center. The palette features vibrant electric blues, glowing magentas, and sharp lime greens, contrasting against deep, shadowy grays and blacks, illuminated by dramatic backlighting and neon-like glows to emphasize motion and power. In the foreground, a sleek fox is mid-stride, its fur a blend of dark tones and subtle reflections of the scene's electric light, with a small accent of deep burnt orange on its tail tip, observing the action with intense focus.",
    },
    {
      file: "jazzy-mood",
      name: "Jazzy Mood",
      shows:
        "A lamplit living room on a rainy night in the city, with the fox asleep on the rug.",
      prompt:
        "A gouache painting of a sophisticated, urban apartment living room at twilight, focusing on a deep blue velvet sofa where a person sits comfortably, subtly looking out a large window at a rain-streaked cityscape. The interior is bathed in warm golden yellow and amber light from a single standing lamp, creating dramatic shadows and highlights that contrast with the muted indigo and deep grey tones of the outside world. A small, sleek red fox with white accents is curled up peacefully on a plush rug in the foreground, partially obscured by the edge of the sofa, its fur subtly catching a glint of the warm light, while a small decorative vase on a nearby table provides a subtle accent of deep burnt orange, like the color of embers.",
    },
    {
      file: "rockin-classics",
      name: "Rockin Classics",
      shows:
        "A red convertible tearing down a desert highway at sunset, with the fox watching from a rock by the road.",
      prompt:
        "A square pulp paperback painting depicting a vintage convertible muscle car speeding along a winding desert highway at sunset. Two figures are inside, one driving and the other leaning out with an arm raised in exhilaration, wind blowing through their hair as the open road stretches into the dramatic horizon. The sky is a vibrant tapestry of fiery oranges, golden yellows, and deep purples, casting long shadows and strong rim lighting on the scene. The desert landscape features warm browns and sandy tones, with deep burnt orange accents on distant rock formations, evoking the color of embers and rust. In the immediate foreground, on a low rock to the left, a solitary fox sits observing the passing car, its silhouette clearly defined against the vivid sunset.",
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
  { step: "CloudFront", aws: true },
  { step: "Spotify cover" },
];

export function CoverDemo() {
  const [sel, setSel] = useState(0);
  const c = COVERS[sel];
  return (
    <div>
      {/* The selected cover, big enough to see the detail (and find the fox). */}
      <div className="relative">
        {/* No `key`: swapping src keeps the old cover on screen until the new
            one has loaded, instead of remounting and flashing blank. */}
        <Image
          src={`/covers/${c.file}.jpg`}
          alt={`Cover art PlaylistFox generated for ${c.name}: ${c.shows}`}
          width={1024}
          height={1024}
          sizes="(min-width: 1024px) 420px, (min-width: 768px) 640px, 90vw"
          className="aspect-square w-full rounded-3xl object-cover shadow-[0_24px_60px_-24px_rgba(0,0,0,0.45)]"
        />
        <span className="absolute bottom-3 left-3 rounded-full bg-black/55 px-3 py-1 text-[12.5px] font-medium text-white backdrop-blur-sm">
          {c.name}
        </span>
      </div>

      <div className="mt-3 grid grid-cols-4 gap-2.5">
        {COVERS.map((cv, i) => (
          <button
            key={cv.file}
            type="button"
            onClick={() => setSel(i)}
            aria-pressed={sel === i}
            aria-label={`Show the ${cv.name} cover`}
            className="group min-w-0 hover:cursor-pointer"
          >
            <Image
              src={`/covers/${cv.file}.jpg`}
              alt=""
              width={1024}
              height={1024}
              sizes="120px"
              className={`aspect-square w-full rounded-xl object-cover transition-all ${
                sel === i
                  ? "ring-brand ring-[2.5px] ring-offset-2"
                  : "opacity-70 ring-1 ring-black/5 group-hover:opacity-100"
              }`}
            />
          </button>
        ))}
      </div>

      <div className="bg-mk-soft mt-4 rounded-2xl px-4 py-3">
        <p className="text-mk-gray text-[11px] font-medium tracking-wide uppercase">
          What the fox painted
        </p>
        {/* Room for the longest summary, so switching covers doesn't move
            everything below it. */}
        <p className="text-mk-ink mt-1 min-h-[3lh] text-[13.5px] leading-snug">
          {c.shows}
        </p>
        {c.prompt && (
          // keyed so switching covers closes it again
          <details key={c.file} className="group mt-2">
            <summary className="text-brand-deep cursor-pointer text-[12px] font-medium select-none">
              <span className="group-open:hidden">Read the full prompt</span>
              <span className="hidden group-open:inline">Hide the prompt</span>
            </summary>
            {/* Capped and scrollable, so opening it doesn't stretch the card. */}
            <p className="text-mk-ink/80 mt-2 max-h-40 overflow-y-auto overscroll-contain pr-1 text-[12.5px] leading-relaxed">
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
