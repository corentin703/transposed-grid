import starlight from '@astrojs/starlight';
import { defineConfig } from 'astro/config';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  site: 'https://corentin703.github.io',
  base: '/transposed-grid',
  trailingSlash: 'always',
  // Pages import the READMEs and the example sources, which live outside the site.
  vite: { server: { fs: { allow: [fileURLToPath(new URL('..', import.meta.url))] } } },
  integrations: [
    starlight({
      title: 'transposed-grid',
      description: 'A headless, virtualized transposed grid, to compare technical data.',
      defaultLocale: 'root',
      locales: { root: { label: 'English', lang: 'en' } },
      social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/corentin703/transposed-grid' }],
      // Wrapped code needs no horizontal scrolling, which the keyboard could not reach.
      expressiveCode: { defaultProps: { wrap: true } },
      customCss: ['./src/styles/site.css'],
      sidebar: [
        { label: 'Getting started', link: '/getting-started/' },
        {
          label: 'Demos',
          items: [
            { label: 'Comparison', link: '/demos/comparison/' },
            { label: 'Editing', link: '/demos/editing/' },
            { label: 'Large volume', link: '/demos/large-volume/' },
            { label: 'Rich cells', link: '/demos/rich-cells/' },
            { label: 'Pinned groups and theme', link: '/demos/pinned-groups/' },
          ],
        },
        {
          label: 'Guides',
          items: [
            { label: 'Comparing', link: '/guides/comparison/' },
            { label: 'Sorting and selecting', link: '/guides/sorting-selection/' },
            { label: 'Editing', link: '/guides/editing/' },
            { label: 'Customizing', link: '/guides/customization/' },
            { label: 'Keyboard and accessibility', link: '/guides/accessibility/' },
            { label: 'Migrating from 1.x', link: '/guides/migration/' },
          ],
        },
        { label: '1.x documentation (archive)', link: '/archive/', attrs: { rel: 'external' } },
        {
          label: 'Reference',
          items: [
            { label: 'Web component', link: '/reference/element/' },
            { label: 'React', link: '/reference/react/' },
            { label: 'Angular', link: '/reference/angular/' },
            { label: 'Core', link: '/reference/core/' },
          ],
        },
      ],
    }),
  ],
});
