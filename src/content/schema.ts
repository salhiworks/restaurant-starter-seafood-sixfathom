// What the restaurant owner may change on this website from the dashboard
// (Website page). The starter owns the design; the engine owns the menu,
// prices, hours, delivery areas and ordering. Fictional business, en-US.
//
// Field ids are a contract with stored values: add new ids, never reuse or
// rename one (a removed id's value is simply ignored). Bump `version` when
// the schema changes.
import { defineSiteContent } from '@profitstudio/restaurant-engine';

const photo = (path: string, alt: string, w: number, h: number) => ({ $t: 'image' as const, path, alt, w, h });

export const SIXFATHOM_CONTENT = defineSiteContent({
  starterId: 'seafood-sixfathom',
  version: 1,
  sections: [
    {
      id: 'brand',
      label: 'Name and colour',
      description: 'How the restaurant appears at the top of the line, in the footer and in the browser tab.',
      fields: [
        { id: 'brand.name', kind: 'text', label: 'Restaurant name', help: 'One word or two: it is set large in italics.', default: 'Sixfathom', maxLength: 28, required: true },
        { id: 'brand.place', kind: 'text', label: 'Place', help: 'A street, a wharf or a town.', default: 'Tallow Wharf, Portland', maxLength: 50 },
        {
          id: 'brand.accent', kind: 'color', label: 'Action colour', help: 'The buoy: order buttons, chosen options and the lead on the line. Dark text must stay readable on it.',
          default: '#ff6b35', contrastWith: '#06141c', minContrast: 4.5,
          options: ['#ff6b35', '#ffc145', '#f4f1de', '#ff8f8f'],
        },
      ],
    },
    {
      id: 'top',
      label: 'The surface',
      description: 'The first screen: a picture half in the air and half under water, and one sentence that crosses the waterline.',
      fields: [
        { id: 'top.above', kind: 'text', label: 'Above the water', help: 'The first half of the headline. Two to four words.', default: 'Oysters at the top,', maxLength: 26, required: true },
        { id: 'top.below', kind: 'text', label: 'Under the water', help: 'The second half of the headline. Two to four words.', default: 'halibut at the bottom.', maxLength: 28, required: true },
        {
          id: 'top.intro', kind: 'longText', label: 'One sentence', help: 'What the restaurant is and how people get the food.', maxLength: 160,
          default: 'A raw bar, a fryer and a grill on the wharf. Order for pickup, or we bring it to you.',
        },
        {
          id: 'top.wide', kind: 'image', label: 'The surface, wide',
          help: 'Wide (16:9), for computers and tablets. The water’s surface must lie about three fifths of the way down, with the food on the right.',
          minWidth: 1600, aspectRatio: 16 / 9, altRequired: true, required: true,
          default: photo('photos/surface.jpg', 'Oysters on the half shell with lemon on a floating heap of crushed ice, seen half above and half below the surface of clear green water', 2560, 1440),
        },
        {
          id: 'top.tall', kind: 'image', label: 'The surface, tall',
          help: 'Tall, for phones (nine by sixteen). The same rule: the surface about three fifths of the way down.',
          minWidth: 900, aspectRatio: 9 / 16, altRequired: true, required: true,
          default: photo('photos/surface-tall.jpg', 'Oysters on the half shell with lemon on a floating heap of crushed ice, seen half above and half below the surface of clear green water', 1440, 2560),
        },
      ],
    },
    {
      id: 'depths',
      label: 'The depths',
      description: 'The page follows your menu in its own order. Here each category gets its place in the water: the usual depth of the ground its food comes from, not today’s catch.',
      fields: [
        {
          id: 'depths.list', kind: 'list', label: 'Depths', itemLabel: 'Depth', max: 16,
          help: 'One entry per menu category, with the category’s exact name. A category without an entry simply takes the next place down.',
          fields: [
            { id: 'category', kind: 'text', label: 'Menu category', help: 'Exactly as it is named in the Menu section.', default: '', maxLength: 60, required: true },
            { id: 'fathoms', kind: 'text', label: 'Fathoms', help: 'A number (one fathom is six feet). Leave it empty for things that do not come from the sea.', default: '', maxLength: 4 },
            { id: 'ground', kind: 'text', label: 'The ground', help: 'A few words: what is down there.', default: '', maxLength: 60 },
          ],
          default: [
            { category: 'Raw bar', fathoms: '0', ground: 'The tide line' },
            { category: 'Chowder', fathoms: '2', ground: 'The clam flats at high water' },
            { category: 'Rolls', fathoms: '10', ground: 'Inshore lobster ground' },
            { category: 'Fryer', fathoms: '40', ground: 'The haddock banks' },
            { category: 'Deep water', fathoms: '100', ground: 'The edge of the shelf' },
            { category: 'Sides', fathoms: '', ground: 'None of this swims' },
            { category: 'Pie', fathoms: '', ground: '' },
            { category: 'Drinks', fathoms: '', ground: '' },
          ],
        },
        { id: 'turn.title', kind: 'text', label: 'Where the water turns dark', help: 'Set large, just after the page has turned from light to dark.', default: 'Six fathoms.', maxLength: 30, required: true },
        {
          id: 'turn.text', kind: 'longText', label: 'Text beside it', maxLength: 220, help: 'Two sentences. By default: where the name comes from.',
          default: 'Thirty-six feet down, most of the red has gone out of the daylight and the water turns blue. That is where our name comes from.',
        },
        {
          id: 'bottom.image', kind: 'image', label: 'Picture at the bottom', help: 'Wide (3:2), on a near-black background: shown beside the first category without a depth.', minWidth: 1200, aspectRatio: 3 / 2, altRequired: true,
          default: photo('photos/sides.jpg', 'Corn on the cob with butter, new potatoes with dill and a wedge of cornbread', 2000, 1333),
        },
        {
          id: 'raw.advisory', kind: 'longText', label: 'Raw seafood advisory', maxLength: 260, required: true,
          help: 'Put a * at the end of a dish’s description and this appears with it, on the page and in its window. Use the wording your health authority asks for.',
          default: '*Consuming raw or undercooked seafood or shellfish may increase your risk of foodborne illness, especially if you have certain medical conditions.',
        },
      ],
    },
    {
      id: 'notice',
      label: 'Note at the surface',
      description: 'One line for a special, a holiday or news, under the headline. Switch it off when there is nothing to say.',
      visibility: 'notice.show',
      fields: [
        { id: 'notice.show', kind: 'toggle', label: 'Show the note', help: 'Turn off to hide the note without losing its words.', default: false },
        { id: 'notice.text', kind: 'text', label: 'Message', help: 'One sentence.', default: 'Closed on Christmas Day. Order ahead for the 26th.', maxLength: 110, required: true },
      ],
    },
    {
      id: 'line',
      label: 'The “sounding line” page',
      description: 'The story page: a chart that shows, to scale, how deep each thing on the menu lives.',
      fields: [
        { id: 'line.title', kind: 'text', label: 'Heading', default: 'How deep is dinner?', maxLength: 40, required: true },
        {
          id: 'line.intro', kind: 'longText', label: 'Introduction', maxLength: 320, help: 'Two or three sentences above the chart.',
          default: 'We write the menu the way a fisherman would describe the water: by depth. This chart is to scale. The marks show the range each one is usually found in, not where today’s came from.',
        },
        { id: 'line.lead', kind: 'image', label: 'The lead', help: 'Upright (4:5): the lead on its line, or another picture for the top of the page.', minWidth: 900, aspectRatio: 4 / 5, altRequired: true, default: photo('photos/lead.jpg', 'An old sounding lead hanging on a tarred line in clear green water', 1280, 1600) },
        {
          id: 'line.grounds', kind: 'list', label: 'On the chart', itemLabel: 'Species', min: 1, max: 12, help: 'From the shallowest to the deepest.',
          fields: [
            { id: 'name', kind: 'text', label: 'Name', default: '', maxLength: 30, required: true },
            { id: 'from', kind: 'text', label: 'From (fathoms)', help: 'A number.', default: '0', maxLength: 4, required: true },
            { id: 'to', kind: 'text', label: 'To (fathoms)', help: 'A number.', default: '10', maxLength: 4, required: true },
            { id: 'text', kind: 'text', label: 'Text', default: '', maxLength: 140 },
          ],
          default: [
            { name: 'Oysters', from: '0', to: '4', text: 'In the bays and river mouths, some of them bare at low tide.' },
            { name: 'Clams', from: '0', to: '6', text: 'Steamers dig into the mud flats; littlenecks sit just under the sand.' },
            { name: 'Lobster', from: '2', to: '30', text: 'Rocky bottom close to shore in summer, deeper when the water cools.' },
            { name: 'Sea scallops', from: '15', to: '55', text: 'Lying loose on sand and gravel.' },
            { name: 'Haddock', from: '25', to: '75', text: 'Close to the bottom on the banks, over gravel and broken shell.' },
            { name: 'Halibut', from: '30', to: '110', text: 'The big flatfish of the deep edge. The chart stops before it does.' },
          ],
        },
        { id: 'line.how', kind: 'text', label: 'Second heading', default: 'How sailors read it in the dark', maxLength: 44, required: true },
        {
          id: 'line.howText', kind: 'longText', label: 'Second text', maxLength: 420, help: 'Two short paragraphs. Leave an empty line between them.',
          default: 'A sounding line is a rope with a lead on the end. Marks tied into it say how much has gone over the side: two strips of leather at two fathoms, three at three, a piece of leather with a hole in it at ten. Different enough to tell apart with cold hands at night.\n\nA fathom is six feet, about the span of two open arms: one armful of rope.',
        },
      ],
    },
    {
      id: 'visit',
      label: 'Visiting',
      description: 'Hours, the address and delivery areas come from your restaurant settings. These are the words and the picture around them, on the home page and the visit page.',
      fields: [
        { id: 'visit.title', kind: 'text', label: 'Heading', default: 'Come up for air.', maxLength: 36, required: true },
        {
          id: 'visit.body', kind: 'longText', label: 'Text', help: 'A few sentences about the room and about picking up.', maxLength: 420,
          default: 'Eight stools at the raw bar and tables along the windows. Pickup orders wait at the end of the bar nearest the door, on ice if they need it.',
        },
        { id: 'visit.parking', kind: 'text', label: 'Getting here', help: 'Parking, transit or the nearest landmark.', default: 'Park at the head of the wharf. The door is at the far end, under the lamp.', maxLength: 120 },
        {
          id: 'visit.image', kind: 'image', label: 'The room', help: 'Wide (16:9), best taken at dusk: its edges melt into the dark page.', minWidth: 1200, aspectRatio: 16 / 9, altRequired: true,
          default: photo('photos/room.jpg', 'The room at dusk: a long zinc raw bar on ice under small lamps, stools, and dark harbour water in the windows', 2000, 1125),
        },
      ],
    },
    {
      id: 'footer',
      label: 'Footer',
      advanced: true,
      fields: [
        {
          id: 'footer.links', kind: 'list', label: 'Links', help: 'Up to five: email, phone, social pages. Each needs the words people see.', itemLabel: 'Link', max: 5,
          fields: [{ id: 'link', kind: 'link', label: 'Link', default: null, allow: ['https', 'mailto', 'tel'], required: true }],
          default: [{ link: { $t: 'link', href: 'mailto:hello@sixfathom.example', label: 'Email us' } }],
        },
        { id: 'footer.note', kind: 'text', label: 'Small print', help: 'A short line at the bottom of every page, like an allergy note.', default: 'Allergens are listed with every dish. Fish and shellfish share one kitchen and one fryer.', maxLength: 140 },
      ],
    },
  ],
});
