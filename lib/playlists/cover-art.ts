import { generateText, gateway } from "ai";
import sharp from "sharp";
import type { PlaylistTrack } from "../sync/track-filters";

// Both steps run through Google via the Vercel AI Gateway, so one
// AI_GATEWAY_API_KEY covers the whole feature. The art-direction step turns a
// track list into an image prompt — a small job, so a cheap fast text model.
const PROMPT_MODEL =
  process.env.COVER_ART_PROMPT_MODEL ?? "google/gemini-2.5-flash";

// "Nano Banana" — Gemini's image model. Unlike a dedicated text-to-image model,
// it generates images through the *language* API and returns them as files on
// the generateText result. Swappable via one env var.
const IMAGE_MODEL =
  process.env.COVER_ART_IMAGE_MODEL ?? "google/gemini-2.5-flash-image";

// Enough tracks to establish a vibe without spending tokens on a 500-track list.
export const MAX_TRACKS = 50;

// Spotify caps the *base64* cover payload at 256 KB, and base64 inflates the
// raw bytes by ~33%. So the JPEG itself must stay under ~192 KB — target 180 KB
// for margin (180 KB → ~240 KB base64).
const MAX_BYTES = 180 * 1024;

// PlaylistFox's brand identity, its burnt-orange accent (#CC5500). Every cover
// carries a fox motif so the whole set reads as one brand regardless of the
// music's mood. The colour is described in words only: given the hex code, the
// image model painted "#CC550" onto a neon sign as text.
const BRAND_ACCENT = "deep burnt orange, the colour of embers and rust";

// Appended verbatim to the final image prompt. Kept separate from the art
// director's creative prompt so the fox and brand colour are guaranteed on every
// image even if the text model underplays them.
//
// The fox is required but deliberately not the subject, and the orange is an
// accent: when both were framed as the centre of the image, every cover came out
// as the same heroic orange fox portrait whatever the music was.
const BRAND_DIRECTIVE =
  `Brand rules: exactly one fox appears somewhere in the scene, drawn in the ` +
  `same medium and style as everything else (never a sticker or logo on top). ` +
  `It does not have to be the subject, but it should be easy to spot: ` +
  `off-centre or in the foreground, sharing the frame with the scene. Use ${BRAND_ACCENT} only as a small ` +
  `accent; the rest of the palette follows the music. Absolutely no text, ` +
  `letters, words, numbers, signatures, watermarks or logos anywhere in the image.`;

export interface CoverArtResult {
  /** Raw base64 of a JPEG (no `data:` prefix) — ready for Spotify's upload API. */
  jpegBase64: string;
  /** The art-direction prompt that produced it, for display / regeneration. */
  prompt: string;
  /** 1024px JPEG bytes, for downloads. not sent to spotify */
  fullJpeg: Buffer;
}

/**
 * Both steps run through the gateway, so a single key configures the feature.
 * Callers check this to hide the feature instead of surfacing a runtime failure.
 */
export function isCoverArtConfigured(): boolean {
  return Boolean(process.env.AI_GATEWAY_API_KEY);
}

function summariseTracks(tracks: PlaylistTrack[]): string {
  return tracks
    .slice(0, MAX_TRACKS)
    .map((track) => `${track.name} — ${track.artists.join(", ")}`)
    .join("\n");
}

