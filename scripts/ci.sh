#!/usr/bin/env bash
# Same script locally and in CI, run inside the devenv shell. Scope: see STATUS.md.
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
step() { printf '\n== %s\n' "$1"; }

step "Nix formatting"
alejandra --check "$root/devenv.nix"

cd "$root/transposed-grid"
step "Dependencies"
npm ci --no-audit --no-fund
step "Build"
npm run build
step "Browser tests"
npx stencil test --e2e

step "CI: all green"
