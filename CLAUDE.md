# client-thehost-scripts (NoCode Factory)

Scripts front du site Webflow thehost.place : barre de recherche avec filtres
(`src/searchbar.js`) et carte Mapbox (`src/map.js`). Servis par jsDelivr depuis
ce dépôt public, appelés dans le head de deux pages Webflow.

## Stack

Webflow (CMS, pages, publication) · GitHub `nocode-factory/client-thehost-scripts`
(public, requis par jsDelivr) · jsDelivr (CDN, minification `.min.js`) ·
Mapbox GL JS et Geocoding · Cloudflare Worker de disponibilités (`CONFIG.availabilityEndpoint`).
Aucun build, aucune dépendance runtime. Aucun service hors de cette liste sans
décision explicite.

## Principes non négociables

- Le code part du HTML publié par Webflow : tout sélecteur ou attribut utilisé
  fait partie du contrat Webflow (`.claude/rules/webflow-contract.md`).
- Production = un tag `vX.Y.Z` immuable, jamais `@main` ni `@latest`.
- Aucun secret dans le dépôt (public). Token Mapbox `pk.` passé par
  `data-mapbox-token` sur la balise `<script>`.
- Vérifier avant d'affirmer : `npm run check`, puis `npm run verify:live` après
  chaque publication Webflow.
- DRY, KISS, responsabilité unique. Toujours la meilleure pratique ; dire
  franchement quand une idée est mauvaise.
- Information manquante : poser la question avant de coder.

## Réponses

- Aucune paraphrase, aucune introduction. Résultat d'abord.
- Le plus court possible en restant exhaustif.
- Actions utilisateur : liste numérotée, une action par ligne, au format
  « quoi : où » (Webflow > page > réglage, fichier, ou commande exacte).
- Comparaisons en tableau. Pas de tiret cadratin.

## Langue

Code, commentaires, commits et docs en français. Textes visibles du site en
français.

## Où trouver quoi

| Besoin | Emplacement |
|---|---|
| Règles (chargées selon les fichiers touchés) | `.claude/rules/` |
| Procédures (publier, vérifier, sauvegarder, maintenir) | `.claude/skills/` |
| Pièges techniques vérifiés | `.claude/knowledge/` |
| Décisions et incidents datés | `docs/journal.md` |
| Contrôles automatiques | `scripts/` + `.github/workflows/check.yml` |

Publier une version : skill `release`. Vérifier le site en ligne : skill
`verify-live`. Sauvegarder une connaissance : skill `save-it`. Modifier ces
instructions : skill `maintenance`.
