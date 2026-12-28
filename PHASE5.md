# CODE CLUB · Phase 5: About, Reviews & Feedback, Contact

> **Verification status. Please read first.**
> This was built in a sandbox with **no internet and no browser**. `npm install`, `npm run build` and the pages in a real browser were
> **NOT run**, so I have **not seen** how the pages look, and I have **not clicked** any button. What *was* tested (rendering of the real
> components to HTML, all the form/validation/submission logic, links, assets, accessibility wiring, plus every earlier suite) is listed in section 12.
> Please run the build, look at the three pages on desktop and a phone, and tell me what needs adjusting.

Three new pages were added to your existing site. Nothing else was redesigned or replaced. Only **2 existing files** were edited (`App.tsx`, `main.tsx`; section 2).

---

## 1. New files

```
src/pages/About.tsx · Reviews.tsx · Contact.tsx
src/styles/pages.css                         all styling (every class starts with "pg-")
src/components/common/   CharacterTrio · Doodles (SVG art) · FloatingDoodles · SpeechBubble · SectionHeading
                         Reveal · FAQAccordion · FormParts (field, error summary, notices, submit button) · PageLoading
src/components/about/    AboutSections.tsx   (mission, companions, spaces, "what makes us different")
src/components/reviews/  RatingSelector · ChipSelect · FeedbackForm · CommunityReviews · ReviewCard · StarRow · ratingData
src/components/contact/  ContactForm · CreatorCard · CategoryCards
src/data/                companions.ts · creator.ts · faqs.ts
src/services/            types.ts · feedbackService.ts · contactService.ts · reviewsService.ts   (typed, no backend)
src/lib/validation/forms.ts · src/lib/submission.ts · src/lib/mailto.ts · src/lib/scroll.ts
src/hooks/useSubmission.ts
PHASE5.md
```

## 2. Existing files modified (the whole list)

| File | Change |
|---|---|
| `src/App.tsx` | +3 lazy imports and +1 loading component; the three `ComingSoon` placeholders for `/about`, `/reviews`, `/contact` now render the real pages; 3 page titles. The `ComingSoon` fallback for unknown routes, all space routes and all auth routes are untouched. |
| `src/main.tsx` | +1 line: `import "./styles/pages.css"`. |

Not touched: `.env`, `package.json` (**no new dependencies**), the navbar, landing page, sign-in/up, Supabase, Judge0/Edge Function, Code Corner, Visual Lab, Learning Nook, character components, global CSS.

## 3. Routes

`/about`, `/reviews`, `/contact` (these already existed in your navbar, which linked to the placeholder, so **no navbar edit was needed**). The footer's and navbar's existing links, the Spaces dropdown and the mobile menu are unchanged.

## 4. About page

