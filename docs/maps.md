# Map files

Maps are JSON files in `public/maps/`, one per location (or area), loaded by
`LocationScene`. They describe the layout: ground tiles, props, interactive areas and
where characters stand. **What** an interaction says or shows is not in the map. That
lives in the location's `content.json` (see [CONTENT_GUIDE.md](../CONTENT_GUIDE.md)),
linked by interaction id.

Which map a location uses is set in `src/game/content/locations.ts`. Today only the
development sandbox has one; chapter maps arrive with their chapters (Iterations 8–18).
Until then, and whenever a chapter's map fails to load, the game builds a **temporary
map** from the chapter's content (`src/game/maps/temporaryMap.ts`): a path from the way
back to the way forward, a board beside it for each memory, a sign for each object, and
him near the start (holding the `companion` interaction, if there is one).

```json
{
  "id": "sandbox",
  "tileset": "sandbox",
  "legend": { ".": "grass", ",": "grass-tuft", "*": "flowers", "#": "path" },
  "ground": ["..,#..", "..*#.."],
  "props": [
    { "kind": "tree", "x": 1, "y": 0, "interaction": "sandbox-tree" },
    { "kind": "sign", "x": 2, "y": 1, "interaction": "sandbox-sign", "from": ["up"] }
  ],
  "areas": [{ "interaction": "flower-bed", "x": 0, "y": 0, "width": 2, "height": 2 }],
  "player": { "x": 3, "y": 1, "facing": "down", "interaction": "her" },
  "characters": [{ "character": "him", "x": 3, "y": 0, "facing": "left", "interaction": "him" }],
  "exits": [
    {
      "to": "next",
      "x": 5,
      "y": 1,
      "width": 1,
      "height": 1,
      "arrive": { "x": 4, "y": 1, "facing": "left" }
    }
  ]
}
```

| Field        | Meaning                                                                                                                                       |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`         | Must match the file name.                                                                                                                     |
| `tileset`    | A tileset from `src/game/maps/tilesets.ts`.                                                                                                   |
| `legend`     | One character → one tile name of that tileset.                                                                                                |
| `ground`     | One string per row of tiles, all the same length. The map's size comes from it (16 px per tile).                                              |
| `props`      | Objects from `src/game/maps/props.ts` (`tree`, `bush`, `rock`, `fence`, `sign`, `board`), standing on the bottom edge of tile (`x`, `y`).     |
| `areas`      | Rectangles of tiles the player can interact with from inside or beside (a flower bed, a pond's edge).                                         |
| `player`     | Where she starts. Its `interaction` is used only when someone else is controlled (development `C` key).                                       |
| `characters` | Other characters by id from `characters.json`, with an optional `interaction` for talking to them.                                            |
| `from`       | Optional, on props: the directions the player must face to use it (a sign is read from the front, so `["up"]`). Default: any, when facing it. |
| `exits`      | Optional. Rectangles of tiles that lead to the `next` or `previous` chapter, at most one of each. See below.                                  |

Positions are tile coordinates from the top-left corner. Every `interaction` must exist
in the location's `content.json`, and every interaction in the content should be placed
on the map. `npm run validate` checks both, along with unknown tiles, props, characters
and positions outside the map. `tests/maps.test.ts` adds layout checks for every map:
no props on paths or on each other, and characters start on a connected path.

### Exits

Walking into an exit travels to the neighbouring chapter, with a fade and the chapter's
title card. The `previous` exit is always open, so earlier chapters can be revisited. The
`next` exit opens when the chapter's required interactions are done (see "Finishing a
chapter" in the content guide); until then, walking into it explains what is left and
steps her back to `arrive`.

- **`arrive`** is where she appears when she comes _in_ through this exit (from the
  chapter it leads to), and where she is put back when it is closed. It must be outside
  the exit.
- Put exits against the edge of the map, where a path leaves the screen: the arrow that
  marks an open exit points toward the edge it touches.
- Chapter 1 has no `previous` and chapter 11 no `next`; an exit with nowhere to go is
  ignored.

Adding a **tileset** means listing its tile names in `maps/tilesets.ts` and a painter in
`art/proceduralTextures.ts`. Adding a **prop kind** means its art, a collision box and a
shadow in `maps/props.ts`.
