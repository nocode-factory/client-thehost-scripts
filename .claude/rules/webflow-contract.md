---
paths:
  - "src/**"
---

# Contrat avec le HTML Webflow

Ces sélecteurs relient le code aux pages Webflow. En renommer un dans Webflow
casse le script sans erreur visible ; en changer un dans le code est une
version majeure.

## Pages qui chargent les scripts

Head de page (Page settings > Custom code > Inside head) de la home et de
`/nos-adresses` uniquement. Aucune autre page.

## Cartes des biens (`/nos-adresses`)

| Sélecteur / attribut | Rôle |
|---|---|
| `.item-mapbox` (= `w-dyn-item`) | une carte de bien |
| `custom-data-url`, `-map-id`, `-name`, `-city`, `-region`, `-pays` | identité, recherche |
| `custom-data-lat`, `-lng` | position sur la carte |
| `custom-data-price`, `-min`, `-max`, `-chambres`, `-lits` | filtres |
| `[filter-field]` : `type`, `equipements`, `services`, `environnement`, `plus`, `event`/`evenement`/`evenements` | valeurs de filtres (listes imbriquées) |
| `[data-entire-flag]` | logement entier (disponibilités) |
| `.not-available`, `[available-state="overlay"]`, `.available-overlay` | état indisponible |
| `[data-card-link]` | lien vers la fiche, enrichi des dates |
| `.image-card-results` | image reprise dans la popup |
| `.w-dyn-list` > `.w-pagination-next`, `.w-pagination-wrapper` | pagination native |

Collection List des biens : pagination activée, 100 par page.

## Conteneurs

| Sélecteur | Rôle |
|---|---|
| `[searchbar]`, `#searchbar`, `.searchbar` (+ `data-th-variant`) | barre de recherche |
| `[map]`, `#map`, `.map` | carte |
| `.mapboxgl-popup-content` (+ `.popup-title`, `.popup-desc`, `.popup-personnes`, `.button-line-unfill`, `.popup-close-btn`) | modèle de popup |
| `[data-list-wrapper]`, `[data-empty-state]` | liste et état vide |
| `[data-toggle]` (`liste`, `carte`), `[data-content]` | bascule mobile |
| `[open-date-picker]` | bouton qui ouvre le calendrier |

Les attributs `fs-*` (Finsweet) présents dans la page n'ont aucun effet : le
script Finsweet n'est pas chargé. Ne pas l'ajouter (double filtrage).