1. **Hero:** "Meet Your New Favourite Coding Playground!", your supporting lines, **Explore Our Spaces** (scrolls to the spaces section and moves focus there), and Blossom, Bubbles and Buttercup standing together with a gentle idle float; each changes expression when hovered.
2. **Why We Created Code Club:** your text, Blossom (thinking pose) and the speech bubble "Understanding code should be more fun than memorising it!".
3. **Our Mission:** three cards (Understand, Don't Memorise / Learn by Doing / Grow with Confidence) with icons and blue / green / pink accents.
4. **Your Coding Companions:** three portrait cards (roles, badges and descriptions as written) whose expression changes on hover.
5. **Three Spaces. One Coding Adventure.:** Code Corner, Visual Lab, Learning Nook with features and buttons linking to `/spaces/code-corner`, `/spaces/visual-lab`, `/spaces/learning-nook` (the real routes; no duplicates). Uses the existing small `CharacterHead` faces.
6. **Not Just Another Coding Website:** four benefit cards.
7. **Ready to Make Coding Fun?:** **Let's Get Started!** goes to the landing page (`/`).

## 5. Reviews & Feedback page

- **Hero** "Your Thoughts Make Us Better!" with the three girls smiling (medium size, hover to celebrate).
- **Interactive rating:** five big stars, each with its number, description and a small character expression (1 Bubbles confused, 2 Blossom thinking, 3 Buttercup neutral, 4 Bubbles happy, 5 Blossom celebrating). Hovering or focusing a star fills the stars up to it, animates the star, and shows a reaction panel with a larger character and a friendly message; choosing keeps the selection visible. Messages are always kind (e.g. for 1: "Thank you for being honest! Tell us what went wrong and we'll work on it."). Built on real radio buttons, so **arrow keys, Tab and screen readers work**; each option is announced like "4 out of 5 stars: Really Good", and the chosen message is announced politely. On phones the five options stack vertically with large tap targets.
- **What Did You Enjoy Most?:** nine multi-select chips (checkboxes underneath) with coloured selected states and a check that pops in; a live "3 of 9 selected" count.
- **Tell Us More!:** name, email, feedback, suggestions, "Would you recommend CODE CLUB?" as three big buttons (Yes / Maybe / Not yet), your exact placeholders, character counters, and the **SEND MY FEEDBACK** button. The overall rating and the chosen chips are shown in the form as a summary.
- **Validation:** name (2-80 characters), valid email, rating, recommendation and feedback (10-2,000 characters) are required; suggestions are optional (max 1,000). Messages are specific and kind, appear next to each field and in a summary at the top (with links that jump to each problem), are announced to screen readers, and the first problem gets keyboard focus. Re-checking happens live after the first attempt.
- **Sending:** loading state ("SENDING…", button disabled), **duplicate sends are prevented**, and there is an error state with retry.
- **Success screen** ("YAY! YOUR FEEDBACK HAS REACHED US!", Blossom celebrating, rising stars and hearts) is shown **only if the service reports that it really received the feedback**.
- **A Little Love From Our Learners:** responsive review cards (name, stars with a text alternative, text, optional date, small bow/bubble/bolt decoration). With no data it shows **"You're the first to share your Code Club story!"** and a SHARE MY STORY button. **No reviews are ever invented.** A switch, "Preview the card design with sample reviews", shows three made-up cards, each tagged **SAMPLE**, under a banner saying they are not real; it is off by default.

## 6. Contact page

- **Hero** "Let's Talk!" with the girls in a different arrangement and speech bubbles ("Need some help?", "Have an idea?", "I'm listening!").
- **Drop Me a Message:** full name, email, subject (six options), message; same validation, loading, error and duplicate-send protection; the success screen ("Message received! Thanks for reaching out!" with Bubbles smiling) appears **only on a real success**.
- **A Little About the Creator:** see section 7.
- **How Can I Help?:** four cards. "Write about this" pre-selects the subject in the form, scrolls there and puts the cursor in the message box; the Technical Support and Collaboration cards also offer "or email me" (the real address only).
- **Quick Questions?:** seven-question accordion, one open at a time, animated, with arrow-key / Home / End navigation. Your answers are used word for word, except #6, which describes the real behaviour (below).
- **Keep Learning. Keep Exploring. Keep Coding!:** EXPLORE CODE CLUB goes to `/`.

**FAQ #6 "Do I need an account?"** says: you can explore the website, Visual Lab and Learning Nook without signing in, and run JavaScript in Code Corner too; Python, C and C++ run on a secure server and need you to sign in; learning progress is saved in your own browser. This matches the current app (Phase 3-4).

## 7. Creator details

Name **SAHANA M** (shown in capitals in the creator card, written as "Sahana M" in the sentence), a "CREATOR OF CODE CLUB" badge, a monogram "S" ring made of CSS (no photo, no stock image), and your text exactly as supplied, with the closing line "Made with curiosity, creativity, and lots of code. ♡".

| Link | Exact value used |
|---|---|
| Email | `mailto:sahana.muthuselvam@gmail.com` (Lucide `Mail`) |
| GitHub | `https://github.com/sahana24-10` (Lucide `Github`) |
| LinkedIn | `https://www.linkedin.com/in/sahana-m-346b04420/` (Lucide `Linkedin`) |

GitHub and LinkedIn open in a new tab with `rel="noopener noreferrer"`. The values live in one file, `src/data/creator.ts`. A test confirms no other email address, phone number or external link appears on the page.

## 8. Character assets reused

Only the transparent `*-cutout.png` files already in `public/assets/characters/` (including the ones made in Phase 3): Blossom `idle, happy, excited, thinking, confused, celebrating`; Bubbles `idle, happy, excited, confused, amazed, celebrating`; Buttercup `idle, confident, surprised, annoyed, celebrating`; plus your existing `CharacterHead` faces. The pose list is in `src/data/companions.ts` and a test checks every file exists. **To avoid repeating the same pictures**, About uses idle poses in the hero, *different* poses in the portrait cards, Blossom-thinking in the story, small faces on the spaces cards and none in the mission/benefit cards; Reviews uses small expression faces in the rating and one large reaction image; Contact uses another arrangement with speech bubbles.

## 9. New visual assets

No new image files. Seven **original inline SVG** decorations were drawn in `Doodles.tsx` and are reused as accents: Blossom's **bow** and **heart**, Bubbles' **bubble** and **sparkle**, Buttercup's **lightning bolt** and **star**, and a **flower**. They are used in floating decorations, card corners, dividers, the empty state, success bursts and the creator card, all hidden from screen readers.

## 10. Animations and interactions

Existing Motion library only: scroll-reveal for sections (once), spring hover on the three heroes, star "pop" and a character reaction swap in the rating, chip/recommend pop, animated FAQ open/close, speech-bubble pop-in, success bursts, a spinner on sending, and a few slow floating decorations. **Reduced motion is respected** (Motion's `useReducedMotion` plus a CSS rule that switches the page's animations and transitions off).

## 11. Backend placeholders and limits

No backend was created, and no Supabase tables, SQL, Edge Functions or secrets were added.

- `src/services/feedbackService.ts`, `contactService.ts` and `reviewsService.ts` each export a typed service with `connected: false`. They honestly answer **"unavailable"**, so **today nothing is saved or sent and no success screen can appear**.
- Both forms say so up front ("Heads up: … sending isn't connected yet"), and after an attempt show **"Your feedback/message was NOT sent. Everything you typed is still here"** with an **"EMAIL IT TO SAHANA INSTEAD"** button that opens the visitor's own email app with a draft (nothing is sent by the website).
- To connect a backend later: implement the `submit` / `list` function in the service file and flip its `*_BACKEND_CONNECTED` constant. The UI already handles `ok`, `unavailable`, `network` and `rejected` results, and the success screens, with no component changes. Typed data models are in `src/services/types.ts` (`Review`, `FeedbackSubmission`, `ContactSubmission`, ...).

## 12. Tests actually performed

All run in Node without a browser. React's server renderer rendered the **real components**; `react-router-dom`, `motion` and `lucide-react` were replaced by minimal stand-ins because they could not be installed.

| Check | Result |
|---|---|
| **Phase 5 suite: 287 checks** | all pass |
| About / Reviews / Contact pages | every heading and paragraph you specified is present; exactly one `h1` and one `main#main` per page; ids unique; every `label for` has a target; no `undefined` / `NaN` in the markup |
| Routes and links | spaces cards link to the 3 real space routes; both final CTAs go to `/`; the spaces anchor exists |
| Images | every `<img>` on all pages points at a file that exists in `public/`; every image has an `alt` attribute; every companion expression file exists |
| Creator | name, email, GitHub and LinkedIn URLs exact, external links have `target="_blank"` and `rel="noopener noreferrer"`; the real email is the only email on the page; no phone number; only the two external links |
| Rating | 5 options in the right order with the right labels, expressions and kind messages; all three characters appear; radios have "N out of 5 stars: label" names |
| Chips / recommendation | 9 checkboxes, 3 radios; toggling adds/removes (multi-select) |
| Validation | 40+ cases for email format, name, rating, recommendation, feedback length, whitespace-only text, contact subject, trimming of submitted data, "first error in page order" |
| Honest services | the real services return `unavailable` and the flow never reaches `success`; a **mock** service returning `ok` reaches `success`; network failure, rejection, exceptions and malformed results never show success; no internal error text leaks |
| Duplicate sends | three rapid clicks → exactly one submission; no re-send after success; retry works after a failure; reset works |
| Community states | loading, error, empty, real reviews, sample preview (every card tagged SAMPLE; banner), date optional, real reviews take priority over the sample switch |
| FAQ | 7 items, one open, answers exact, account answer matches real behaviour |
| TypeScript | strict check of all new code with stand-in declarations: clean (the stand-ins are not the real types) |
| Regression | all earlier suites re-run and still pass: JavaScript tracer 126, Python tracer 128, error explainer 95, Visual Lab samples 28, Learning Nook content 427, Edge Function 45, Phase 3 regression 336. The diff against your Phase 4 ZIP shows only `App.tsx` and `main.tsx` changed among existing files. |

### NOT tested (please check)
- `npm install` and **`npm run build`** (not run).
- **Anything visual:** how the pages look, spacing, font rendering, overlaps, clipped decorations, speech-bubble placement, the trio arrangement at each width, desktop/laptop/tablet/phone layouts, horizontal overflow.
- **Real interaction in a browser:** hover/tap reactions of the rating, chip clicks, accordion animation and keyboard moves, form focus handling, scroll-to behaviour, touch behaviour, the animations themselves.
- Screen reader and keyboard-only testing (the markup is wired for it, but I could not run it).
- Sign-in, Code Corner, Visual Lab, Learning Nook and Judge0 *in a browser* after these changes (their code was not touched, and their logic suites pass).
- Contrast was chosen with the project's existing deep colours but not measured.

## 13. Remaining issues / things to review

1. The first look at the three pages in a browser. I expect small spacing and size tweaks (the trio sizes and the bubble positions are the likeliest).
2. The Bubbles "happy" and "excited" cutouts are lower-resolution than the others, so I used them mostly small.
3. Nothing is delivered until a backend exists (by design, section 11).
4. FAQ answer #6 is the only one I wrote differently from your text (to describe the real behaviour).
5. "Reviews" shows the empty state until a real data source is connected.

## 14. Run it in VS Code

1. Unzip `code-club-phase5.zip`; in VS Code choose **File → Open Folder…** and pick the `code-club` folder.
2. Open the terminal (**Terminal → New Terminal**). You need Node 18+ (`node -v`).
3. Keep your existing `.env` (the names are unchanged), or copy `.env.example` to `.env` and fill in your Supabase values.
4. Run:
   ```bash
   npm install
   npm run dev
   ```
   Open the printed address (usually http://localhost:5173) and visit `/about`, `/reviews` and `/contact` (or use the navbar).
5. Check the build (not run by me):
   ```bash
   npm run build
   npm run preview
   ```
6. For a hosted site, remember the "rewrite all routes to `index.html`" rule so refreshing `/about` etc. works (see `PHASE4.md`, section 2.7).
