# Repository Guidelines

## Project Structure & Module Organization
- `docs/`: GitHub Pages root. Ships the app.
  - `index.html`: UI layout and Tailwind CDN include.
  - `app.js`: All app logic (no build step).
- `README.md`: Short project overview and live link.

## Build, Test, and Development Commands
- Run locally (no build):
  - Open `docs/index.html` directly in a browser, or
  - `python3 -m http.server -d docs 8000` then visit `http://localhost:8000`.
- Deploy: Push to `main`; GitHub Pages serves from `docs/`.

## Coding Style & Naming Conventions
- Language: Vanilla JS + HTML, Tailwind via CDN.
- Indentation: 2 spaces. Use semicolons. Prefer `const`/`let`.
- Naming: `camelCase` for vars/functions, `UPPER_SNAKE_CASE` for constants (e.g., `ALPHABET`).
- Files: lowercased `kebab-case` or simple names under `docs/` (e.g., `app.js`).
- No bundlers or frameworks; keep zero-build. Keep external deps to trusted CDNs only when necessary.

## Testing Guidelines
- Manual browser testing across mobile and desktop widths.
- Verify flows:
  - Table renders A–Z with 1–26.
  - Practice: range chips, direction toggles, question count (AZ only).
  - Input validation, progress bar, results table, retry/back actions.
- Accessibility: Focus states, ARIA attributes, keyboard-only usage.

## Commit & Pull Request Guidelines
- Commits: Imperative, concise subject (≤72 chars). Example: `Add quiz result table with correctness icons`.
- PRs: Include purpose, screenshots/GIFs of UI changes, and steps to verify locally. Link related issues.
- Scope: Keep PRs small and focused; avoid introducing build tooling.

## Security & Configuration Tips
- Do not embed secrets or API keys; this is a public static site.
- Use relative paths for assets within `docs/`.
- Keep CDN references minimal and pinned to stable versions.

## Architecture Overview
- Single-page app toggling between “Table” and “Practice”.
- Central state object in `app.js` manages view, range, direction, quiz queue, and results.
- Pure DOM APIs; no persistence. Keep logic modular within `app.js` helpers.

