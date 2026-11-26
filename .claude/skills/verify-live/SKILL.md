---
name: verify-live
description: Vérifier le site thehost.place en ligne (balises des scripts, version servie, pagination, nombre de biens, recherche) avec le vrai script exécuté sur la vraie page. Déclencher sur « vérifie le site », « check en ligne », « c'est publié », « un bien n'apparaît pas », « la recherche ne marche pas ».
---

# verify-live

## 1. Contrôle automatique

`npm run verify:live` (options : `--base <url>`, `--ref <tag ou sha>`).

Le script `scripts/verify-live.mjs` contrôle :

| Contrôle | Attendu |
|---|---|
| Balises sur la home et `/nos-adresses` | `client-thehost-scripts@<ref>`, `defer`, `data-mapbox-token`, aucun `val.run` |
| Fichiers jsDelivr `searchbar.min.js`, `map.min.js` | 200 |
| Cartes après chargement des pages paginées | = nombre de `/etablissement/` du sitemap |
| Pagination Webflow | masquée |
| Recherche `?ville=<ville du 1er bien>` | ce bien est visible |

Le script exécute `searchbar.min.js` dans jsdom sur le HTML publié, réseau réel.

## 2. Ce que le script ne couvre pas

À faire vérifier par l'utilisateur dans un navigateur :

1. Carte affichée avec ses points : `/nos-adresses` (WebGL absent de jsdom).
2. Suggestions de biens dans la barre de recherche : home.
3. Console sans erreur `[thehost-` : les deux pages.

## 3. Écart sur le nombre de biens

1. Sitemap < cartes : biens non indexés ou brouillons, normal.
2. Sitemap > cartes : lire `.claude/knowledge/webflow-collection-limit.md`.
3. Un bien précis absent : `curl -s https://www.thehost.place/nos-adresses | grep -c 'custom-data-url="<slug>"'`
   puis la même chose sur `?<id>_page=2` (lien `.w-pagination-next`).
