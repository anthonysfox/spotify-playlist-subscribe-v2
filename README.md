<p align="center">
  <img src="/public/logo.png" height="120" alt="PlaylistFox">
</p>

<h1 align="center">PlaylistFox</h1>

<p align="center">
  <a href="https://github.com/anthonysfox/spotify-playlist-subscribe-v2/actions/workflows/test.yml">
    <img src="https://github.com/anthonysfox/spotify-playlist-subscribe-v2/actions/workflows/test.yml/badge.svg" alt="Tests">
  </a>
</p>

A personal Spotify playlist subscription service that lets you create managed playlists which automatically sync new songs from playlists you subscribe to — on a daily, weekly, monthly, or custom schedule.

Also doubles as a place to actually learn things properly: testing, CI/CD, database and system design, AI tool-calling, and the general practices a toy project usually lets you skip.

## How It Works

1. **Create a managed playlist** — a new Spotify playlist the app manages on your behalf, or one you already own
2. **Subscribe to source playlists** — pick any public Spotify playlists as content sources
3. **Set a sync schedule** — choose daily, weekly, monthly, or specific days of the week
4. **Sit back** — the app pulls new tracks from your sources into your managed playlist, and keeps a log of every run

## Features

**Syncing**

- Automatic syncing on a configurable schedule, plus "Sync now" for one playlist or all of them
- Multiple source playlists per managed playlist, with a configurable number of tracks per source
- Append or replace sync modes
- Explicit content filtering, track age limits, and duplicate detection across sources
- Optional **vibe prompt** — an AI curator picks the tracks from each source that best fit a description

**Visibility**

- Run history for every playlist: tracks added, what was skipped and why, and which sources contributed
- An Activity feed across all your playlists

**AI**

- A chat **assistant** that can search playlists, generate new ones from a description, add artists, and manage subscriptions. Every change it proposes shows a confirm card first — nothing happens until you approve it
- **Mood search** — find songs by how they feel ("rainy late-night drive") instead of by name, across every track your playlists have synced
- **Generated cover art** — a cover built from the music inside the playlist, with a small fox somewhere in every scene for branding. Preview as many as you like; nothing changes on Spotify until you apply one
- An **MCP server**, so you can manage your playlists from Claude or any other MCP client, authenticated with personal access tokens that expire after 30, 60, or 90 days

**Also**

- Curated playlist discovery and search
- PWA support

## How Syncing Works

An hourly GitHub Actions job calls `/api/cron/sync`, authenticated with a shared `CRON_SECRET`. The route checks that secret and hands off to the sync engine in `lib/sync/`, which:

1. Finds every managed playlist whose next sync time has passed
2. Syncs them in small batches to stay inside Spotify's rate limits
3. For each playlist, pulls candidates from its sources, applies the filters and optional vibe curation, and adds the result
4. Records the outcome as a `SyncRun` — success, skipped (with a reason), or failed — which is what the run history and Activity feed show

"Sync now" and the immediate sync after subscribing go through the same route with `force=true`, scoped to one user or playlist.

## How Mood Search Works

Every track the sync engine sees is indexed in the background after the run:

1. Look up the track's tags on MusicBrainz (by ISRC) and Last.fm (track and artist tags)
2. If there are enough tags to go on, have Gemini write a short vibe profile from **the tags alone** — never the title or artist, which drown out mood and aren't Spotify's to use for ML
3. Embed the profile with `gemini-embedding-001` and store it in Postgres with pgvector

A search runs a vector query and a full-text query side by side and merges the two rankings with Reciprocal Rank Fusion, then matches the results back to Spotify tracks. Tracks with too few tags are left out rather than given a made-up profile.

## How Cover Art Works

Generation runs on AWS, defined with Terraform in `infra/`. The app queues a job on SQS; a Lambda writes the art direction prompt, generates the image, and saves it to S3. The app polls for the result, and applying a cover copies it to permanent storage served through CloudFront before uploading it to Spotify. It's admin-only for now.

## Tech Stack

| Layer      | Technology                                  |
| ---------- | ------------------------------------------- |
| Framework  | Next.js 15 (App Router)                     |
| Frontend   | React 19, Tailwind CSS 4                    |
| State      | Zustand                                     |
| Auth       | Clerk                                       |
| Database   | PostgreSQL with Prisma ORM, pgvector        |
| AI         | Vercel AI SDK, Gemini, Vercel AI Gateway    |
| Music data | Spotify Web API, MusicBrainz, Last.fm       |
| Cover art  | AWS SQS, Lambda, S3, CloudFront (Terraform) |
| MCP        | `mcp-handler`                               |
| Testing    | Vitest, Docker Postgres for integration     |
| Scheduling | GitHub Actions (hourly cron)                |
| Deployment | Vercel (Fluid Compute)                      |

## Testing

Covered at two levels: unit tests for pure logic — sync scheduling, playlist dedupe/filtering, subscription rules — and integration tests that run against a real, disposable Postgres database to verify behavior a mock can't, like unique constraints and cascading deletes actually firing correctly. Both run in CI on every push and pull request.

## License

This is a personal project. All rights reserved.
