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
      description: 'Grille transposée headless et virtualisée, pour comparer des données techniques.',
      defaultLocale: 'root',
      locales: { root: { label: 'Français', lang: 'fr' } },
      social: [{ icon: 'github', label: 'GitHub', href: 'https://github.com/corentin703/transposed-grid' }],
      // Wrapped code needs no horizontal scrolling, which the keyboard could not reach.
      expressiveCode: { defaultProps: { wrap: true } },
      customCss: ['./src/styles/site.css'],
      sidebar: [
        { label: 'Démarrer', link: '/demarrage/' },
        {
          label: 'Démos',
          items: [
            { label: 'Comparaison', link: '/demos/comparaison/' },
            { label: 'Édition', link: '/demos/edition/' },
            { label: 'Gros volumes', link: '/demos/volume/' },
            { label: 'Cellules riches', link: '/demos/cellules/' },
            { label: 'Groupes épinglés et thème', link: '/demos/epingles/' },
          ],
        },
        {
          label: 'Guides',
          items: [
            { label: 'Comparer', link: '/guides/comparaison/' },
            { label: 'Trier et sélectionner', link: '/guides/tri-selection/' },
            { label: 'Modifier', link: '/guides/edition/' },
            { label: 'Personnaliser', link: '/guides/personnalisation/' },
            { label: 'Clavier et accessibilité', link: '/guides/accessibilite/' },
            { label: 'Migrer depuis la 1.x', link: '/guides/migration/' },
          ],
        },
        { label: 'Documentation 1.x (archive)', link: '/archive/', attrs: { rel: 'external' } },
        {
          label: 'Référence',
          items: [
            { label: 'Web component', link: '/reference/element/' },
            { label: 'React', link: '/reference/react/' },
            { label: 'Angular', link: '/reference/angular/' },
            { label: 'Cœur', link: '/reference/core/' },
          ],
        },
      ],
    }),
  ],
});
