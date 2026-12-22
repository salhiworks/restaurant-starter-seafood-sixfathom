// What the starter keeps fixed. The owner edits the rest from the dashboard's
// Website page (./schema.ts); the menu, prices, hours and ordering rules come
// from the engine. Fictional business.
export const site = {
  starterId: 'seafood-sixfathom',
  locale: 'en-US',
  /** Above this many fathoms the water is light and the text dark; from here down it is the other way round. */
  turnsAt: 6,
  /** A dish whose description carries this mark is served raw: the advisory (schema: raw.advisory) appears with it. */
  rawMark: '*',
  /** Where the water's surface lies in the two opening pictures, in percent of their height. */
  waterline: { wide: 60.4, tall: 59.2 },
} as const;
