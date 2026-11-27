// main.js — entry point. Wires the toolbar, the grid and the
// compare strip together and keeps the URL hash in sync with state.

(function () {
  "use strict";

  var R = window.DealHoundRender;
  var F = window.DealHoundFilters;
  var deals = window.DEALS || [];

  var state = F.parseHash();

  var gridEl = document.getElementById("grid");
  var filtersEl = document.getElementById("filters");
  var resultEl = document.getElementById("result-line");
  var searchEl = document.getElementById("search");
  var sortEl = document.getElementById("sort");
  var clearBtn = document.getElementById("clear-search");
  var compareMount = document.getElementById("compare-mount");

  // Header stats: total deals, stores, categories, best discount.
  function renderStats() {
    var stores = {};
    var cats = {};
    var best = 0;
    deals.forEach(function (d) {
      stores[d.store] = true;
      cats[d.category] = true;
      best = Math.max(best, R.pct(d));
    });
    document.getElementById("stat-deals").textContent = deals.length + " deals";
    document.getElementById("stat-stores").textContent =
      Object.keys(stores).length + " stores";
    document.getElementById("stat-cats").textContent =
      Object.keys(cats).length + " categories";
    document.getElementById("stat-best").textContent =
      "up to " + best + "% off";
    var newLows = deals.filter(function (d) { return d.verdict === "new-low"; }).length;
    document.getElementById("stat-newlows").textContent =
      newLows + " record lows";
  }

  // Sort select options.
  F.SORTS.forEach(function (s) {
    var opt = document.createElement("option");
    opt.value = s.key;
    opt.textContent = s.label;
    sortEl.appendChild(opt);
  });
  sortEl.value = state.sort;

  function renderAll() {
    F.writeHash(state);
    searchEl.value = state.search;
    sortEl.value = state.sort;

    filtersEl.innerHTML = "";
    filtersEl.appendChild(F.buildFilterRows(deals, state, function (patch) {
      Object.keys(patch).forEach(function (k) { state[k] = patch[k]; });
      renderAll();
    }));

    var filtered = F.applyFilters(deals, state);
    R.renderGrid(filtered, gridEl);

    var shown = filtered.length;
    resultEl.innerHTML = "";
    var b = document.createElement("b");
    b.textContent = shown + " of " + deals.length + " deals";
    resultEl.appendChild(b);
    resultEl.appendChild(document.createTextNode(
      state.search ? " matching \u201C" + state.search + "\u201D" : " shown"));
    if (state.cat !== "All") resultEl.appendChild(document.createTextNode(" · " + state.cat));
    if (state.store !== "All") resultEl.appendChild(document.createTextNode(" · " + state.store));
    if (state.min !== "0") resultEl.appendChild(document.createTextNode(" · " + state.min + "% off or more"));

    // Compare strip only on the unfiltered view, so it never repeats
    // the filtered grid.
    compareMount.innerHTML = "";
    var unfiltered = state.search === "" && state.cat === "All" &&
      state.store === "All" && state.min === "0";
    if (unfiltered) {
      var strip = R.compareStrip(deals);
      if (strip) compareMount.appendChild(strip);
    }
  }

  // Search input: update state as you type (debounced lightly).
  var searchTimer = null;
  searchEl.addEventListener("input", function () {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(function () {
      state.search = searchEl.value;
      renderAll();
    }, 120);
  });

  clearBtn.addEventListener("click", function () {
    state.search = "";
    searchEl.value = "";
    searchEl.focus();
    renderAll();
  });

  sortEl.addEventListener("change", function () {
    state.sort = sortEl.value;
    renderAll();
  });

  // Back/forward and pasted hash URLs re-render from the hash.
  window.addEventListener("hashchange", function () {
    state = F.parseHash();
    renderAll();
  });

  // Empty-state reset button.
  window.addEventListener("dealhound:reset", function () {
    state = F.defaultState();
    renderAll();
  });

  renderStats();
  renderAll();
})();
