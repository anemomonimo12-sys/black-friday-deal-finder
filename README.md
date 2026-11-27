# DealHound — Black Friday deal finder

A static deal finder for Black Friday 2026: 24 real deals from Walmart,
Amazon, Best Buy and Ring, every price checked on 27 Nov 2026 at the
store's own product page or a deals source that names the store. Each deal
shows sale price, usual price, computed discount %, check time, source, and
an honest verdict (new low / strong price / routine sale) with the evidence.

Search, category / store / discount filters, sorting, and a cross-store
compare strip all work in the browser with zero network requests — the
whole site is static files under `app/`.

## Run locally

```sh
node serve.ts        # serves app/ at http://localhost:8080
```

## Build the bundle output

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `app/` and `screenshots/` into `out/` and writes
`out/dossier.json`.

## Layout

- `app/index.html` — page shell
- `app/style.css` — all styling
- `app/data.js` — the 24 deals
- `app/render.js` — cards + compare strip (computes discount % from prices)
- `app/filters.js` — search, filters, sorting, URL-hash state
- `app/main.js` — wiring
- `main.ts` — bundle entrypoint (Node 22, stdlib only)
- `vendor/makefun-frontend.ts` — kit helper, unchanged
- `screenshots/` — real renders of this site
