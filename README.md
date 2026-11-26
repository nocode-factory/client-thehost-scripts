# client-thehost-scripts

Scripts front de thehost.place, servis par jsDelivr depuis ce dépôt public.

| Fichier | Rôle |
|---|---|
| `src/searchbar.js` | Barre de recherche et filtres ; charge les pages paginées de la liste des biens |
| `src/map.js` | Carte Mapbox |

Chargés dans le head de page (Page settings > Custom code > Inside head) de la
home et de `/nos-adresses` :

```html
<script defer src="https://cdn.jsdelivr.net/gh/nocode-factory/client-thehost-scripts@vX.Y.Z/src/searchbar.min.js" data-mapbox-token="pk.…"></script>
<script defer src="https://cdn.jsdelivr.net/gh/nocode-factory/client-thehost-scripts@vX.Y.Z/src/map.min.js" data-mapbox-token="pk.…"></script>
```

| Commande | Rôle |
|---|---|
| `npm ci` | installer les outils de contrôle |
| `npm run check` | syntaxe des scripts et instructions Claude Code |
| `npm run verify:live` | vérifier le site en ligne |

Publier une version : `.claude/skills/release/SKILL.md`. Contrat avec Webflow :
`.claude/rules/webflow-contract.md`. Historique : `docs/journal.md`.
