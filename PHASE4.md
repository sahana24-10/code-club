# CODE CLUB · Phase 4

> **Verification status. Please read first.**
> This work was done in a sandbox with **no internet access and no browser**. The production build
> (`npm install` / `npm run build`), the screens in a real browser, the deployed Edge Function and a real
> Judge0 server were **NOT run**. Everything that *could* be tested without those was (see
> [Testing report](#8-testing-report)). Please run the build and the deployment checklist below and tell me about anything that fails.

What's new:

1. **Judge0 instead of Piston**: Python, C and C++ run through a Supabase Edge Function that talks to Judge0. No secrets in the browser.
2. **Visual Lab: "Visualize my code"**: type or paste your own JavaScript or Python and step through what really happens. The three old demos are kept as *Ready-made examples*.
3. **Learning Nook levels**: Level 1 (your existing courses, unchanged) plus Level 2 and Level 3 with 33 new in-depth lessons.
4. **Specific error explanations** in Code Corner (JavaScript, Python, C, C++).

No change was made to the landing page, navbar, sign-in/sign-up, Supabase client or branding. No database tables or SQL are needed.

---

## 1. Run it locally

```bash
npm install        # NOT "npm ci": one new dependency (acorn) was added and package-lock.json will update
npm run dev
npm run build      # please run this and tell me about any error
```

**One new dependency: `acorn`** (a small JavaScript parser, about 40 KB gzipped). It is used (a) by the Visual Lab to read your JavaScript
and (b) lazily in Code Corner to find the exact line of a JavaScript syntax error. No other packages were added.

Your `.env` keeps its existing names (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`). `.env.example` has placeholders only.
**Judge0 needs no `VITE_` variable at all.**

---

## 2. Judge0 setup (Python, C, C++)

```
Browser  →  Supabase Edge Function "run-code"  →  Judge0  →  Edge Function  →  Browser
```

JavaScript is unchanged: it still runs in the browser inside the isolated Web Worker.

### 2.1 Choose a Judge0 instance

| Option | What to know (please check current terms yourself, I could not look them up) |
|---|---|
| **Self-hosted Judge0 CE** (Docker on a server you control) | The software is free, you pay for the server. Read Judge0's installation docs for host requirements (it has historically needed specific Linux/cgroup settings). You control limits and privacy. |
| **Judge0 Cloud / hosted plans** (judge0.com) | Paid plans with an auth token. Check their pricing and limits page. |
| **RapidAPI "Judge0 CE" listing** | Usually has a limited free tier and paid tiers. Check the daily/monthly request caps before relying on it for a class. |
| **Public Judge0 CE test endpoint** (listed in Judge0's docs) | Free for trying things out, but typically rate-limited with no guarantees. Not suitable for real use. |

Every student "Run" (and every test in a challenge check) is **one Judge0 submission**, so estimate:
`students × runs per session × sessions`. A 3-test challenge check = 3 submissions.
**Privacy:** student code is sent to whichever Judge0 instance you pick. Choose one you trust and mention it in your privacy policy.

### 2.2 Credentials

Depending on the option you picked you will have a base URL and one of:

- an **auth token** (Judge0 Cloud / self-hosted with auth) → `JUDGE0_AUTH_TOKEN`, sent as `X-Auth-Token`
- a **RapidAPI key + host** → `JUDGE0_RAPIDAPI_KEY` and `JUDGE0_RAPIDAPI_HOST`, sent as `X-RapidAPI-Key` / `X-RapidAPI-Host`

### 2.3 Store them as Supabase secrets (never in `.env`, never in the website)

```bash
npm install -g supabase            # or use: npx supabase ...
supabase login
supabase link --project-ref YOUR_PROJECT_REF

supabase secrets set JUDGE0_URL=https://your-judge0.example.com
supabase secrets set JUDGE0_AUTH_TOKEN=your-token          # or the two RAPIDAPI ones
supabase secrets set ALLOWED_ORIGINS=https://your-site.example.com,http://localhost:5173
```

All secret names (with defaults) are listed in `supabase/functions/run-code/.env.example`. `SUPABASE_URL` and `SUPABASE_ANON_KEY` are provided to Edge Functions automatically.

### 2.4 Deploy the function

```bash
supabase functions deploy run-code --no-verify-jwt
```

`--no-verify-jwt` is intentional: the function checks the signed-in student itself with `auth.getUser()`, which works with both the older anon key and the new publishable keys. **Anyone not signed in is refused (401).**

### 2.5 What the function does

- **Checks the student is signed in** (Python/C/C++ need an account; JavaScript does not).
- **Validates** the request: language must be `python`, `c` or `cpp`; code ≤ 20,000 characters; input ≤ 5,000; body ≤ 64 KB; unknown fields rejected. Students can never supply a URL or a limit.
- **Looks up language IDs from your instance's `/languages` endpoint** (newest "Python (3.x)", "C (GCC …)", "C++ (GCC …)"), and caches them for 6 hours. IDs are never hard-coded.
- **Limits:** CPU 3 s, memory 128,000 KB by default (tunable with `CPU_TIME_LIMIT_SEC`, `MEMORY_LIMIT_KB`; your instance's own maximums still apply).
- **Rate limit:** 20 runs/minute and 300/hour per student by default (`RATE_LIMIT_PER_MINUTE`, `RATE_LIMIT_PER_HOUR`). This is kept in memory per function instance, so treat it as a best-effort guard; your provider's quota is the real ceiling.
- **Submits, polls** (with back-off, 25 s maximum) and returns the real result.
- **Never logs source code or output**, only the user-id prefix, language, size, outcome and time. No secret or Judge0 URL ever appears in a response.
- The console tells these apart: success, compilation error, runtime error, time limit, memory limit, invalid input, sign-in needed, rate limited, service unavailable, service problem, network problem.
  *Judge0 has no dedicated "memory limit" status; the function reports it when the program's error says so (for example `MemoryError`, `bad_alloc`) or memory reached the limit, otherwise it appears as a runtime error.*

### 2.6 Test it

**A. Directly with curl** (after deploying). Sign in on the website, then in the browser console run:

```js
JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => k.includes("auth-token")))).access_token
```

```bash
curl -i -X POST "https://YOUR_PROJECT.supabase.co/functions/v1/run-code" \
  -H "Authorization: Bearer ACCESS_TOKEN" -H "apikey: YOUR_ANON_KEY" -H "Content-Type: application/json" \
  -d '{"language":"python","code":"print(input().upper())","stdin":"hello"}'
