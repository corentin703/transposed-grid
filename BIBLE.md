# Cahier des charges — transposed-grid

## 1. Vision

Vitrine de compétences : partir d'un besoin concret (comparer des données techniques dans un MES) et en faire
un composant réellement utilisable.

C'est une vitrine **et** une bibliothèque utilisable en production dans des projets réels.

## 2. Décisions validées

- Grille **verticale** : un enregistrement par colonne, un champ par ligne (dans l'esprit de la VerticalGrid de DevExpress WebForms).
- **Headless**, 100 % front.
- **Cœur maison** en TypeScript, conçu pour la verticale (pas de TanStack Table).
- Adaptateurs **React** et **Angular**, plus un exemple d'utilisation en **JavaScript sans framework**.
- **Site de démo** agréable à lire et à utiliser.
- **Tout est testé.**
- L'API JavaScript sans framework reste **à peu près rétrocompatible** avec l'existant ; tout changement cassant
  est décrit dans un **guide de migration**.
- **Parité** : une fonction n'est terminée que si elle marche dans les trois exemples (React, Angular, JS), vérifiée par le même scénario navigateur.

## 3. Fonctions de référence (issues de l'ancien composant, commit `97d8c06`)

Tri des enregistrements, groupes de champs repliables ou fixes, sélection, édition en cellule avec validation,
rendu personnalisé des cellules et des cases à cocher, barre d'outils,
redimensionnement des colonnes, en-têtes fixes.

## 4. Proposé, à valider

- Rétrocompatibilité : un élément `<transposed-grid>` reconstruit sur le cœur, reprenant propriétés, évènements et
  méthodes. La référence est l'ancien code, au commit `97d8c06` (décidé le 2026-12-29).
- Site en Astro Starlight ; chaque exemple est une petite application autonome, affichée dans la page à côté de son code.
  Les trois frameworks y sont traités à égalité.
- Démo en ligne : comparaison de fiches techniques, écarts mis en évidence, filtre « uniquement les différences ».
- Web component Stencil et ancien wrapper : supprimés (2026-12-29).

## 5. Hors périmètre pour l'instant

Backend, adaptateurs autres que React et Angular.
