# Cahier des charges — transposed-grid

## 1. Vision

Vitrine de compétences : partir d'un besoin concret (comparer des données techniques dans un MES) et en faire
un composant réellement utilisable.

## 2. Décisions validées

- Grille **verticale** : un enregistrement par colonne, un champ par ligne (dans l'esprit de la VerticalGrid de DevExpress WebForms).
- **Headless**, 100 % front.
- **Cœur maison** en TypeScript, conçu pour la verticale (pas de TanStack Table).
- Adaptateurs **React** et **Angular**, plus un exemple d'utilisation en **JavaScript sans framework**.
- **Site de démo** agréable à lire et à utiliser.
- **Tout est testé.**
- **Parité** : une fonction n'est terminée que si elle marche dans les trois exemples (React, Angular, JS), vérifiée par le même scénario navigateur.

## 3. Fonctions de référence (issues de l'existant)

Tri des enregistrements, groupes de champs repliables ou fixes, sélection, édition en cellule avec validation,
rendu personnalisé des cellules.

## 4. Proposé, à valider

- Site en Astro Starlight ; chaque exemple est une petite application autonome, affichée dans la page à côté de son code.
  Les trois frameworks y sont traités à égalité.
- Démo en ligne : comparaison de fiches techniques, écarts mis en évidence, filtre « uniquement les différences ».
- Abandon du web component Stencil et du wrapper actuel une fois le remplaçant en place.

## 5. Hors périmètre pour l'instant

Backend, adaptateurs autres que React et Angular.
