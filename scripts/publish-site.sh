#!/usr/bin/env bash
# Builds the documentation site and commits it on gh-pages, keeping the 1.x documentation under /archive/.
# Nothing leaves the machine without --push.
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"
npm run build:packages
npm run build:site

git fetch origin gh-pages
# Always on top of what is published.
base="$(git rev-parse origin/gh-pages)"

# A temporary folder of its own: nothing in the repository is deleted.
out="$(mktemp -d)"
cp -R site/dist/. "$out/"
# GitHub Pages would otherwise skip the folders starting with an underscore.
touch "$out/.nojekyll"

mkdir "$out/archive"
# The first time, the whole old site becomes the archive; afterwards, the archive is carried over.
if git cat-file -e "$base:archive" 2>/dev/null; then
  git archive "$base:archive" | tar -x -C "$out/archive"
else
  git archive "$base" | tar -x -C "$out/archive"
fi

index="$(mktemp -u)"
GIT_INDEX_FILE="$index" git --work-tree="$out" add -A -f .
tree="$(GIT_INDEX_FILE="$index" git write-tree)"
commit="$(git commit-tree "$tree" -p "$base" -m "Site de documentation, depuis $(git rev-parse --short HEAD)")"
git update-ref refs/heads/gh-pages "$commit"
echo "Branche gh-pages prête ($(git rev-parse --short gh-pages)). Contenu : $out"

if [[ "${1:-}" == "--push" ]]; then
  git push origin gh-pages
else
  echo "Rien n'a été poussé. Pour publier : bash scripts/publish-site.sh --push"
fi
