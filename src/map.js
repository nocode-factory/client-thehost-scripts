(function() {
  "use strict";
  var CONFIG = {
    mapboxToken: (document.currentScript && document.currentScript.getAttribute("data-mapbox-token")) || "",
    mapboxGlVersion: "3.29.0",
    mapStyle: "mapbox://styles/thehost/cma2orows01su01qu9ac77vm5",
    containerSelector: "[map], #map, .map",
    cardSelector: ".item-mapbox",
    popupTemplateSelector: ".mapboxgl-popup-content",
    defaultCenter: [ 3.418, 47.059 ],
    defaultZoom: 1.5,
    hoverColor: "#F7F3E6",
    baseColor: "#000000",
    attrs: {
      price: "custom-data-price",
      url: "custom-data-url",
      pays: "custom-data-pays",
      city: "custom-data-city",
      name: "custom-data-name",
      mapId: "custom-data-map-id",
      region: "custom-data-region",
      lat: "custom-data-lat",
      lng: "custom-data-lng",
      max: "custom-data-max"
    },
    imageSelectors: [ ".image-card-results", "img" ],
    detailPathPrefix: "/etablissement/"
  };
  var MARKER_SVG = "" + '<svg width="18" height="24" viewBox="0 0 18 24" fill="none" xmlns="http://www.w3.org/2000/svg">' + '<path class="th-map-marker-path" d="M9.0127 0.5C10.4121 0.5 11.7871 0.835607 13.0205 1.50488L13.2656 1.64355L13.2686 1.64551C14.5468 2.38748 15.6282 3.43754 16.3711 4.72168C17.1158 6.00886 17.5 7.46389 17.5 8.94336C17.5 10.4913 16.9396 12.1805 16.0605 13.8682C15.1842 15.5505 14.0101 17.1962 12.8262 18.6475C11.6435 20.0972 10.4593 21.3435 9.57031 22.2275C9.12622 22.6692 8.75609 23.0192 8.49805 23.2588C8.4781 23.2773 8.45804 23.2943 8.43945 23.3115C8.43286 23.3049 8.42571 23.2978 8.41895 23.291C8.19255 23.0636 7.8684 22.7295 7.47852 22.3066C6.69757 21.4595 5.65671 20.2574 4.61719 18.8379C2.52051 15.9748 0.50008 12.3228 0.5 8.94336C0.5 6.84457 1.3016 4.8263 2.70996 3.28418L3 2.98242L3.00293 2.97949C4.58728 1.38367 6.74983 0.500009 9.0127 0.5ZM9.0127 3.54199C7.63348 3.542 6.33548 4.07446 5.35059 5.05176C4.36576 6.02913 3.82815 7.31849 3.82812 8.69043C3.82812 10.0625 4.36555 11.3526 5.35059 12.3301C6.33547 13.3073 7.63353 13.8389 9.0127 13.8389C10.3114 13.8389 11.5293 13.3454 12.4824 12.5068L12.6699 12.335L12.6748 12.3301C13.6598 11.3526 14.1973 10.0625 14.1973 8.69043C14.1972 7.31848 13.6597 6.02914 12.6748 5.05176C11.6899 4.07445 10.3919 3.54199 9.0127 3.54199Z"' + ' fill="#000000" stroke="#363535" stroke-width="0.5" style="transition: fill 0.2s ease;"/>' + "</svg>";
  function toNumber(v) {
    var n = parseFloat(v);
    return isNaN(n) ? null : n;
  }
  function loadCss(href) {
    if (document.querySelector('link[href="' + href + '"]')) return;
    var link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    document.head.appendChild(link);
  }
  function loadScript(src) {
    return new Promise(function(resolve, reject) {
      var s = document.createElement("script");
      s.src = src;
      s.onload = function() {
        resolve();
      };
      s.onerror = function() {
        reject(new Error("échec de chargement: " + src));
      };
      document.head.appendChild(s);
    });
  }
  function ensureMapboxGl() {
    if (window.mapboxgl) return Promise.resolve();
    loadCss("https://api.mapbox.com/mapbox-gl-js/v" + CONFIG.mapboxGlVersion + "/mapbox-gl.css");
    return loadScript("https://api.mapbox.com/mapbox-gl-js/v" + CONFIG.mapboxGlVersion + "/mapbox-gl.js");
  }
  function firstImageSrc(node) {
    for (var i = 0; i < CONFIG.imageSelectors.length; i++) {
      var img = node.querySelector(CONFIG.imageSelectors[i]);
      if (!img) continue;
      var src = img.currentSrc || img.getAttribute("src") || img.getAttribute("data-src") || "";
      if (src && src.indexOf("data:") !== 0) return src;
      var srcset = img.getAttribute("srcset") || img.getAttribute("data-srcset") || "";
      if (srcset) {
        var first = srcset.split(",")[0].trim().split(" ")[0];
        if (first) return first;
      }
    }
    return "";
  }
  var BIEN_LINK_KEPT_PARAMS = [ "start_date", "end_date", "adult", "children", "baby", "pet", "total_traveler" ];
  function appendKeptParams(basePath) {
    var src = new URLSearchParams(window.location.search);
    var out = new URLSearchParams;
    BIEN_LINK_KEPT_PARAMS.forEach(function(k) {
      var v = src.get(k);
      if (v) out.set(k, v);
    });
    var qsStr = out.toString();
    return qsStr ? basePath + "?" + qsStr : basePath;
  }
  function readCards() {
    var a = CONFIG.attrs;
    return Array.prototype.map.call(document.querySelectorAll(CONFIG.cardSelector), function(node) {
      function get(name) {
        return node.getAttribute(a[name]) || "";
      }
      var lat = toNumber(get("lat"));
      var lng = toNumber(get("lng"));
      var url = get("url") || get("mapId");
      return {
        node: node,
        id: url,
        name: get("name"),
        price: get("price"),
        max: get("max"),
        city: get("city"),
        region: get("region"),
        pays: get("pays"),
        image: firstImageSrc(node),
        href: url ? appendKeptParams(CONFIG.detailPathPrefix + url) : "",
        lat: lat,
        lng: lng,
        hasCoords: lat !== null && lng !== null
      };
    }).filter(function(c) {
      return c.hasCoords;
    });
  }
  function isCardVisible(node) {
    return node.style.display !== "none";
  }
  function isCardUnavailable(node) {
    return node.classList.contains("th-sb-unavailable");
  }
  function scrollToCard(node) {
    if (!node || typeof node.scrollIntoView !== "function") return;
    node.scrollIntoView({
      behavior: "smooth",
      block: "center"
    });
  }
  function fmtPrice(p) {
    var n = toNumber(p);
    return n === null ? "" : n.toLocaleString("fr-FR");
  }
  function injectStyles() {
    if (document.getElementById("th-map-styles")) return;
    var css = "" + ".th-map-container{min-height:420px;}" + ".th-map-marker{cursor:pointer;}" + ".th-map-marker--unavailable{opacity:.55;}";
    var styleEl = document.createElement("style");
    styleEl.id = "th-map-styles";
    styleEl.textContent = css;
    document.head.appendChild(styleEl);
  }
  function findPopupTemplate() {
    return document.querySelector(CONFIG.popupTemplateSelector);
  }
  function fillPopupFields(root, card) {
    var img = root.querySelector("img");
    if (img && card.image) {
      img.removeAttribute("srcset");
      img.removeAttribute("sizes");
      img.src = card.image;
    }
    var titleEl = root.querySelector(".popup-title");
    if (titleEl) titleEl.textContent = card.name || "";
    var descEl = root.querySelector(".popup-desc");
    if (descEl) {
      if (card.price) {
        descEl.textContent = "À partir de " + fmtPrice(card.price) + "€ / nuit";
        descEl.style.display = "";
      } else descEl.style.display = "none";
    }
    var personnesEl = root.querySelector(".popup-personnes");
    if (personnesEl) {
      if (card.max) {
        personnesEl.textContent = "Jusqu'à " + card.max + " personnes";
        personnesEl.style.display = "";
      } else personnesEl.style.display = "none";
    }
        // [MODIF v1.1.1] Lien vers la fiche : bouton "Découvrir" + tout élément [data-popup-link] (ex. image)
    var links = root.querySelectorAll(".button-line-unfill, [data-popup-link]");
    if (!links.length) {
      var fallbackLink = root.querySelector("a[href]");
      links = fallbackLink ? [ fallbackLink ] : [];
    }
    if (card.href) {
      Array.prototype.forEach.call(links, function(link) {
        link.setAttribute("href", card.href);
        link.setAttribute("target", "_blank");
        link.setAttribute("rel", "noopener noreferrer");
      });
    }
  }
  function fillPopupClone(template, card) {
    var clone = template.cloneNode(true);
    clone.classList.remove("hide");
    clone.classList.remove("mapboxgl-popup-content");
    clone.classList.add("th-map-popup");
    fillPopupFields(clone, card);
    var closeBtn = clone.querySelector(".popup-close-btn");
    return {
      root: clone,
      closeBtn: closeBtn
    };
  }
  function setUnavailableOnClone(clone, unavailable) {
    var badge = clone.querySelector(".not-available");
    var overlay = clone.querySelector('[available-state="overlay"]') || clone.querySelector(".available-overlay");
    if (badge) badge.style.visibility = unavailable ? "visible" : "hidden";
    if (overlay) overlay.style.visibility = unavailable ? "visible" : "hidden";
  }
  function buildFallbackPopupHtml(card) {
    var bits = [ '<div class="th-map-popup th-map-popup-fallback">' ];
    if (card.image) bits.push('<img src="' + card.image + '" alt="">');
    bits.push('<div class="popup-title">' + (card.name || "") + "</div>");
    if (card.price) bits.push('<div class="popup-desc">À partir de ' + fmtPrice(card.price) + "€ / nuit</div>");
    if (card.max) bits.push('<div class="popup-personnes">Jusqu\'à ' + card.max + " personnes</div>");
    bits.push('<a class="button-line-unfill" href="' + (card.href || "#") + '" target="_blank" rel="noopener noreferrer">Découvrir</a>');
    bits.push("</div>");
    return bits.join("");
  }
  function isHiddenContainer(el) {
    var r = el.getBoundingClientRect();
    return r.width === 0 || r.height === 0;
  }
  function initMap(container) {
    if (!isHiddenContainer(container)) {
      createMapInstance(container);
      return;
    }
    var mo = new MutationObserver(function() {
      if (isHiddenContainer(container)) return;
      mo.disconnect();
      try {
        createMapInstance(container);
      } catch (e) {
        if (window.console && console.error) console.error("[thehost-map]", e);
      }
    });
    mo.observe(container, {
      attributes: true,
      attributeFilter: [ "class", "style" ]
    });
  }
  function createMapInstance(container) {
    injectStyles();
    container.classList.add("th-map-container");
    var params = new URLSearchParams(window.location.search);
    var urlLat = toNumber(params.get("lat"));
    var urlLon = toNumber(params.get("lon"));
    var urlZoom = toNumber(params.get("zoom"));
    var popupTemplate = findPopupTemplate();
    mapboxgl.accessToken = CONFIG.mapboxToken;
    var map = new mapboxgl.Map({
      container: container,
      style: CONFIG.mapStyle,
      projection: "globe",
      center: urlLat !== null && urlLon !== null ? [ urlLon, urlLat ] : CONFIG.defaultCenter,
      zoom: urlZoom !== null ? urlZoom : CONFIG.defaultZoom
    });
    map.addControl(new mapboxgl.FullscreenControl, "top-right");
    map.addControl(new mapboxgl.NavigationControl({
      showCompass: false
    }), "top-right");
    window.mapboxMap = map;
    var entries = {};
    var openPopup = null;
    var suppressMoveend = false;
    function setMarkerColor(pathEl, hovered) {
      if (pathEl) pathEl.style.fill = hovered ? CONFIG.hoverColor : CONFIG.baseColor;
    }
    function buildMarker(card) {
      var el = document.createElement("div");
      el.className = "th-map-marker";
      el.innerHTML = MARKER_SVG;
      var pathEl = el.querySelector(".th-map-marker-path");
      var popup = new mapboxgl.Popup({
        offset: 18,
        closeButton: false,
        closeOnClick: false,
        maxWidth: "none"
      });
      var closeBtn = null;
      var popupContentEl = null;
      if (popupTemplate) {
        var built = fillPopupClone(popupTemplate, card);
        popup.setDOMContent(built.root);
        closeBtn = built.closeBtn;
        popupContentEl = built.root;
      } else {
        popup.setHTML(buildFallbackPopupHtml(card));
      }
      var closeTimer = null;
      function openThisPopup() {
        clearTimeout(closeTimer);
        if (openPopup && openPopup !== popup) openPopup.remove();
        popup.setLngLat([ card.lng, card.lat ]).addTo(map);
        openPopup = popup;
        setMarkerColor(pathEl, true);
      }
      function scheduleClose() {
        clearTimeout(closeTimer);
        closeTimer = setTimeout(function() {
          popup.remove();
        }, 150);
      }
      popup.on("close", function() {
        if (openPopup === popup) openPopup = null;
        setMarkerColor(pathEl, false);
      });
      popup.on("open", function() {
        var popupEl = popup.getElement();
        if (popupEl) {
          if (!popupEl._thHoverBound) {
            popupEl._thHoverBound = true;
            popupEl.addEventListener("mouseenter", function() {
              clearTimeout(closeTimer);
            });
            popupEl.addEventListener("mouseleave", scheduleClose);
          }
          var contentEl = popupEl.querySelector(".mapboxgl-popup-content");
          if (contentEl) {
            contentEl.style.animation = "none";
            void contentEl.offsetWidth;
            contentEl.style.animation = "";
          }
        }
        if (closeBtn) {
          closeBtn.onclick = function(e) {
            e.stopPropagation();
            popup.remove();
          };
        }
      });
      el.addEventListener("mouseenter", openThisPopup);
      el.addEventListener("mouseleave", scheduleClose);
      el.addEventListener("click", function() {
        scrollToCard(card.node);
        if (card.href) window.open(card.href, "_blank", "noopener,noreferrer");
      });
      var marker = new mapboxgl.Marker({
        element: el
      }).setLngLat([ card.lng, card.lat ]);
      return {
        card: card,
        marker: marker,
        popup: popup,
        pathEl: pathEl,
        popupContentEl: popupContentEl,
        addedToMap: false
      };
    }
    function syncMarkersWithCards() {
      var cards = readCards();
      var seen = {};
      cards.forEach(function(card) {
        if (!card.id) return;
        seen[card.id] = true;
        var entry = entries[card.id];
        if (!entry) {
          entry = buildMarker(card);
          entries[card.id] = entry;
        } else {
          entry.card = card;
          if (entry.popupContentEl) fillPopupFields(entry.popupContentEl, card);
        }
        var visible = isCardVisible(card.node);
        var unavailable = isCardUnavailable(card.node);
        if (entry.popupContentEl) setUnavailableOnClone(entry.popupContentEl, unavailable);
        entry.marker.getElement().classList.toggle("th-map-marker--unavailable", unavailable);
        if (visible && !entry.addedToMap) {
          entry.marker.addTo(map);
          entry.addedToMap = true;
        } else if (!visible && entry.addedToMap) {
          entry.marker.remove();
          entry.popup.remove();
          entry.addedToMap = false;
        }
      });
      Object.keys(entries).forEach(function(id) {
        if (!seen[id]) {
          entries[id].marker.remove();
          entries[id].popup.remove();
          delete entries[id];
        }
      });
    }
    function visibleLngLats() {
      return Object.keys(entries).filter(function(id) {
        return entries[id].addedToMap;
      }).map(function(id) {
        return [ entries[id].card.lng, entries[id].card.lat ];
      });
    }
    function fitToVisible() {
      var pts = visibleLngLats();
      if (!pts.length) return;
      var bounds = pts.reduce(function(b, p) {
        return b.extend(p);
      }, new mapboxgl.LngLatBounds(pts[0], pts[0]));
      suppressMoveend = true;
      map.fitBounds(bounds, {
        padding: 60,
        maxZoom: 14,
        duration: 0
      });
      setTimeout(function() {
        suppressMoveend = false;
      }, 0);
    }
    var syncTimer = null;
    function debouncedSync() {
      clearTimeout(syncTimer);
      syncTimer = setTimeout(function() {
        map.resize();
        var hadNone = !Object.keys(entries).length;
        syncMarkersWithCards();
        if (hadNone && (urlLat === null || urlLon === null)) fitToVisible();
      }, 60);
    }
    var observer = new MutationObserver(debouncedSync);
    observer.observe(document.body, {
      subtree: true,
      attributes: true,
      attributeFilter: [ "style", "class" ]
    });
    window.updateMapPointsFromVisibleCards = syncMarkersWithCards;
    window.addEventListener("resize", function() {
      map.resize();
    });
    map.on("load", function() {
      map.resize();
      syncMarkersWithCards();
      if (urlLat === null || urlLon === null) fitToVisible();
    });
    map.on("moveend", function() {
      if (suppressMoveend) return;
      if (window.TheHostSearchbar && typeof window.TheHostSearchbar.setMapBounds === "function") {
        window.TheHostSearchbar.setMapBounds(map.getBounds());
      }
    });
    document.addEventListener("thehost:searchbar:select", function(e) {
      var d = e.detail || {};
      if (d.bbox) {
        map.fitBounds(d.bbox, {
          padding: 60,
          duration: 800
        });
      } else if (d.lat != null && d.lon != null && d.lat !== "" && d.lon !== "") {
        map.flyTo({
          center: [ parseFloat(d.lon), parseFloat(d.lat) ],
          zoom: d.zoom ? parseFloat(d.zoom) : map.getZoom()
        });
      }
    });
  }
  function isRealMapContainer(node) {
    return !node.closest(CONFIG.cardSelector + ", " + CONFIG.popupTemplateSelector);
  }
  function isMobileToggleActive() {
    return window.innerWidth < 992;
  }
  function initMobileToggle() {
    document.addEventListener("click", function(e) {
      var btn = e.target.closest("[data-toggle]");
      if (!btn || !isMobileToggleActive()) return;
      var targetView = btn.getAttribute("data-toggle");
      if (targetView !== "liste" && targetView !== "carte") return;
      document.querySelectorAll("[data-toggle]").forEach(function(b) {
        var kind = b.getAttribute("data-toggle");
        if (kind === "liste") b.className = "toggle-btn-left"; else if (kind === "carte") b.className = "toggle-btn-right";
      });
      btn.className = (targetView === "liste" ? "toggle-btn-left" : "toggle-btn-right") + " active";
      document.querySelectorAll("[data-content]").forEach(function(c) {
        c.classList.add("hidden");
      });
      var targetContainer = document.querySelector('[data-content="' + targetView + '"]');
      if (!targetContainer) return;
      targetContainer.classList.remove("hidden");
      if (targetView === "carte") {
        window.dispatchEvent(new Event("resize"));
        void targetContainer.offsetWidth;
        if (window.mapboxMap) window.mapboxMap.resize();
      }
    });
  }
  function boot() {
    initMobileToggle();
    var containers = Array.prototype.filter.call(document.querySelectorAll(CONFIG.containerSelector), isRealMapContainer);
    if (!containers.length) return;
    if (!CONFIG.mapboxToken) {
      if (window.console && console.error) console.error("[thehost-map] attribut data-mapbox-token manquant sur la balise <script>");
      return;
    }
    ensureMapboxGl().then(function() {
      containers.forEach(function(container) {
        try {
          initMap(container);
        } catch (e) {
          if (window.console && console.error) console.error("[thehost-map]", e);
        }
      });
    });
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
