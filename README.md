# Sixfathom — Going down

**Live demo:** https://restaurant-demo-seafood-sixfathom.vercel.app (simulated orders; the dashboard is included, and changes stay in your browser).

An ordering website for a seafood restaurant, built on the Profit Studio
Restaurant & Ordering Engine. The page is one body of water. It opens exactly
at the surface, oysters on ice in the air and the ice going down into the sea,
and the menu goes down from there in the order its food usually lives: raw bar,
chowder, rolls, fryer, deep water, and the sides, pies and drinks on the
bottom. A sounding line down the left edge is the navigation: its lead sits
where you are on the page and says the depth, and every mark on it is a link.
Below six fathoms the water, and the text with it, turns from light to dark.
Menu, sizes and choices, pickup and delivery, scheduled orders, checkout, live
order tracking (the order is hauled up the same line) and the restaurant's
dashboard are included.

Sixfathom is a fictional business; its pictures are AI illustrations
(`PHOTOS.md`).

```sh
npm install
npm run dev            # preview on http://127.0.0.1:5830 (simulated orders, no dashboard)
npm run build:demo     # the public demo in dist/ (demo dashboard, simulated orders)
npm run serve:demo     # serve that build locally
npm run build          # production (needs the restaurant's two public Supabase values)
npm test               # content, business data, fictional data and the three builds
```

Read `AGENTS.md` before changing anything, `CUSTOMIZE.md` for what to change
and where, and `RESTAURANT_ENGINE.md` for how the three modes work.

Code: MIT. Pictures: their own terms, in `PHOTOS.md`.
