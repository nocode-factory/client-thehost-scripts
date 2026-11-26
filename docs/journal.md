# Journal

Une ligne par décision, incident ou version. Plus récent en haut.

| Date | Type | Entrée |
|---|---|---|
| 2026-11-26 | Version | `v1.0.0` en production sur la home et `/nos-adresses`, balises en `defer` dans le head de page. |
| 2026-11-26 | Décision | Dépôt renommé `client-thehost-scripts` (organisation `nocode-factory`). |
| 2026-11-26 | Décision | Token Mapbox sorti du code (push protection GitHub) : attribut `data-mapbox-token`, restriction par URL dans Mapbox. |
| 2026-11-26 | Décision | Migration Val Town vers GitHub + jsDelivr (fermeture de Val Town). Anciennes URLs `ncf--c821379c….web.val.run` (searchbar) et `ncf--cd781224….web.val.run` (carte) retirées. |
| 2026-11-26 | Incident | 9 biens absents de `/nos-adresses` (dont Villa Cosima) : limite de 100 éléments des Collection Lists. Corrigé par pagination + chargement des pages dans `searchbar.js`. Voir `.claude/knowledge/webflow-collection-limit.md`. |
| 2026-11-26 | Constat | Attributs Finsweet `fs-*` présents mais script Finsweet non chargé : sans effet. À retirer de Webflow lors d'un nettoyage. |
