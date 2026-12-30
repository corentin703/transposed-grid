{pkgs, ...}: {
  languages.javascript = {
    enable = true;
    package = pkgs.nodejs_22;
    npm.enable = true;
  };

  packages = [pkgs.alejandra pkgs.gnumake];

  git-hooks.hooks.alejandra.enable = true;

  # Browsers of the e2e scenarios: @playwright/test must match the version of playwright-driver.
  env.PLAYWRIGHT_BROWSERS_PATH = "${pkgs.playwright-driver.browsers}";
  env.PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS = "true";
  env.PLAYWRIGHT_VERSION = pkgs.playwright-driver.version;

  scripts.setup.exec = ''
    set -e
    cd "$DEVENV_ROOT" && npm ci && npm run build
  '';

  # Ports distincts de ceux du parcours e2e, qui lance ses propres serveurs.
  processes = {
    vanilla.exec = "cd $DEVENV_ROOT && npx vite examples/vanilla --port 5301 --strictPort --host 127.0.0.1";
    react.exec = "cd $DEVENV_ROOT && npx vite examples/react --port 5302 --strictPort --host 127.0.0.1";
    angular.exec = "cd $DEVENV_ROOT && npx vite examples/angular --port 5303 --strictPort --host 127.0.0.1";
  };

  enterShell = ''
    echo "node $(node --version) | npm $(npm --version)"
    echo "make setup: install; make dev: examples on ports 5301 to 5303"
  '';
}
