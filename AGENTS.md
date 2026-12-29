# transposed-grid — protocole de développement

> **Seule source du protocole agent.** `CLAUDE.md` est un lien symbolique vers ce fichier.
> Instructions courtes, vérifiables par commande, zéro ambiguïté.

Grille transposée (verticale) **headless**, 100 % front : un enregistrement par colonne, un champ par ligne.
Cœur en TypeScript pur, adaptateurs React et Angular, démo de comparaison de données techniques. Cahier des charges : **`BIBLE.md`**.

## Démarrage — contexte minimal (dans cet ordre, rien de plus)

1. Lire `STATUS.md` : où en est le projet, quel plan est actif.
2. Lire le plan actif (`plans/`).
3. Lire la section de `BIBLE.md` concernée (`grep -n '^#' BIBLE.md`).
4. Localiser le code par `grep` ciblé.
5. Accusé : `PROTOCOLE CHARGÉ [STATUS ✓ | PLAN ✓]. Mode: LOCKED.`
6. Attendre l'instruction, sauf case du plan actif déjà validée.

Hiérarchie : `BIBLE.md` > `plans/*` > code > messages de commit. Un commit n'est pas une preuve d'avancement.

## Méthode

- **Une tâche = une case du plan actif.** Objectif en une ligne, 5 étapes au plus.
- Autonomie sur une case validée ; s'arrêter si bloqué, ambigu, en écart avec la BIBLE ou avant une décision irréversible.
- Refactor, nouvelle dépendance, élargissement du périmètre : demande explicite.
- Un commit = une intention, dès qu'une étape est verte. Format `<Plan>-<Tâche>: <résumé>`, en français, qui dit le pourquoi.
- Travail sur la branche `dev`.
- **Aucun push sans demande** (dépôt public).
- Dire ce qui est testé et ce qui ne l'est pas. Jamais de succès non vérifié.
- Sous-agents : travail borné et vérifiable seulement ; fichiers disjoints ; jamais de commit ; relecture obligatoire.
- **Mode Architecte** (`Mode Architecte` | `Critique X` | `Propose X`) : analyse, 2-3 alternatives, attente de validation.

## Definition of Done

| # | Gate | Preuve |
|---|------|--------|
| 1 | Compile, sans avertissement | sortie de `make build` |
| 2 | Lint et types | sortie de `make check` |
| 3 | Tests (voir *Tests*) | sortie de `make check` ; bug corrigé = test de non-régression |
| 4 | Branchement réel | le code est appelé par la bibliothèque ou la démo, pas seulement par ses tests |
| 5 | Zéro placeholder | aucun stub ; sinon case `[ ]` + `(BLOCKED: raison)` |
| 6 | Zéro doublon | `grep` montrant qu'aucun mécanisme équivalent n'existait |
| 7 | API publique documentée | tout export nouveau ou modifié figure dans le README du paquet |
| 8 | Plan coché et commit | `- [x]` avec preuve `fichier:ligne`, dans le même commit |

## Tests — triptyque obligatoire

| Niveau | Périmètre | Outil |
|--------|-----------|-------|
| Unitaire | cœur, sans DOM ; au moins un cas nominal et un cas limite | Vitest |
| Intégration | chaque adaptateur avec son framework réel, dans un DOM simulé | Vitest |
| E2E | même scénario sur les exemples React, Angular et JS, accessibilité comprise | Playwright, axe-core |

## Règles de code

- **Langues** : français pour la documentation projet et les messages de commit ; anglais pour les identifiants,
  commentaires, tests et l'API publique.
- **Le cœur ne connaît ni le DOM ni React** : il calcule un modèle et gère l'état. Aucun style dans le cœur ni l'adaptateur.
- **Vertical d'abord** : champs, groupes de champs et enregistrements en colonnes sont les notions de base.
- TypeScript strict, pas de `any` dans l'API publique.
- Dépendances : licences libres, légères, justifiées.
- Démo : CSS natif et jetons (propriétés personnalisées), pas de framework CSS ; accessibilité WCAG 2.1 AA.
- **Données fictives uniquement** : aucun nom, donnée ou capture d'un employeur ou d'un client.
- Pas de `rm -rf` dans les scripts ; ne jamais tuer de processus par motif large.

## Commandes

Tout passe par devenv (`direnv allow` ou `devenv shell`). `make help` liste les cibles.
