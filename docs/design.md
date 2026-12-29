# Conception — cœur headless virtualisé

Date : 2026-12-29. Statut : **approuvé**. « `dev` » désigne ici l’ancien code, au commit `97d8c06`.
« (mon choix) » signale une décision que je propose et qui n'a pas été discutée.

## 1. Intention

Vitrine de compétences, à partir d'un besoin réel : comparer des données techniques dans un MES, avec des
milliers d'enregistrements. La bibliothèque doit être **utilisable en production** dans des projets réels.

## 2. Objectifs et limites

**Objectifs**
- Grille verticale (un enregistrement par colonne, un champ par ligne), virtualisée sur les deux axes.
- Cœur sans DOM ; web component indépendant de tout framework ; adaptateurs headless React et Angular.
- API `<transposed-grid>` à peu près rétrocompatible avec `dev`, avec guide de migration.
- Tout est testé ; démo agréable à lire et à utiliser.

**Hors périmètre** : serveur et pagination distante (tout est en mémoire), ajout et suppression d'enregistrements,
filtre d'en-tête (déclaré dans `dev`, jamais réalisé), autres frameworks.

**Ce qui serait un échec** : un rendu qui ralentit avec le nombre d'enregistrements ; un adaptateur qui impose
son HTML ou son style ; une rupture d'API absente du guide de migration.

## 3. Approches

| Approche | Pour | Contre |
|---|---|---|
| Hybride : garder le composant Stencil, extraire la logique, envelopper | Rétrocompatibilité presque gratuite | Virtualiser impose de réécrire le rendu ; rien de headless pour React et Angular |
| Cœur neuf, React et Angular enveloppent le web component | Un seul rendu | Plus de headless |
| **Cœur neuf, web component et adaptateurs posés dessus (retenue)** | Virtualisation écrite une fois ; vraiment headless ; composant autonome | Trois affichages à tenir à parité |

## 4. Architecture

```
core ── element   <transposed-grid>, Stencil, runtime inclus, prêt à l'emploi
     ├─ react     hook, l'utilisateur écrit le HTML
     └─ angular   fonction d'injection et directives, l'utilisateur écrit le HTML
```

| Paquet | Fait | Ne fait pas |
|---|---|---|
| `core` | données, tri, groupes, sélection, édition, dimensions, fenêtre visible | DOM, style, framework |
| `element` | affichage, recyclage des cellules, templates, barre d'outils, style par défaut | logique métier |
| `react`, `angular` | lien avec le framework, mesure de la zone, attributs d'accessibilité et géométrie | HTML imposé, style décoratif |

## 5. Cœur

### Vocabulaire
Celui de `dev` partout : `rows` (champs), `items` (enregistrements), `primaryKey`, `dataField`, `caption`,
`groups`, `fixedGroups`.

### Contrat
`createTransposedGrid(options)` renvoie un contrôleur :
- `setOptions`, `subscribe` ;
- `setViewport({ scrollLeft, scrollTop, width, height })` ;
- `getWindow()` : lignes visibles (champ ou en-tête de groupe, position, hauteur, épinglée ou non), colonnes
  visibles (`key`, `item`, position, largeur, rang), dimensions totales ;
- actions : tri, sélection, édition (commencer, modifier, valider, annuler), repli d'un groupe, largeur de colonne ;
- évènements annulables, mêmes charges utiles que dans `dev`.

Le cœur ne construit **jamais** toutes les cellules : une cellule n'existe que dans la fenêtre visible.
`createGrid`, écrit en J1-B1, fait l'inverse (2 millions de cellules pour 10 000 × 200) et utilise un autre
vocabulaire : **il est à remplacer**. Ses règles sur les clés (absentes, invalides, en double) et leurs tests restent.

### Virtualisation et dimensions
- Tailles **déclarées**, jamais mesurées dans le contenu. Valeurs par défaut (mon choix) : colonne 150 px,
  ligne 32 px, colonne d'en-têtes 200 px ; surchargées par `defaultDimensions`, `headerDimensions` et
  `row.dimensions`, bornées par les min et max.
- Redimensionnement de colonne conservé (`allowResize`).
- Marge de rendu autour de la fenêtre (mon choix) : 3 lignes et 3 colonnes.
- Comme dans `dev`, les lignes sans groupe puis les groupes fixes restent en haut. (mon choix) S'ils dépassent la
  moitié de la hauteur disponible, ils défilent avec le reste, sinon une grille sans groupes ne défilerait pas.
