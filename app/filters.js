// filters.js — search, category/store/discount filters, sorting,
// and URL-hash state (#/search=...&cat=...&store=...&min=...&sort=...).
// The hash is the single source of truth: changing a control updates
// the hash, and a hash change re-renders. That also makes every
// filtered view shareable and screenshot-able by URL.

(function () {
  "use strict";

  var CATEGORIES = ["TVs", "Headphones & audio", "Vacuums & cleaning",
    "Laptops", "Wearables", "Smart home", "Kitchen & fun"];
  var STORES = ["Walmart", "Amazon", "Best Buy", "Ring"];
  var DISCOUNTS = [
    { key: "0", label: "Any discount" },
    { key: "25", label: "25% off +" },
    { key: "40", label: "40% off +" },
    { key: "50", label: "50% off +" }
  ];
  var SORTS = [
    { key: "discount", label: "Biggest discount" },
    { key: "price", label: "Lowest price" },
    { key: "verdict", label: "Best verdict first" },
    { key: "savings", label: "Biggest saving ($)" }
  ];
  var VERDICT_RANK = { "new-low": 0, "strong": 1, "routine": 2 };

  function defaultState() {
    return { search: "", cat: "All", store: "All", min: "0", sort: "discount" };
  }

  function parseHash() {
    var state = defaultState();
    var raw = window.location.hash || "";
    if (raw.charAt(0) === "#") raw = raw.slice(1);
    if (raw.charAt(0) === "/") raw = raw.slice(1);
    if (!raw) return state;
    raw.split("&").forEach(function (pair) {
      var kv = pair.split("=");
      if (kv.length !== 2) return;
      var k = decodeURIComponent(kv[0]);
      var v = decodeURIComponent(kv[1]);
      if (k === "search") state.search = v;
      if (k === "cat" && (v === "All" || CATEGORIES.indexOf(v) !== -1)) state.cat = v;
      if (k === "store" && (v === "All" || STORES.indexOf(v) !== -1)) state.store = v;
      if (k === "min" && DISCOUNTS.some(function (d) { return d.key === v; })) state.min = v;
      if (k === "sort" && SORTS.some(function (s) { return s.key === v; })) state.sort = v;
    });
    return state;
  }

  function writeHash(state) {
    var parts = [];
    if (state.search) parts.push("search=" + encodeURIComponent(state.search));
    if (state.cat !== "All") parts.push("cat=" + encodeURIComponent(state.cat));
    if (state.store !== "All") parts.push("store=" + encodeURIComponent(state.store));
    if (state.min !== "0") parts.push("min=" + state.min);
    if (state.sort !== "discount") parts.push("sort=" + state.sort);
    var next = parts.length ? "#/" + parts.join("&") : "#/";
    if (window.location.hash !== next) {
      window.history.replaceState(null, "", next);
    }
  }

  function applyFilters(deals, state) {
    var q = state.search.trim().toLowerCase();
    var minPct = parseInt(state.min, 10) || 0;
    var out = deals.filter(function (d) {
      if (state.cat !== "All" && d.category !== state.cat) return false;
      if (state.store !== "All" && d.store !== state.store) return false;
      if (window.DealHoundRender.pct(d) < minPct) return false;
      if (q) {
        var hay = (d.product + " " + d.store + " " + d.category).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
    var R = window.DealHoundRender;
    out.sort(function (a, b) {
      if (state.sort === "price") return a.sale - b.sale;
      if (state.sort === "savings") return R.saved(b) - R.saved(a);
      if (state.sort === "verdict") {
        var vr = VERDICT_RANK[a.verdict] - VERDICT_RANK[b.verdict];
        if (vr) return vr;
        return R.pct(b) - R.pct(a);
      }
      return R.pct(b) - R.pct(a); // discount (default)
    });
    return out;
  }

  function chip(label, active, count, onClick) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "chip" + (active ? " active" : "");
    b.textContent = label;
    if (count !== undefined && count !== null) {
      var c = document.createElement("span");
      c.className = "count";
      c.textContent = "(" + count + ")";
      b.appendChild(c);
    }
    b.addEventListener("click", onClick);
    return b;
  }

  // Builds the filter rows once; the caller re-renders them on state change.
  function buildFilterRows(deals, state, onChange) {
    var frag = document.createDocumentFragment();

    var catRow = document.createElement("div");
    catRow.className = "filter-row";
    var catLabel = document.createElement("span");
    catLabel.className = "filter-label";
    catLabel.textContent = "Category";
    catRow.appendChild(catLabel);
    catRow.appendChild(chip("All", state.cat === "All", deals.length, function () {
      onChange({ cat: "All" });
    }));
    CATEGORIES.forEach(function (cat) {
      var n = deals.filter(function (d) { return d.category === cat; }).length;
      if (!n) return;
      catRow.appendChild(chip(cat, state.cat === cat, n, function () {
        onChange({ cat: cat });
      }));
    });
    frag.appendChild(catRow);

    var storeRow = document.createElement("div");
    storeRow.className = "filter-row";
    var storeLabel = document.createElement("span");
    storeLabel.className = "filter-label";
    storeLabel.textContent = "Store";
    storeRow.appendChild(storeLabel);
    storeRow.appendChild(chip("All", state.store === "All", deals.length, function () {
      onChange({ store: "All" });
    }));
    STORES.forEach(function (store) {
      var n = deals.filter(function (d) { return d.store === store; }).length;
      if (!n) return;
      storeRow.appendChild(chip(store, state.store === store, n, function () {
        onChange({ store: store });
      }));
    });
    frag.appendChild(storeRow);

    var discRow = document.createElement("div");
    discRow.className = "filter-row";
    var discLabel = document.createElement("span");
    discLabel.className = "filter-label";
    discLabel.textContent = "Discount";
    discRow.appendChild(discLabel);
    DISCOUNTS.forEach(function (d) {
      discRow.appendChild(chip(d.label, state.min === d.key, null, function () {
        onChange({ min: d.key });
      }));
    });
    frag.appendChild(discRow);

    return frag;
  }

  window.DealHoundFilters = {
    CATEGORIES: CATEGORIES,
    STORES: STORES,
    DISCOUNTS: DISCOUNTS,
    SORTS: SORTS,
    defaultState: defaultState,
    parseHash: parseHash,
    writeHash: writeHash,
    applyFilters: applyFilters,
    buildFilterRows: buildFilterRows
  };
})();
