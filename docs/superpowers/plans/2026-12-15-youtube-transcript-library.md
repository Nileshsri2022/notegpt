# YouTube Transcript Library Swap — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the hand-rolled YouTube transcript scraper in `server/api/youtube/transcript.post.ts` with the `youtube-transcript-api` npm library, keeping the response shape, title/duration extraction, and the cache intact.

**Architecture:** The endpoint keeps its `extractVideoId` → cache → try/catch skeleton and the page-scrape used only for `title`/`duration`. The fragile caption-track discovery + XML parsing (lines 62–91, and `parseCaptionsXml`) are replaced with a single `YoutubeTranscript.fetchTranscript(videoId)` call. The library returns auto-generated captions as a fallback, satisfying the chosen option (b).

**Tech Stack:** Nuxt server routes, TypeScript, `youtube-transcript-api`.

**Spec:** `docs/superpowers/specs/2026-12-15-youtube-transcript-library-design.md` (short design approved in conversation: swap scraper → library, keep title/duration + cache, allow auto-caption fallback).

## Global Constraints

- Do not change the response shape: `{ transcript, title, duration, videoId, language }`.
- Keep the cache read/write (`cacheGet`/`cacheSet` on `yt:${videoId}`) exactly as-is.
- No new app-level test framework — this repo has none. Verify via manual dev-server smoke test.
- Only add the one dependency `youtube-transcript-api`.

## Review Focus

- A video with only **auto-generated** captions (no manual ones) must still return a transcript — the library's default behavior must be verified.
- A video with **no captions at all** must error with a clear 404 message, not crash.
- An invalid/missing URL must still short-circuit in `extractVideoId` before the library is called.

---

### Task 1: Install `youtube-transcript-api`

**Files:**
- Modify: `package.json` (dependency added)

- [ ] **Step 1: Install the dependency**

Run: `npm i youtube-transcript-api`
Expected: package added to `dependencies` in `package.json`.

---

### Task 2: Rework the transcript handler

**Files:**
- Modify: `server/api/youtube/transcript.post.ts`
- Delete: the `parseCaptionsXml` function (bottom of the file) — now unused.

**Interfaces:**
- Consumes: `YoutubeTranscript.fetchTranscript(videoId: string): Promise<Array<{ text: string; start: number; duration: number }>>` from `youtube-transcript-api`.
- Produces: unchanged `{ transcript: string, title: string, duration: string, videoId: string, language: string }`.

- [ ] **Step 1: Import the library**

Add at top of file, after the cache import:
```ts
import { YoutubeTranscript } from 'youtube-transcript-api'
```

- [ ] **Step 2: Replace the caption block with the library call**

Delete lines 62–91 (the `captionTracks` discovery through `parseCaptionsXml(captionsXml)`). Replace with:
```ts
const segments = await YoutubeTranscript.fetchTranscript(videoId)
const transcript = segments.map((s) => s.text).join(' ')
```
Keep the existing `!transcript` guard that throws `500 'Failed to parse captions'` (or the library's own error, whichever surfaces first). Set `language` accordingly — since the library doesn't expose the selected track language, keep `language: 'en'` default, or infer from the first segment if the library provides it (verify at implementation).

- [ ] **Step 3: Verify compile & import path**

Run: `npx nuxi typecheck` (or `npm run build` if typecheck unavailable)
Expected: no import/type errors.

- [ ] **Step 4: Smoke test via dev server**

Run: `npm run dev`, then:
```
curl -X POST http://localhost:3000/api/youtube/transcript -H "Content-Type: application/json" -d '{"url":"https://www.youtube.com/watch?v=dQw4w9WgXcQ"}'
```
Expected: JSON containing `transcript` (non-empty string), `title`, `duration`, `videoId`, `language`.

- [ ] **Step 5: Verify auto-caption fallback (option b)**

Pick a video known to have only auto-generated captions (no manual ones) and repeat the curl. Expected: still returns a non-empty `transcript`. If the library's default does not include auto-generated captions, add the documented option (e.g. `{ lang: 'en' }` or the auto-generated flag) so they are included — verify against the library's README.

- [ ] **Step 6: Delete dead code**

Remove the `parseCaptionsXml` function and the now-unused caption-related variables. Keep `formatDuration` (still used for `duration`).

- [ ] **Step 7: Commit**

```bash
git add package.json server/api/youtube/transcript.post.ts
git commit -m "feat: use youtube-transcript-api lib for transcript fetching"
```
