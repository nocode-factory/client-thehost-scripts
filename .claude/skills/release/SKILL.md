---
name: release
description: Publier une nouvelle version des scripts (searchbar, carte) sur le site thehost.place via GitHub, jsDelivr et Webflow, ou revenir à une version précédente. Déclencher sur « publier », « mettre en prod », « release », « nouvelle version », « tag », « rollback », « revenir en arrière ».
---

# release

Chaque étape se valide avant la suivante. Push et tag : sur demande explicite
(`.claude/rules/git.md`).

## 1. Préparer

1. `npm run check` : vert.
2. Choisir la version (SemVer, `.claude/rules/git.md`) : `git tag --list 'v*' --sort=-v:refname | head -1`
   donne la dernière.
3. Commit des changements (code + doc dans le même commit).

## 2. Pousser

1. `git push origin main`, attendre la CI : `gh run watch`.
2. Récupérer le SHA : `git rev-parse HEAD`.

## 3. Tester sur le domaine de recette

L'utilisateur, dans Webflow, sur la home et `/nos-adresses` (Page settings >
Custom code > Inside head), remplace `@vX.Y.Z` par `@<sha>`, puis publie sur
le seul domaine `.webflow.io`.

Vérifier sur `.webflow.io` : barre de recherche, filtres, carte, console sans
erreur `[thehost-`. Avec Claude : `npm run verify:live -- --base https://<site>.webflow.io --ref <sha>`.

## 4. Taguer

1. `git tag vX.Y.Z && git push origin vX.Y.Z`
2. Vérifier que jsDelivr sert la version (code 200 attendu) :
   `curl -s -o /dev/null -w "%{http_code}\n" https://cdn.jsdelivr.net/gh/nocode-factory/client-thehost-scripts@vX.Y.Z/src/searchbar.min.js`
   (idem `map.min.js`).

## 5. Mettre en production

Actions utilisateur :

1. Remplacer `@<sha>` ou l'ancienne version par `@vX.Y.Z` dans les 2 balises :
   Webflow > Home > Page settings > Custom code > Inside head.
2. Même chose : Webflow > nos-adresses > Page settings > Custom code > Inside head.
3. Publier sur tous les domaines.

Balises de référence (le token `pk.` est celui déjà en place) :

```html
<script defer src="https://cdn.jsdelivr.net/gh/nocode-factory/client-thehost-scripts@vX.Y.Z/src/searchbar.min.js" data-mapbox-token="pk.…"></script>
<script defer src="https://cdn.jsdelivr.net/gh/nocode-factory/client-thehost-scripts@vX.Y.Z/src/map.min.js" data-mapbox-token="pk.…"></script>
```

## 6. Vérifier la production

`npm run verify:live -- --ref vX.Y.Z` : vert. Puis une ligne dans
`docs/journal.md` (date, version, changement).

## Retour arrière

Remettre le tag précédent dans les 2 balises, publier, `npm run verify:live -- --ref <tag précédent>`.
Ne jamais supprimer ni déplacer le tag fautif : corriger dans une version
suivante.