/** Ask the model to read the room and write a single vivid image prompt. */
async function buildArtDirection(
  playlistName: string,
  tracks: PlaylistTrack[],
  vibePrompt?: string | null,
): Promise<string> {
  const { text } = await generateText({
    model: gateway.languageModel(PROMPT_MODEL),
    prompt:
      `You are an art director creating cover art for a music playlist.\n\n` +
      `Playlist name: "${playlistName}"\n` +
      (vibePrompt?.trim()
        ? `The owner describes the vibe as: "${vibePrompt.trim()}"\n`
        : "") +
      `\nTracks:\n${summariseTracks(tracks)}\n\n` +
      // Decide concrete things first. Asked only for "mood and energy", the
      // model drew abstract fire and lightning in a generic digital-painting
      // style for every genre.
      `Before writing, decide these for yourself:\n` +
      // The name and the songs answer different questions. Judged by the name
      // alone, a "Working Out" playlist of house music got a smartwatch in a
      // gym; by the songs alone it would lose what the playlist is for.
      `1. Purpose: what the playlist name (and the owner's description, if ` +
      `any) says it's for: an activity, a time of day, a place or a feeling.\n` +
      `2. Sound: the genre and era of the tracks, judged from the songs. If ` +
      `they mix styles, find what they share.\n` +
      // Illustrated only: in testing, photographic covers put a realistic fox
      // next to a parked car and read as stock photos, and 3D renders came out
      // looking like product adverts.
      `3. Medium: an illustrated style that suits the genre and era, such as ` +
      `1970s airbrush, a screen-printed gig poster, a cut-paper collage, a ` +
      `risograph print, a pulp paperback painting, retro anime cel art, ` +
      `woodcut or gouache. Not a photograph or 3D render, and don't default ` +
      `to a generic digital painting.\n` +
      // No example scenes: the model copied them into its answer even when
      // told not to. Gear and gadgets made covers look like adverts and
      // brought screens full of interface text with them.
      `4. Scene: one specific place or moment where the purpose and the sound ` +
      `meet, so the cover shows both what the playlist is for and what it ` +
      `sounds like. Show ` +
      `people, places and moments, not equipment, gadgets, devices or ` +
      `screens. Not abstract energy, fire, lightning or swirls.\n` +
      // Covers are mostly seen as small thumbnails, where dim, empty scenes
      // turned to mud in testing.
      `5. Palette and lighting that come from the music and its era, bold ` +
      `enough to read as a small thumbnail: strong contrast, saturated colour ` +
      `and one clear focal point. Avoid dim, murky or mostly empty frames.\n` +
      `6. The fox: this is cover art for PlaylistFox, so exactly one fox ` +
      `appears, but it serves the scene rather than being its subject. Put it ` +
      `where it fits naturally, off-centre or in the foreground, sharing the ` +
      `frame with the scene. It should be easy to spot once you look, not ` +
      `hidden. Avoid a fox standing in the centre facing the viewer.\n\n` +
      `Then write one image-generation prompt of 3–5 sentences for a square ` +
      `cover: the medium first, then the scene and composition, then palette ` +
      `and lighting, then where the fox is. Include ${BRAND_ACCENT} as a small ` +
      `accent, not the main colour.\n\n` +
      `Rules: describe colours in words only, never as hex codes or numbers. ` +
      `The image must contain no text, letters, words or logos, so no signs, ` +
      `band names, model names or badges on cars, or writing on posters, shirts ` +
      `or instruments. Don't name specific product models either, since the ` +
      `image model paints names as text. The artwork fills the whole square ` +
      `edge to edge, with no border, frame or poster edges. Don't depict ` +
      `or name real musicians, and don't recreate real album covers. Output ` +
      `only the prompt itself, nothing else.`,
  });

  return text.trim();
}

/**
 * Render the prompt with Nano Banana. It's a language model that emits images,
 * so the picture comes back as a file on the result rather than from a dedicated
 * image endpoint. Ask for the image modality explicitly and grab the first one.
 */
async function renderCover(prompt: string): Promise<Uint8Array> {
  const { files } = await generateText({
    model: gateway.languageModel(IMAGE_MODEL),
    prompt,
    providerOptions: {
      google: { responseModalities: ["IMAGE"] },
    },
  });

  const image = files.find((file) => file.mediaType?.startsWith("image/"));
  if (!image) {
    throw new Error("The image model returned no image.");
  }

  return image.uint8Array;
}

/** Downscale and compress to a JPEG that fits Spotify's 256 KB cover limit. */
async function toSpotifyJpeg(bytes: Uint8Array): Promise<string> {
  // Spotify recommends ~640px covers. Step quality down until it fits, cloning
  // the resized pipeline each try so re-encoding doesn't compound.
  const resized = sharp(Buffer.from(bytes)).resize(640, 640, { fit: "cover" });

  for (const quality of [82, 72, 62, 52, 42]) {
    const out = await resized.clone().jpeg({ quality }).toBuffer();
    if (out.byteLength <= MAX_BYTES) return out.toString("base64");
  }

  // Extremely busy image: drop to a smaller canvas as a last resort.
  const small = await sharp(Buffer.from(bytes))
    .resize(400, 400, { fit: "cover" })
    .jpeg({ quality: 45 })
    .toBuffer();

  return small.toString("base64");
}

async function toFullJpeg(bytes: Uint8Array): Promise<Buffer> {
  return await sharp(Buffer.from(bytes))
    .resize(1024, 1024, {
      fit: "cover",
    })
    .jpeg({ quality: 85 })
    .toBuffer();
}

/**
 * Generate cover art for a playlist from its tracks. Does not upload anything —
 * the caller shows a preview and uploads on confirmation.
 */
export async function generatePlaylistCover(input: {
  playlistName: string;
  tracks: PlaylistTrack[];
  vibePrompt?: string | null;
}): Promise<CoverArtResult> {
  const artDirection = await buildArtDirection(
    input.playlistName,
    input.tracks,
    input.vibePrompt,
  );

  // The brand clause is appended deterministically, so the fox and accent don't
  // depend on the text model remembering the instruction.
  const prompt = `${artDirection}\n\n${BRAND_DIRECTIVE}`;

  const imageBytes = await renderCover(prompt);

  const [jpegBase64, fullJpeg] = await Promise.all([
    toSpotifyJpeg(imageBytes),
    toFullJpeg(imageBytes),
  ]);

  return { jpegBase64, prompt, fullJpeg };
}
