# STATUS

> Update at the end of each phase. Only verified code counts.

**Active plan**: `plans/jalon-3.md` (milestones 1 and 2 are done).

## State

- **Working branch: `main`**. The previous generation (1.x) is on the `legacy` branch.
- Milestone 1 implemented: virtualized core, web component, React and Angular adapters, three examples.
- Milestone 2 done: sorting, selection, editing, free cell rendering, keyboard, toolbar, resizing.
- Milestone 3: comparison, site (`site/`, `make site`), site publication and production requirements done. Only npm
  is left (after development is finished).
- Site online: https://corentin703.github.io/transposed-grid/ (published with `scripts/publish-site.sh --push`).
- **To decide**: `LICENSE` is LGPL-3.0, the four `package.json` and the previous npm release say MIT.
- Not verified: a real screen reader, touch resizing.
- Web component types: `bundler` resolution required (the files Stencil generates have no extensions).
- `npm audit`: 7 alerts in the site tooling (svgo, through Astro); none in the published packages.
- Shared scenario `e2e/grid.spec.ts`: 9 example × browser combinations (Chromium, Firefox, WebKit from Nix).
  `@playwright/test` must stay at the version of `playwright-driver` (`$PLAYWRIGHT_VERSION`).
- Local scrolling measurement (2026-12-30, headless Chromium, 8 cores, 10,000 items × 201 fields, 240 frames): no
  task over 50 ms on the three examples, 95% of frames within 17.5 ms, 336 cells.
- Web component written with Stencil 4 (request of 2026-12-29: readability).
- TypeScript pinned to 6.0 (required by Angular 22).
- Old code (Stencil, React wrapper, `exemples/`) removed on 2026-12-29. It remains the reference for features:
  `git show 97d8c06:transposed-grid/src/…`.

Run the examples: `make setup`, then `make dev`.