- La cellule en cours d'édition reste affichée, même hors de la fenêtre.
- La zone de défilement doit avoir une hauteur (`height` pour l'élément, CSS pour les adaptateurs).

### Comportements repris de `dev`
- Tri par clic sur l'en-tête, alternance croissant puis décroissant, selon `allowSorting`. Avec des `rows`
  explicites, `allowSorting` se déclare par ligne. (mon choix) Les valeurs vides vont à la fin.
- Sélection `none`, `single`, `multiple`, « tout sélectionner », `selectAction`.
- Édition au clic ou double clic, `Tab`, `Entrée`, `Échap`, validation, `optionRowName`.
- Sans `rows`, les champs sont déduits du premier enregistrement.
- Erreurs : clé primaire absente ou en double, avec un code stable.

### Défauts corrigés, non reproduits
- La valeur d'origine d'une modification vient du bon enregistrement.
- Les libellés d'édition fournis ne sont plus écrasés par l'anglais.
- Le bouton de suppression factice disparaît.

## 6. Web component `<transposed-grid>`

- **Propriétés** : `rows`, `items`, `primaryKey`, `groups`, `fixedGroups`, `editing`, `selection`, `height`,
  `toolbar`, `toolbarTemplate`, `checkboxTemplate`, `allowSorting`, `allowHeaderFiltering` (accepté, sans effet),
  `striped`, `defaultDimensions`, `headerDimensions`, `tableClass`, `focusedRowPrimaryKeyValue` (accepté, sans
  effet comme dans `dev`).
- **Évènements** : `itemClick`, `itemDoubleClick`, `itemHovering`, `itemContextMenu`, `headerClick`,
  `headerContextMenu`, `editionStarted`, `editionValidation`, `editionEnded`, `save`, `cancel`,
  `itemSelectionChange`, `groupToggled`, `contentRendered`.
- **Méthodes** : `saveEdit`, `cancelEdit`, `redraw` (elles renvoient une promesse).
- **Enregistrement** : `defineCustomElements()`.
- **Templates** : mêmes signatures, avec `constructor`, `destructor`, `focus`. Ils sont appelés à chaque entrée
  d'une cellule dans la fenêtre, donc plus souvent qu'avant.
- **Écrit avec Stencil** (décidé le 2026-12-29, pour la lisibilité du code).
- **Style** : pas de Shadow DOM ; balise `<style>` insérée par Stencil. Une politique de sécurité de contenu
  stricte demande un nonce (`setNonce` ou `<meta name="csp-nonce">`). Les variables
  `--transposed-table-*` et les classes principales (`.cell_header`, `.cell-selected`, `.cell-striped`,
  `.cell-updated`, `.group_header`, `.table_container`) sont conservées.

### Ruptures prévues (guide de migration, `docs/migration.md`)
- Plus de dimensionnement automatique selon le contenu.
- La structure `table` / `tr` / `td` disparaît : les sélecteurs CSS qui en dépendent sont à revoir.
- Les éléments internes (`item-cell`, `default-cell-template`, `grid-toolbar`…) ne sont plus publiés.
- Appels de templates plus fréquents : ils ne doivent pas garder d'état.

Le guide est complété dans le même commit que toute rupture découverte ensuite.

## 7. Adaptateurs

Forme validée le 2026-12-29 :

```tsx
const grid = useTransposedGrid({ rows, items, primaryKey: 'ref' });
// grid.visibleRows, grid.visibleColumns, grid.viewportProps(), grid.canvasProps(),
// grid.rowProps(row), grid.headerProps(row), grid.cellProps(row, column)
```

```ts
protected readonly grid = injectTransposedGrid(() => ({ rows, items: this.items(), primaryKey: 'ref' }));
// <div [tgViewport]="grid"> <div tgCanvas> <div [tgRow]="row"> <div tgHeader> <div [tgCell]="column">
```

Les options changent de façon réactive. Les évènements sont des fonctions dans les options (`onSave`, etc.). (mon choix)

## 8. Accessibilité

`role="grid"`, `aria-rowcount`, `aria-colcount` et rangs réels malgré la virtualisation ; focus visible et conservé
au défilement ; contrôle axe-core. La navigation aux flèches vient en J2.

## 9. Performance (mon choix, chiffres à valider)

Jeu de référence : 10 000 enregistrements × 200 champs en 10 groupes, fenêtre 1280 × 720.

| Mesure | Seuil | Vérification |
|---|---|---|
| Cellules dans le DOM | 1 000 au plus | navigateur, dans `make check` |
| Initialisation du cœur | < 200 ms | test unitaire |
| Calcul de la fenêtre au défilement | < 4 ms | test unitaire |
| Tri d'un champ | < 100 ms | test unitaire |
| Défilement | pas de tâche > 50 ms | mesure locale, notée dans `STATUS.md` |

Les seuils de durée en CI sont multipliés par 3, pour éviter les échecs dus à la machine.

## 10. Exigences de production (mon choix)

| Exigence | Vérification |
|---|---|
| Versionnage sémantique et journal des changements | `CHANGELOG.md`, contrôlé à la publication |
| Le paquet publié s'installe et fonctionne | test qui installe l'archive (`npm pack`) dans un projet vierge |
| Versions des frameworks encore maintenues, pas seulement la dernière | même test sur la plus ancienne annoncée |
| Aucune donnée interprétée comme du HTML | test avec des valeurs contenant du balisage |
| Pas de fuite mémoire : templates détruits, écouteurs retirés | test après défilement et retrait de l'élément |
| Import possible sans DOM (rendu serveur) | test d'import sous Node |
| Navigateurs : deux dernières versions de Chrome, Edge, Firefox et Safari | scénario navigateur sur Chromium, Firefox et WebKit |
| Un template qui échoue ne casse pas la grille | test ; l'erreur est signalée dans la console |

Les seuils de performance (§9) et l'accessibilité (§8) en font partie. La publication n'a lieu qu'une fois ces
contrôles verts.

## 11. Tests

Unitaires sur le cœur ; intégration de `element`, `react` et `angular` dans un DOM simulé ; un même scénario
Playwright et axe-core sur les trois exemples ; une vérification de types de la surface publique reprise de `dev`.

## 12. Laissé au réalisateur

Découpage interne des fichiers, structure de l'état, stratégie de recyclage, noms des classes nouvelles,
outils de l'exemple Angular.

## 13. Ouvert, sans bloquer le jalon 1

Noms de publication npm. Proposition : l'élément reste `transposed-grid` en version 2. Le site de démo et la mise en
évidence des écarts relèvent du jalon 3.
