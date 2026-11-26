# Limite des Collection Lists Webflow

## Le piège

Une Collection List Webflow affiche au plus 100 éléments, sans erreur ni
avertissement. Au-delà, les éléments suivants (selon le tri de la liste) sont
absents du HTML : ni recherche, ni filtre, ni carte ne peuvent les voir.

Incident du 2026-11-26 : 109 biens publiés, 100 cartes dans `/nos-adresses`,
9 biens invisibles dont Villa Cosima (voir `docs/journal.md`).

## Solution en place (v1.0.0)

1. Collection List des biens : pagination native, 100 par page. Webflow génère
   `?<id>_page=2` et un lien `.w-pagination-next` dans le `.w-dyn-list`.
2. `searchbar.js`, `loadAllPaginatedCards()` : suit les liens
   `.w-pagination-next` (10 pages maximum, délai maximum 6 s), ajoute les cartes
   absentes (dédoublonnées par `custom-data-url`) dans la liste, masque la
   pagination si tout a été chargé, puis appelle
   `window.updateMapPointsFromVisibleCards()`.
3. `boot()` attend ce chargement avant `startWidgets()` : le widget lit les
   cartes une seule fois. Démarrer avant laisserait les cartes des pages 2+
   hors filtres (toujours affichées).
4. Hors `/nos-adresses` (home), `getRemoteCardIndex()` télécharge
   `/nos-adresses` et suit aussi la pagination pour les suggestions.

Échec réseau ou délai dépassé : le widget démarre avec ce qui est chargé et la
pagination Webflow reste visible (repli fonctionnel).

## Limites connues

- La carte (`map.js`) observe seulement les attributs `class` et `style`, pas
  l'ajout de nœuds : tout ajout de cartes doit appeler
  `window.updateMapPointsFromVisibleCards()`.
- Les interactions Webflow (IX2) ne s'appliquent pas aux cartes ajoutées. Si
  les cartes reçoivent des interactions, prévoir leur réinitialisation.
- Poids : environ 840 Ko de HTML et 700 listes CMS pour 100 biens ; chaque
  bien ajouté alourdit la page et la home télécharge cette page.

## Évolution recommandée

Servir les biens en JSON (API CMS Webflow mise en cache, mise à jour par
webhook de publication) et construire filtres, suggestions et points de carte
depuis ce JSON. Supprime la dépendance à la limite de 100 et au HTML.
