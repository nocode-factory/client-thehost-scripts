# Sécurité (toujours chargée)

- Dépôt public : aucun secret, aucune URL d'admin, aucune donnée client dans le
  code, les commits ou les docs.
- Mapbox : uniquement un token public `pk.`, lu depuis
  `document.currentScript.getAttribute("data-mapbox-token")`. Jamais de token
  `sk.` côté navigateur.
- Le token `pk.` est restreint par URL dans le dashboard Mapbox :
  `https://www.thehost.place`, `https://thehost.place`, `https://*.webflow.io`.
  Rotation : nouveau token, remplacer `data-mapbox-token` sur les 2 pages
  Webflow, publier ; le code ne change pas.
- Tout contenu injecté en HTML (`innerHTML`, `setHTML`) provient du CMS ou de
  constantes du code ; une saisie utilisateur passe par `textContent`.
- Scripts tiers ajoutés dans Webflow : version exacte (jamais `@latest`).
