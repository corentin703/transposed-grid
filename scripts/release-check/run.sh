#!/usr/bin/env bash
# Installs the packages as they would be published in a blank project, with the oldest frameworks announced,
# then checks that they import without a DOM, type-check and render.
set -euo pipefail

root="$(cd "$(dirname "$0")/../.." && pwd)"
# A folder of its own outside the repository, so that nothing resolves from the workspace.
project="$(mktemp -d)"
cd "$root"
# The changelog must describe the version about to be published.
version="$(node -p "require('./packages/core/package.json').version")"
grep -q "^## $version" CHANGELOG.md || { echo "CHANGELOG.md ne décrit pas la version $version"; exit 1; }
for package in packages/core packages/element packages/react packages/angular/dist; do
  npm pack "./$package" --pack-destination "$project" >/dev/null
done

cp scripts/release-check/{server.mjs,browser.mjs,types.ts,tsconfig.json} "$project/"
cd "$project"
echo '{ "private": true, "type": "module" }' > package.json
npm install --no-audit --no-fund ./*.tgz \
  react@18.3 react-dom@18.3 @types/react@18.3 \
  @angular/core@22.0.0 @angular/common@22.0.0 @angular/compiler@22.0.0 @angular/platform-browser@22.0.0 rxjs@7 \
  jsdom typescript@~6.0 >/dev/null

node server.mjs
npx tsc -p tsconfig.json
node browser.mjs
echo "Paquets vérifiés dans $project"
