# Map files

Maps are JSON files in `public/maps/`, one per location (or area), loaded by
`LocationScene`. They describe the layout: ground tiles, props, interactive areas and
where characters stand. **What** an interaction says or shows is not in the map. That
lives in the location's `content.json` (see [CONTENT_GUIDE.md](../CONTENT_GUIDE.md)),
linked by interaction id.

Which map a location uses is set in `src/game/content/locations.ts` (`BUILT_MAPS`).
Today the development sandbox and chapter 1 (`mvrc.json`, the tennis club) have one;
the other chapter maps arrive with their chapters (Iterations 9–18). Until then, and
whenever a chapter's map fails to load, the game builds a **temporary map** from the chapter's content (`src/game/maps/temporaryMap.ts`): a path from the way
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
| `props`      | Objects from `src/game/maps/props.ts`, standing on the bottom edge of tile (`x`, `y`). Wide props start there and extend right; see below.    |
| `areas`      | Rectangles of tiles the player can interact with from inside or beside (a flower bed, a pond's edge).                                         |
| `player`     | Where she starts. Its `interaction` is used only when someone else is controlled (development `C` key).                                       |
| `characters` | Other characters by id from `characters.json`, with an optional `interaction` for talking to them.                                            |
| `from`       | Optional, on props: the directions the player must face to use it (a sign is read from the front, so `["up"]`). Default: any, when facing it. |
| `exits`      | Optional. Rectangles of tiles that lead to the `next` or `previous` chapter, at most one of each. See below.                                  |
| `decals`     | Optional. Flat pictures laid over the ground or the air: court lines, scattered balls, pools and shafts of light. See below.                  |
| `spots`      | Optional. Named places for scripted moments, like `{ "rally-her": { "x": 8, "y": 19, "facing": "up" } }`. See below.                          |
| `skaters`    | Optional, on a map with ice: how many people skate laps around it in the background (0–6, default 0). See below.                              |

Positions are tile coordinates from the top-left corner. Every `interaction` must exist
in the location's `content.json`, and every interaction in the content should be placed
on the map. `npm run validate` checks both, along with unknown tiles, props, characters
and positions outside the map (including wide props that would stick out of it).

It also **walks the map from her start** and warns about anything she could never get
to: a prop or area with an interaction, a character, an exit (and where it puts her on
arrival) or a spot that is walled off, or a start on a wall or an object. Walls, solid
props and characters block the way; hanging props and doorways don't.
`tests/maps.test.ts` repeats these checks for every map the game uses, along with: no
props on each other or on a character, and standing props never on a wall.

### Walls and tilesets

A tileset lists its tile names and, optionally, which of them are **solid**. Solid tiles
are walls: nobody walks through them. Neighbouring solid tiles are merged into a few
large collision boxes when the map loads.

| Tileset   | Tiles                                                                                                                                                                                                                  |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sandbox` | `grass`, `grass-tuft`, `flowers`, `path` (nothing solid)                                                                                                                                                               |
| `club`    | Floors: `court` (blue hard court), `runoff` (green surround), `wood`, `carpet`, `mat`, `threshold`. Solid: `wall-top`, `backdrop`, `backdrop-base`, `divider`, `lobby-wall`, `lobby-wall-base`, `glass`, `glass-base`. |
| `rink`    | Floors: `rubber`, `wood`, `mat`, `threshold`, `threshold-side` (a door in a side wall), `gate`. Ice: `ice`, `ice-scuffed`. Solid: `wall-top`, `wall`, `wall-base`, and the boards (see below).                         |

A wall is drawn as a top row (`wall-top`, seen from above) over a face (`backdrop` /
`lobby-wall`, with a `-base` skirting row at the floor). `glass` is the viewing window
between the lobby and the courts; `divider` the curtain between two courts.

**Ice.** A tileset can also name **ice** tiles. On them everyone skates instead of
walking: speed builds up gently, they glide a little after letting go, and they wear
skates (the tuning is `SKATING` in `src/game/utils/skating.ts`). What counts is the tile
under the feet.

**Boards** ring the rink: `boards` along the top and bottom, `boards-w` / `boards-e`
down the sides, rounded corners `boards-nw`, `boards-ne`, `boards-sw`, `boards-se`, and
a way through, `gate`, between two posts (`boards-gate-w` on its left, `boards-gate-e`
on its right). Every board tile is solid; the gate is not. A small rink, written with the
legend `ice-skating.json` uses:

```text
1HHHHHHHHHHHH2
LiiiijiiiiiiiR
LiiiiiiiiijiiR
3HHHH[gg]HHHH4
```

### Props

| Kind                                                                                           | Size (tiles)                                                               |
| ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `tree`, `bush`, `rock`, `fence`, `sign`, `board` (sandbox)                                     | 1                                                                          |
| `ball-basket`, `ball-machine`, `vending-machine`, `water-cooler`, `plant`                      | 1                                                                          |
| `bench`, `bench-racket` (a racket lying on it), `racket-bag`, `trophy-case`                    | 2                                                                          |
| `chairs`                                                                                       | 3                                                                          |
| `reception-desk`                                                                               | 4                                                                          |
| `net`                                                                                          | 10 (a full court width, posts included)                                    |
| `doorway`                                                                                      | 2, **not solid**: an open door frame drawn into a wall, to walk through    |
| `window`, `banner`, `scoreboard`, `notice-board` (2); `clock`, `photo-frame`, `court-sign` (1) | **Hanging**: not solid, and lifted up the wall. Place them on a wall tile. |
| `skate-aid` (a penguin to hold on to), `snowman` (ice rink)                                    | 1                                                                          |
| `bench-skates` (skates and mittens on it), `lockers`, `winter-tree`, `photo-spot`              | 2                                                                          |
| `skate-shelves`, `cocoa-stand`, `resurfacer`                                                   | 3                                                                          |
| `rental-counter`, `bleachers`                                                                  | 4                                                                          |
| `string-lights`, `snowflake-banner` (3); `rink-sign`, `wreath` (1)                             | **Hanging** (ice rink). `rink-sign` also hangs on boards.                  |

A **wide prop**'s `x` is its leftmost tile. Its art is centered on its whole footprint.
**Hanging props** go on the wall's face (a `backdrop` or `lobby-wall` tile); they are
drawn a few pixels up the wall and nobody bumps into them. One with an interaction is
used from the floor tile right in front of it, so give it `"from": ["up"]`.

### Decals

Decals are flat pictures, drawn by the game, laid at (`x`, `y`) in tiles: the top-left
corner of the picture. Ground decals lie on the floor, under everything that stands;
air decals float over everything as light.

| Kind            | Layer  | What                                                                                                 |
| --------------- | ------ | ---------------------------------------------------------------------------------------------------- |
| `court-lines`   | ground | The white lines of a whole court, 8 × 16 tiles, with 1 px to spare around the edge.                  |
| `loose-balls`   | ground | A few tennis balls left lying around.                                                                |
| `light-pool`    | air    | The soft pool under a ceiling light (about 5 × 3 tiles); it glows gently.                            |
| `light-shaft`   | air    | Daylight slanting in from a high window (about 4 × 8 tiles), with dust floating in it.               |
| `rink-markings` | ground | Faded hockey markings for a sheet of ice exactly 32 × 15 tiles; place it on the ice's top-left tile. |
| `ice-glare`     | ground | A ceiling lamp's soft reflection in the ice (5 × 2 tiles); it glows gently.                          |

The glow and the dust stand still when reduced motion is on.

### Skaters

`"skaters": 3` puts three people skating laps around the ice in the background:
counterclockwise, each in their own lane and at their own pace, pushing and gliding.
They never block anyone: they swerve around her and him. They are generic looks defined
in `src/game/config/skaters.ts`, not characters from `characters.json`. Everyone on the
ice also gets a faint reflection. With reduced motion the skaters stand still.

### Spots

Spots are named places for scripted moments, so a scene never hard-codes a position. The
tennis rally uses `rally-her` (where she stands to hit) and `rally-him` (where he feeds
the balls from), across the net from each other. If a spot is missing, the rally falls
back to standing them in front of each other. A spot must be somewhere she could walk.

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

Adding a **tileset** means listing its tile names (and solid and ice ones) in
`maps/tilesets.ts` and a painter in `art/proceduralTextures.ts` (the club's is in
`art/clubTileset.ts`, the rink's in `art/rinkTileset.ts`). Adding a **prop kind** means
its art (`art/clubProps.ts`, `art/rinkProps.ts`), a collision box, a shadow and
optionally a width, `solid: false` or a `lift` in `maps/props.ts`. A **decal kind** needs
a painter (`art/clubDecals.ts`, `art/rinkDecals.ts`) and an entry in `maps/decals.ts`.

`public/maps/mvrc.json` and `ice-skating.json` keep their long arrays one entry per
line, so they stay readable and diff well. Prettier formats map files like any other JSON.
