// render.js — turns the deal list into cards in the DOM.
// Discount % is always computed here from sale/usual, so the number
// on screen can never disagree with the two prices.

(function () {
  "use strict";

  var VERDICT_LABEL = {
    "new-low": "New low",
    "strong": "Strong price",
    "routine": "Routine sale"
  };

  function money(n) {
    return "$" + n.toFixed(2).replace(/\.00$/, "");
  }

  function pct(deal) {
    return Math.round((1 - deal.sale / deal.usual) * 100);
  }

  function saved(deal) {
    return deal.usual - deal.sale;
  }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function dealCard(deal) {
    var card = el("article", "card");
    card.dataset.id = deal.id;

    var top = el("div", "card-top");
    top.appendChild(el("span", "store-tag", deal.store));
    top.appendChild(el("span", "badge " + deal.verdict, VERDICT_LABEL[deal.verdict]));
    card.appendChild(top);

    card.appendChild(el("h3", null, deal.product));
    card.appendChild(el("p", "category", deal.category));

    var prices = el("div", "price-row");
    prices.appendChild(el("span", "sale", money(deal.sale)));
    prices.appendChild(el("span", "usual", money(deal.usual)));
    prices.appendChild(el("span", "off", pct(deal) + "% off"));
    card.appendChild(prices);

    card.appendChild(el("p", "save-line", "You save " + money(saved(deal))));

    var verdict = el("p", "verdict");
    var vb = el("b", null, "Is it really a deal? ");
    verdict.appendChild(vb);
    verdict.appendChild(document.createTextNode(deal.verdictNote));
    card.appendChild(verdict);

    if (deal.alsoAt && deal.alsoAt.length) {
      var also = el("p", "also-at");
      also.appendChild(el("b", null, "Also at: "));
      also.appendChild(document.createTextNode(
        deal.alsoAt.map(function (a) {
          return a.store + " " + money(a.price) + " (" + a.note + ")";
        }).join("; ")
      ));
      card.appendChild(also);
    }

    card.appendChild(el("p", "meta",
      "Checked " + deal.checked + " · Source: " + deal.source));

    var btn = el("a", "shop-btn");
    btn.href = deal.link;
    btn.target = "_blank";
    btn.rel = "noopener";
    btn.textContent = "See it at " + deal.store + " ";
    var arrow = el("span", null, "↗");
    btn.appendChild(arrow);
    card.appendChild(btn);

    return card;
  }

  // The cross-store strip: one line per product we found at 2+ stores.
  function compareStrip(deals) {
    var multi = deals.filter(function (d) { return d.alsoAt && d.alsoAt.length; });
    if (!multi.length) return null;

    var wrap = el("section", "compare-strip");
    var box = el("div", "compare-card");
    box.appendChild(el("h2", null, "Same product, different store — compare before you buy"));
    box.appendChild(el("p", null,
      "A few of these deals also appear elsewhere. The cheapest price we verified is shown first."));
    var grid = el("div", "compare-grid");

    multi.forEach(function (d) {
      var item = el("div", "compare-item");
      item.appendChild(el("span", "c-product", d.product));

      // All prices for this product: this deal plus its alsoAt entries.
      var entries = [{ store: d.store, price: d.sale }]
        .concat(d.alsoAt.map(function (a) { return { store: a.store, price: a.price }; }));
      var cheapestIdx = 0;
      entries.forEach(function (e, i) {
        if (e.price < entries[cheapestIdx].price) cheapestIdx = i;
      });
      var cheapest = entries[cheapestIdx];

      item.appendChild(el("div", "c-best",
        "Best: " + cheapest.store + " " + money(cheapest.price)));
      var others = entries
        .filter(function (e, i) { return i !== cheapestIdx; })
        .map(function (e) { return e.store + " " + money(e.price); });
      if (others.length) item.appendChild(el("div", "c-alt", "Also: " + others.join(" · ")));
      grid.appendChild(item);
    });

    box.appendChild(grid);
    wrap.appendChild(box);
    return wrap;
  }

  function renderGrid(deals, mount) {
    mount.innerHTML = "";
    if (!deals.length) {
      var empty = el("div", "empty");
      empty.appendChild(el("p", null, "No deals match those filters."));
      var reset = el("button", null, "Clear search & filters");
      reset.type = "button";
      reset.addEventListener("click", function () {
        window.dispatchEvent(new CustomEvent("dealhound:reset"));
      });
      empty.appendChild(reset);
      mount.appendChild(empty);
      return;
    }
    deals.forEach(function (d) { mount.appendChild(dealCard(d)); });
  }

  window.DealHoundRender = {
    money: money,
    pct: pct,
    saved: saved,
    dealCard: dealCard,
    compareStrip: compareStrip,
    renderGrid: renderGrid,
    VERDICT_LABEL: VERDICT_LABEL
  };
})();
