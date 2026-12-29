{
  pkgs,
  lib,
  config,
  ...
}: {
  languages.javascript = {
    enable = true;
    package = pkgs.nodejs_22;
    # transposed-grid : npm (package-lock.json)
    npm.enable = true;
    # transposed-grid-react et exemples/vite-react : yarn v1 (yarn.lock)
    yarn.enable = true;
  };

  packages = [pkgs.chromium pkgs.alejandra pkgs.gnumake];

  git-hooks.hooks.alejandra.enable = true;

  # Le Chrome téléchargé par Puppeteer ne démarre pas sous NixOS.
  env.PUPPETEER_SKIP_DOWNLOAD = "1";
  # Navigateurs du parcours e2e : @playwright/test doit être à la version de playwright-driver.
  env.PLAYWRIGHT_BROWSERS_PATH = "${pkgs.playwright-driver.browsers}";
  env.PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS = "true";
  env.PLAYWRIGHT_VERSION = pkgs.playwright-driver.version;
  env.PUPPETEER_EXECUTABLE_PATH = lib.getExe pkgs.chromium;

  scripts.setup.exec = ''
    set -e
    cd "$DEVENV_ROOT" && npm ci
    cd "$DEVENV_ROOT/transposed-grid" && npm ci
    cd "$DEVENV_ROOT/transposed-grid-react" && yarn install --frozen-lockfile
    cd "$DEVENV_ROOT/exemples/vite-react" && yarn install --frozen-lockfile
    cd "$DEVENV_ROOT/exemples/exemple-api" && npm ci
  '';

  processes = {
    grid.exec = "cd $DEVENV_ROOT/transposed-grid && npm start";
    api.exec = "cd $DEVENV_ROOT/exemples/exemple-api && npm start";
    react-example.exec = "cd $DEVENV_ROOT/exemples/vite-react && yarn dev";
  };

  enterShell = ''
    echo "node $(node --version) | npm $(npm --version) | yarn $(yarn --version)"
    echo "setup : installer les dépendances ; devenv up : lancer les serveurs"
  '';
}
