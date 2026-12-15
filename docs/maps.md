# Map files

Maps are JSON files in `public/maps/`, one per location (or area), loaded by
`LocationScene`. They describe the layout: ground tiles, props, interactive areas and
where characters stand. **What** an interaction says or shows is not in the map. That
lives in the location's `content.json` (see [CONTENT_GUIDE.md](../CONTENT_GUIDE.md)),
linked by interaction id.

Which map a location uses is set in `src/game/content/locations.ts`. Today only the
development sandbox has one; chapter maps arrive with their chapters (Iterations 8–18).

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
  "characters": [{ "character": "him", "x": 3, "y": 0, "facing": "left", "interaction": "him" }]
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

Positions are tile coordinates from the top-left corner. Every `interaction` must exist
in the location's `content.json`, and every interaction in the content should be placed
on the map. `npm run validate` checks both, along with unknown tiles, props, characters
and positions outside the map. `tests/maps.test.ts` adds layout checks for every map:
no props on paths or on each other, and characters start on a connected path.

Adding a **tileset** means listing its tile names in `maps/tilesets.ts` and a painter in
`art/proceduralTextures.ts`. Adding a **prop kind** means its art, a collision box and a
shadow in `maps/props.ts`.
