import type { Config } from '@stencil/core';

export const config: Config = {
  namespace: 'transposed-grid',
  outputTargets: [
    {
      type: 'dist-custom-elements',
      // One `defineCustomElements()` for the whole package, with the Stencil runtime bundled in.
      customElementsExportBehavior: 'bundle',
      externalRuntime: false,
      generateTypeDeclarations: true,
    },
  ],
};
