# transposed-grid — development protocol

> **The only source of the agent protocol.** `CLAUDE.md` is a symbolic link to this file.
> Short instructions, checkable by a command, no ambiguity.

**Headless** transposed (vertical) grid, front-end only: one record per column, one field per row.
Pure TypeScript core, React and Angular adapters, a technical data comparison demo. Requirements: **`BIBLE.md`**.

## Start — minimal context (in this order, nothing more)

1. Read `STATUS.md`: where the project stands, which plan is active.
2. Read the active plan (`plans/`).
3. Read the relevant section of `BIBLE.md` (`grep -n '^#' BIBLE.md`).
4. Locate the code with a targeted `grep`.
5. Acknowledge: `PROTOCOL LOADED [STATUS ✓ | PLAN ✓]. Mode: LOCKED.`
6. Wait for the instruction, unless a box of the active plan is already approved.

Precedence: `BIBLE.md` > `plans/*` > code > commit messages. A commit is not proof of progress.

## Method

- **One task = one box of the active plan.** Goal in one line, 5 steps at most.
- Autonomy on an approved box; stop when blocked, when ambiguous, when diverging from the BIBLE or before an
  irreversible decision.
- Refactoring, a new dependency, a wider scope: only on explicit request.
- One commit = one intent, as soon as a step is green. Format `<Plan>-<Task>: <summary>`, in French, saying why.
- Work on the `main` branch. The previous generation is kept on `legacy`.
- **No push without being asked** (public repository).
- Say what is tested and what is not. Never claim an unverified success.
- Subagents: bounded, checkable work only; disjoint files; never a commit; review is mandatory.
- **Architect mode** (`Mode Architecte` | `Critique X` | `Propose X`): analysis, 2-3 alternatives, wait for approval.

## Definition of Done

| # | Gate | Proof |
|---|------|-------|
| 1 | Builds without warnings | output of `make build` |
| 2 | Lint and types | output of `make check` |
| 3 | Tests (see *Tests*) | output of `make check`; a fixed bug = a regression test |
| 4 | Really wired | the code is called by the library or the demo, not only by its tests |
| 5 | No placeholder | no stub; otherwise box `[ ]` + `(BLOCKED: reason)` |
| 6 | No duplicate | a `grep` showing no equivalent mechanism existed |
| 7 | Public API documented | every new or changed export is in the package README |
| 8 | Plan ticked and committed | `- [x]` with proof `file:line`, in the same commit |

## Tests — all three required

| Level | Scope | Tool |
|-------|-------|------|
| Unit | core, without a DOM; at least one nominal and one limit case | Vitest |
| Integration | each adapter with its real framework, in a simulated DOM | Vitest |
| E2E | the same scenario on the React, Angular and JS examples, accessibility included | Playwright, axe-core |

## Code rules

- **Language**: English for documentation, code, comments, tests and the public API. Commit messages in French.
- **The core knows neither the DOM nor React**: it computes a model and holds the state. No style in the core or the
  adapters.
- **Vertical first**: fields, field groups and records as columns are the basic notions.
- Strict TypeScript, no `any` in the public API.
- Dependencies: free licences, lightweight, justified.
- Demo: native CSS and tokens (custom properties), no CSS framework; WCAG 2.1 AA accessibility.
- **Made-up data only**: no name, data or screenshot from an employer or a customer.
- No `rm -rf` in scripts; never kill processes by a broad pattern.

## Commands

Everything goes through devenv (`direnv allow` or `devenv shell`). `make help` lists the targets.
