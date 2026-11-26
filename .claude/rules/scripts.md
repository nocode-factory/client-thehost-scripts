---
paths:
  - "src/**"
---

# Code des scripts (`src/`)

- Un fichier = une IIFE `(function(){ "use strict"; ... })();`, sans build,
  sans module, sans dépendance. Syntaxe ES5 (`var`, `function`) comme l'existant.
- Configuration en tête de fichier dans `CONFIG` ; aucune valeur métier en dur
  ailleurs.
- `CONFIG` est lu au chargement : `document.currentScript` n'existe qu'à ce
  moment, ne jamais le lire dans un callback.
- Démarrage via `boot()` sur `DOMContentLoaded` ou immédiat si le DOM est prêt
  (les balises sont en `defer`).
- `searchbar.js` lit les cartes une seule fois au démarrage : tout ajout de
  cartes (pagination) se fait avant `startWidgets()`
  (voir `.claude/knowledge/webflow-collection-limit.md`).
- Globales exposées, seules autorisées : `window.TheHostSearchbar`
  (`setMapBounds`, `clearMapBounds`), `window.updateMapPointsFromVisibleCards`,
  `window.mapboxMap`. Communication entre scripts : ces globales et l'événement
  `thehost:searchbar:select`.
- Échec réseau ou DOM absent : le script continue en mode dégradé, jamais
  d'exception non gérée ; journaliser avec le préfixe `[thehost-searchbar]` ou
  `[thehost-map]`.
- Requêtes réseau : délai maximum et `catch` systématiques.
- Après modification : `npm run check`, puis test sur le domaine `.webflow.io`
  (skill `release`, étape 3).
