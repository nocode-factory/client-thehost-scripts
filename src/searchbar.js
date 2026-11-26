(function() {
  "use strict";
  var CONFIG = {
    availabilityEndpoint: "https://ics-avaibility-thehost-prod.little-pine-633b.workers.dev/api/availability",
    cardSelector: ".item-mapbox",
    catalogPagePath: "/nos-adresses",
    mapboxToken: (document.currentScript && document.currentScript.getAttribute("data-mapbox-token")) || "",
    mapboxGeocodingUrl: "https://api.mapbox.com/geocoding/v5/mapbox.places/",
    mapboxParams: {
      language: "fr",
      limit: 30,
      types: "place,region,district,country",
      fuzzyMatch: "true"
    },
    destMinChars: 3,
    destDebounceMs: 300,
    customRegions: [ {
      label: "Patagonie",
      bbox: null
    }, {
      label: "Amazonie",
      bbox: null
    }, {
      label: "Sahara",
      bbox: null
    } ],
    countryBboxOverrides: {
      espagne: [ -9.39, 35.95, 4.33, 43.83 ],
      portugal: [ -9.53, 36.84, -6.19, 42.15 ]
    },
    idAttr: "url",
    attrs: {
      price: "custom-data-price",
      lits: "custom-data-lits",
      url: "custom-data-url",
      min: "custom-data-min",
      max: "custom-data-max",
      pays: "custom-data-pays",
      city: "custom-data-city",
      name: "custom-data-name",
      mapId: "custom-data-map-id",
      chambres: "custom-data-chambres",
      lat: "custom-data-lat",
      region: "custom-data-region",
      lng: "custom-data-lng"
    },
    filterFieldAliases: {
      evenements: [ "event", "evenement", "evenements" ],
      type: [ "type" ],
      equipements: [ "equipements" ],
      services: [ "services" ],
      environnement: [ "environnement" ],
      plus: [ "plus" ]
    }
  };
  var FEATURES = {
    filterByPet: false
  };
  var FILTER_FAMILIES = [ {
    key: "evenements",
    urlParam: "evenements",
    label: "ÉVÉNEMENTS",
    mode: "OR",
    tabKey: "evenements",
    navClass: "is-type",
    filtreAttr: "event"
  }, {
    key: "type",
    urlParam: "type",
    label: "Type de logement",
    mode: "OR",
    tabKey: "logement",
    navClass: "is-type",
    filtreAttr: "type"
  }, {
    key: "equipements",
    urlParam: "equipements",
    label: "ÉQUIPEMENTS",
    mode: "AND",
    tabKey: "equipement",
    navClass: "is-equipement",
    filtreAttr: "equipements"
  }, {
    key: "services",
    urlParam: "services",
    label: "SERVICES",
    mode: "AND",
    tabKey: "services",
    navClass: "is-services",
    filtreAttr: "services"
  }, {
    key: "environnement",
    urlParam: "environnement",
    label: "ENVIRONNEMENT",
    mode: "OR",
    tabKey: "environnement",
    navClass: "is-environnement",
    filtreAttr: "environnement"
  }, {
    key: "plus",
    urlParam: "plus",
    label: "LES PLUS",
    mode: "OR",
    tabKey: "plus",
    navClass: "is-plus",
    filtreAttr: "plus",
    singleColumn: true
  } ];
  var FAMILY_FIXED_ORDER = {
    evenements: [ "sejour", "shooting-seminaire", "retraite-bien-etre", "mariage" ]
  };
  function sortFamilyOptions(familyKey, labels) {
    var fixed = FAMILY_FIXED_ORDER[familyKey];
    if (!fixed) return labels.slice().sort(function(a, b) {
      return a.localeCompare(b, "fr");
    });
    var rank = {};
    fixed.forEach(function(slug, i) {
      rank[slug] = i;
    });
    return labels.slice().sort(function(a, b) {
      var ra = rank.hasOwnProperty(slugify(a)) ? rank[slugify(a)] : fixed.length;
      var rb = rank.hasOwnProperty(slugify(b)) ? rank[slugify(b)] : fixed.length;
      if (ra !== rb) return ra - rb;
      return a.localeCompare(b, "fr");
    });
  }
  var ROOMS_FAMILY = {
    tabKey: "chambres",
    navClass: "is-chambres",
    label: "CHAMBRES ET LITS"
  };
  var ASCII_FOLD = {
    "\u0153": "oe", "\u0152": "OE", "\u00e6": "ae", "\u00c6": "AE", "\u00df": "ss",
    "\u00f8": "o", "\u00d8": "O", "\u0111": "d", "\u0110": "D", "\u0142": "l", "\u0141": "L",
    "\u0131": "i", "\u2019": "'", "\u2018": "'", "\u2013": "-", "\u2014": "-", "\u00a0": " "
  };
  function toAscii(str) {
    return String(str || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\u0000-\u007f]/g, function(ch) {
      return ASCII_FOLD[ch] || "";
    });
  }
  function normalize(str) {
    return toAscii(str).toLowerCase().trim();
  }
  function urlSafeLabel(str) {
    return toAscii(str).replace(/\s+/g, " ").trim();
  }
  function slugify(str) {
    return normalize(str).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  }
  function toNumber(v, fallback) {
    var n = parseFloat(v);
    return isNaN(n) ? fallback === undefined ? 0 : fallback : n;
  }
  function csvToArray(v) {
    if (!v) return [];
    return String(v).split(",").map(function(s) {
      return s.trim();
    }).filter(Boolean);
  }
  function debounce(fn, delay) {
    var t;
    return function() {
      var args = arguments, ctx = this;
      clearTimeout(t);
      t = setTimeout(function() {
        fn.apply(ctx, args);
      }, delay);
    };
  }
  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    attrs = attrs || {};
    Object.keys(attrs).forEach(function(k) {
      if (k === "class") node.className = attrs[k]; else if (k === "html") node.innerHTML = attrs[k]; else if (k === "text") node.textContent = attrs[k]; else node.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function(c) {
      if (c) node.appendChild(c);
    });
    return node;
  }
  function pad2(n) {
    return (n < 10 ? "0" : "") + n;
  }
  function fmtDate(d) {
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }
  function parseDate(s) {
    if (!s) return null;
    var parts = s.split("-");
    if (parts.length !== 3) return null;
    var d = new Date(parseInt(parts[0], 10), parseInt(parts[1], 10) - 1, parseInt(parts[2], 10));
    return isNaN(d.getTime()) ? null : d;
  }
  var DAYS_FR = [ "L", "M", "M", "J", "V", "S", "D" ];
  var MONTHS_FR_LOWER = [ "janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre" ];
  var MONTHS_FR_SHORT = [ "janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc." ];
  function fmtDateHuman(d, short) {
    var month = short ? MONTHS_FR_SHORT[d.getMonth()] : MONTHS_FR_LOWER[d.getMonth()];
    return d.getDate() + " " + month + " " + d.getFullYear();
  }
  function dpShiftMonths(y, m, delta) {
    var d = new Date(y, m + delta, 1);
    return [ d.getFullYear(), d.getMonth() ];
  }
  function dpPalette(theme, accent) {
    if (theme === "dark") {
      return {
        popBg: "#363535",
        popShadow: "rgba(0,0,0,0.30)",
        calText: "#f3efe5",
        calMuted: "rgba(243,239,229,0.5)",
        selBg: "#f3efe5",
        selText: "#363535",
        band: "rgba(243,239,229,0.25)",
        faded: "rgba(243,239,229,0.32)",
        hover: "rgba(243,239,229,0.12)",
        navColor: "#f3efe5"
      };
    }
    return {
      popBg: "#f7f3e6",
      popShadow: "rgba(0,0,0,0.18)",
      calText: "#363535",
      calMuted: "rgba(54,53,53,0.45)",
      selBg: accent,
      selText: "#f7f5ee",
      band: "rgba(0,0,0,0.20)",
      faded: "rgba(54,53,53,0.28)",
      hover: "rgba(54,53,53,0.08)",
      navColor: "#363535"
    };
  }
  var DP_BREAK = 991;
  function dpIsMob() {
    return window.innerWidth <= DP_BREAK;
  }
  function dpShouldOpenMobile() {
    return window.innerWidth < 768;
  }
  var DP_CLOSE_SVG = '<svg width="15" height="15" viewBox="0 0 15 15" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M14.3706 0.297332C13.9409 -0.112856 13.2597 -0.0964894 12.8495 0.333134L7.46386 5.97859L1.8184 0.592954C1.38878 0.181743 0.70752 0.19811 0.297332 0.628756C-0.112856 1.0594 -0.0964894 1.73964 0.333134 2.14983L5.97859 7.53547L0.592954 13.1809C0.182766 13.6105 0.199133 14.2918 0.628756 14.702C1.05838 15.1122 1.73964 15.0958 2.14983 14.6662L7.53547 9.02074L13.1809 14.4064C13.6105 14.8166 14.2918 14.8002 14.702 14.3706C15.1122 13.9409 15.0958 13.2597 14.6662 12.8495L9.02074 7.46386L14.4064 1.8184C14.8166 1.38878 14.8002 0.70752 14.3706 0.297332Z" fill="#363535"/></svg>';
  var URL_KEYS = [ "adult", "children", "baby", "pet", "total_traveler", "room", "bed", "type", "equipements", "environnement", "services", "plus", "evenements", "start_date", "end_date", "bien", "ville", "region", "pays", "lat", "lon", "zoom" ];
  function defaultState() {
    return {
      adult: 0,
      children: 0,
      baby: 0,
      pet: 0,
      total_traveler: 0,
      room: 0,
      bed: 0,
      type: [],
      equipements: [],
      environnement: [],
      services: [],
      plus: [],
      evenements: [],
      start_date: "",
      end_date: "",
      bien: "",
      ville: "",
      region: "",
      pays: "",
      lat: "",
      lon: "",
      zoom: "",
      _mapBounds: null
    };
  }
  function humanTravelerCount(state) {
    return (state.adult || 0) + (state.children || 0);
  }
  function readStateFromURL() {
    var params = new URLSearchParams(window.location.search);
    var s = defaultState();
    [ "adult", "children", "baby", "pet", "room", "bed" ].forEach(function(k) {
      if (params.has(k)) s[k] = toNumber(params.get(k), 0);
    });
    s.total_traveler = humanTravelerCount(s);
    FILTER_FAMILIES.forEach(function(f) {
      if (params.has(f.urlParam)) s[f.key] = csvToArray(params.get(f.urlParam));
    });
    [ "start_date", "end_date", "bien", "ville", "region", "pays", "lat", "lon", "zoom" ].forEach(function(k) {
      if (params.has(k)) s[k] = params.get(k);
    });
    return s;
  }
  function stateToParams(state) {
    var params = new URLSearchParams;
    if (state.adult) params.set("adult", state.adult);
    if (state.children) params.set("children", state.children);
    if (state.baby) params.set("baby", state.baby);
    if (state.pet) params.set("pet", state.pet);
    var total = humanTravelerCount(state);
    if (total) params.set("total_traveler", total);
    if (state.room) params.set("room", state.room);
    if (state.bed) params.set("bed", state.bed);
    FILTER_FAMILIES.forEach(function(f) {
      if (state[f.key] && state[f.key].length) params.set(f.urlParam, state[f.key].join(","));
    });
    if (state.start_date) params.set("start_date", state.start_date);
    if (state.end_date) params.set("end_date", state.end_date);
    if (state.bien) params.set("bien", state.bien);
    if (state.ville && urlSafeLabel(state.ville)) params.set("ville", urlSafeLabel(state.ville));
    if (state.region && urlSafeLabel(state.region)) params.set("region", urlSafeLabel(state.region));
    if (state.pays && urlSafeLabel(state.pays)) params.set("pays", urlSafeLabel(state.pays));
    if (state.lat) params.set("lat", state.lat);
    if (state.lon) params.set("lon", state.lon);
    if (state.zoom) params.set("zoom", state.zoom);
    return params;
  }
  function syncURLLive(state) {
    var params = stateToParams(state);
    var qsStr = params.toString();
    var newUrl = window.location.pathname + (qsStr ? "?" + qsStr : "");
    window.history.replaceState(null, "", newUrl);
  }
  var BIEN_LINK_KEPT_PARAMS = [ "start_date", "end_date", "adult", "children", "baby", "pet", "total_traveler" ];
  function enrichBienLinks(state) {
    var kept = new URLSearchParams;
    BIEN_LINK_KEPT_PARAMS.forEach(function(k) {
      if (state[k]) kept.set(k, state[k]);
    });
    var qsStr = kept.toString();
    document.querySelectorAll("[data-card-link]").forEach(function(a) {
      var base = (a.getAttribute("href") || "").split("?")[0];
      if (!base) return;
      a.setAttribute("href", qsStr ? base + "?" + qsStr : base);
    });
  }
  function collectFilterFieldValues(root, aliases) {
    var out = [];
    aliases.forEach(function(alias) {
      var nodes = root.querySelectorAll('[filter-field="' + alias + '"]');
      for (var i = 0; i < nodes.length; i++) {
        var text = (nodes[i].textContent || "").trim();
        if (text) out.push(text);
      }
    });
    return out;
  }
  function readCard(node, registry) {
    var a = CONFIG.attrs;
    function get(name) {
      return node.getAttribute(a[name]) || "";
    }
    var card = {
      node: node,
      id: get("url") || get("mapId"),
      price: toNumber(get("price")),
      lits: toNumber(get("lits")),
      url: get("url"),
      min: toNumber(get("min")),
      max: toNumber(get("max")),
      pays: get("pays"),
      city: get("city"),
      name: get("name"),
      mapId: get("mapId"),
      chambres: toNumber(get("chambres")),
      lat: get("lat"),
      region: get("region"),
      lng: get("lng"),
      entire: !!node.querySelector("[data-entire-flag]")
    };
    FILTER_FAMILIES.forEach(function(f) {
      var aliases = CONFIG.filterFieldAliases[f.key] || [ f.key ];
      var labels = collectFilterFieldValues(node, aliases);
      var slugs = [];
      labels.forEach(function(label) {
        var slug = slugify(label);
        if (slugs.indexOf(slug) === -1) slugs.push(slug);
        if (registry) {
          if (!registry[f.key]) registry[f.key] = {};
          registry[f.key][slug] = label;
        }
      });
      card[f.key] = slugs;
    });
    return card;
  }
  function buildLocalCardIndex(registry) {
    return Array.prototype.map.call(document.querySelectorAll(CONFIG.cardSelector), function(node) {
      return readCard(node, registry);
    });
  }
  // --- Pagination Webflow : charge les pages 2, 3... de la Collection List ---
  var PAGINATION_MAX_PAGES = 10;
  var PAGINATION_TIMEOUT_MS = 6000;
  function nextPageUrl(doc, baseUrl) {
    var card = doc.querySelector(CONFIG.cardSelector);
    var list = card && card.closest(".w-dyn-list");
    var link = list && list.querySelector(".w-pagination-next");
    var href = link && link.getAttribute("href");
    return href ? new URL(href, baseUrl).href : null;
  }
  function fetchExtraCardNodes(doc, baseUrl) {
    var nodes = [];
    var visited = {};
    var failed = false;
    function step(d, url, depth) {
      var next = nextPageUrl(d, url);
      if (!next || visited[next] || depth >= PAGINATION_MAX_PAGES) return Promise.resolve();
      visited[next] = true;
      return fetch(next, { credentials: "same-origin" }).then(function(res) {
        if (!res.ok) throw new Error("HTTP " + res.status + " " + next);
        return res.text();
      }).then(function(html) {
        var nd = new DOMParser().parseFromString(html, "text/html");
        Array.prototype.push.apply(nodes, nd.querySelectorAll(CONFIG.cardSelector));
        return step(nd, next, depth + 1);
      });
    }
    var done = step(doc, baseUrl, 0).catch(function(e) {
      failed = true;
      if (window.console) console.warn("[thehost-searchbar] pagination", e);
    });
    var timeout = new Promise(function(resolve) {
      setTimeout(function() { failed = true; resolve(); }, PAGINATION_TIMEOUT_MS);
    });
    return Promise.race([done, timeout]).then(function() {
      return { nodes: nodes.slice(), failed: failed };
    });
  }
  function cardKey(node) {
    return node.getAttribute("custom-data-url") || node.getAttribute("custom-data-map-id") || "";
  }
  var _paginationPromise = null;
  function loadAllPaginatedCards() {
    if (_paginationPromise) return _paginationPromise;
    var first = document.querySelector(CONFIG.cardSelector);
    if (!first) return (_paginationPromise = Promise.resolve(0));
    var itemsContainer = first.parentNode;
    var dynList = first.closest(".w-dyn-list");
    var seen = {};
    document.querySelectorAll(CONFIG.cardSelector).forEach(function(n) { seen[cardKey(n)] = true; });
    _paginationPromise = fetchExtraCardNodes(document, location.href).then(function(result) {
      var added = 0;
      result.nodes.forEach(function(n) {
        var k = cardKey(n);
        if (!k || seen[k]) return;
        seen[k] = true;
        itemsContainer.appendChild(document.importNode(n, true));
        added++;
      });
      if (!result.failed && dynList) {
        dynList.querySelectorAll(".w-pagination-wrapper").forEach(function(p) { p.style.display = "none"; });
      }
      if (window.console) console.info("[thehost-searchbar] " + added + " biens ajoutés depuis la pagination");
      if (added && typeof window.updateMapPointsFromVisibleCards === "function") window.updateMapPointsFromVisibleCards();
      return added;
    });
    return _paginationPromise;
  }
  var _remoteIndexPromise = null;
  function getRemoteCardIndex(registry) {
    if (_remoteIndexPromise) return _remoteIndexPromise;
    var base = new URL(CONFIG.catalogPagePath, location.href).href;
    try {
      _remoteIndexPromise = fetch(base, {
        credentials: "same-origin"
      }).then(function(res) {
        return res.text();
      }).then(function(html) {
        var doc = (new DOMParser).parseFromString(html, "text/html");
        return fetchExtraCardNodes(doc, base).then(function(result) {
          var nodes = Array.prototype.slice.call(doc.querySelectorAll(CONFIG.cardSelector)).concat(result.nodes);
          var seen = {};
          return nodes.filter(function(n) {
            var k = cardKey(n);
            if (!k || seen[k]) return false;
            seen[k] = true;
            return true;
          }).map(function(node) {
            return readCard(node, registry);
          });
        });
      }).catch(function() {
        return [];
      });
    } catch (e) {
      _remoteIndexPromise = Promise.resolve([]);
    }
    return _remoteIndexPromise;
  }
  function getCardIndex(hasLocalCards, registry) {
    if (hasLocalCards) return Promise.resolve(buildLocalCardIndex(registry));
    return getRemoteCardIndex(registry);
  }
  function fetchAvailability(ids, checkin, checkout) {
    if (!ids.length || !checkin || !checkout) return Promise.resolve(null);
    return fetch(CONFIG.availabilityEndpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        ids: ids,
        checkin: checkin,
        checkout: checkout
      })
    }).then(function(res) {
      return res.ok ? res.json() : null;
    }).catch(function() {
      return null;
    });
  }
  function isWithinBounds(card, bounds) {
    var lat = toNumber(card.lat, null), lng = toNumber(card.lng, null);
    if (lat === null || lng === null || isNaN(lat) || isNaN(lng)) return true;
    if (lat > bounds.north || lat < bounds.south) return false;
    if (bounds.east >= bounds.west) {
      return lng >= bounds.west && lng <= bounds.east;
    }
    return lng >= bounds.west || lng <= bounds.east;
  }
  function matchesFilters(card, state) {
    if (state.bien) {
      return card.url === state.bien || card.mapId === state.bien || slugify(card.name) === state.bien;
    }
    var travelerCount = humanTravelerCount(state);
    if (travelerCount > 0) {
      if (card.max && travelerCount > card.max) return false;
      if (card.min && travelerCount < card.min) return false;
    }
    if (state.room > 0 && card.chambres < state.room) return false;
    if (state.bed > 0 && card.lits < state.bed) return false;
    if (FEATURES.filterByPet && state.pet > 0 && !card.pet) return false;
    for (var i = 0; i < FILTER_FAMILIES.length; i++) {
      var f = FILTER_FAMILIES[i];
      var selected = state[f.key];
      if (!selected || !selected.length) continue;
      var values = card[f.key] || [];
      var ok = f.mode === "AND" ? selected.every(function(v) {
        return values.indexOf(v) !== -1;
      }) : selected.some(function(v) {
        return values.indexOf(v) !== -1;
      });
      if (!ok) return false;
    }
    if (state._mapBounds) {
      if (!isWithinBounds(card, state._mapBounds)) return false;
    } else if (state.ville || state.region || state.pays) {
      var rawLabel = state.ville || state.region || state.pays;
      var needle = normalize(String(rawLabel).split(",")[0]);
      var haystack = normalize([ card.pays, card.city, card.region, card.name ].join(" "));
      if (needle && haystack.indexOf(needle) === -1) return false;
    }
    return true;
  }
  function applyAttributeFilters(cards, state) {
    var visible = [];
    cards.forEach(function(card) {
      var match = matchesFilters(card, state);
      card.node.style.display = match ? "" : "none";
      card.node.classList.toggle("th-sb-hidden-by-filter", !match);
      if (match) visible.push(card);
    });
    return visible;
  }
  function setEmptyStateVisible(visible) {
    var el = document.querySelector("[data-empty-state]");
    if (!el) return;
    el.classList.toggle("th-empty-state-visible", !!visible);
  }
  function findListWrapperAncestor(node) {
    var container = document.querySelector("[data-list-wrapper]");
    if (!container) return node.parentElement;
    var el = node;
    while (el.parentElement && el.parentElement !== container) {
      el = el.parentElement;
    }
    return el.parentElement === container ? el : node.parentElement;
  }
  function setCardAvailability(node, isUnavailable) {
    node.dataset.unavailable = isUnavailable ? "1" : "0";
    node.classList.toggle("th-sb-unavailable", isUnavailable);
    var badge = node.querySelector(".not-available");
    if (badge) badge.style.visibility = isUnavailable ? "visible" : "hidden";
    var overlay = node.querySelector('[available-state="overlay"]') || node.querySelector(".available-overlay");
    if (overlay) {
      overlay.style.visibility = isUnavailable ? "visible" : "hidden";
      lockOverlayVisibleOnHover(node, overlay, isUnavailable);
    }
  }
  function lockOverlayVisibleOnHover(node, overlay, isUnavailable) {
    if (node._thOverlayEnter) {
      node.removeEventListener("mouseenter", node._thOverlayEnter);
      node.removeEventListener("mousemove", node._thOverlayEnter);
      node._thOverlayEnter = null;
    }
    if (!isUnavailable) return;
    var keepVisible = function() {
      overlay.style.setProperty("visibility", "visible", "important");
      overlay.style.setProperty("opacity", "1", "important");
    };
    node._thOverlayEnter = keepVisible;
    node.addEventListener("mouseenter", keepVisible);
    node.addEventListener("mousemove", keepVisible);
  }
  function applyAvailabilityOverlay(visible, byId) {
    visible.forEach(function(card) {
      var r = byId[card.id];
      var isUnavailable = false;
      if (r) {
        if (r.available === false) isUnavailable = true; else if (card.entire && r.global_ics_available === false) isUnavailable = true;
      }
      setCardAvailability(card.node, isUnavailable);
    });
  }
  function sortUnavailableLast(cards) {
    if (!cards.length) return;
    var list = cards[0].node.parentElement;
    if (!list) return;
    var sorted = cards.slice().sort(function(a, b) {
      var au = a.node.classList.contains("th-sb-unavailable") ? 1 : 0;
      var bu = b.node.classList.contains("th-sb-unavailable") ? 1 : 0;
      return au - bu;
    });
    sorted.forEach(function(c) {
      list.appendChild(c.node);
    });
  }
  function buildBienSuggestions(index, query) {
    var q = normalize(query);
    if (!q) return [];
    var biens = [];
    index.forEach(function(card) {
      if (card.name && normalize(card.name).indexOf(q) !== -1) {
        biens.push({
          label: card.name,
          card: card
        });
      }
    });
    return biens.slice(0, 6);
  }
  var ZOOM_BY_BUCKET = {
    villes: 7,
    regions: 6,
    pays: 3,
    biens: 12
  };
  function bucketForPlaceType(placeTypes) {
    if (!placeTypes) return null;
    if (placeTypes.indexOf("place") !== -1) return "villes";
    if (placeTypes.indexOf("region") !== -1 || placeTypes.indexOf("district") !== -1) return "regions";
    if (placeTypes.indexOf("country") !== -1) return "pays";
    if (placeTypes.indexOf("address") !== -1 || placeTypes.indexOf("poi") !== -1) return "biens";
    return null;
  }
  function matchCustomRegion(query) {
    var q = normalize(query);
    if (!q) return null;
    var hit = CONFIG.customRegions.filter(function(r) {
      var rl = normalize(r.label);
      return rl.indexOf(q) === 0 || q.indexOf(rl) === 0;
    })[0];
    return hit || null;
  }
  var _geoCache = {};
  var _geoAbortController = null;
  function fetchGeoSuggestions(query) {
    var q = String(query || "").trim();
    var custom = matchCustomRegion(q);
    function withCustomRegion(buckets) {
      if (custom) {
        var already = buckets.regions.some(function(r) {
          return normalize(r.label) === normalize(custom.label);
        });
        if (!already) {
          var cx = custom.bbox ? (custom.bbox[0] + custom.bbox[2]) / 2 : "";
          var cy = custom.bbox ? (custom.bbox[1] + custom.bbox[3]) / 2 : "";
          buckets.regions.unshift({
            label: custom.label,
            lat: cy,
            lon: cx,
            zoom: ZOOM_BY_BUCKET.regions,
            bbox: custom.bbox
          });
        }
      }
      return buckets;
    }
    var empty = {
      villes: [],
      regions: [],
      pays: []
    };
    if (q.length < CONFIG.destMinChars) return Promise.resolve(withCustomRegion(empty));
    if (!CONFIG.mapboxToken || CONFIG.mapboxToken.indexOf("PASTE_") === 0) return Promise.resolve(withCustomRegion(empty));
    var cacheKey = normalize(q);
    if (_geoCache[cacheKey]) return _geoCache[cacheKey];
    if (_geoAbortController) {
      try {
        _geoAbortController.abort();
      } catch (e) {}
    }
    _geoAbortController = typeof AbortController !== "undefined" ? new AbortController : null;
    var params = {
      access_token: CONFIG.mapboxToken
    };
    Object.keys(CONFIG.mapboxParams).forEach(function(k) {
      params[k] = CONFIG.mapboxParams[k];
    });
    var qs = Object.keys(params).map(function(k) {
      return k + "=" + encodeURIComponent(params[k]);
    }).join("&");
    var url = CONFIG.mapboxGeocodingUrl + encodeURIComponent(q) + ".json?" + qs;
    var fetchOpts = _geoAbortController ? {
      signal: _geoAbortController.signal
    } : {};
    var promise;
    try {
      promise = fetch(url, fetchOpts).then(function(res) {
        return res.ok ? res.json() : null;
      }).then(function(data) {
        var buckets = {
          villes: [],
          regions: [],
          pays: []
        };
        if (data && data.features) {
          data.features.forEach(function(feat) {
            var bucket = bucketForPlaceType(feat.place_type);
            if (!bucket || bucket === "biens") return;
            var center = feat.center || [];
            var bboxOverride = bucket === "pays" ? CONFIG.countryBboxOverrides[slugify(feat.text || "")] : null;
            buckets[bucket].push({
              label: feat.place_name || feat.text,
              lat: center[1],
              lon: center[0],
              zoom: ZOOM_BY_BUCKET[bucket],
              bbox: bboxOverride || feat.bbox || null
            });
          });
        }
        if (normalize(q) === "paris") {
          var isParisFrance = function(label) {
            var n = normalize(label);
            return n.indexOf("paris") === 0 && n.indexOf("france") !== -1;
          };
          var idxVilles = -1;
          buckets.villes.some(function(v, i) {
            if (isParisFrance(v.label)) {
              idxVilles = i;
              return true;
            }
            return false;
          });
          if (idxVilles > 0) {
            var found = buckets.villes.splice(idxVilles, 1)[0];
            buckets.villes.unshift(found);
          } else if (idxVilles === -1) {
            var idxRegions = -1;
            buckets.regions.some(function(r, i) {
              if (isParisFrance(r.label)) {
                idxRegions = i;
                return true;
              }
              return false;
            });
            if (idxRegions !== -1) {
              var moved = buckets.regions.splice(idxRegions, 1)[0];
              moved.zoom = ZOOM_BY_BUCKET.villes;
              buckets.villes.unshift(moved);
            }
          }
        }
        return withCustomRegion(buckets);
      }).catch(function() {
        return withCustomRegion({
          villes: [],
          regions: [],
          pays: []
        });
      });
    } catch (e) {
      promise = Promise.resolve(withCustomRegion({
        villes: [],
        regions: [],
        pays: []
      }));
    }
    _geoCache[cacheKey] = promise;
    return promise;
  }
  var _uid = 0;
  var _instances = [];
  var CROSS_ICON_HTML = '<svg aria-hidden="true" fill="none" height="100%" preserveAspectRatio="xMidYMid meet" role="img" viewBox="0 0 24 24" width="100%" xmlns="http://www.w3.org/2000/svg"><path d="M16.192 6.34424L11.949 10.5862L7.70697 6.34424L6.29297 7.75824L10.535 12.0002L6.29297 16.2422L7.70697 17.6562L11.949 13.4142L16.192 17.6562L17.606 16.2422L13.364 12.0002L17.606 7.75824L16.192 6.34424Z" fill="currentColor"></path></svg>';
  function crossIcon(clearAttr, isHero) {
    return el("div", {
      class: "cross-container" + (isHero ? " text-color-alternate" : ""),
      "cross-clear": clearAttr
    }, [ el("div", {
      class: "icon-embed-xxsmall-3 w-embed",
      html: CROSS_ICON_HTML
    }) ]);
  }
  var GEOLOC_ICON_HTML = '<svg aria-hidden="true" fill="none" height="100%" preserveAspectRatio="xMidYMid meet" role="img" viewBox="0 0 11 16" width="100%" xmlns="http://www.w3.org/2000/svg"><path d="M5.1416 0.00292969C5.30048 -0.00707031 5.9508 0.00789062 6.11816 0.0253906C7.50193 0.176649 8.67927 0.717121 9.54883 1.59961C10.4123 2.47585 10.8854 3.57574 10.9824 4.93945C11.1339 7.06817 9.64626 10.3631 6.72852 14.3604C6.31281 14.9304 5.51715 15.9705 5.49023 15.9814C5.47204 15.9789 4.632 14.877 4.24512 14.3457C2.91355 12.5195 1.89755 10.8706 1.16504 9.3457C0.504077 7.97197 0.141319 6.8455 0.0224609 5.80176C-0.0102836 5.51676 -0.00806074 4.96418 0.0283203 4.65918C0.0913854 4.11418 0.213353 3.62676 0.396484 3.17676C1.14477 1.3331 2.9114 0.151736 5.1416 0.00292969ZM5.5 1.99512C3.56709 1.99512 2.00014 3.56224 2 5.49512C2 7.42811 3.567 8.99512 5.5 8.99512C7.43283 8.99492 9 7.42799 9 5.49512C8.99986 3.56236 7.43274 1.99532 5.5 1.99512Z" fill="currentColor"></path></svg>';
  function geolocBtn(isHero) {
    var a = el("a", {
      "aria-label": "Me géolocaliser",
      "data-geoloc-btn": "",
      href: "#",
      class: "icon-localisation" + (isHero ? "" : " text-color-primary") + " w-inline-block"
    }, [ el("div", {
      class: "icon-embed-xxsmall w-embed",
      html: GEOLOC_ICON_HTML
    }) ]);
    a.addEventListener("click", function(e) {
      e.preventDefault();
    });
    return a;
  }
  function wOpen(nodes) {
    nodes.forEach(function(n) {
      if (n) n.classList.add("w--open");
    });
  }
  function wClose(nodes) {
    nodes.forEach(function(n) {
      if (n) n.classList.remove("w--open");
    });
  }
  var _scrollLockCount = 0;
  var _scrollLockY = 0;
  function lockBodyScroll() {
    if (_scrollLockCount === 0) {
      _scrollLockY = window.scrollY || window.pageYOffset || 0;
      document.body.style.position = "fixed";
      document.body.style.top = -_scrollLockY + "px";
      document.body.style.left = "0";
      document.body.style.right = "0";
      document.body.style.width = "100%";
      document.body.style.overflow = "hidden";
    }
    _scrollLockCount++;
  }
  function unlockBodyScroll() {
    _scrollLockCount = Math.max(0, _scrollLockCount - 1);
    if (_scrollLockCount === 0) {
      document.body.style.position = "";
      document.body.style.top = "";
      document.body.style.left = "";
      document.body.style.right = "";
      document.body.style.width = "";
      document.body.style.overflow = "";
      window.scrollTo(0, _scrollLockY);
    }
  }
  function renderWidget(container) {
    _uid++;
    var uid = "th-sb-" + _uid;var variant = container.getAttribute("data-th-variant") || (document.querySelector(CONFIG.cardSelector) ? "catalogue" : "hero");
    var isHero = variant !== "catalogue";
    function heroCls(realClass) {
      return isHero ? " " + realClass : "";
    }
    function catCls(realClass) {
      return isHero ? "" : " " + realClass;
    }
    var root = el("div", {
      class: "wrapper-searchbar th-sb th-sb--" + variant,
      id: uid,
      "search-bar": variant === "catalogue" ? "dark" : "light"
    });
    var destInput = el("input", {
      class: "adresses-input" + heroCls("text-color-placeholder") + " w-input",
      type: "text",
      placeholder: "Ville, région, pays, lieu...",
      maxlength: "256"
    });
    var destResults = el("div", {
      class: "adresse-results th-sb-dest-card" + catCls("is-dark-app")
    });
    var destNav = el("nav", {
      class: "fs-select_list-6" + catCls("is-dark") + " w-dropdown-list"
    }, [ destResults ]);
    var destClearBtn = crossIcon("destination", isHero);
    var destToggle = el("div", {
      class: "fs-select_toggle-6 destination app-state w-dropdown-toggle"
    }, [ el("div", {
      class: "w-layout-vflex flex-block z-index-2 max-width-full relative"
    }, [ el("div", {
      class: "text-size-regular is-italic" + heroCls("text-color-alternate"),
      text: "Destination"
    }), destInput, destClearBtn ]), geolocBtn(isHero) ]);
    var destOuter = el("div", {
      class: "fs-select-6 is-left" + (isHero ? " no-hover-border" : " border-dark-mobile onlight") + " w-dropdown"
    }, [ destToggle, destNav ]);
    var datesInput = el("input", {
      class: "adresses-input date-picker" + heroCls("text-color-placeholder") + " w-input",
      type: "text",
      placeholder: "Sélectionnez vos dates"
    });
    var datesClearBtn = crossIcon("date", isHero);
    var datesToggle = el("div", {
      class: "fs-select_toggle-6 is-border date-picker" + catCls("dark")
    }, [ el("div", {
      class: "w-layout-vflex flex-block z-index-2 max-width-full relative"
    }, [ el("div", {
      class: "text-size-regular is-italic" + heroCls("text-color-alternate"),
      text: "Date"
    }), datesInput, datesClearBtn ]) ]);
    var datesOuter = el("div", {
      class: "fs-select-6 is-2" + (isHero ? "" : " border-mobile-dark onlight")
    }, [ datesToggle ]);
    var travDisplay = el("div", {
      class: "heading-style-h6 is-inter" + heroCls("text-color-placeholder"),
      "data-placeholder-voyageurs": "",
      text: "Ajouter ..."
    });
    var travClearBtn = crossIcon("voyageur", isHero);
    var travToggle = el("div", {
      class: "fs-select_toggle-6 is-border" + catCls("is-dark") + " w-dropdown-toggle"
    }, [ el("div", {
      class: "flex-block z-index-2 max-width-full relative"
    }, [ el("div", {
      class: "text-size-regular is-italic" + heroCls("text-color-alternate"),
      text: "Voyageurs"
    }), travDisplay, travClearBtn ]) ]);
    var travBlock = el("div", {
      class: "fs-select_list-block-6" + catCls("is-dark-app")
    });
    var travNav = el("nav", {
      class: "fs-select_list-6" + catCls("is-dark") + " noplaceholder w-dropdown-list"
    }, [ travBlock ]);
    var travOuter = el("div", {
      class: "fs-select-6 is-3" + (isHero ? " no-hover-border" : " border-mobile-dark onlight") + " w-dropdown"
    }, [ travToggle, travNav ]);
    var submitBtn = el("a", {
      href: "#result",
      class: "button is-secondary is-absolute" + catCls("is-dark"),
      text: "Rechercher"
    });
    var decorativeBorderInput = el("input", {
      class: "text-field-search" + (variant === "catalogue" ? " is-light" : "") + " w-input",
      type: "text",
      maxlength: "256",
      tabindex: "-1",
      "aria-hidden": "true"
    });
    var filtersWrap = el("div", {
      class: "wrapper-filters-search"
    }, [ destOuter, datesOuter, travOuter ]);
    var containerSearchbar = el("div", {
      class: "container-searchbar"
    }, [ filtersWrap, submitBtn ]);
    var formSearch = el("div", {
      class: "form-search center"
    }, [ decorativeBorderInput, containerSearchbar ]);
    root.appendChild(formSearch);
    var afterRootNodes = [];
    var pillDropdowns = {}, pillTabs = {}, pillOuters = {};
    var roomsTab = null, roomsOuter = null, roomsNav = null, roomsBlock = null;
    if (variant === "catalogue") {
      var pillNodes = FILTER_FAMILIES.map(function(f) {
        var tab = el("div", {
          "data-filter-tab": f.tabKey,
          class: "dropdown-toggle-filters with-count w-dropdown-toggle"
        }, [ el("div", {
          text: f.label
        }) ]);
        var nav = el("nav", {
          "data-filter-content": f.tabKey,
          class: "dropdown-list-filters " + f.navClass + " w-dropdown-list"
        });
        var outer = el("div", {
          "data-delay": "0",
          "data-hover": "false",
          class: "filter-dropdown w-dropdown"
        }, [ tab, nav ]);
        pillTabs[f.key] = tab;
        pillDropdowns[f.key] = nav;
        pillOuters[f.key] = outer;
        return outer;
      });
      roomsTab = el("div", {
        "data-filter-tab": ROOMS_FAMILY.tabKey,
        class: "dropdown-toggle-filters with-count w-dropdown-toggle"
      }, [ el("div", {
        text: ROOMS_FAMILY.label
      }) ]);
      roomsBlock = el("div", {
        class: "fs-select_list-block-6 is-dark " + ROOMS_FAMILY.navClass
      });
      roomsNav = el("nav", {
        "data-filter-content": ROOMS_FAMILY.tabKey,
        "data-filter-type": "counter",
        class: "dropdown-list-filters " + ROOMS_FAMILY.navClass + " w-dropdown-list"
      }, [ roomsBlock ]);
      roomsOuter = el("div", {
        "data-delay": "0",
        "data-hover": "false",
        class: "filter-dropdown w-dropdown"
      }, [ roomsTab, roomsNav ]);
      var ordered = [ pillNodes[0], pillNodes[1], roomsOuter ].concat(pillNodes.slice(2));
      var resetBtn = el("a", {
        id: "clear-all",
        href: "#",
        class: "button black is-smaller w-button",
        text: "Effacer ma recherche"
      });
      afterRootNodes = [ el("div", {
        class: "spacer-medium"
      }), el("div", {
        class: "filters-wrappers"
      }, ordered), el("div", {
        class: "spacer-40"
      }), el("div", {
        class: "align-center text-align-center"
      }, [ resetBtn ]) ];
      root._resetBtn = resetBtn;
    }
    root._refs = {
      variant: variant,
      destInput: destInput,
      destOuter: destOuter,
      destToggle: destToggle,
      destNav: destNav,
      destResults: destResults,
      destClearBtn: destClearBtn,
      datesInput: datesInput,
      datesOuter: datesOuter,
      datesToggle: datesToggle,
      datesClearBtn: datesClearBtn,
      travDisplay: travDisplay,
      travOuter: travOuter,
      travToggle: travToggle,
      travNav: travNav,
      travBlock: travBlock,
      travClearBtn: travClearBtn,
      submitBtn: submitBtn,
      pillDropdowns: pillDropdowns,
      pillTabs: pillTabs,
      pillOuters: pillOuters,
      roomsTab: roomsTab,
      roomsNav: roomsNav,
      roomsBlock: roomsBlock,
      roomsOuter: roomsOuter
    };
    container.innerHTML = "";
    container.appendChild(root);
    afterRootNodes.forEach(function(n) {
      container.appendChild(n);
    });
    return root;
  }
  var TRAVELER_ROWS = [ {
    key: "adult",
    label: "Adultes",
    help: "13 ans et plus",
    dataValue: "adultes"
  }, {
    key: "children",
    label: "Enfants",
    help: "De 2 à 12 ans",
    dataValue: "enfants"
  }, {
    key: "baby",
    label: "Bébés",
    help: "-de 2 ans",
    dataValue: "bebes"
  }, {
    key: "pet",
    label: "Animaux",
    help: "Chiens et chats",
    dataValue: "animaux"
  } ];
  function renderTravelerDropdown(block, state, onChange, isHero) {
    block.innerHTML = "";
    var inputCls = isHero ? "input" : "input text-color-alternate dark-tablet";
    var counterCls = isHero ? "input-counter-actions" : "input-counter-actions border-is-light dark-tablet";
    var smallCls = isHero ? "text-size-small text-color-primary" : "text-size-small text-color-alternate dark-tablet";
    var tinyCls = isHero ? "text-size-tiny text-color-primary" : "text-size-tiny text-color-alternate dark-tablet";
    TRAVELER_ROWS.forEach(function(row) {
      var input = el("input", {
        class: inputCls,
        "data-value": row.dataValue,
        min: "0"
      });
      input.value = String(state[row.key] || 0);
      var minus = el("div", {
        class: counterCls,
        "fs-inputcounter-element": "decrement"
      }, [ el("div", {
        class: "less-more",
        text: "-"
      }) ]);
      var plus = el("div", {
        class: counterCls,
        "fs-inputcounter-element": "increment"
      }, [ el("div", {
        class: "less-more",
        text: "+"
      }) ]);
      minus.addEventListener("click", function() {
        state[row.key] = Math.max(0, (state[row.key] || 0) - 1);
        input.value = String(state[row.key]);
        onChange();
      });
      plus.addEventListener("click", function() {
        state[row.key] = (state[row.key] || 0) + 1;
        input.value = String(state[row.key]);
        onChange();
      });
      block.appendChild(el("div", {
        class: "voyageurs-wrapper"
      }, [ el("div", {
        class: "w-layout-vflex"
      }, [ el("div", {
        class: smallCls,
        text: row.label
      }), el("div", {
        class: tinyCls,
        text: row.help
      }) ]), el("div", {
        class: "input-counter_wrapper"
      }, [ minus, input, plus ]) ]));
    });
  }
  function travelerSummary(state) {
    var total = humanTravelerCount(state);
    if (!total) return "Ajouter ...";
    var parts = [ total + " voyageur" + (total > 1 ? "s" : "") ];
    if (state.baby) parts.push(state.baby + " bébé" + (state.baby > 1 ? "s" : ""));
    if (state.pet) parts.push(state.pet + " animal" + (state.pet > 1 ? "aux" : ""));
    return parts.join(", ");
  }
  function createDatePicker(theme, accent, cbs) {
    var pal = dpPalette(theme, accent);
    var now = new Date;
    now.setHours(0, 0, 0, 0);
    var todayTs = now.getTime();
    var baseY = now.getFullYear(), baseM = now.getMonth();
    var offset = 0;
    var mobMonths = 4;
    function buildDow(color) {
      var row = el("div", {
        class: "dp-dow-row"
      });
      DAYS_FR.forEach(function(d) {
        var c = el("div", {
          class: "dp-dow",
          text: d
        });
        c.style.setProperty("color", color, "important");
        row.appendChild(c);
      });
      return row;
    }
    function buildMonth(y, m) {
      var state = cbs.getState();
      var checkin = parseDate(state.start_date), checkout = parseDate(state.end_date);
      var startTs = checkin ? checkin.getTime() : null;
      var endTs = checkout ? checkout.getTime() : null;
      var dow = (new Date(y, m, 1).getDay() + 6) % 7;
      var days = new Date(y, m + 1, 0).getDate();
      var cells = [];
      for (var i = 0; i < dow; i++) cells.push({
        blank: true
      });
      for (var d = 1; d <= days; d++) {
        var ts = new Date(y, m, d).getTime();
        cells.push({
          blank: false,
          day: d,
          ts: ts,
          isStart: !!startTs && ts === startTs,
          isEnd: !!endTs && ts === endTs,
          inRange: !!startTs && !!endTs && ts > startTs && ts < endTs,
          faded: ts < todayTs,
          hasEnd: !!endTs
        });
      }
      return {
        title: MONTHS_FR_LOWER[m] + " " + y,
        cells: cells
      };
    }
    function renderCells(cells, container, palOverride) {
      var p = palOverride || pal;
      container.innerHTML = "";
      cells.forEach(function(c) {
        if (c.blank) {
          var blank = el("div");
          blank.style.cssText = "height:44px;visibility:hidden;";
          container.appendChild(blank);
          return;
        }
        var band = el("div", {
          class: "dp-band"
        });
        if (c.isStart && c.hasEnd && !c.isEnd) band.style.background = "linear-gradient(90deg,transparent 50%," + p.band + " 50%)"; else if (c.isEnd && c.hasEnd) band.style.background = "linear-gradient(90deg," + p.band + " 50%,transparent 50%)"; else if (c.inRange) band.style.background = p.band;
        var btn = el("button", {
          type: "button",
          class: "dp-day",
          text: String(c.day)
        });
        if (c.faded) {
          btn.style.setProperty("color", p.faded, "important");
          btn.disabled = true;
        } else if (c.isStart || c.isEnd) {
          btn.setAttribute("style", "background:" + p.selBg + "!important;color:" + p.selText + "!important;font-weight:600!important;");
        } else {
          btn.style.setProperty("color", p.calText, "important");
          btn.addEventListener("mouseenter", function() {
            btn.style.background = p.hover;
          });
          btn.addEventListener("mouseleave", function() {
            btn.style.background = "transparent";
          });
          btn.addEventListener("click", function() {
            cbs.onPick(c.ts);
          });
        }
        band.appendChild(btn);
        container.appendChild(band);
      });
    }
    var popover = el("div", {
      class: "dp-popover"
    });
    popover.style.cssText = "background:" + pal.popBg + ";box-shadow:0 30px 70px " + pal.popShadow + ";";
    var monthsRow = el("div", {
      class: "dp-months"
    });
    var monthEls = [];
    for (var k = 0; k < 2; k++) {
      var mEl = el("div", {
        class: "dp-month"
      });
      var hdr = el("div", {
        class: "dp-mhdr"
      });
      var prevNav = el("div", {
        class: "dp-mnav prev"
      });
      var nextNav = el("div", {
        class: "dp-mnav next"
      });
      var titleEl = el("div", {
        class: "dp-mtitle"
      });
      titleEl.style.cssText = "color:" + pal.calText + ";font-family:Inter,sans-serif;font-size:15px;font-weight:300;font-style:normal;text-transform:uppercase;letter-spacing:0px;";
      if (k === 0) {
        var prevBtn = el("button", {
          type: "button",
          class: "dp-mnav-btn",
          text: "‹"
        });
        prevBtn.style.color = pal.navColor;
        prevBtn.addEventListener("click", function(e) {
          e.stopPropagation();
          offset--;
          renderDesk();
        });
        prevNav.appendChild(prevBtn);
      }
      if (k === 1) {
        var nextBtn = el("button", {
          type: "button",
          class: "dp-mnav-btn",
          text: "›"
        });
        nextBtn.style.color = pal.navColor;
        nextBtn.addEventListener("click", function(e) {
          e.stopPropagation();
          offset++;
          renderDesk();
        });
        nextNav.appendChild(nextBtn);
      }
      hdr.appendChild(prevNav);
      hdr.appendChild(titleEl);
      hdr.appendChild(nextNav);
      var dowRow = buildDow(pal.calMuted);
      var cellsEl = el("div", {
        class: "dp-cells"
      });
      mEl.appendChild(hdr);
      mEl.appendChild(dowRow);
      mEl.appendChild(cellsEl);
      monthEls.push({
        title: titleEl,
        cells: cellsEl
      });
      monthsRow.appendChild(mEl);
    }
    popover.appendChild(monthsRow);
    popover.addEventListener("click", function(e) {
      e.stopPropagation();
    });
    document.body.appendChild(popover);
    function renderDesk() {
      monthEls.forEach(function(mo, i) {
        var ym = dpShiftMonths(baseY, baseM, offset + i);
        var month = buildMonth(ym[0], ym[1]);
        mo.title.textContent = month.title;
        renderCells(month.cells, mo.cells);
      });
    }
    function position(trigger) {
      var rect = trigger.getBoundingClientRect();
      popover.style.top = rect.bottom + window.scrollY + 12 + "px";
      popover.style.left = rect.left + window.scrollX + rect.width / 2 + "px";
    }
    function openDesk(trigger) {
      position(trigger);
      popover.classList.add("is-open");
      renderDesk();
    }
    function closeDesk() {
      popover.classList.remove("is-open");
    }
    function isOpenDesk() {
      return popover.classList.contains("is-open");
    }
    var mobPal = dpPalette("light", accent);
    var mob = el("div", {
      class: "dp-mob"
    });
    mob.style.setProperty("background", mobPal.popBg, "important");
    var closeBtn = el("button", {
      type: "button",
      html: DP_CLOSE_SVG
    });
    closeBtn.style.cssText = "position:absolute!important;top:1.5rem!important;left:1.5rem!important;background:transparent!important;border:none!important;padding:8px!important;cursor:pointer!important;z-index:1!important;line-height:0!important;";
    closeBtn.addEventListener("click", function() {
      closeMobile();
      if (cbs.onClose) cbs.onClose();
    });
    mob.appendChild(closeBtn);
    var mobHdr = el("div", {
      class: "dp-mob-hdr"
    });
    mobHdr.style.cssText = "display:flex;flex-direction:column;align-items:center;justify-content:center;padding:20px 20px 20px;flex:none;";
    var mobTitle = el("div", {
      class: "dp-mob-title",
      text: "Dates"
    });
    mobTitle.style.cssText = "font-family:Inter,sans-serif!important;font-size:24px!important;font-weight:600!important;font-style:normal!important;text-transform:uppercase!important;color:" + mobPal.calText + "!important;text-align:center!important;";
    var mobDLabel = el("div", {
      class: "dp-mob-dlabel"
    });
    mobDLabel.style.cssText = "margin-top:8px;color:#363535!important;font-size:14px!important;font-family:Inter,sans-serif!important;text-align:center!important;";
    mobHdr.appendChild(mobTitle);
    mobHdr.appendChild(mobDLabel);
    mob.appendChild(mobHdr);
    var mobDow = buildDow(mobPal.calMuted);
    mobDow.style.cssText = (mobDow.style.cssText || "") + "flex:none;border-top:1px solid rgba(54,53,53,0.15);border-bottom:1px solid rgba(54,53,53,0.15);padding:10px 20px;";
    mob.appendChild(mobDow);
    var mobScroll = el("div", {
      class: "dp-mob-scroll"
    });
    mob.appendChild(mobScroll);
    var mobFoot = el("div", {
      class: "dp-mob-foot"
    });
    var actions = el("div", {
      class: "dp-mob-actions"
    });
    var resetBtn = el("button", {
      type: "button",
      class: "dp-mob-reset",
      text: "Effacer"
    });
    resetBtn.style.cssText = "border:none!important;background:transparent!important;cursor:pointer;font-size:13px!important;font-weight:400!important;font-family:Inter,sans-serif!important;color:" + mobPal.calText + "!important;padding:0!important;text-decoration:none!important;";
    resetBtn.addEventListener("click", function() {
      cbs.onReset();
      renderMob();
    });
    var searchBtn = el("button", {
      type: "button",
      class: "dp-mob-search",
      text: "Valider"
    });
    searchBtn.style.cssText = "background:" + accent + "!important;color:#f7f5ee!important;border:none!important;";
    searchBtn.addEventListener("click", function() {
      closeMobile();
      if (cbs.onClose) cbs.onClose();
    });
    actions.appendChild(resetBtn);
    actions.appendChild(searchBtn);
    mobFoot.appendChild(actions);
    mob.appendChild(mobFoot);
    document.body.appendChild(mob);
    function renderMob() {
      mobDLabel.textContent = datesSummary(cbs.getState());
      mobScroll.innerHTML = "";
      for (var kk = 0; kk < mobMonths; kk++) {
        var ym2 = dpShiftMonths(baseY, baseM, kk);
        var month2 = buildMonth(ym2[0], ym2[1]);
        var wrap = el("div", {
          class: "dp-mob-month"
        });
        var t2 = el("div", {
          class: "dp-mob-mtitle",
          text: month2.title
        });
        t2.style.cssText = "color:" + mobPal.calText + "!important;font-family:Inter,sans-serif!important;font-size:11px!important;font-weight:300!important;font-style:normal!important;text-transform:uppercase!important;letter-spacing:1.5px!important;text-align:center!important;width:100%!important;";
        wrap.appendChild(t2);
        var cellsWrap = el("div", {
          class: "dp-cells"
        });
        renderCells(month2.cells, cellsWrap, mobPal);
        wrap.appendChild(cellsWrap);
        mobScroll.appendChild(wrap);
      }
      var loadBtn = el("button", {
        type: "button",
        class: "dp-mob-load-more",
        text: "Afficher plus de dates"
      });
      loadBtn.style.setProperty("color", mobPal.calText, "important");
      loadBtn.style.setProperty("background", "transparent", "important");
      loadBtn.addEventListener("click", function() {
        mobMonths += 3;
        renderMob();
      });
      mobScroll.appendChild(loadBtn);
    }
    function openMobile() {
      mob.classList.add("is-open");
      lockBodyScroll();
      renderMob();
    }
    function closeMobile() {
      if (!mob.classList.contains("is-open")) return;
      mob.classList.remove("is-open");
      unlockBodyScroll();
    }
    function isOpenMobile() {
      return mob.classList.contains("is-open");
    }
    return {
      popover: popover,
      mob: mob,
      openDesk: openDesk,
      closeDesk: closeDesk,
      isOpenDesk: isOpenDesk,
      openMobile: openMobile,
      closeMobile: closeMobile,
      isOpenMobile: isOpenMobile,
      renderDesk: renderDesk,
      renderMob: renderMob
    };
  }
  function datesSummary(state) {
    var checkin = parseDate(state.start_date), checkout = parseDate(state.end_date);
    if (!checkin) return "Sélectionnez vos dates";
    var short = window.innerWidth > 991;
    var s = fmtDateHuman(checkin, short);
    s += checkout ? " – " + fmtDateHuman(checkout, short) : " – Départ";
    return s;
  }
  function buildMobPanelShell(titleText) {
    var panel = el("div", {
      class: "th-mob-panel th-mob-panel--" + slugify(titleText)
    });
    var closeBtn = el("button", {
      type: "button",
      class: "th-mob-close",
      html: DP_CLOSE_SVG
    });
    var hdr = el("div", {
      class: "th-mob-hdr"
    }, [ el("div", {
      class: "th-mob-title",
      text: titleText
    }) ]);
    var scroll = el("div", {
      class: "th-mob-scroll"
    });
    var resetBtn = el("button", {
      type: "button",
      class: "th-mob-reset",
      text: "Effacer"
    });
    var validateBtn = el("button", {
      type: "button",
      class: "th-mob-validate",
      text: "Valider"
    });
    var actions = el("div", {
      class: "th-mob-actions"
    }, [ resetBtn, validateBtn ]);
    var foot = el("div", {
      class: "th-mob-foot"
    }, [ actions ]);
    panel.appendChild(closeBtn);
    panel.appendChild(hdr);
    panel.appendChild(scroll);
    panel.appendChild(foot);
    document.body.appendChild(panel);
    function open() {
      panel.classList.add("is-open");
      lockBodyScroll();
    }
    function close() {
      if (!panel.classList.contains("is-open")) return;
      panel.classList.remove("is-open");
      unlockBodyScroll();
    }
    function isOpen() {
      return panel.classList.contains("is-open");
    }
    return {
      panel: panel,
      scroll: scroll,
      closeBtn: closeBtn,
      resetBtn: resetBtn,
      validateBtn: validateBtn,
      open: open,
      close: close,
      isOpen: isOpen
    };
  }
  function domHome(node) {
    return {
      parent: node.parentNode,
      next: node.nextSibling
    };
  }
  function restoreHome(node, home) {
    if (home.next && home.next.parentNode === home.parent) home.parent.insertBefore(node, home.next); else home.parent.appendChild(node);
  }
  var DEST_GROUP_TITLES = {
    biens: "--- Biens The Host ---",
    villes: "--- Villes ---",
    regions: "--- Régions ---",
    pays: "--- Pays ---"
  };
  var DEST_GROUP_ORDER = [ "biens", "villes", "regions", "pays" ];
  var DEST_GROUP_TO_TYPE = {
    biens: "bien",
    villes: "ville",
    regions: "region",
    pays: "pays"
  };
  function renderDestinationDropdown(refs, groups, onSelect) {
    var dropdown = refs.destResults;
    dropdown.innerHTML = "";
    var hasAny = DEST_GROUP_ORDER.some(function(g) {
      return groups[g] && groups[g].length;
    });
    if (!dpShouldOpenMobile()) {
      if (!hasAny) {
        wClose([ refs.destOuter, refs.destToggle, refs.destNav ]);
        return;
      }
      wOpen([ refs.destOuter, refs.destToggle, refs.destNav ]);
    } else if (!hasAny) {
      return;
    }
    DEST_GROUP_ORDER.forEach(function(groupKey) {
      var items = groups[groupKey];
      if (!items || !items.length) return;
      dropdown.appendChild(el("div", {
        class: "th-sb-dest-group-title",
        text: DEST_GROUP_TITLES[groupKey]
      }));
      items.forEach(function(entry) {
        var item = el("div", {
          class: "th-sb-dest-item",
          text: entry.label
        });
        var type = DEST_GROUP_TO_TYPE[groupKey];
        item.addEventListener("click", function() {
          onSelect(entry, type);
        });
        dropdown.appendChild(item);
      });
    });
  }
  function renderPillDropdown(nav, family, options, state, onChange) {
    nav.innerHTML = "";
    var listClass = "filters-result-list" + (family.singleColumn ? " is-result" : "") + " w-dyn-items";
    var list = el("div", {
      "data-filtre": family.filtreAttr,
      role: "list",
      class: listClass
    });
    if (!options.length) {
      list.appendChild(el("div", {
        class: "padding-left-5px_tablet w-dyn-item",
        text: "Aucune option trouvée sur cette page"
      }));
    } else {
      options.forEach(function(label) {
        var value = slugify(label);
        var checked = state[family.key].indexOf(value) !== -1;
        var checkbox = el("input", {
          type: "checkbox",
          style: "opacity:0;position:absolute;z-index:-1"
        });
        checkbox.checked = checked;
        var indicator = el("div", {
          class: "w-checkbox-input w-checkbox-input--inputType-custom checkbox is-light"
        });
        indicator.classList.toggle("w--redirected-checked", checked);
        checkbox.addEventListener("change", function() {
          var arr = state[family.key];
          var idx = arr.indexOf(value);
          if (checkbox.checked && idx === -1) arr.push(value);
          if (!checkbox.checked && idx !== -1) arr.splice(idx, 1);
          indicator.classList.toggle("w--redirected-checked", checkbox.checked);
          onChange();
        });
        var item = el("div", {
          role: "listitem",
          class: "padding-left-5px_tablet w-dyn-item"
        }, [ el("label", {
          class: "w-checkbox"
        }, [ indicator, checkbox, el("span", {
          class: "text-size-small w-form-label",
          text: label
        }) ]) ]);
        list.appendChild(item);
      });
    }
    nav.appendChild(el("div", {
      class: "w-dyn-list"
    }, [ list ]));
  }
  function renderRoomsBedsDropdown(block, state, onChange) {
    block.innerHTML = "";
    [ [ "room", "Chambres" ], [ "bed", "Lits" ] ].forEach(function(pair) {
      var key = pair[0], label = pair[1];
      var input = el("input", {
        class: "input text-color-alternate",
        min: "0"
      });
      input.value = String(state[key] || 0);
      var minus = el("div", {
        class: "input-counter-actions border-is-light",
        "fs-inputcounter-element": "decrement"
      }, [ el("div", {
        class: "less-more",
        text: "-"
      }) ]);
      var plus = el("div", {
        class: "input-counter-actions border-is-light",
        "fs-inputcounter-element": "increment"
      }, [ el("div", {
        class: "less-more",
        text: "+"
      }) ]);
      minus.addEventListener("click", function() {
        state[key] = Math.max(0, (state[key] || 0) - 1);input.value = String(state[key]);
        onChange();
      });
      plus.addEventListener("click", function() {
        state[key] = (state[key] || 0) + 1;
        input.value = String(state[key]);
        onChange();
      });
      block.appendChild(el("div", {
        class: "voyageurs-wrapper is-chambres"
      }, [ el("div", {
        class: "w-layout-vflex"
      }, [ el("div", {
        class: "text-size-small text-color-alternate",
        text: label
      }) ]), el("div", {
        class: "input-counter_wrapper is-chambres"
      }, [ minus, input, plus ]) ]));
    });
  }
  var BADGE_STYLE_BASE = "display:inline-flex;align-items:center;justify-content:center;min-width:20px;height:20px;padding:0 5px;border-radius:999px;font-size:10px;font-weight:700;margin-left:6px;line-height:1;vertical-align:middle;transition:background .15s, color .15s";
  var BADGE_STYLE_CLOSED = BADGE_STYLE_BASE + ";background:#363535;color:#F7F3E6";
  var BADGE_STYLE_OPEN = BADGE_STYLE_BASE + ";background:#F7F3E6;color:#363535";
  function isTabOpen(tabBtn) {
    return !!tabBtn && tabBtn.classList.contains("w--open");
  }
  function setTabBadge(tabBtn, count) {
    if (!tabBtn) return;
    var badge = tabBtn.querySelector("[data-filter-badge]");
    if (!count) {
      if (badge) badge.remove();
      return;
    }
    if (!badge) {
      badge = document.createElement("span");
      badge.setAttribute("data-filter-badge", "");
      tabBtn.appendChild(badge);
      badge.addEventListener("mouseenter", function() {
        badge.setAttribute("style", BADGE_STYLE_OPEN);
      });
      badge.addEventListener("mouseleave", function() {
        badge.setAttribute("style", isTabOpen(tabBtn) ? BADGE_STYLE_OPEN : BADGE_STYLE_CLOSED);
      });
    }
    badge.textContent = String(count);
    badge.setAttribute("style", isTabOpen(tabBtn) ? BADGE_STYLE_OPEN : BADGE_STYLE_CLOSED);
  }
  function eventPathIncludes(e, node) {
    if (typeof e.composedPath === "function") return e.composedPath().indexOf(node) !== -1;
    return node.contains(e.target);
  }
  function initWidget(container) {
    var state = readStateFromURL();
    var registry = {};
    var localCards = buildLocalCardIndex(registry);
    var hasLocalCards = localCards.length > 0;
    var cardsListWrapper = hasLocalCards ? findListWrapperAncestor(localCards[0].node) : null;
    var cardIndexPromise = getCardIndex(hasLocalCards, registry);
    var destIndex = [];
    cardIndexPromise.then(function(idx) {
      destIndex = idx;
    });
    var familyOptions = {};
    FILTER_FAMILIES.forEach(function(f) {
      var bySlug = registry[f.key] || {};
      var labels = Object.keys(bySlug).map(function(slug) {
        return bySlug[slug];
      });
      familyOptions[f.key] = sortFamilyOptions(f.key, labels);
    });
    var root = renderWidget(container);
    var refs = root._refs;
    var variant = refs.variant;
    function currentDestIndex() {
      return hasLocalCards ? localCards : destIndex;
    }
    if (state.bien) {
      var preselected = currentDestIndex().filter(function(c) {
        return c.url === state.bien || c.mapId === state.bien;
      })[0];
      refs.destInput.value = preselected ? preselected.name : state.bien;
    } else {
      refs.destInput.value = state.ville || state.region || state.pays || "";
    }
    updateDatesLabel();
    refs.travDisplay.textContent = travelerSummary(state);
    function updateClearButtonsVisibility() {
      refs.destClearBtn.style.display = refs.destInput.value.trim() ? "" : "none";
      refs.datesClearBtn.style.display = state.start_date ? "" : "none";
      var travTotal = humanTravelerCount(state);
      refs.travClearBtn.style.display = travTotal > 0 ? "" : "none";
    }
    updateClearButtonsVisibility();
    function updatePillBadges() {
      FILTER_FAMILIES.forEach(function(f) {
        setTabBadge(refs.pillTabs[f.key], (state[f.key] || []).length);
      });
      setTabBadge(refs.roomsTab, (state.room || 0) + (state.bed || 0));
    }
    function closeAllDropdowns() {
      wClose([ refs.destOuter, refs.destToggle, refs.destNav ]);
      wClose([ refs.travOuter, refs.travToggle, refs.travNav ]);
      if (refs.datesPopover) refs.datesPopover.classList.remove("is-open");
      if (typeof dp !== "undefined" && dp && dp.isOpenMobile()) dp.closeMobile();
      Object.keys(refs.pillOuters || {}).forEach(function(k) {
        wClose([ refs.pillOuters[k], refs.pillTabs[k], refs.pillDropdowns[k] ]);
      });
      wClose([ refs.roomsOuter, refs.roomsTab, refs.roomsNav ]);
      if (typeof closeDestMobile === "function" && destMobPanel && destMobPanel.isOpen()) closeDestMobile();
      if (typeof closeTravMobile === "function" && travMobPanel && travMobPanel.isOpen()) closeTravMobile();
      updatePillBadges();
    }
    function refreshDisplays() {
      updateDatesLabel();
      refs.travDisplay.textContent = travelerSummary(state);
      updateClearButtonsVisibility();
      updatePillBadges();
      syncURLLive(state);
      reapplyFilters();
    }
    function updateDatesLabel() {
      var txt = datesSummary(state);
      var hasValue = !!state.start_date;
      if (hasValue) {
        refs.datesInput.value = txt;
        refs.datesInput.placeholder = "";
        refs.datesInput.style.setProperty("color", variant === "catalogue" ? dpIsMob() ? "#363535" : "#333333" : "#ffffff", "important");
      } else {
        refs.datesInput.value = "";
        refs.datesInput.placeholder = txt;
        if (variant === "catalogue") {
          refs.datesInput.style.setProperty("color", dpIsMob() ? "#363535" : "#333333", "important");
        } else {
          refs.datesInput.style.removeProperty("color");
        }
      }
    }
    var availabilityCache = null;
    function reapplyFilters() {
      if (!hasLocalCards) return;
      var visible = applyAttributeFilters(localCards, state);
      var isEmpty = visible.length === 0;
      setEmptyStateVisible(isEmpty);
      if (cardsListWrapper) cardsListWrapper.style.display = isEmpty ? "none" : "";
      if (!state.start_date || !state.end_date) {
        availabilityCache = null;
        localCards.forEach(function(card) {
          setCardAvailability(card.node, false);
        });
        sortUnavailableLast(localCards);
        return;
      }
      if (availabilityCache && availabilityCache.checkin === state.start_date && availabilityCache.checkout === state.end_date) {
        applyAvailabilityOverlay(visible, availabilityCache.byId);
        sortUnavailableLast(localCards);
        return;
      }
      var requestedCheckin = state.start_date, requestedCheckout = state.end_date;
      var allIds = localCards.map(function(c) {
        return c.id;
      }).filter(Boolean);
      fetchAvailability(allIds, requestedCheckin, requestedCheckout).then(function(res) {
        if (state.start_date !== requestedCheckin || state.end_date !== requestedCheckout) return;
        if (!res || !res.results) {
          availabilityCache = null;
          return;
        }
        var byId = {};
        res.results.forEach(function(r) {
          byId[r.id] = r;
        });
        availabilityCache = {
          checkin: requestedCheckin,
          checkout: requestedCheckout,
          byId: byId
        };
        var currentlyVisible = localCards.filter(function(c) {
          return c.node.style.display !== "none";
        });
        applyAvailabilityOverlay(currentlyVisible, byId);
        sortUnavailableLast(localCards);
      });
    }
    _instances.push({
      state: state,
      reapplyFilters: reapplyFilters,
      refs: refs,
      openDatesDropdown: function() {
        closeAllDropdowns();
        openDatesDropdown();
      }
    });
    reapplyFilters();
    enrichBienLinks(state);
    function scrollToCard(node) {
      if (!node || typeof node.scrollIntoView !== "function") return;
      node.scrollIntoView({
        behavior: "smooth",
        block: "center"
      });
    }
    function dispatchSelectEvent(detail) {
      try {
        document.dispatchEvent(new CustomEvent("thehost:searchbar:select", {
          detail: detail
        }));
      } catch (e) {}
    }
    function onDestSelect(entry, type) {
      wClose([ refs.destOuter, refs.destToggle, refs.destNav ]);
      if (destMobPanel.isOpen()) closeDestMobile();
      state.bien = "";
      state.ville = "";
      state.region = "";
      state.pays = "";
      if (type === "bien") {
        var card = entry.card;
        state.bien = card.url || card.mapId || slugify(card.name);
        refs.destInput.value = card.name;
        state.lat = card.lat || "";
        state.lon = card.lng || "";
        state.zoom = String(ZOOM_BY_BUCKET.biens);
        dispatchSelectEvent({
          type: "bien",
          label: card.name,
          slug: state.bien,
          lat: card.lat,
          lon: card.lng,
          zoom: ZOOM_BY_BUCKET.biens
        });
        reapplyFilters();
        scrollToCard(card.node);
      } else {
        state[type] = entry.label;
        refs.destInput.value = entry.label;
        state.lat = entry.lat != null ? String(entry.lat) : "";
        state.lon = entry.lon != null ? String(entry.lon) : "";
        state.zoom = entry.zoom != null ? String(entry.zoom) : "";
        dispatchSelectEvent({
          type: type,
          label: entry.label,
          lat: entry.lat,
          lon: entry.lon,
          zoom: entry.zoom,
          bbox: entry.bbox
        });
        reapplyFilters();
      }
      refreshDisplays();
    }
    var destGroups = {
      biens: [],
      villes: [],
      regions: [],
      pays: []
    };
    var _destToken = 0;
    function renderDestNow() {
      destGroups.biens = buildBienSuggestions(currentDestIndex(), refs.destInput.value);
      renderDestinationDropdown(refs, destGroups, onDestSelect);
    }
    var debouncedGeoSearch = debounce(function() {
      var q = refs.destInput.value;
      var token = ++_destToken;
      fetchGeoSuggestions(q).then(function(geo) {
        if (token !== _destToken) return;
        destGroups.villes = geo.villes;
        destGroups.regions = geo.regions;
        destGroups.pays = geo.pays;
        renderDestinationDropdown(refs, destGroups, onDestSelect);
      });
    }, CONFIG.destDebounceMs);
    var destInputHome = domHome(refs.destInput);
    var destResultsHome = domHome(refs.destResults);
    var destMobPanel = buildMobPanelShell("Destination");
    function openDestMobile() {
      refs.destInput.classList.add("th-mob-search-input");
      destMobPanel.scroll.appendChild(refs.destInput);
      destMobPanel.scroll.appendChild(refs.destResults);
      destMobPanel.open();
      renderDestNow();
      requestAnimationFrame(function() {
        refs.destInput.focus();
      });
    }
    function closeDestMobile() {
      destMobPanel.close();
      refs.destInput.classList.remove("th-mob-search-input");
      restoreHome(refs.destInput, destInputHome);
      restoreHome(refs.destResults, destResultsHome);
      wClose([ refs.destOuter, refs.destToggle, refs.destNav ]);
    }
    destMobPanel.resetBtn.addEventListener("click", function() {
      refs.destInput.value = "";
      state.bien = "";
      state.ville = "";
      state.region = "";
      state.pays = "";
      state.lat = "";
      state.lon = "";
      state.zoom = "";
      destGroups.biens = [];
      destGroups.villes = [];
      destGroups.regions = [];
      destGroups.pays = [];
      renderDestNow();
      reapplyFilters();
      refreshDisplays();
      refs.destInput.focus();
    });
    destMobPanel.validateBtn.addEventListener("click", function() {
      closeDestMobile();
    });
    destMobPanel.closeBtn.addEventListener("click", function() {
      closeDestMobile();
    });
    refs.destInput.addEventListener("keydown", function(e) {
      if (e.key === " " || e.keyCode === 32) e.stopPropagation();
    }, true);
    refs.destInput.addEventListener("focus", function() {
      if (dpShouldOpenMobile()) {
        if (destMobPanel.isOpen()) return;
        closeAllDropdowns();
        openDestMobile();
        return;
      }
      closeAllDropdowns();
      renderDestNow();
    });
    refs.destToggle.addEventListener("click", function(e) {
      if (!dpShouldOpenMobile()) return;
      if (eventPathIncludes(e, refs.destClearBtn)) return;
      if (eventPathIncludes(e, refs.destInput)) return;
      var geoloc = refs.destToggle.querySelector("[data-geoloc-btn]");
      if (geoloc && eventPathIncludes(e, geoloc)) return;
      if (destMobPanel.isOpen()) return;
      closeAllDropdowns();
      openDestMobile();
    });
    refs.destInput.addEventListener("input", function() {
      state.bien = "";
      renderDestNow();
      updateClearButtonsVisibility();
      if (refs.destInput.value.trim().length >= CONFIG.destMinChars) debouncedGeoSearch(); else {
        destGroups.villes = [];
        destGroups.regions = [];
        destGroups.pays = [];
      }
    });
    refs.destClearBtn.addEventListener("click", function(e) {
      e.stopPropagation();
      refs.destInput.value = "";
      state.bien = "";
      state.ville = "";
      state.region = "";
      state.pays = "";
      state.lat = "";
      state.lon = "";
      state.zoom = "";
      destGroups.biens = [];
      destGroups.villes = [];
      destGroups.regions = [];
      destGroups.pays = [];
      wClose([ refs.destOuter, refs.destToggle, refs.destNav ]);
      reapplyFilters();
      refreshDisplays();
      refs.destInput.focus();
    });
    var dp = createDatePicker(variant === "catalogue" ? "dark" : "light", "#363535", {
      getState: function() {
        return state;
      },
      onPick: function(ts) {
        var iso = fmtDate(new Date(ts));
        if (!state.start_date || state.start_date && state.end_date) {
          state.start_date = iso;
          state.end_date = "";
        } else if (iso <= state.start_date) {
          state.start_date = iso;
          state.end_date = "";
        } else {
          state.end_date = iso;
        }
        refreshDisplays();
        dp.renderDesk();
        if (dp.isOpenMobile()) dp.renderMob();
        if (state.end_date && !dpIsMob()) dp.closeDesk();
      },
      onReset: function() {
        state.start_date = "";
        state.end_date = "";
        reapplyFilters();
        refreshDisplays();
      },
      onClose: function() {
        updatePillBadges();
      }
    });
    refs.datesPopover = dp.popover;
    refs.datesMob = dp.mob;
    function openDatesDropdown() {
      if (dpShouldOpenMobile()) dp.openMobile(); else dp.openDesk(refs.datesOuter);
    }
    refs.datesToggle.addEventListener("click", function(e) {
      if (eventPathIncludes(e, refs.datesClearBtn)) return;
      if (dpShouldOpenMobile()) {
        closeAllDropdowns();
        dp.openMobile();
        return;
      }
      var willOpen = !dp.isOpenDesk();
      closeAllDropdowns();
      if (willOpen) openDatesDropdown();
    });
    refs.datesClearBtn.addEventListener("click", function(e) {
      e.stopPropagation();
      state.start_date = "";
      state.end_date = "";
      dp.closeDesk();
      dp.closeMobile();
      reapplyFilters();
      refreshDisplays();
    });
    var travBlockHome = domHome(refs.travBlock);
    var travMobPanel = buildMobPanelShell("Voyageur");
    function openTravMobile() {
      travMobPanel.scroll.appendChild(refs.travBlock);
      renderTravelerDropdown(refs.travBlock, state, refreshDisplays, variant !== "catalogue");
      travMobPanel.open();
    }
    function closeTravMobile() {
      travMobPanel.close();
      restoreHome(refs.travBlock, travBlockHome);
    }
    travMobPanel.resetBtn.addEventListener("click", function() {
      state.adult = 0;
      state.children = 0;
      state.baby = 0;
      state.pet = 0;
      renderTravelerDropdown(refs.travBlock, state, refreshDisplays, variant !== "catalogue");
      reapplyFilters();
      refreshDisplays();
    });
    travMobPanel.validateBtn.addEventListener("click", function() {
      closeTravMobile();
    });
    travMobPanel.closeBtn.addEventListener("click", function() {
      closeTravMobile();
    });
    refs.travToggle.addEventListener("click", function(e) {
      if (eventPathIncludes(e, refs.travClearBtn)) return;
      if (dpShouldOpenMobile()) {
        var willOpenMob = !travMobPanel.isOpen();
        closeAllDropdowns();
        if (willOpenMob) openTravMobile();
        return;
      }
      var willOpen = !refs.travToggle.classList.contains("w--open");
      closeAllDropdowns();
      if (willOpen) {
        wOpen([ refs.travOuter, refs.travToggle, refs.travNav ]);
        renderTravelerDropdown(refs.travBlock, state, refreshDisplays, variant !== "catalogue");
      }
    });
    refs.travClearBtn.addEventListener("click", function(e) {
      e.stopPropagation();
      state.adult = 0;
      state.children = 0;
      state.baby = 0;
      state.pet = 0;
      wClose([ refs.travOuter, refs.travToggle, refs.travNav ]);
      reapplyFilters();
      refreshDisplays();
    });
    if (variant === "catalogue") {
      FILTER_FAMILIES.forEach(function(f) {
        var tab = refs.pillTabs[f.key];
        var nav = refs.pillDropdowns[f.key];
        var outer = refs.pillOuters[f.key];
        tab.addEventListener("click", function() {
          var willOpen = !tab.classList.contains("w--open");
          closeAllDropdowns();
          if (willOpen) {
            wOpen([ outer, tab, nav ]);
            renderPillDropdown(nav, f, familyOptions[f.key] || [], state, refreshDisplays);
          }
          updatePillBadges();
        });
      });
      refs.roomsTab.addEventListener("click", function() {
        var willOpen = !refs.roomsTab.classList.contains("w--open");
        closeAllDropdowns();
        if (willOpen) {
          wOpen([ refs.roomsOuter, refs.roomsTab, refs.roomsNav ]);
          renderRoomsBedsDropdown(refs.roomsBlock, state, refreshDisplays);
        }
        updatePillBadges();
      });
      root._resetBtn.addEventListener("click", function(e) {
        e.preventDefault();
        window.location.href = window.location.pathname;
      });
      updatePillBadges();
    }
    document.addEventListener("click", function(e) {
      if (!eventPathIncludes(e, container) && !eventPathIncludes(e, dp.popover) && !eventPathIncludes(e, dp.mob) && !eventPathIncludes(e, destMobPanel.panel) && !eventPathIncludes(e, travMobPanel.panel)) closeAllDropdowns();
    });
    refs.submitBtn.addEventListener("click", function(e) {
      e.preventDefault();
      var params = stateToParams(state);
      var targetPath = variant === "hero" ? CONFIG.catalogPagePath : window.location.pathname;
      var qsStr = params.toString();
      window.location.href = targetPath + (qsStr ? "?" + qsStr : "");
    });
  }
  var STYLE = "  .w-input[disabled]:not(.w-input-disabled),.w-select[disabled]:not(.w-input-disabled),.w-input[readonly],.w-select[readonly],fieldset[disabled]:not(.w-input-disabled) .w-input,fieldset[disabled]:not(.w-input-disabled) .w-select{background-color:#eee;}  .th-sb-dest-card.th-sb-dest-card { margin-top: 1.5rem !important; margin-left: 0 !important; border-radius: 8px !important; box-shadow: none !important; right: auto !important; }  .th-sb-dest-group-title { font-size: 11px; letter-spacing: .05em; opacity: .6; margin: 10px 0 4px; }  .th-sb-dest-item { padding: 6px 4px; cursor: pointer; font-size: 14px; }  .th-sb-dest-item:hover { opacity: .7; }  .th-mob-panel .th-sb-dest-group-title, .th-mob-panel .th-sb-dest-item { color: #363535 !important; }  .th-sb-hidden-by-filter { display: none !important; }  .dp-popover { position: absolute; z-index: 9000; border-radius: 8px; padding: 15px 22px; width: max-content; display: none; box-sizing: border-box; transform: translateX(-50%); }  .dp-popover.is-open { display: block; }  .dp-months { display: flex; gap: 40px; }  .dp-month { width: 336px; }  .dp-mhdr { display: flex; align-items: center; height: 30px; margin-bottom: 12px; }  .dp-mnav { width: 30px; display: flex; }  .dp-mnav.prev { justify-content: flex-start; }  .dp-mnav.next { justify-content: flex-end; }  .dp-mnav-btn { background: transparent; border: none; cursor: pointer; font-size: 24px; line-height: 1; padding: 0; }  .dp-mtitle { flex: 1; text-align: center; }  .dp-dow-row { display: grid; grid-template-columns: repeat(7, 1fr); margin-bottom: 6px; }  .dp-dow { text-align: center; font-family: Inter, sans-serif; font-size: 12px; font-weight: 500; }  .dp-cells { display: grid; grid-template-columns: repeat(7, 1fr); }  .dp-band { height: 44px; width: 100%; display: flex; align-items: center; justify-content: center; }  .dp-day { width: 42px; height: 42px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-family: Inter, sans-serif; font-size: 15px; font-weight: 500; border: none; background: transparent; cursor: pointer; transition: background .15s; }  .dp-day:disabled { cursor: default; }  .dp-mob { position: fixed; top: 0; left: 0; right: 0; z-index: 9999; height: 100vh; height: -webkit-fill-available; height: 100svh; height: 100dvh; display: none; flex-direction: column; background: #f7f3e6; }  .dp-mob.is-open { display: flex; }  .dp-mob-hdr { flex: none; }  .dp-mob-title { font-family: Inter, sans-serif; font-size: 24px; font-weight: 600; font-style: normal; text-transform: uppercase; color: #363535; text-align: center; }  .dp-mob-dlabel { font-family: Inter, sans-serif; font-size: 14px; color: #363535; text-align: center; margin-top: 4px; }  .dp-mob-scroll { flex: 1; min-height: 0; overflow-y: auto; padding: 8px 20px 12px; }  .dp-mob-month { margin-bottom: 22px; }  .dp-mob-mtitle { font-family: Inter, sans-serif; font-size: 12px; font-weight: 300; font-style: normal; text-transform: uppercase; letter-spacing: 1.5px; color: #363535; text-align: center; width: 100%; margin: 6px 2px 12px; }  .dp-mob-foot { flex: none; position: sticky; bottom: 0; }  .dp-mob-actions { display: flex; align-items: center; background-color: rgb(251, 250, 246) !important; justify-content: space-between; padding: 14px 30px calc(14px + env(safe-area-inset-bottom, 0px)); }  .dp-mob-reset { background: transparent; border: none; font-family: Inter, sans-serif; font-size: 13px; font-weight: 400; color: #363535; text-decoration: none; cursor: pointer; padding: 0; }  .dp-mob-search { border: none; border-radius: 999px; padding: 0 20px; height: 32px; font-family: Inter, sans-serif; font-size: 13px; font-weight: 400; cursor: pointer; }  .dp-mob-load-more { display: block; width: calc(100% - 48px); margin: 16px 24px 24px; padding: 14px; background: transparent; border: 1px solid rgba(54,53,53,0.25); border-radius: 999px; font-family: Inter, sans-serif; font-size: .94rem !important; font-weight: 300 !important; cursor: pointer; color: #363535; }  .th-mob-panel { position: fixed; top: 0; left: 0; right: 0; z-index: 9999; height: 100vh; height: -webkit-fill-available; height: 100svh; height: 100dvh; display: none; flex-direction: column; background: #f7f3e6; }  .th-mob-panel.is-open { display: flex; }  .th-mob-close { position: absolute; top: 1.5rem; left: 1.5rem; background: transparent; border: none; padding: 8px; cursor: pointer; z-index: 1; line-height: 0; }  .th-mob-hdr { flex: none; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 20px 20px 20px; position: relative; }  .th-mob-title { font-family: Inter, sans-serif; font-size: 24px; font-weight: 600; font-style: normal; text-transform: uppercase; color: #363535; text-align: center; }  .th-mob-scroll { flex: 1; min-height: 0; overflow-y: auto; padding: 8px 1.5rem 12px; }  .th-mob-foot { flex: none; position: sticky; bottom: 0; }  .th-mob-actions { display: flex; align-items: center; background-color: rgb(251, 250, 246) !important; justify-content: space-between; padding: 14px 30px calc(14px + env(safe-area-inset-bottom, 0px)); }  .th-mob-reset { background: transparent; border: none; font-family: Inter, sans-serif; font-size: 13px; font-weight: 400; color: #363535; text-decoration: none; cursor: pointer; padding: 0; }  .th-mob-validate { border: none; border-radius: 999px; padding: 0 20px; height: 32px; font-family: Inter, sans-serif; font-size: 13px; font-weight: 400; cursor: pointer; background: #363535; color: #f7f5ee; }  .th-mob-search-input.th-mob-search-input { display: flex !important; align-items: center !important; flex: none !important; width: calc(100% - 16px) !important; height: 46px !important; box-sizing: border-box; border: 1px solid #363535 !important; border-radius: 23px !important; padding: 12px 16px !important; font-family: Inter, sans-serif; font-size: 15px; color: #363535 !important; background: #F7F3E6 !important; margin: 16px 8px 8px !important; }  .th-mob-search-input.th-mob-search-input::placeholder { color: rgba(54,53,53,.6) !important; opacity: 1 !important; }  .th-mob-panel--voyageur .voyageurs-wrapper { padding-left: 0 !important; padding-right: 0 !important; margin-left: 0 !important; margin-right: 0 !important; }  .th-empty-state-visible.th-empty-state-visible { display: flex !important; }  ";
  function injectStyles() {
    if (document.getElementById("th-sb-styles")) return;
    var styleEl = document.createElement("style");
    styleEl.id = "th-sb-styles";
    styleEl.textContent = STYLE;
    document.head.appendChild(styleEl);
  }
  function normalizeBoundsInput(b) {
    if (!b) return null;
    if (typeof b.getNorth === "function") {
      return {
        north: b.getNorth(),
        south: b.getSouth(),
        east: b.getEast(),
        west: b.getWest()
      };
    }
    if (Array.isArray(b) && b.length === 2 && Array.isArray(b[0])) {
      return {
        west: b[0][0],
        south: b[0][1],
        east: b[1][0],
        north: b[1][1]
      };
    }
    if (typeof b.north === "number" && typeof b.south === "number") return b;
    return null;
  }
  window.TheHostSearchbar = window.TheHostSearchbar || {};
  window.TheHostSearchbar.setMapBounds = function(bounds) {
    var b = normalizeBoundsInput(bounds);
    _instances.forEach(function(inst) {
      inst.state._mapBounds = b;
      inst.reapplyFilters();
    });
  };
  window.TheHostSearchbar.clearMapBounds = function() {
    _instances.forEach(function(inst) {
      inst.state._mapBounds = null;
      inst.reapplyFilters();
    });
  };
  function handleOpenDatePickerClick(e) {
    var btn = e.target.closest("[open-date-picker]");
    if (!btn) return;
    e.preventDefault();
    var inst = _instances[0];
    var target = inst && inst.refs && inst.refs.datesOuter;
    if (!inst || !target) return;
    var remPx = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    var top = target.getBoundingClientRect().top + window.scrollY - 5 * remPx;
    window.scrollTo({
      top: top,
      behavior: "smooth"
    });
    setTimeout(function() {
      inst.openDatesDropdown();
    }, 350);
  }
  function boot() {
    loadAllPaginatedCards().then(startWidgets, startWidgets);
  }
  function startWidgets() {
    injectStyles();
    var nodes = document.querySelectorAll("[searchbar], #searchbar, .searchbar");
    var seen = [];
    nodes.forEach(function(container) {
      if (seen.indexOf(container) !== -1) return;
      seen.push(container);
      try {
        initWidget(container);
      } catch (e) {
        if (window.console && console.error) console.error("[thehost-searchbar]", e);
      }
    });
    document.addEventListener("click", handleOpenDatePickerClick);
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();