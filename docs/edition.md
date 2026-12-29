# J2-C : édition (déroulé validé le 2026-12-29)

## Repris de l'ancien composant
- `editing: { allowUpdating, startEditAction, optionRowName, texts }` : rien n'est modifiable par défaut ; réglage
  global, puis par ligne (`row.editing`), puis par item (`item[optionRowName]`).
- Ouverture au clic (défaut) ou au double-clic ; ouvrir un éditeur ne sélectionne pas l'item.
- `Entrée` valide la cellule. `Tab` valide et passe au champ modifiable suivant **vers le bas**, puis à l'item
  suivant. `Ctrl+Z` rend la valeur d'origine.
- Les modifications restent en attente jusqu'à `saveEdit()` ou `cancelEdit()` ; les cellules changées portent
  `cell-updated`.
- Évènements `editionStarted`, `editionValidation`, `editionEnded`, `save`, `cancel` (annulable), avec les mêmes
  charges utiles (`updated`, `data`, `original`).
- Éditeur personnalisé par ligne : `editionCellTemplate`, avec `onValueChange` et `focus`.

## Ce qui changerait (à valider)
1. **`Échap` abandonne la saisie en cours** et revient à la valeur d'avant l'ouverture. Avant, il validait comme
   `Entrée`.
2. **Le type est conservé** : un nombre reste un nombre (champ numérique), un booléen devient une case à cocher.
   Avant, tout devenait du texte.
3. **Validation avec message** : l'application peut fournir un texte, affiché et annoncé. Une saisie refusée garde
   l'éditeur ouvert.
4. **Les données reçues ne sont jamais modifiées.** La grille garde un brouillon par clé ; si l'application fournit de
   nouveaux items, les modifications en attente des items encore présents sont conservées.
5. **Rien ne bouge pendant la saisie** : pas de nouveau tri avant enregistrement, et la ligne en cours reste visible
   même avec « uniquement les différences ». La mise en évidence des écarts suit les valeurs saisies.

## Découpage
- Cœur : droits, brouillon, cellule en cours, validation, ordre de `Tab`, enregistrement et abandon.
- Web component, React, Angular : éditeur par défaut et branchement clavier.
- Démo : un onglet « Édition » avec boutons « Enregistrer » et « Abandonner » propres à la page.

## Hors de cette case
- Boutons intégrés à la grille : barre d'outils (J2-F).
- Ouvrir un éditeur sans souris : il faut des cellules atteignables au clavier (J2-E).
- Ajout et suppression d'items : absents aussi de l'ancien composant.

## Où vivent les modifications en attente
- **Dans la grille (proposé)** : comme avant ; l'application ne reçoit que le résultat à l'enregistrement.
- Dans l'application : chaque frappe lui est signalée et elle renvoie les items à jour. Plus souple, mais chaque
  intégration doit réécrire brouillon, abandon et valeurs d'origine, et la compatibilité serait rompue.
