# Journal des changements

Versionnage sémantique. Les quatre paquets partagent la même version.

## 2.0.0 (non publiée)

Réécriture complète. Voir [`docs/migration.md`](docs/migration.md) pour les changements cassants.

- Cœur headless sans framework (`transposed-grid-core`), virtualisé sur les deux axes.
- Web component `transposed-grid` (Stencil 4) ; `transposed-grid-react` devient un hook headless ; nouvel
  adaptateur `transposed-grid-angular`.
- Tri, sélection, édition avec validation, barre d'outils, cellules au rendu libre, groupes repliables et épinglés.
- Comparaison à une référence et « uniquement les différences ».
- Clavier complet (une seule étape de tabulation) et redimensionnement des colonnes.
