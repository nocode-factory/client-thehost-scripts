/**
 * Gestion des Placeholders Dynamiques
 *
 * Ce script met à jour les libellés des champs de recherche (voyageurs, ville, événements)
 * en fonction des interactions utilisateur, des paramètres URL et de la langue.
 *
 * Fonctionnalités :
 * - Voyageurs : Affiche le total (adultes + enfants + bébés) avec gestion du singulier/pluriel et multilingue.
 * - Ville : Remplit le champ d'adresse depuis les paramètres URL (?ville, ?region, ?pays), avec priorité ville > région > pays.
 * - Bien : Remplit le champ d'adresse depuis les paramètres URL (?bien avec priorité bien > ville > région > pays.
 * - Événements : Affiche les événements sélectionnés (?event=...) sous forme lisible, avec troncature et mise en forme.
 * - Multilingue : Détection automatique de la langue via Weglot (FR/EN par défaut).
 * - Intégration : Fonctions exposées globalement pour une utilisation par d'autres modules (ex: sync URL).
 * - Écouteurs : Mise à jour en temps réel via les boutons d'incrémentation et les changements de langue.
 * - Réinitialisation : Décoche les filtres "événements" sur la page d'accueil.
 * - Compatibilité : Optimisé pour Webflow (fs-inputcounter, w-checkbox-input) et les URLs encodées.
 */

document.addEventListener("DOMContentLoaded", function () {
  // --- Placeholder Voyageurs ---
  function getVoyageursValues() {
    const adultes = parseInt(
      document.querySelector('input[fs-inputcounter-element="input"]')?.value ||
        "0",
      10,
    );
    const enfants = parseInt(
      document.querySelector('input[fs-inputcounter-element="input-2"]')
        ?.value || "0",
      10,
    );
    const bebes = parseInt(
      document.querySelector('input[fs-inputcounter-element="input-3"]')
        ?.value || "0",
      10,
    );
    return {
      total_voyageurs: adultes + enfants,
    };
  }

  function updateVoyageursPlaceholder() {
    const voyageurs = getVoyageursValues();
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

    if (voyageurs.total_voyageurs > 0) {
      el.textContent = voyageurs.total_voyageurs +
        (voyageurs.total_voyageurs > 1 ? t.plural : t.singular);
        el.classList.add("is-filled");
    } else {
      el.textContent = t.add;
      el.classList.remove("is-filled");
    }
  }

  // --- Placeholder Ville (MODIFIÉ) ---
  function updateVillePlaceholder() {
    const params = new URL(window.location.href).searchParams;
    const ville = params.get("ville");
    const region = params.get("region");
    const pays = params.get("pays");
    const bien = params.get("bien");
    const el = document.querySelector("#adresse-input");

    if (el) {
      let value = "";

      // Priorité : bien > ville > région > pays
      if (bien && bien.trim() !== "") {
        // Décoder le nom du bien (ex: "le-moulin" → "Le Moulin")
        value = decodeURIComponent(bien.replace(/\+/g, " "))
          .split("-") // Séparation des mots par des tirets (ex: "le-moulin")
          .map((word) => word.charAt(0).toUpperCase() + word.slice(1)) // Capitalize chaque mot
          .join(" "); // Réassemblage en une chaîne (ex: "Le Moulin")
      } else if (ville && ville.trim() !== "") {
        value = decodeURIComponent(ville.replace(/\+/g, " "));
      } else if (region && region.trim() !== "") {
        value = decodeURIComponent(region.replace(/\+/g, " "));
      } else if (pays && pays.trim() !== "") {
        value = decodeURIComponent(pays.replace(/\+/g, " "));
      }

      // Mise à jour du champ
      if (value) {
        el.value = value;
      } else {
        el.value = "";
      }

      return value || null;
    }
    return null;
  }

  // --- Placeholder Evenements ---
  function updateEvenementsPlaceholder() {
    const params = new URL(window.location.href).searchParams;
    let events = params.get("event");
    const el = document.querySelector("[data-placeholder-evenements]");
    if (el) {
      // Détection de la langue Weglot
      let lang = "fr";
      if (window.Weglot && typeof Weglot.getCurrentLang === "function") {
        lang = Weglot.getCurrentLang();
      }
      // Textes par défaut
      const defaultTexts = {
        fr: "Séjour, shooting ...",
        en: "Stay, seminar ...",
      };
      let text = defaultTexts[lang] || defaultTexts["fr"];

      if (events && events.trim() !== "") {
        events = decodeURIComponent(events)
          .split(",")
          .map((e) => e.trim())
          .filter(Boolean)
          .map((e) => e.charAt(0).toUpperCase() + e.slice(1));
        text = events.join(", ");
      }
      // Troncature à 23 caractères max, avec ... si besoin
      //if (text.length > 23) {
      //text = text.slice(0, 20) + '...';
      //}
      // ✅ NOUVEAU : Troncature adaptative selon la largeur d'écran
      const isMobile = window.innerWidth <= 992; // Définir le breakpoint tablet
      const maxLength = isMobile ? 40 : 23;

      if (text.length > maxLength) {
        text = text.slice(0, maxLength - 3) + "...";
      }
      el.textContent = text;
    }
  }

  // Initial update
  updateVoyageursPlaceholder();
  updateVillePlaceholder();
  updateEvenementsPlaceholder();

  // Expose les fonctions globalement
  window.updateVillePlaceholder = updateVillePlaceholder;
  window.updateVoyageursPlaceholder = updateVoyageursPlaceholder;
  window.updateEvenementsPlaceholder = updateEvenementsPlaceholder;

  // Écoute les changements de langue Weglot
  if (window.Weglot) {
    Weglot.on("languageChanged", function () {
      updateVoyageursPlaceholder();
      updateVillePlaceholder();
      updateEvenementsPlaceholder();
    });
  }

  // Mise à jour à chaque clic sur les boutons d'incrémentation/décrémentation
  [
    "increment",
    "decrement",
    "increment-2",
    "decrement-2",
    "increment-3",
    "decrement-3",
  ].forEach((action) => {
    document.querySelectorAll(`[fs-inputcounter-element="${action}"]`).forEach(
      (btn) => {
        btn.addEventListener("click", () => {
          setTimeout(updateVoyageursPlaceholder, 0);
        });
      },
    );
  });

  if (window.location.pathname === "/") {
    // Décoche toutes les cases à cocher event
    document.querySelectorAll('input[type="checkbox"][data-filter="event"]')
      .forEach((cb) => {
        cb.checked = false;
        // Optionnel : retire la classe Webflow si besoin
        const checkboxDiv = cb.parentElement.querySelector(".w-checkbox-input");
        if (checkboxDiv) {
          checkboxDiv.classList.remove("w--redirected-checked");
        }
      });
  }
});
