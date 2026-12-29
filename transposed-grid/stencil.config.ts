import { Config } from '@stencil/core';
import { sass } from '@stencil/sass';
import { reactOutputTarget } from '@stencil/react-output-target';

export const config: Config = {
  namespace: 'transposed-grid',
  outputTargets: [
    // reactOutputTarget({
    //   componentCorePackage: 'transposed-grid',
    //   proxiesFile: '../transposed-grid-react/src/components/stencil-generated/index.ts',
    //   includeDefineCustomElements: true,
    // }),
    {
      type: 'dist',
      esmLoaderPath: '../loader',
      buildDir: 'dist',
    },
    {
      type: 'dist-custom-elements',
      externalRuntime: false,
    },
    {
      type: 'docs-readme',
    },
    {
      type: 'www',
      serviceWorker: null, // disable service workers
    },
  ],
  testing: {
    // Fourni par devenv.nix ; indéfini ailleurs, Stencil choisit alors le navigateur.
    browserExecutablePath: process.env.PUPPETEER_EXECUTABLE_PATH,
  },
  globalStyle: "src/global/variables.scss",
  plugins: [
    sass({
      includePaths: ['node_modules']
    }),
  ]
};
