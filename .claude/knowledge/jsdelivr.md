# jsDelivr (CDN des scripts)

- URL : `https://cdn.jsdelivr.net/gh/nocode-factory/client-thehost-scripts@<ref>/src/<fichier>`.
- `<ref>` = tag `vX.Y.Z` en production, SHA de commit en recette. Jamais une
  branche ni `@latest` : contenu mis en cache, mise à jour non immédiate.
- `.min.js` : minifié automatiquement par jsDelivr à partir du `.js` ; aucun
  fichier `.min.js` à versionner.
- Dépôt GitHub obligatoirement public.
- Une version taguée est servie sans fin depuis le cache : ne jamais réécrire
  un tag.
- Cache à vider (branche, cas exceptionnel) :
  `https://purge.jsdelivr.net/gh/nocode-factory/client-thehost-scripts@<ref>/src/<fichier>`.
- Renommer le dépôt change toutes les URLs : mettre à jour les 2 pages Webflow
  le jour même (fait le 2026-11-26 : `thehost-scripts` vers
  `client-thehost-scripts`).
- `document.currentScript` fonctionne avec `defer` (script classique) : c'est ce
  qui permet de lire `data-mapbox-token`.
