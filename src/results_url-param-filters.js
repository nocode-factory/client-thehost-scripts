/**
 * Synchronisation Paramètres URL ↔ Formulaire
 *
 * Ce script assure la synchronisation bidirectionnelle entre :
 * - Les paramètres d'URL (ex: ?adult=2&room=1)
 * - Les champs du formulaire (inputs counters pour voyageurs, chambres, lits)
 * - L'interface (placeholders dynamiques, bouton de recherche)
 *
 * Fonctionnalités clés :
 * - Injection des valeurs depuis l'URL vers les inputs au chargement (avec déclenchement des événements).
 * - Mise à jour en temps réel de l'URL quand les valeurs changent (sans rechargement).
 * - Calcul automatique du total de voyageurs et adaptation des libellés (singulier/pluriel, multilingue via Weglot).
 * - Écoute des boutons d'incrémentation/décrémentation (fs-inputcounter) pour déclencher les mises à jour.
 * - Intégration avec d'autres modules : filtres globaux, synchronisation carte/liste, placeholders.
 * - Redirection vers une page de résultats avec conservation des paramètres.
 * - Nettoyage des paramètres inutiles (ex: ?adult=0 → supprimé).
 * - Initialisation différée (500ms) pour compatibilité avec les frameworks comme Webflow.
 */
document.addEventListener("DOMContentLoaded", function () {
  setTimeout(function () {
    const url = new URL(window.location.href);
    const params = url.searchParams;

    // Injection des valeurs depuis URL vers inputs
    function injectValue(attr, fsSelector) {
      const val = params.get(attr) || "0";
      const input = document.querySelector(
        `input[fs-inputcounter-element="${fsSelector}"]`,
      );
      if (input) {
        input.value = val;
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.dispatchEvent(new Event("change", { bubbles: true }));
      }
    }

    // Voyageurs
    injectValue("adult", "input");
    injectValue("children", "input-2");
    injectValue("baby", "input-3");
    injectValue("pet", "input-4");
    // Chambres & lits
    injectValue("room", "input-5");
    injectValue("bed", "input-6");

    function getValeurs() {
      const get = (sel) =>
        parseInt(
          document.querySelector(`input[fs-inputcounter-element="${sel}"]`)
            ?.value || "0",
          10,
        );
      return {
        adultes: get("input"),
        enfants: get("input-2"),
        bebes: get("input-3"),
        animaux: get("input-4"),
        chambres: get("input-5"),
        lits: get("input-6"),
        total_voyageurs: get("input") + get("input-2"),
      };
    }

    function updateVoyageursPlaceholder() {
      const { total_voyageurs } = getValeurs();
      const el = document.querySelector("[data-placeholder-voyageurs]");
      if (!el) return;

      // Détection de la langue Weglot (par défaut fr)
      let lang = "fr";
      if (window.Weglot && typeof Weglot.getCurrentLang === "function") {
        lang = Weglot.getCurrentLang();
      }

      // Textes selon la langue
      const texts = {
        fr: {
          add: "Ajouter ...",
          singular: " voyageur",
          plural: " voyageurs",
        },
        en: {
          add: "Add ...",
          singular: " guest",
          plural: " guests",
        },
      };
      const t = texts[lang] || texts["fr"];

      if (total_voyageurs > 0) {
        el.textContent = total_voyageurs +
          (total_voyageurs > 1 ? t.plural : t.singular);
      } else {
        el.textContent = t.add;
      }
    }

    function updateUrlParams() {
      const {
        adultes,
        enfants,
        bebes,
        animaux,
        chambres,
        lits,
        total_voyageurs,
      } = getValeurs();
      const url = new URL(window.location.href);
      const setOrDelete = (key, val) =>
        val !== 0
          ? url.searchParams.set(key, val)
          : url.searchParams.delete(key);
      setOrDelete("adult", adultes);
      setOrDelete("children", enfants);
      setOrDelete("baby", bebes);
      setOrDelete("pet", animaux);
      setOrDelete("room", chambres);
      setOrDelete("bed", lits);
      setOrDelete("total_traveler", total_voyageurs);
      window.history.replaceState({}, "", url);
    }

    function updateAll() {
      updateUrlParams();
      // use the shared function defined in the "Placeholders" module
      if (typeof window.updateVoyageursPlaceholder === "function") {
        window.updateVoyageursPlaceholder();
      }
      if (window.filterByAllCheckboxes) window.filterByAllCheckboxes();
      if (window.filterListByMapView) window.filterListByMapView();
    }

    // Écoute tous les compteurs (voyageurs, chambres, lits)
    [
      "increment",
      "decrement",
      "increment-2",
      "decrement-2",
      "increment-3",
      "decrement-3",
      "increment-4",
      "decrement-4",
      "increment-5",
      "decrement-5",
      "increment-6",
      "decrement-6",
    ].forEach((action) => {
      document.querySelectorAll(`[fs-inputcounter-element="${action}"]`)
        .forEach((btn) => {
          btn.addEventListener("click", () => setTimeout(updateAll, 0));
        });
    });

    // Récupère le texte du label d'une case à cocher, quelle que soit la structure HTML
    function getCheckboxLabelText(cb) {
      let labelText = "";
      // Cherche un label qui est l'élément suivant
      if (
        cb.nextElementSibling &&
        cb.nextElementSibling.classList.contains("w-form-label")
      ) {
        labelText = cb.nextElementSibling.textContent;
      } else {
        // Sinon, cherche un label parent
        const label = cb.closest("label");
        if (label) {
          const span = label.querySelector(".w-form-label");
          if (span) labelText = span.textContent;
        }
      }
      return labelText.trim().toLowerCase();
    }

    // Synchronise les cases à cocher "event" avec l'URL en utilisant le texte visible
    function syncEventCheckboxToUrl() {
      const checkedLabels = Array.from(
        document.querySelectorAll(
          'input[type="checkbox"][data-filter="event"]:checked',
        ),
      )
        .map(getCheckboxLabelText) // On utilise le texte visible (traduit)
        .filter(Boolean);

      const url = new URL(window.location.href);
      url.searchParams.delete("event");
      if (checkedLabels.length) {
        url.searchParams.set("event", checkedLabels.join(","));
      }
      window.history.replaceState({}, "", url);
    }

    // Ajoute un écouteur sur les checkboxes événements pour synchroniser l'URL
    document.querySelectorAll('input[type="checkbox"][data-filter="event"]')
      .forEach((checkbox) => {
        checkbox.addEventListener("change", syncEventCheckboxToUrl);
      });

    // Bouton de recherche : redirection avec les bons paramètres
    const bouton = document.querySelector("#search-btn");
    const urlRedirectionBase = "/nos-adresses"; // à adapter
    if (bouton) {
      bouton.addEventListener("click", () => {
        const finalUrl = urlRedirectionBase + window.location.search;
        window.location.href = finalUrl;
      });
    }

    // Init
    updateAll();
  }, 500);
});
