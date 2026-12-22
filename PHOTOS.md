# Pictures in this starter

Every picture of food, ingredients and the room in this starter is an **AI
illustration**. They were generated for the fictional Sixfathom on
the Profit Studio owner's Higgsfield account (GPT Image 2.6) in December 2026.
None of them is a photograph of a real restaurant's food. While the site runs
as a demo or a preview, its footer says so. A live site says so in one quiet
footer line ("Illustrative food pictures made with AI.") for as long as it
still shows one of them; the line goes away by itself once you have replaced
them all.

**Replace them with photographs of your own food and room before you open.**
A menu picture tells a customer what they will get, so it has to be yours.

- **Menu pictures:** add your own to each item in the dashboard's Menu
  section. (In the demo, the menu pictures are files in `public/photos/`,
  attached to the items by `src/demo/photos.json`.)
- **The surface (wide and tall), the picture at the bottom, the lead and the
  room:** replace them in the dashboard's Website Editor. The two opening
  pictures are half above and half under water, with the surface about three
  fifths of the way down (`CUSTOMIZE.md`, "The waterline").
- **The link preview:** replace `public/photos/share.jpg`.

| Picture | What it shows | Where it appears |
|---|---|---|
| `surface.jpg`, `surface-tall.jpg` | Oysters on ice at the water's surface, the ice going down into clear green water; wide and tall | Home page, top (Website Editor: "The surface") |
| `share.jpg` | The wide one, cropped | Link previews (`index.html`) |
| `oysters.jpg`, `littlenecks.jpg`, `shrimp-cocktail.jpg`, `tide-line.jpg` | The raw bar on ice, on pale green | The menu: Raw bar |
| `chowder.jpg`, `lobster-stew.jpg`, `steamers.jpg` | Three bowls, on pale green | The menu: Chowder |
| `lobster-roll.jpg`, `crab-roll.jpg`, `shrimp-roll.jpg`, `haddock-sandwich.jpg` | The rolls, on slate blue | The menu: Rolls |
| `haddock-chips.jpg`, `belly-clams.jpg`, `scallops.jpg`, `platter.jpg` | The fried baskets, on dark blue | The menu: Fryer |
| `lobster.jpg`, `halibut.jpg`, `swordfish.jpg` | A whole lobster and two grilled steaks, on blue-black | The menu: Deep water |
| `sides.jpg` | Corn, potatoes and cornbread, on near-black | Home page, Sides (Website Editor: "Picture at the bottom") |
| `pie.jpg`, `lemonade.jpg` | A slice of blueberry pie and a tall glass, on near-black | The menu: Pie, Drinks |
| `lead.jpg` | A sounding lead on its line, under water | "How deep is dinner?" (Website Editor: "The lead") |
| `room.jpg` | The counter and the raw bar at dusk, with the harbour outside | Home page and the visit page (Website Editor: "The room") |

The full record for each picture is in `photos.provenance.json`: model,
prompt, job id, date and the original's checksum.

**How to photograph yours:** the page has no frames, so the background of a
picture is part of the page. Put each dish on a plain wet surface close to the
colour of its water (pale sea green for the raw bar and the chowders, slate
blue for the rolls, blue-black from the fryer down), light it from one side,
leave about a tenth of the picture empty on every side, and keep the corners
free: the mask fades them out.

## Licence

The starter's code is MIT. The pictures are not covered by that licence;
they come with their own terms:

- **You may** use, copy, crop, resize and publish them as part of a website
  built from this starter, for yourself or for a client.
- **Say they are AI-generated** wherever a live site still shows one (the
  footer line above does it; keep it). Never present them as photographs of
  real food or as made by a person. Where you are, the law may ask for more
  (for example the EU AI Act's labelling rules): that part is yours.
- **You may not** sell or hand them out on their own (as stock, a picture
  pack or part of another template). You may not use them, or anything made
  from them, to train, fine-tune or distil any AI or machine-learning model.
- **Keep the marking.** Every file carries XMP metadata. It says the file is
  AI-generated (IPTC digital source type `trainedAlgorithmicMedia`) and may
  not be used for AI training (PLUS data mining
  `DMI-PROHIBITED-AIMLTRAINING`). It also holds the generation job id and
  these terms. Do not strip it.
- **Keep the provenance records.** `provenance/c2pa/` holds each original's
  signed C2PA manifest (OpenAI's and Higgsfield's), unchanged;
  `photos.provenance.json` says which one belongs to which picture. Hand them
  on with the pictures.
- **No exclusivity, no warranty.** The same model can produce similar images,
  and AI-generated images may have no copyright protection.

The pictures were generated under Higgsfield's Terms of Use (version of
2026-10-23, §4.4), which let the account holder sublicense their rights in
generated images to third parties.

Fonts: Newsreader and Karla, both under the SIL Open Font License,
self-hosted through Fontsource.
