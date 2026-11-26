# client-thehost-scripts

Scripts front de thehost.place, servis par jsDelivr depuis ce dépôt.

| Fichier | Rôle |
|---|---|
| `src/searchbar.js` | Barre de recherche + filtres (charge aussi les pages 2, 3… de la Collection List paginée de /nos-adresses) |
| `src/map.js` | Carte Mapbox |

## Balises Webflow (Site settings → Custom code → Footer)

```html
<script defer src="https://cdn.jsdelivr.net/gh/nocode-factory/client-thehost-scripts@vX.Y.Z/src/searchbar.min.js" data-mapbox-token="pk.…"></script>
<script defer src="https://cdn.jsdelivr.net/gh/nocode-factory/client-thehost-scripts@vX.Y.Z/src/map.min.js" data-mapbox-token="pk.…"></script>
```

Le token Mapbox public (`pk.`) est passé par `data-mapbox-token` et n'est pas versionné. Le restreindre à `thehost.place` et `*.webflow.io` dans le dashboard Mapbox (URL restrictions).

`.min.js` est minifié automatiquement par jsDelivr. Ne jamais utiliser `@main` ou `@latest` en production.

## Publier une nouvelle version

1. Modifier `src/*.js`, commit, push.
2. `git tag vX.Y.Z && git push --tags`
3. Dans Webflow, remplacer le numéro de version dans les 2 balises, puis publier.

Retour arrière : remettre l'ancien tag dans Webflow et publier.

## Tester avant la prod

Mettre l'URL avec le SHA du commit (`@<sha>`) sur le domaine `.webflow.io` uniquement.