```

Expected: `"outcome":"success"` and `"stdout":"HELLO\n"`. Without the `Authorization` header you should get `401`.

**B. Locally:** `supabase functions serve run-code --no-verify-jwt --env-file supabase/functions/run-code/.env` (needs Docker; create that `.env` from `.env.example`; **never commit it**).

**C. In the website, after deploying** (sign in first), run each of these in Code Corner:

| Language | Try this | Expect |
|---|---|---|
| Python | the starter, then `print(1/0)` | output; then a runtime error with the "divide by zero" explanation |
| C | the starter, then delete a `;` | output; then a compilation error + "missing semicolon" explanation |
| C++ | the starter, then `while(true){}` | output; then "Time limit exceeded" |
| JavaScript | the starter, then `console.log("Hi"` | output; then the `)` explanation naming the line |

Then open **Practice challenges** → *Add Two Numbers* → *Check my solution* in all four languages.

### 2.7 Deploy the website

Build with `npm run build` and host the `dist/` folder as before. For deep links (`/spaces/learning-nook/python/lesson/loops`) a static host needs a "rewrite everything to index.html" rule (Netlify `_redirects`: `/*  /index.html  200`; Vercel: a rewrite). Add your final site address to `ALLOWED_ORIGINS`.

---

## 3. Visual Lab: Visualize my code

Open **Visual Lab → Visualize my code**, choose JavaScript or Python, type or paste code and press **Visualize Code** (or Ctrl/Cmd + Enter).
"Start from an example" only loads text into the editor: every visualization is generated from whatever is in the editor.

**How it works (not canned animations):** your code is parsed (JavaScript: acorn; Python: a small parser written for this project) and executed step by step by a tracing interpreter that records an *event* for each declaration, assignment, array read/write, condition, loop round, call, return and print. Each event stores the line, the whole call stack with every variable's value at that moment, the output so far, an explanation of what/why/how-it-changed, and which array items were touched. Previous Step simply shows the previous recorded event, so going backwards is always exact.

**Safety:** the student's code is never run with `eval` or `new Function`. The tracer runs in a Web Worker (not on the page's main thread) and is stopped after 8 seconds. Every statement, call and loop round is counted: after **30,000 operations** the program is stopped as a probable infinite loop; recursion deeper than **400** calls is stopped; at most **1,200 steps** are shown; code over **6,000 characters** is refused. The interpreter only has a small whitelist of built-ins (no browser, network, file or timer access). **Nothing is sent to any server**: tracing happens in the browser.

**What you see:** call stack with frames (arguments, returning value), variables, arrays as cells (or bars) with **index markers** for variables used as positions (`i`, `j`, `left`, `right`, `low`, `mid`, `high`…) and highlights for items read/written, dictionaries/objects, linked-list chains, condition results (True/False), loop rounds, printed output, and a plain-English explanation per step. Controls: Play, Pause, Next, Previous, Reset, speed, and a step slider.

**Supported (both languages):** variables; numbers, text, booleans, lists/arrays, dictionaries/objects (Python also tuples); `if/else`, `while`, `for`, `for…of/in` (JS), `range` (Py), `break/continue`; functions, recursion, closures, default parameters; list comprehensions and `lambda` (Py), arrow functions (JS); f-strings/template strings; common list/string/dict methods; `Math`/`math`; destructuring swaps. Python's `int` is arbitrary precision and its output formatting follows Python.

**Not supported (clear message instead of a wrong animation, and the visualization does not start):** classes, `try/except`, imports other than `math`, sets and `Map`/`Set`, generators/`async`, `input()`, `this`, regular expressions, `with`, `global/nonlocal`, and any array/string/object method that is not on the supported list. **C and C++ are not visualized**: reliable tracing needs a real debugger-backed service, and I did not want to show invented animations. They can still be *run* in Code Corner.

Because it is an interpreter rather than the real JavaScript/Python engine, rare edge cases (exotic coercions, floating-point formatting quirks) could differ from the real language. 14 sample traces (7 programs × 2 languages) and 76 lesson examples were compared with real Node/Python; see the testing report.

---

## 4. Learning Nook

Three levels: **Level 1 · Fundamentals** (your existing 3 paths × 8 lessons, quizzes and design: untouched), **Level 2 · Intermediate** and **Level 3 · Advanced**.

| Level | Path | Lessons |
|---|---|---|
| 2 | Problem-Solving Patterns | Two Pointers · Sliding Window · Prefix Sum · Fast & Slow Pointers · Hash Maps & Frequency Counting |
| 2 | Data Structures | Stacks · Queues · Linked Lists · Trees · Binary Search Trees · Heaps & Priority Queues |
| 2 | Searching, Sorting & Recursion | Linear Search · Binary Search · Bubble · Selection · Insertion · Merge · Quick Sort · Basic Recursion |
| 3 | Recursion & Backtracking | Advanced Recursion · Backtracking · Backtracking Problems (permutations, N-Queens) |
| 3 | Greedy & Dynamic Programming | Greedy · DP Memoization · DP Tabulation |
| 3 | Graphs | Graph basics · BFS · DFS · Shortest Path (Dijkstra) · Union-Find |
| 3 | Complexity, Bits & Trees | Big O / time & space · Bit Manipulation · Advanced Trees (diameter, level order, LCA) |

Every one of the 33 new lessons has: introduction · what it means · why it's useful · step-by-step how it works · code examples (Python and JavaScript in all; C or C++ in 11) · output · a worked walkthrough · common mistakes · time and space complexity · three practice problems with hints · a knowledge check. Each path has a 4-5 question quiz. 76 examples have a **"Watch this run in Visual Lab"** button that opens that exact code in the visualizer.
Every example's printed output was produced by really running it (Python, Node, gcc, g++), not typed by hand.

**Not covered yet:** a standalone "Arrays and Strings" lesson at Level 2 (arrays and strings are taught in Level 1 and used throughout Level 2), a separate Hash Tables lesson (covered inside *Hash Maps*), Shortest Path beyond Dijkstra (Bellman-Ford / A*), and Advanced-tree topics beyond those listed (AVL / segment trees). Tell me which to add next.

**Progress:** still saved in this browser's `localStorage` under the same key and format as Phase 3. **Existing progress loads unchanged** (tested with Phase 3-format data). One optional field (`lastLesson`) was added for "Continue where you left off". New achievements: *Pattern Spotter*, *Sorting Star*, *Deep Diver* (existing four + *Path Finisher* unchanged). Quiz option order for Levels 2 and 3 is shuffled (the same every time per question) so the right answer is not always "A"; Level 1 quizzes keep their original order. Progress is per browser, not per account; syncing to Supabase would need new tables, which I did not create.

---

## 5. Error explanations (Code Corner)

Under the console you now see: **what went wrong · where (line, column, the line of code) · why · how to fix it · corrected code (only when certain)**. The original technical message stays in the console above it.
Example: `console.log("Hello, World!"` → *"You opened `console.log(` on line 1 but never closed it with `)`. Add a closing `)` at the end of line 1."* with `console.log("Hello, World!");`.

How it works (`src/lib/errors/`): the real message is parsed per language (JavaScript, Python tracebacks, gcc/g++ output), a bracket/quote **scanner** (ignoring strings and comments) finds *which* bracket is unclosed or extra, JavaScript syntax errors are located with the acorn parser, and known messages map to specific explanations (undefined names with "did you mean", const reassignment, undefined properties, recursion without a base case, missing semicolons, missing `#include`, segfaults…). If the message isn't recognised the panel says so honestly and gives general advice instead of guessing; your code is never changed automatically.

---

## 6. Files

**New:** `supabase/config.toml`; `supabase/functions/run-code/{index,handler,judge0,validate,rateLimit}.ts` + `.env.example`; `src/lib/execution/runBackend.ts`; `src/lib/errors/{explain,explainRun,brackets}.ts`; `src/lib/trace/{types,core,jsTracer,pyRuntime,pyTracer,index,traceWorker,traceClient}.ts`; `src/components/visuallab/{MyCodeVisualizer,TracePlayer,TraceStage,ValueView,ProblemNotice,RichText}.tsx`; `src/components/learningnook/DeepLessonBody.tsx`; `src/data/visualizerSamples.ts`; `src/data/learning/{levels,deepHelpers}.ts`, `level2/{patterns,dataStructures,algorithms,index}.ts`, `level3/{recursionDp,graphsEtc,index}.ts`; `PHASE4.md`.

**Modified:** `package.json` (+acorn); `.env.example` (Piston lines removed); `PHASE3.md` (notice); `src/lib/execution/{index,types,runJavaScript}.ts`; `src/lib/consoleLines.ts`; `src/lib/progress.ts`; `src/context/NookContext.tsx`; `src/data/learning/{index,types,python,c,javascript}.ts` (only a `level: 1` field was added to the three Level 1 paths); `src/components/codecorner/{ConsolePanel,LanguageSelector}.tsx`; `src/components/visuallab/VisualCodePanel.tsx`; `src/components/learningnook/LessonView.tsx`; `src/pages/spaces/{CodeCorner,VisualLab,LearningNook}.tsx`; `src/styles/spaces.css` (additions only).

**Removed:** `src/lib/execution/runRemote.ts` (Piston) and `hints.ts` (replaced by the new explainer).

**Untouched:** landing page, navbar, auth, Supabase client, branding, character art and animations.

**Needs from you:** a Judge0 instance (URL + token or RapidAPI key) and the Supabase CLI to set secrets and deploy.

---

## 7. Behaviour changes to be aware of

- Python/C/C++ now need a **signed-in student** (JavaScript does not). Signed-out students see a note with a sign-in link, and the language pills show "sign in".
- Until the Edge Function is deployed, Python/C/C++ show *"service unavailable / not deployed"* in the console (never a fake result).
- Visual Lab opens on **Visualize my code**; the three original demos are the second tab, **Ready-made examples**.

---

## 8. Testing report

### Passed (run in a Node sandbox, no browser)

| Area | Checks | What was verified |
|---|---|---|
| JavaScript tracer | 126 | 17 programs not used as examples: final output identical to real Node; step types, line numbers, per-step snapshots (so Previous works), array read/write highlights, call stack depth, recursion/base-case text, infinite-loop and runaway-recursion stops, event cap, runtime/syntax/unsupported handling, host globals invisible |
| Python tracer | 128 | 21 programs: output identical to real `python3` (incl. `print(end=)`, float formatting, big integers, rounding, dicts, slices, f-strings, lambdas, comprehensions); same step/safety/error checks |
| Visual Lab samples | 28 | the 7 starter programs × 2 languages: each traces without problems and its output equals the real program's (2 checks each) |
| Error explainer | 95 | Real error output from Node, Python 3, gcc and g++ for about 40 different mistakes, including your `console.log("Hello, World!"` example, mapped to line/what/why/fix/corrected code; unknown errors are reported as "not sure" rather than guessed |
| Edge Function + Judge0 client | 45 | Against a mock Judge0 server that **really compiles and runs** code with gcc/g++/python3 and speaks Judge0's wire format: auth, validation, language-ID lookup (two different instance lists), polling, compile/runtime/SIGSEGV/SIGFPE/timeout/memory outcomes, rate limiting, CORS, Judge0 down/busy, no secrets in responses |
| Learning Nook content | 427 | 57 lessons, 103 questions well-formed; Level 1 unchanged; all 94 lesson examples re-run with real Python/Node/gcc/g++ and matching; all 76 "Visual Lab" lesson examples trace and match; Phase 3 progress data loads intact; new achievements; corrupt storage ignored |
| Phase 3 regression | 336 | JavaScript worker script, highlighter, Level 1 lesson outputs, all 5 challenges in all 4 languages |
| Types | n/a | Strict TypeScript check of all new/changed code using *stand-in* declarations for React, router, lucide and Supabase (real ones were not installable). Clean after fixing the genuine errors it found (listed below). All 108 `.ts/.tsx` files also parse. |

Bugs these tests found and that are fixed: `print(..., end=" ")` starting a new line; `round(2.675, 2)` rounding the wrong way; JavaScript tracer missing `JSON`/`new Array(n)`; an unsupported-method call silently returning `undefined`; the correct quiz answer being option A for 76% of questions; a bad "did you mean" for one-letter names; a `callValue` method missing from the Python base class; and TypeScript narrowing errors in the Python parser.

### NOT tested: please test
- `npm install`, `npm run build`, the Vite dev server, and bundling the Web Worker and the lazy `acorn` import with Vite.
- Anything in a real browser: layout and responsiveness of the new panels at desktop/tablet/mobile, animations, focus and keyboard behaviour, the editor on touch devices, console errors, character art in the new states, browser support for module Web Workers.
- The deployed Edge Function with real Supabase auth, a real Judge0 server/provider (pricing, quotas, real status codes and limits), CORS from your real domain, `supabase functions deploy`.
- Sign-in / sign-up / sign-out after these changes (no auth code was touched, but I could not run it).
- Accessibility (screen reader, keyboard-only) beyond the semantic markup used.

---

## 9. Known limitations

- Visualizer: JavaScript and Python only; subsets described in section 3; 1,200 steps, 30,000 operations, 6,000 characters; it is an interpreter, so very rare behaviour could differ from the real engines.
- Judge0 depends on your provider's languages, versions, limits and uptime. Memory-limit detection is best-effort (see 2.5). The in-memory rate limiter is per function instance.
- Code Corner tells students to sign in for Python/C/C++; there is no guest mode for those languages by design (it protects your Judge0 quota).
- Lesson progress is per browser (no database sync).
- `package-lock.json` does not yet include `acorn`; `npm install` adds it.
