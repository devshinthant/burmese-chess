# Progress

Source brief: `chess-project-brief.md` (Burmese Chess Coach). Build one phase at a time and demo each.

## Decisions

- **Vite + React + TypeScript + Tailwind** instead of Next.js: everything runs in the browser (Stockfish WASM), so a static SPA is smaller and simpler. Deploys to Vercel as a static site.
- **TypeScript 6.0**, not 7: typescript-eslint supports `<6.1`.
- **Stockfish (Phase 1):** lite single-threaded build, lazy-loaded only on Analyse/Play. Needs no COOP/COEP headers. Stockfish is GPL — licence fit for the client deliverable to be confirmed with IT/legal.
- **Burmese:** all text has a Burmese draft marked `needsReview: true`: interface, concept summaries and lesson text (2026-12-07). Chess jargon stays in English inside Burmese sentences, as Burmese players say it (user's request): piece names, Move, Square, File, Rank, Diagonal, Check, Checkmate, Stalemate, Castling, En passant, Promotion, Opening/Middlegame/Endgame, tactic names (Fork, Pin, Skewer…), pawn and file terms, and the move ratings (Best move … Blunder). These glossary entries have `my` equal to the English, with no review flag. Everyday words stay Burmese: piece အရုပ်, capture စား, threat, defend, hint, takeback, white/black, draw, tactics/strategy. Missing Burmese still falls back to English with a dotted amber underline. Known gap: react-chessboard's hidden screen-reader drag instructions are English and can't be set through its options.
- **Git:** local only for now; no remote or Vercel project connected yet.
- **Responsive for phone, tablet and desktop**, designed phone-first. Home: 1 column → 2 (`sm`) → 3 (`lg`), max width 5xl. Later screens (board + move list/coach panel) should sit side by side on desktop and stack on phones.
- All dependencies pinned exactly (`.npmrc` `save-exact=true`).
- **Design system (requested restyle):** shadcn-style. Neutral zinc surfaces, 1px borders, one accent colour (jade `#0f766e`; `#2dd4bf` in dark mode). Semantic tokens live in `src/index.css` (`background`, `foreground`, `muted`, `border`, `primary`…). Shared primitives in `src/components/ui/` (`button()`, `Card`/`CARD`, `Badge`, `Progress`). No shadcn/Radix dependency: plain Tailwind classes.
- **Dark mode:** `.dark` on `<html>` overrides the same tokens. Follows the device until the user picks one in the header (`src/lib/theme.ts`; an inline script in `index.html` prevents a light flash).
- **Burmese size:** `size-adjust: 86%` on the Myanmar `@font-face` scales Burmese glyphs to match Latin text without touching layout.
- **Missing-translation marks** (dotted underline) show only in review mode: add `?review` to the URL (remembered), `?review=0` to turn off.
- **3D knowledge graph:** own SVG renderer (`KnowledgeGraph3D.tsx`, `src/lib/graph/project.ts`) on the same force layout extended with z. No three.js, to keep the bundle small. 3D is the default; 2D stays available (`?view=2d`).

## Done

### Phase 0: Setup
- Vite 8, React 19, Tailwind 4, ESLint 10 (typescript-eslint, react-hooks), Vitest 5.
- i18n: `src/i18n/en.json` (English, keyed), `my.json` (`{ text, needsReview? }` per key), `translate()` / `term()` with English fallback, `<T k="…">` component. Language choice saved in localStorage; default Burmese.
- Noto Sans Myanmar, self-hosted, Myanmar subset only (~47 KB per weight, 400 + 700).
- `src/i18n/glossary.json`: chess terms (Burmese drafted later, see Decisions).
- Build-time checks (`pnpm validate`, run first by `pnpm build`): en/my key parity and placeholders, glossary shape, concept graph (duplicates, unknown prerequisites/lessons, cycles).
- `NEEDS_REVIEW.md` is generated from the data; the build fails if it is stale (`pnpm review:update` regenerates it).
- Responsive placeholder home page (phone/tablet/desktop) with language switch.

### Look and feel (requested during Phase 0)
- Burmese-inspired theme: parabaik-cream ground, lacquer red, gold leaf, acheik wave band; jade and sapphire for graph groups.
- Burmese-friendly type: larger sizes, line height 1.85 for Burmese body text and 1.55 for headings, nothing under 14 px, no all-caps, only weights 400/700.
- Hero illustration: knight-fork board (SVG, no image download).

### Knowledge graph (Phase 5 graph view, pulled forward on request)
- 75 concepts in `src/data/concepts/*.json` (37 at first; 38 added 2026-12-07, each with one prerequisite so the graph grows as branches: draw rules, more tactics, pawn and strategy ideas, endgame technique, basic mates, named openings) (rules, tactics, strategy, game phases; beginner and intermediate) with prerequisites and English summaries.
- Concept ids are glossary term ids, so names come from `glossary.json` (single source of truth). 5 terms added.
- `/graph`: Obsidian-style force-directed view (own ~100-line layout in `src/lib/graph/forceLayout.ts`, tested; no graph library). Drag nodes, pan, wheel and pinch zoom, zoom/fit buttons, hover highlights neighbours, tap selects, search by Burmese or English name, selection in the URL (`?c=fork`).
- Concept card: group, level, summary, "learn first" and "leads to" links.
- Lazy-loaded route (~9 KB gzip). `react-router` added (pinned, MIT) and `vercel.json` SPA rewrite.
- Still to do for Phase 5: progress colouring on the graph and study recommendations (needs Phase 4 progress data), concept examples with FENs (needs chess.js to validate them).

### Phase 1: Analyse a game
- Stockfish 19 lite single-threaded, vendored in `public/engine/` (sha512 checked against npm), run as a Web Worker over UCI (`src/lib/engine/`). Downloaded only on Analyse/Play.
- PGN parsing, move list, board navigation (buttons and arrow keys), evaluation bar, per-position cache, depth 12.
- Move classes by centipawn loss (50/100/300, evaluations capped at ±1000). Beginner mode (default) hides numbers.

### Import from links (requested)
- Paste a Chess.com or Lichess game link, or pick from a username's recent games. Pasting PGN still works (folded away).
- Chess.com has no game-by-id API: the app searches the player's last 3 monthly archives for the game, so the username must be one of the two players.

### Phase 2: Explanations
- Detectors (`src/lib/detectors/`): capture, check, checkmate (incl. back rank), mate threat, hanging piece, fork, pin, castling and losing castling rights, pawn shield, development, centre control, early queen. 20 tests.
- `explainMove()` builds short and detailed explanations from the played move, the engine's best move and its refutation. Every sentence is an i18n template; concept links go to the graph.

### Phase 3: Play the computer
- `/play`: choose colour and level 1–8 (Stockfish skill 0–20, depth 1–13), tap or drag moves, promotion picker.
- Two-step hints: first the idea (from detectors on the engine's best move), then the move arrow.
- Optional blunder warning: checks each move at depth 10 and, if it loses ≥300 cp, explains why and offers take back or play anyway.
- Takeback, resign, result banner, "Review this game" opens the analysis with player names and result.
- `src/lib/progress.ts`: local progress store (mistake counts by concept, completed lessons) for Phases 4–5.

### Phase 4: Lessons (MVP complete)
- Lessons are JSON in `src/data/lessons/`, played by one generic player (`/lessons`, `/lessons/:id`). Schema follows the brief, plus `solution` (one winning line: the last hint shows it as an arrow, and tests replay it) and per-step `expect`/`reply` in the script.
- Success checks in `src/lib/lessons/success.ts` (pure, unit-tested): `checkmate`, `give-check`, `piece-on-square`, `material-gain` (judged after the opponent's reply), `survive-n-moves`.
- Wrong moves (outside the script, or failing the goal) show feedback and a "Try again" that undoes them. Hints are revealed one at a time.
- 18 lessons: knight movement, capture, defending (vs engine), check, mate in one, fork, pin, skewer, back-rank mate, castling, then (added 2026-12-07) promotion, en passant, hanging piece, pawn fork, discovered attack, double check (intermediate), two-rook mate, mate-don't-stalemate. Chained with `next`; progress and unlocks saved locally.
- Build checks: every lesson's concept exists and links back via `relatedLessons`, the start FEN is legal with the learner to move, and every scripted solution actually wins.
- Concept cards link to their lessons, with ✓ when done. Lesson text is listed in `NEEDS_REVIEW.md`.

### Phase 5: Recommendations (in progress)
- Mistakes by concept are counted from analysed games (the learner's side only: from Play, or by matching the saved Chess.com/Lichess username) and from blunder warnings in Play. Each game counts once.
- `recommend()` (tested): the concepts that keep coming up, with a lesson for each, then the next open lesson. Shown as "Study next" on the home page.
- Graph marks concepts as learned (all lessons done) or needs practice (repeated mistakes), in 2D and 3D.

## Next
- Phase 5: concept examples with FENs on mini boards.
- Phase 6: positional detectors and intermediate lessons. Phase 7: famous games.

## Commands
- `pnpm dev` · `pnpm build` · `pnpm test` · `pnpm lint` · `pnpm typecheck` · `pnpm review:update`
