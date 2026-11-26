# Git et versions (toujours chargée)

## Flux

| Étape | Où | Qui déclenche |
|---|---|---|
| Modifier, `npm run check` | local | Claude |
| Commit | local, branche `main` | Claude, une unité logique par commit |
| Push `main` | GitHub, CI `check` | sur demande explicite |
| Tag `vX.Y.Z` + push du tag | GitHub, puis jsDelivr | sur demande explicite, CI verte |
| Changer le tag dans Webflow, publier | Webflow (2 pages) | l'utilisateur |

- Jamais de push ni de tag sans demande explicite.
- Un tag publié ne se déplace ni ne se supprime : jsDelivr le cache sans fin.
  Erreur sur un tag : publier le suivant.
- SemVer : correctif `Z`, ajout compatible `Y`, changement du contrat Webflow
  (`.claude/rules/webflow-contract.md`) `X`.
- Aucun secret dans un commit, même temporairement : l'historique est public et
  GitHub bloque le push (push protection). Secret poussé : le révoquer d'abord.

## Commits

- En français, impératif présent, une ligne de titre, détail si utile.
- Code + doc + contrôle associés : même commit.
