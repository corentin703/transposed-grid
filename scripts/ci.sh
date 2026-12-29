#!/usr/bin/env bash
# Same script locally and in CI, run inside the devenv shell. Scope: see STATUS.md.
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
step() { printf '\n== %s\n' "$1"; }

step "Nix formatting"
alejandra --check "$root/devenv.nix"

cd "$root"
step "Packages: dependencies"
npm ci --no-audit --no-fund
step "Packages: build"
npm run build
step "Packages: types, tests included"
npm run typecheck
step "Packages: lint"
npm run lint -- --max-warnings=0
step "Packages: tests"
npm test
step "Examples: same browser scenario on vanilla, React and Angular"
npm run e2e

cd "$root/transposed-grid"
step "Legacy grid: dependencies"
npm ci --no-audit --no-fund
step "Legacy grid: build"
npm run build
step "Legacy grid: browser tests"
npx stencil test --e2e

step "CI: all green"
