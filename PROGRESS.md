# Progress

Source brief: `chess-project-brief.md` (Burmese Chess Coach). Build one phase at a time and demo each.

## Decisions

- **Vite + React + TypeScript + Tailwind** instead of Next.js: everything runs in the browser (Stockfish WASM), so a static SPA is smaller and simpler. Deploys to Vercel as a static site.
- **TypeScript 6.0**, not 7: typescript-eslint supports `<6.1`.
- **Stockfish (Phase 1):** lite single-threaded build, lazy-loaded only on Analyse/Play. Needs no COOP/COEP headers. Stockfish is GPL — licence fit for the client deliverable to be confirmed with IT/legal.
- **Burmese:** UI text and templates are drafted with `needsReview: true`; glossary chess terms stay empty until a native speaker fills them. Missing Burmese falls back to English with a dotted amber underline.
- **Git:** local only for now; no remote or Vercel project connected yet.
- **Responsive for phone, tablet and desktop**, designed phone-first. Home: 1 column → 2 (`sm`) → 3 (`lg`), max width 5xl. Later screens (board + move list/coach panel) should sit side by side on desktop and stack on phones.
- All dependencies pinned exactly (`.npmrc` `save-exact=true`).

## Done

### Phase 0: Setup
- Vite 8, React 19, Tailwind 4, ESLint 10 (typescript-eslint, react-hooks), Vitest 5.
- i18n: `src/i18n/en.json` (English, keyed), `my.json` (`{ text, needsReview? }` per key), `translate()` / `term()` with English fallback, `<T k="…">` component. Language choice saved in localStorage; default Burmese.
- Noto Sans Myanmar, self-hosted, Myanmar subset only (~47 KB per weight, 400 + 700).
- `src/i18n/glossary.json`: 54 chess terms, Burmese empty.
- Build-time checks (`pnpm validate`, run first by `pnpm build`): en/my key parity and placeholders, glossary shape, concept graph (duplicates, unknown prerequisites/lessons, cycles).
- `NEEDS_REVIEW.md` is generated from the data; the build fails if it is stale (`pnpm review:update` regenerates it).
- Responsive placeholder home page (phone/tablet/desktop) with language switch.

## Next: Phase 1 — Paste a game
- Add `chess.js`, `react-chessboard`, `react-router`, `stockfish` (pinned; check Stockfish lite download size).
- Engine wrapper (Web Worker, queue, `analyse(fen, depth)`), per-position cache.
- PGN input, board, move list and navigation.
- Move classification by centipawn loss (defaults 50/100/300, configurable), beginner labels instead of numbers.

## Commands
- `pnpm dev` · `pnpm build` · `pnpm test` · `pnpm lint` · `pnpm typecheck` · `pnpm review:update`
