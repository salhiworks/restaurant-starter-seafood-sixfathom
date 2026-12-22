# Making Sixfathom yours

Most of the site is changed in the restaurant's dashboard, without touching
code. A few things are set once in the files, before the first deploy.

## In the dashboard (no code)

- **Menu, prices, sizes and choices (butter or mayo, sauces, sides), what is
  sold out, opening and ordering hours, closures, delivery areas, payment
  methods, tax, pausing orders.** The website shows them as the dashboard sets
  them. The categories appear on the page, and on the line, in the
  dashboard's order.
- **Allergens** are set per item. An item should list everything its choices can
  bring too (a milk, a dip, an extra, a bread), as "may contain" when it depends
  on the choice. The demo's menu is fictional: enter what your own recipes hold.
- **Raw dishes:** end the description of anything served raw or undercooked
  with `*` ("Served raw.*"). Its window, and the part of the menu it is in,
  then show the advisory. The advisory's words are on the Website page; check
  what your state or city requires.
- **Menu pictures:** add a photograph of your own to each item in the Menu
  section. The first pictured dish of a category that is not sold out is shown
  largest. An item without a picture is a line of the menu, which looks
  intended: no empty frames.
- **The Website page** (fields declared in `src/content/schema.ts`):
  - *Name and colour:* the restaurant's name, the place, and the action
    colour (checked against dark text).
  - *Top of the home page:* the two halves of the headline (one stands in the
    air, one under the water), one sentence, and the opening picture twice,
    wide and tall. See "The waterline" below before you change the pictures.
  - *Depths:* one entry per menu category, with the category's exact name, a
    number of fathoms and a few words. A category without an entry, or without
    a number, takes its place without a depth: that is how the sides, pies and
    drinks lie on the bottom. The page turns dark at the first category that
    is six fathoms deep or more, or has no depth. Also here: the words where it
    turns, the picture at the bottom and the raw-seafood advisory.
  - *Note at the top:* one line for news; switch it off when there is nothing
    to say.
  - *"How deep is dinner?":* heading, introduction, the species on the chart
    with the range each is usually found in, the lead's picture and the second
    text. The chart draws itself to scale from the numbers.
  - *Visit:* heading, text, getting here, and the room.
  - *Footer:* links (email, social) and the small print (allergens).

  Save a draft, look at it in the preview beside the fields, then publish.
  Earlier versions stay in History.

## In the files, once, before the first deploy

- **`index.html`:** the title, the description, the link-preview (Open Graph)
  tags and the `Restaurant` structured data. Search engines and link previews
  read this file as it is, before any published words arrive, so write your
  own name, street, city, phone and email here (the words should match what
  you publish on the Website page).
- **The waterline:** the headline is placed from where the water's surface
  lies in the two opening pictures: `waterline` in `src/content/site.ts`, in
  percent of each picture's height (60.4 for the wide one, 59.2 for the tall
  one). If your own pictures have the surface elsewhere, set those two numbers.
  The colours that continue the wide picture to the left, behind the line, are
  in "The surface" in `src/styles.css`.
- **Where the water turns dark:** `turnsAt` in `src/content/site.ts` (six
  fathoms, the name). The water's colours are the two lists at the top of
  `src/lib/water.ts`.
- **The contour lines** around the largest dishes are four drawings made by
  `node scripts/contours.mjs` into `src/site/contours/`. They are invented
  sea-floor, not a chart of a real place.
- **The link preview:** `public/photos/share.jpg` (1200 × 630) is a file,
  not a field.
- **The AI illustrations:** every food and room picture in this starter is an
  AI illustration made for the demo. Replace them with photographs of your own
  food and room before you open (`PHOTOS.md` lists each one, where it appears
  and its terms). Until the last one is replaced, the footer of your live site
  carries one small line saying the food pictures were made with AI.
- **The favicon:** `public/favicon.svg` is a lead on its line at the surface.

## The look

- **Colours and type:** the water is computed (`src/lib/water.ts`); the text
  colours for light and for dark water are the two rules under "Tokens" in
  `src/styles.css`. The action colour comes from the dashboard. Names, depths
  and dishes are Newsreader italic, as water names on a chart are; everything
  read at length, and the prices, is Karla. Both are self-hosted from
  Fontsource.
- **Pictures without edges:** every dish picture melts into the water through
  a mask (`.melt-oval`, `.melt-sides`). That works because each was made on
  the colour of the water it lies in: pale green above six fathoms, blue-black
  below. Photograph yours the same way (`PHOTOS.md`), or its background will
  show as a pale or dark cloud.
- **Keep it usable:** text contrast of at least 4.5:1 (orange is never text),
  touch targets of at least 44 × 44 px, a visible focus ring, no sideways
  scrolling from 320 px up, and no motion when the visitor asks for reduced
  motion.
- **The dashboard's colour** is the `accent` and `accentText` props in
  `src/site/Admin.tsx`. The dashboard itself stays as the engine makes it.

## The demo restaurant

`src/demo/fixture.json` is the demo's menu, settings, hours and delivery
areas: a snapshot of what the engine returns, made by
`npm run snapshot-fixture` from a local engine database. Keep it fictional:
no real people, phone numbers or addresses (555-0100 to 555-0199 numbers and
`.example` domains are reserved for fiction; `npm test` checks this).

## Do not change

- The demo and preview notices in the footer and above "Place order", the
  "Demo order" labels and the "Demo dashboard" line (translate them if you
  need to; do not remove them).
- The mode logic in `src/lib/engine.ts`.
- The hidden spam-trap field in checkout.
- The tracking link format (`/track#t=…`).
- A field id in `src/content/schema.ts` that has been published: add new
  fields instead (and raise the schema's `version`).
