# Sixfathom — "Going down"

Design plan for the starter (Batch 02, row 9). Written before the build; the
review rounds at the end say what changed and why.

## Subject, audience, the page's one job

Sixfathom is a fictional seafood restaurant on Tallow Wharf in Portland,
Maine: a raw bar, a chowder pot, a flat-top for buns, a fryer, a grill and a
steamer. People order a lobster roll for lunch, a dozen oysters and two
halibuts for supper. The page's one job: make somebody hungry on the first
screen and take them down the menu to the thing they want.

## Signature: the page is one body of water

The menu is arranged by the depth its food usually comes from, and the page
is that water. It opens exactly at the waterline (a half-submerged
photograph: oysters on ice in the air, the ice going down into the sea) and
the headline does what it says: *Oysters at the top,* stands above the
waterline, *halibut at the bottom.* is under it. Everything below the picture
is one continuous descent, from sea-glass green to near-black.

- **The sounding line.** A lead line hangs down the left edge with one mark
  per part of the menu. The orange lead sits at the real scroll position and
  the depth under the name is read from it. Every mark is a link: it is the
  site's navigation, not an ornament. On a phone the same line runs in the
  page's left margin and the depth is a button in the bar at the thumb, which
  opens the whole line.
- **Six fathoms.** The name is the moment the water turns: above six fathoms
  the page is light with ink text, below it is dark with foam text. The change
  happens in one band that carries no text at all, because no text colour is
  readable on the colours in between.
- **Pictures without edges.** Every dish was photographed on the colour of the
  water it appears in and is let into the page through a soft mask. No boxes,
  cards or frames on the home page.
- **Contour lines.** The largest dish of each depth is the shoal on a chart:
  engraved depth contours run around it and out into the page.
- **The order comes up.** Tracking is the same line read the other way: the
  order starts on the bottom and is hauled to the surface as the kitchen works.

## Palette

| Name | Hex | Use |
|---|---|---|
| Foam | `#EAF2F0` | the air over the water; text in the dark water; the order's paper |
| Sea glass | `#7DB5AA` | the first fathoms |
| Slate | `#1B4756` | the water just under six fathoms |
| Deep | `#0A1D27` | the hundred-fathom water |
| Ink | `#06141C` | text on light water |
| Buoy | `#FF6B35` | only what can be pressed, and the lead (ink on it 6.9:1) |

## Type

Newsreader italic with its display optical size: water names on a chart are
always set in italics, and this is the only cut the site loads. It sets the
name, the headline, the depths and the dishes, large. Karla sets everything
read at length, prices and controls.

## Layout

```
desktop                                   phone
┌────────┬──────────────────────────┐     ┌──────────────┐
│Sixfathom                   [Order]│     │ Sixfathom    │
│ 0      │  Oysters at the top,     │     │ Oysters at   │
│ │ Raw  │        (oysters on ice)  │     │ the top,     │
│~│~~~~~~│~~~~~~~~~~~~~~~~~~~~~~~~~~│     │  (oysters)   │
│ ◆ Rolls│  halibut at the bottom.  │     │~~~~~~~~~~~~~~│
│ │      │                          │     │ halibut at   │
│ │ Deep │                          │     │ the bottom.  │
└────────┴──────────────────────────┘     ├──────────────┤
  no top bar, no links on the right       │0 fm ▾ │ Order│
```

Each depth is set differently (a dish bleeding off the right edge, one across
the whole width, a list on the bottom), never a grid of equal cards. A dish
without a picture is a line of text, so the menu can grow.

## Checked against the neighbours

- Kaisen, Low Tide (coffee) and the published starters keep a header row with
  links and one framed picture. Sixfathom has neither.
- "Dark page with one bright accent" is a default look; here dark is where the
  scroll arrives, not the theme, and more than a third of the page is light.
- No anchors, wheels, ropes as borders, waves, maps with crosses or fishermen.

## Review rounds

Each round looked at every page in a real browser at 1440, 1024, 820 and 390
px, named the three weakest things, and fixed them before going on.

**Round 1, the home page.**

1. *Words stood on the photographs.* The heading and the largest dish shared a
   corner, and on some screens the prices ran into the ice. The heading, the
   dish's words and its photograph now share one grid: the words have rows of
   their own and the photograph spans them.
2. *The phone was a long list of equal pictures with prices cut at the edge.*
   The small dishes now lean left and right, the platter and the largest dish
   run past both edges, and every price row keeps to the column.
3. *Wide pictures still showed corners.* A side fade alone left the photograph's
   own background as a faint rectangle. The masks now combine the fade with an
   oval, and the tablet's opening picture starts beside the line, not under it.

**Round 2, the other pages and the line itself.**

1. *The line was wrong at the one place it matters.* While the page said "Six
   fathoms." the reading said nine to twelve, because it was measured only
   between menu sections. The words at the turn are now a sounding too.
2. *The pale pages turned grey on the way to the footer.* Straight from foam to
   near-black passes through grey. They now go by way of the sea green and the
   blue, the same water as the home page, only quicker.
3. *The line's names stood on the lit room.* On the visit page and at the end of
   the home page the lamps and the ice were behind the labels. The room now
   starts beside the line and fades towards it. Its small labels, the text
   beside the tablet's lobster roll and the delivery prices on a phone got
   their room in the same pass.

**Round 3, what the browser suite and the pixels said.**

1. *The first button could not be pressed on a small laptop.* The contour lines
   of the first dish reached up over it. The drawing no longer takes clicks.
2. *Names on the line lost their contrast for a moment as the turn went by*
   (4.2:1). No single colour is readable on that blue; a name standing on it
   now gets a soft halo of the lighter or the darker water, measured in 41 px
   steps through the whole turn.
3. *Tracking was a box on a page without boxes.* On a phone its water runs from
   edge to edge.
4. *The first button did nothing on a slow connection.* Pressed before the menu
   had arrived it stopped at "Loading the menu". The page now remembers the
   press and finishes the way when the menu is there.
5. *The glass stood behind its own name* on a phone, and three drinks left half
   a desktop screen empty. The name starts under the glass; the drinks stand in
   a row, like the sides.
