> **Update (Phase 4):** Code execution no longer uses a Piston-compatible service or `VITE_EXEC_API_URL`.
> Python, C and C++ now run through Judge0 via a Supabase Edge Function. See **PHASE4.md**.
> The rest of this file describes Phase 3 and is kept for reference.

# CODE CLUB — Phase 3 (Code Corner · Visual Lab · Learning Nook)

> **Verification status — please read.** This phase was written in an environment with **no internet**, so
> `npm install`, `npm run build` and a browser were **not available**. The production build has **NOT been run**
> and the UI has **NOT been opened in a browser**. What *was* checked is listed at the bottom. Please run the
> commands below on your machine and tell me about any error you see.

## Run it locally (VS Code)

1. Unzip `code-club-phase3.zip`, then in VS Code: **File → Open Folder…** and choose the `code-club` folder.
2. Open the terminal: **Terminal → New Terminal**.
3. Make sure Node 18+ is installed: `node -v`.
4. Create your environment file (skip if you already have a working `.env`):
   - copy `.env.example` to `.env` and fill in your existing Supabase values
   - the variable names are unchanged: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
5. Install and start:
   ```bash
   npm install
   npm run dev
   ```
   Open the URL it prints (usually http://localhost:5173).
6. Check the production build (this is the step I could not run):
   ```bash
   npm run build
   npm run preview
   ```

## New routes (all public, like the old placeholder pages)

| Route | Page |
|---|---|
| `/spaces/code-corner` | Code Corner (Blossom) |
| `/spaces/visual-lab` | Visual Lab (Bubbles) |
| `/spaces/learning-nook` | Learning Nook home (Buttercup) |
| `/spaces/learning-nook/:path/lesson/:lesson` | a lesson (e.g. `python/loops`) |
| `/spaces/learning-nook/:path/quiz` | a path quiz (`python`, `c`, `javascript`) |

The existing navbar Spaces dropdown, the landing-page buttons and the loading animation already link to
`/spaces/<id>`, so they now open the real pages. Each space also has a switcher bar (Home + the three spaces).
**Refresh on deep links:** `npm run dev` / `npm run preview` handle this automatically. A static host needs a
"rewrite all routes to index.html" rule (Netlify `_redirects`: `/*  /index.html  200`; Vercel: a rewrite).

## Code execution (Code Corner)

| Language | How it runs |
|---|---|
| **JavaScript** | In your browser inside an isolated **Web Worker** created from a `data:` URL (opaque origin: no access to the page, cookies, localStorage or your Supabase session; network APIs removed; stops after 4 s; output capped). Student code is never run with `eval` in the app. |
| **Python, C, C++** | Need an **external execution service**. **None is bundled and none is configured.** Without one, the console clearly says the code was *not* run. No output is ever faked. |

To enable Python / C / C++, run a **Piston-compatible** service and put its URL in `.env`:

```
VITE_EXEC_API_URL=http://localhost:2000/api/v2/piston
```

The app calls `POST {URL}/execute` with `{ language, version:"*", files:[{name, content}], stdin }` and reads
`compile` / `run` (`stdout`, `stderr`, `code`, `signal`) from the reply. Things to know:
- Your browser calls the service directly, so the service must allow your site's origin (**CORS**). If you see
  "Could not reach the execution service", check that it is running and allows CORS (a small reverse proxy can add it).
- Student code is sent to that service. Use one you trust/host yourself, and do not expose an open one publicly.
- Restart `npm run dev` after editing `.env`.

## Files added

```
src/components/character/   characterAssets.ts · useCharacter.ts · CharacterCompanion.tsx   (shared character system)
src/components/spaces/      SpaceShell.tsx · SpaceLoading.tsx
src/components/code/        HighlightedCode.tsx
src/components/codecorner/  CodeEditor · LanguageSelector · ConsolePanel · ChallengePanel
src/components/visuallab/   VisualCodePanel · StageView · StatePanels · PlaybackControls
src/components/learningnook/ LessonView · QuizRunner · QuestionCard · ProgressBar · AchievementList · AchievementToast
src/pages/spaces/           CodeCorner.tsx · VisualLab.tsx · LearningNook.tsx
src/context/NookContext.tsx progress + achievements + Buttercup (localStorage)
src/hooks/usePlayer.ts      Visual Lab play/pause/step logic
src/data/                   codeCorner.ts · visualizations.ts · src.ts · learning/{types,python,c,javascript,index}.ts
src/lib/                    highlight.ts · progress.ts · storage.ts · compareOutput.ts · consoleLines.ts
src/lib/execution/          index · runJavaScript · runRemote · workerSource · hints · types
src/styles/spaces.css       all styling for the three spaces
public/assets/characters/   11 NEW transparent PNGs (see below)
PHASE3.md                   this file
```

**Files changed:** `src/App.tsx` (3 routes, lazy loading, page titles), `src/main.tsx` (one CSS import),
`.env.example` (one optional commented line). Authentication, Supabase, Navbar, Home, branding: untouched.

**Dependencies added: none.** (The editor is built in-house; no CodeMirror/Monaco.)

**Character artwork.** Only some expressions were transparent. I made `*-cutout.png` versions of 11 more
*existing* pictures by removing their backgrounds (originals untouched):
blossom `happy · thinking · confused · celebrating`, bubbles `idle · confused · celebrating · amazed`,
buttercup `confident · surprised · annoyed`. Edges are automatic cut-outs, so look closely at them and tell me if
any need touching up. States without a perfect pose reuse a close one (e.g. Bubbles *thinking* uses her
question-mark pose). The mapping is in `characterAssets.ts`.

## Features

- **Code Corner:** language pills, real editable editor (syntax colours, line numbers, active line, Tab/Shift+Tab,
  auto-indent, Ctrl/Cmd+Enter to run, Esc then Tab leaves the editor), Run/Reset, console with status and beginner
  error tips, optional stdin box, 5 challenges with **real test cases** ("Check my solution"), progress remembered
  in `localStorage`.
- **Visual Lab:** Variables, If/Else (try age 12 / 18 / 25) and For loop, with Play, Pause, Next, Previous, Reset,
  a step slider, speed control, highlighted code line, variable table, output panel and explanations.
  These are guided, pre-built animations, not a general Python interpreter.
- **Learning Nook:** 3 paths × 8 lessons, lesson pages with a knowledge check, a 5-question quiz per path
  (submit, feedback, explanation, score, retry, next), progress per path, 5 achievements
  (First Step, Curious Mind, Getting Stronger, Quiz Star, Path Finisher).

## Database / SQL

**None needed.** Learning progress and challenge completion are stored in the browser's `localStorage`
(keys `code-club:learning-progress:v1`, `code-club:code-corner:v1`). They are per browser, not per account.
Syncing to Supabase would need new tables, which I did not assume or create.

## What was actually verified (and what was not)

Verified here (Node, no browser):
- All 81 `.ts/.tsx` files parse (esbuild).
- A partial strict TypeScript check of the new code using *stand-in* type declarations for React/router/lucide.
  Real types may still reveal errors I couldn't see.
- 272 logic checks, all passing: the JavaScript worker script (output, `readLine`, errors, timers, top-level await,
  network removed, output cap), the syntax highlighter, error hints, achievements/progress/persistence, the
  visualization step data, quiz data integrity, **every lesson's "expected output" executed with real
  Python / gcc / Node**, and **reference solutions for all 5 challenges in all 4 languages** pass their tests.

NOT verified:
- `npm install`, `npm run build`, the Vite dev server.
- Rendering and interaction in any browser (layout, responsiveness, animations, focus handling, the editor's
  caret alignment, mobile keyboards), accessibility testing and Supabase sign-in/out after my changes.
- That a `data:` URL Worker is allowed in every browser / your deployment's Content-Security-Policy
  (if blocked, the console says so; it never falls back to `eval`).
- Python/C/C++ execution through a real service.
