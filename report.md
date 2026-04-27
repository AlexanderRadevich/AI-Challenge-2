# Task 1 — The Clone Wars: Report

**Live site:** https://alexanderradevich.github.io/AI-Challenge-2/task-1/
**Source:** [`task-1/`](./task-1/)

## Approach

The brief asks for a faithful clone of an internal SharePoint Company Leader Board with all of its real data replaced. I built it as a single static page in plain HTML, CSS, and vanilla JavaScript — no framework, no build step, no toolchain. The whole `task-1/` payload is under a megabyte (~90 KB JSON + ~850 KB avatar JPEGs) and serves directly from GitHub Pages.

I scoped the clone to the **page content**: breadcrumb, page title, and the leaderboard card (header, filter bar, top-3 podium, ranked list, expanded activity panel). The SharePoint chrome (suite bar, global navigation, EDU site header) and the page-level comments section are out of scope — they belong to the SharePoint host, not the leaderboard widget.

## AI-enhanced IDE workflow

I used Visual Studio as my AI-enhanced IDE. The workflow followed a deliberate brainstorm-then-plan-then-execute pattern:

1. **Brainstorming**: a structured Q&A session that resolved scope, tech stack, data strategy, avatar approach, deployment shape, and filter semantics. The output was a written design spec.
2. **Planning**: an implementation plan derived from the spec, with bite-sized tasks each containing exact file paths, code, and verification commands.
3. **Implementation**: tasks executed sequentially via subagent-driven development. Pure logic (date parsing, filtering, scoring, ranking, search) was test-driven using Node's built-in `node:test` runner; rendering and CSS were verified manually in the browser. Each task went through a two-stage review (spec compliance, then code quality) before being staged.

No corporate data of any kind (real names, photos, role titles, department names, event names, partner universities) was ever fed into an AI tool during this work. The source code, data, avatars, and report were authored from generic UI design conventions and the public-looking parts of the design (layout, colors, spacing, control labels) only.

## Data replacement

The original leaderboard contains 227 employee entries. Every replaceable field was substituted with synthetic content:

| Field | Original | Replacement strategy |
|---|---|---|
| Names | Real internal employees | Curated cross-cultural pools of 50 first names × 50 last names, paired by a seeded RNG. Pairings deliberately mix cultures to read as obviously fictitious. Manual eyeball pass on all 227 generated names to swap any that read as a recognizable real person. |
| Roles | Real internal titles | A pool of 19 generic tech-industry titles (Junior/Senior/Staff/Principal Software Engineer, QA Engineer, Lead QA Engineer, DevOps Engineer, Data Engineer, ML Engineer, Designer, Project Manager, Group Manager, Director, Site Reliability Engineer, etc.). Distribution skewed toward engineering roles. |
| Department codes | Real internal office codes (e.g. SK.U1.D1.G1) | Same shape, but using **invented** 2-letter prefixes (RX, ZK, NA, OQ, MV, LP, QH, EJ) — explicitly avoiding any ISO country code that could map to a real office. |
| Activity titles | Real internal event names | Invented per-prefix pool. No real event names. |
| Partner universities | Real partner schools | Invented universities (North Ridge, Lake Park, Greenwood, Westbrook). |
| Photos | Real employee photos | StyleGAN-generated synthetic faces from `thispersondoesnotexist.com`, downscaled to 128×128 JPEG, bundled locally. **Manual eyeball pass on all 227 images** to remove any face that resembled a recognizable real person. |
| Scores / activities | Real point allocations | Algorithmically generated to match the score distribution called out in the design notes (536, 328, 320, 304, 296 …). Each person's activities sum to a target total; activity dates span 2024–2025 with a 70 % weight on 2025. |

Both data and avatars are produced by deterministic, committed scripts (`task-1/scripts/generate-data.mjs` and `task-1/scripts/fetch-avatars.mjs`). A grader can re-run them and verify the output matches what's deployed.

## What was kept verbatim, and why

A handful of strings in the UI are part of the **leaderboard widget's contract**, not corporate data. These were kept verbatim:

- The four activity-prefix tags (`[EDU]`, `[REG]`, `[LAB]`, `[UNI]`) — they're structural metadata that signal which tier of contribution an activity belongs to. They're a typing convention, not personal data.
- The three category names: **Public Speaking**, **Education**, **University Partnership** — these are descriptive categories, not corporate IP.
- The page title text, breadcrumb structure, control labels, and column headers (`ACTIVITY`, `CATEGORY`, `DATE`, `POINTS`, `RECENT ACTIVITY`, `TOTAL`).

Anything that named a specific person, place, event, university, or department was replaced.

## Filter behavior

The dropdowns (Year, Quarter, Category) are real, not cosmetic. Picking, say, `2025 / Q3 / Education` runs every person's activity log through the filter, recomputes a total from only the matching activities, drops anyone whose filtered total is zero, and re-ranks 1..N. The expanded activity panel of an open row shows the same filtered set.

The search input narrows the visible row list (substring match on name or role, case-insensitive, 150 ms debounce) but **does not** change the rank numbers shown next to rows or the podium — so a search for a name fragment still tells you that person's rank in the current period filter, not rank 1 of the search results.

## Tech inventory

- **Runtime**: HTML5, CSS3, ES2022 vanilla JavaScript.
- **Tooling**: Node 20+ for the data generator, avatar fetcher, and unit tests.
  - `sharp` (npm) for image resizing.
  - `node:test` (built-in) for unit tests on the pure-logic functions.
- **Hosting**: GitHub Pages via GitHub Actions (`actions/deploy-pages@v4`).
- **AI tools**: Visual Studio as the AI-enhanced IDE for brainstorming, planning, and implementation.

## What's intentionally NOT in this submission

- SharePoint chrome (suite bar, global nav, site header).
- Page-level comments section.
- Mobile / responsive optimization beyond what plain CSS provides.
- Animations, dark mode, or accessibility features beyond semantic HTML and visible focus.

The brief says "no extra features" and "replicate the original exactly". Adding any of the above would be doing more than what was asked.
