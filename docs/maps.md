# Map files

Maps are JSON files in `public/maps/`, one per location (or area), loaded by
`LocationScene`. They describe the layout: ground tiles, props, interactive areas and
where characters stand. **What** an interaction says or shows is not in the map. That
lives in the location's `content.json` (see [CONTENT_GUIDE.md](../CONTENT_GUIDE.md)),
linked by interaction id.

Which map a location uses is set in `src/game/content/locations.ts` (`BUILT_MAPS`).
The development sandbox and all eleven chapters have one (`mvrc.json`, the tennis club,
through `anniversary.json`, the garden), and so does the secret place (`next-chapter.json`). Whenever a chapter's map fails to load, the
game builds a **temporary map** from the chapter's content
(`src/game/maps/temporaryMap.ts`): a path from the way back to the way forward, a board
beside it for each memory, a sign for each object, and him near the start (holding the
`companion` interaction, if there is one).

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

| Field            | Meaning                                                                                                                                                        |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`             | Must match the file name.                                                                                                                                      |
| `tileset`        | A tileset from `src/game/maps/tilesets.ts`.                                                                                                                    |
| `legend`         | One character → one tile name of that tileset.                                                                                                                 |
| `ground`         | One string per row of tiles, all the same length. The map's size comes from it (16 px per tile).                                                               |
| `props`          | Objects from `src/game/maps/props.ts`, standing on the bottom edge of tile (`x`, `y`). Wide props start there and extend right; see below.                     |
| `areas`          | Rectangles of tiles the player can interact with from inside or beside (a flower bed, a pond's edge).                                                          |
| `player`         | Where she starts. Its `interaction` is used only when someone else is controlled (development `C` key).                                                        |
| `characters`     | Other characters by id from `characters.json`, with an optional `interaction` for talking to them.                                                             |
| `from`           | Optional, on props: the directions the player must face to use it (a sign is read from the front, so `["up"]`). Default: any, when facing it.                  |
| `text`           | Optional, on lettered props (shops and signs): what they say, one line in quotes or a list of lines. See "Lettering" below.                                    |
| `flip`           | Optional, on props: `true` draws it mirrored, like a car parked facing the other way. Not for props with lettering.                                            |
| `exits`          | Optional. Rectangles of tiles that lead to the `next` or `previous` chapter (or the `secret` place), at most one of each. See below.                           |
| `decals`         | Optional. Flat pictures laid over the ground or the air: court lines, scattered balls, pools and shafts of light. See below.                                   |
| `spots`          | Optional. Named places for scripted moments, like `{ "rally-her": { "x": 8, "y": 19, "facing": "up" } }`. See below.                                           |
| `skaters`        | Optional, on a map with ice: how many people skate laps around it in the background (0–6, default 0). See below.                                               |
| `routes`         | Optional. Named routes for walking side by side, like `{ "lakeside": [{ "x": 30.5, "y": 12.5 }, …] }`. See below.                                              |
| `light`          | Optional. The light over the whole scene: `"afternoon"`, `"sunny"`, `"golden-hour"`, `"sunset"`, `"sundown"`, `"dusk"`, `"night"` or `"lamplight"`. See below. |
| `fireflies`      | Optional. How many fireflies blink over the grass (0–24, default 0). See below.                                                                                |
| `regions`        | Optional. Named parts of the map, like `{ "name": "Solon", "x": 40, "y": 0, "width": 40, "height": 42 }`, whose name shows as she walks in.                    |
| `animals`        | Optional. Animals wandering their exhibits, like `{ "kind": "giraffe", "count": 3, "x": 4, "y": 41, "width": 11, "height": 7 }`. See below.                    |
| `leaves`         | Optional. `true` for leaves falling on the breeze.                                                                                                             |
| `birds`          | Optional. How many birds hop about on open ground (0–8, default 0). See below.                                                                                 |
| `ducks`          | Optional, on a map with water: how many ducks paddle about (0–5, default 0). See below.                                                                        |
| `walkways`       | Optional. Brick walkways at any angle, like `{ "points": [{ "x": 38, "y": 12.5 }, { "x": 38, "y": 54 }], "width": 2 }`. See below.                             |
| `students`       | Optional, on a map with walkways: how many students walk them (0–10, default 0). See below.                                                                    |
| `squirrels`      | Optional. How many squirrels forage on the lawns (0–8, default 0). See below.                                                                                  |
| `visitors`       | Optional, on a map with walkways: how many park visitors walk them (0–16, default 0). See below.                                                               |
| `balloons`       | Optional. `false`: the visitors carry no balloons (the night market). Default: some do.                                                                        |
| `completedLight` | Optional. The light once the chapter is complete, from then on (chapter 8 turns to `"night"`). A region's own light still wins.                                |
| `horizon`        | Optional. Rows of sky over the sea at the top of the map, with a sun that sets, like `{ "rows": 6, "sun": 50 }`. See below.                                    |
| `gulls`          | Optional, on a tileset with sand: how many gulls stand about on the sand (0–6, default 0). See below.                                                          |
| `stars`          | Optional. Hidden stars by id from `secrets.json`, like `{ "id": "star-2", "x": 12, "y": 3 }`. See "Hidden stars, pets and the secret path" below.              |
| `pets`           | Optional. Little animals that follow her once befriended, like `{ "kind": "kitten", "x": 40, "y": 19, "interaction": "kitten" }`. See below.                   |
| `secretPath`     | Optional. The garden's hidden gate and its stair of starlight, by the gate's left tile: `{ "x": 18, "y": 8 }`. See below.                                      |

Positions are tile coordinates from the top-left corner. Every `interaction` must exist
in the location's `content.json`, and every interaction in the content should be placed
on the map. `npm run validate` checks both, along with unknown tiles, props, characters
and positions outside the map (including wide props that would stick out of it).

It also **walks the map from her start** and warns about anything she could never get
to: a prop or area with an interaction, a character, an exit (and where it puts her on
arrival) or a spot that is walled off, or a start on a wall or an object. Walls, solid
props and characters block the way; hanging props and doorways don't.
`tests/maps.test.ts` repeats these checks for every map the game uses, along with: no
props on each other or on a character, and standing props never on a wall (an exhibit's
ground is not a wall: see below).

The **trail to the next place** (shown once a chapter's memories are found) walks the
same map: walls and solid props block it, characters don't (they move). It ends at the
`next` exit, prefers the middle of a path to the edge of a wall, keeps out of the two
rows just behind a solid prop where it can (the prop's art would hide it) and is drawn in
straight runs. `tests/route.test.ts` checks that every chapter has a way to its `next`
exit from every tile she can walk to.

### Walls and tilesets

A tileset lists its tile names and, optionally, which of them are **solid**. Solid tiles
are walls: nobody walks through them. Neighbouring solid tiles are merged into a few
large collision boxes when the map loads.

| Tileset      | Tiles                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sandbox`    | `grass`, `grass-tuft`, `flowers`, `path` (nothing solid)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `club`       | Floors: `court` (blue hard court), `runoff` (green surround), `wood`, `carpet`, `mat`, `threshold`. Solid: `wall-top`, `backdrop`, `backdrop-base`, `divider`, `lobby-wall`, `lobby-wall-base`, `glass`, `glass-base`.                                                                                                                                                                                                                                                                                                                                     |
| `rink`       | Floors: `rubber`, `wood`, `mat`, `threshold`, `threshold-side` (a door in a side wall), `gate`. Ice: `ice`, `ice-scuffed`. Solid: `wall-top`, `wall`, `wall-base`, and the boards (see below).                                                                                                                                                                                                                                                                                                                                                             |
| `park`       | `grass`, `grass-2`, `grass-flowers`, `clover`, `stone` (paving). Terrain (see below): `path`, `bridge`. Solid: `water`, `woods`.                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `suburb`     | `grass`, `grass-2`, `lawn` and `lawn-alt` (mown stripes), `flowers`, `mulch`, `sidewalk`, `brick` (plaza paving). Roads (see below): `road`, `road-line-h` / `road-line-v` (dashed center line), `crosswalk-h` / `crosswalk-v`, `parking-line`; and `driveway`. Terrain: `path`. Solid: `water`, `woods`.                                                                                                                                                                                                                                                  |
| `campus`     | `grass`, `grass-2`, `lawn` and `lawn-alt` (mown stripes), `flowers` (scarlet and white), `mulch`, `brick` (plaza paving that matches the walkways), `stone` (limestone slabs), `sidewalk`. Roads: `road`, `road-line-h`, `crosswalk-h`. Solid: `water`, `woods`.                                                                                                                                                                                                                                                                                           |
| `zoo`        | `grass`, `grass-2`, `flowers`, `plaza` (paving). Terrain: `path`. Solid: `water`, `pool` (water in an exhibit's earth), `woods`. Exhibit ground, solid but props stand on it: `meadow`, `savanna`, `dirt`, `bark`, `outback`, `rockwork`, and the festival's `stage` with its red `stage-front`.                                                                                                                                                                                                                                                           |
| `california` | `grass`, `grass-2`, `dry-grass`, `lawn` and `lawn-alt`, `flowers` (bougainvillea), `mulch` (with succulents), `concrete` (pale slabs that match concrete walkways), `plaza` (terracotta), `sidewalk`, `sand`. Roads: `road`, `road-line-h` / `road-line-v`, `crosswalk-h` / `crosswalk-v`. Terrain: `path`; `pier` (a pier's deck over the sea) and `pier-sand` (over the beach), not solid. Solid: `ocean` (the sea, with surf), `woods` (eucalyptus). Solid but props stand on them: `rocks` (sandstone at the water) and `track` (the trolley's rails). |
| `themepark`  | `grass`, `grass-2`, `lawn` and `lawn-alt`, `flowers`, `mulch`, `brick` and `concrete` (paving that matches brick and concrete walkways), `cobble`, `street` and `street-rail` (a street with streetcar rails; both are road, with curbs). Terrain: `path`; `bridge` (water beneath, not solid). Solid: `water` (the moat), `woods`. Solid but props stand on them: `stone` (the castle's footing), `berm` (the railroad's grassy embankment) and `track` (its rails).                                                                                      |
| `garden`     | `grass`, `grass-2`, `moss` (starred with tiny flowers), `bed` (dark soil for flowers), `flagstone` and `flagstone-2` (two layouts of pale stones; mix them so the joints don't line up). Terrain: `path`. `star-stair` (looks like `sky`, but walkable: the secret stair's column, lit up by the secret path). Solid: `sky` (above the balustrade, covered by the starry sky), `balustrade` (a stone railing), `hedge` (clipped box), `water`, `woods`, `cloud` (puffs of cloud round the secret place's hilltop).                                         |
| `market`     | Floors: `planks`, `pale-wood`, `slate`, `terracotta`, `checker` (a kitchen's floor), `threshold` (a doorway in a front wall), `brick` (the street, matching brick walkways), `pavers`, `grass`, `grass-2`, `flowers`. Terrain: `path`. Solid: `roof` (seen from above), the walls `plaster`, `slats`, `brick-wall`, `wallpaper`, `kitchen-tiles` (each with a `-base` row), the shopfront `facade` and `facade-base`, `planter`, `woods`.                                                                                                                  |

A wall is drawn as a top row (`wall-top`, seen from above) over a face (`backdrop` /
`lobby-wall`, with a `-base` skirting row at the floor). `glass` is the viewing window
between the lobby and the courts; `divider` the curtain between two courts.

**Rooms seen cut away** (`market`): a restaurant is a block of `roof` with a room inside:
its back wall's face (`plaster`, `slats`, `brick-wall`, `wallpaper` or `kitchen-tiles`,
then its `-base` row), the floor, and a front wall of `roof` with a two-tile `threshold`
doorway. Below it, its shopfront on the street (`facade`, then `facade-base`) has a
two-tile opening of `brick` under the doorway. Hang the curtain (`noren`) and the sign
(`name-sign`, `shop-sign` or `neon-sign`) over the opening, on the `facade-base` row.
Give each room a region with `"light": "lamplight"`.

**Places along a street** (`market`): a restaurant front (`burrito-bar` and the others)
or a stall stands on the street, its name in its `text`. To name it on the area map and
in hints without a name popping up as she walks by, give it a small region over its
front's bottom row (`"width": 5, "height": 1`, solid, so she never stands in it), listed
before the street's own region.

**Ice.** A tileset can also name **ice** tiles. On them everyone skates instead of
walking: speed builds up gently, they glide a little after letting go, and they wear
skates (the tuning is `SKATING` in `src/game/utils/skating.ts`). What counts is the tile
under the feet.

**Terrain.** A tileset can name **terrain** tiles: paths, water and woods. Instead of a
picture per tile, the game paints each terrain once over the whole map, following the
tiles, with rounded natural edges: a dirt path with a soft rim and pebbles, water with a
muddy bank, shallows and glints, and woods as a canopy of treetops with trunks along its
lower edge. So draw a path or a pond as a blob of tiles, and the edges take care of
themselves. A path two tiles wide looks best. In the park, `bridge` counts as both path
and water (the creek runs under it) but is not solid; put a `footbridge` decal on it.
Collision still comes from the tiles alone: `water` and `woods` are solid, `path` and
`bridge` are not.

**The sea** (`california`) is the `ocean` terrain. It is painted deep blue far out,
turquoise in the shallows, with a line of foam and wet sand where it meets the beach,
swell lines and glints. **Waves** wash up the wet sand by themselves: the shore is cut
into stretches that take turns, so there are always a few coming in somewhere (with
reduced motion the sea is calm). Put sand along the sea's edge, a few tiles deep, for
the waves to run up. The sea is solid. Unlike `water` it has no ducks, and animals
don't avoid it, so keep an animal group's rectangle off it (the sea lions' covers only
rocks).

**A pier** is drawn with `pier` tiles over the sea and `pier-sand` tiles where it
crosses the beach. The sea is painted on under `pier` tiles (they count as sea), then a
wooden deck over both, with pilings and their shadows on the water, and a rail along
every edge that meets open sea. The waves don't wash over the deck. Both tiles are
walkable, so the sea along its sides stops her at the rail. Make it at least 3 tiles
wide, so two can walk it side by side; a wider end (chapter 9's is T-shaped) gives room
for a cafe and lamps.

**Rocks** (`rocks`) are painted as rounded sandstone boulders with natural
edges, like the woods' treetops. Each tileset gives its woods their own colors:
the `california` woods are blue-grey eucalyptus.

**Exhibit ground** (zoo) is solid, so visitors stay on the paths, but unlike a wall,
props may stand on it: trees, rocks and climbing frames inside an exhibit, and its fence
and sign along the front row. A tileset lists these tiles as `grounds`. An exhibit is
looked at from a path along its **south** side (signs and boards are read from below):
put its sign, an information board (`from: ["up"]`) and the fence on its bottom row, and
an `area` with the animal's interaction over its bottom two rows. Water in an exhibit is
`pool`, so its rounded corners show earth rather than grass.

**Roads** (suburb) are tiles, but the game paints **curbs** where a road meets anything
else: a pale curb top, its face where it is seen from the front, and a dark gutter on
the asphalt. A `driveway` (or another road tile) meets the road with no curb. A
horizontal road is three rows with `road-line-h` in the middle; `crosswalk-h` bars run
across a horizontal road and `crosswalk-v` across a vertical one. Roads are walkable:
the map is calm and nothing drives on them.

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

| Kind                                                                                                                                                                                                         | Size (tiles)                                                                                              |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| `tree`, `bush`, `rock`, `fence`, `sign`, `board` (sandbox)                                                                                                                                                   | 1                                                                                                         |
| `ball-basket`, `ball-machine`, `vending-machine`, `water-cooler`, `plant`                                                                                                                                    | 1                                                                                                         |
| `bench`, `bench-racket` (a racket lying on it), `racket-bag`, `trophy-case`                                                                                                                                  | 2                                                                                                         |
| `chairs`                                                                                                                                                                                                     | 3                                                                                                         |
| `reception-desk`                                                                                                                                                                                             | 4                                                                                                         |
| `net`                                                                                                                                                                                                        | 10 (a full court width, posts included)                                                                   |
| `doorway`                                                                                                                                                                                                    | 2, **not solid**: an open door frame drawn into a wall, to walk through                                   |
| `window`, `banner`, `scoreboard`, `notice-board` (2); `clock`, `photo-frame`, `court-sign` (1)                                                                                                               | **Hanging**: not solid, and lifted up the wall. Place them on a wall tile.                                |
| `skate-aid` (a penguin to hold on to), `snowman` (ice rink)                                                                                                                                                  | 1                                                                                                         |
| `bench-skates` (skates and mittens on it), `lockers`, `winter-tree`, `photo-spot`                                                                                                                            | 2                                                                                                         |
| `skate-shelves`, `cocoa-stand`, `resurfacer`                                                                                                                                                                 | 3                                                                                                         |
| `rental-counter`, `bleachers`                                                                                                                                                                                | 4                                                                                                         |
| `string-lights`, `snowflake-banner` (3); `rink-sign`, `wreath` (1)                                                                                                                                           | **Hanging** (ice rink). `rink-sign` also hangs on boards.                                                 |
| `arena-sign` (4), `hockey-banner`, `skating-banner`, `hockey-scoreboard` (2, 2, 3)                                                                                                                           | **Hanging** (Thornton Park Ice Arena's signs, banners and scoreboard).                                    |
| `skate-night-sign` (a "Friday Night Skate" board)                                                                                                                                                            | 2                                                                                                         |
| `oak`, `maple` (autumn), `birch`, `pine` (park)                                                                                                                                                              | 1, **tall**: the crown reaches up and out over the tiles around it                                        |
| `shrub`, `lamp-post`, `trash-bin`, `viewer`, `rail-fence`, `wildflowers`, `stump`, `boulder`                                                                                                                 | 1                                                                                                         |
| `birdhouse` (on a post), `photo-post` (a camera sign for a photo spot)                                                                                                                                       | 1                                                                                                         |
| `reeds`                                                                                                                                                                                                      | 1, **not solid**: place them at the water's edge or in the water                                          |
| `park-bench`, `trail-sign` (a carved trail map), `log`                                                                                                                                                       | 2                                                                                                         |
| `picnic-table`, `flower-bed`                                                                                                                                                                                 | 3                                                                                                         |
| `house-colonial`, `house-cape` (suburb)                                                                                                                                                                      | 5 wide × 3 deep, **tall**                                                                                 |
| `house-ranch`, `house-split` (with a garage)                                                                                                                                                                 | 6 wide × 3 deep, **tall**                                                                                 |
| `shop-red`, `shop-green`, `shop-blue`, `shop-gold` (lettered: one line)                                                                                                                                      | 4 wide × 2 deep, **tall**                                                                                 |
| `car-red`, `car-blue`, `car-silver`, `car-green` (nose to the right; `flip` for left)                                                                                                                        | 2                                                                                                         |
| `mailbox`, `hydrant`, `stop-sign`, `street-sign`, `picket-fence`, `hedge`, `garbage-bins`                                                                                                                    | 1                                                                                                         |
| `basketball-hoop`                                                                                                                                                                                            | 1, **tall**                                                                                               |
| `town-sign` (lettered: two lines), `neighborhood-sign` (lettered: two lines, between stone pillars)                                                                                                          | 3                                                                                                         |
| `zoo-fence` (an exhibit's front fence, on its ground; joins up tile to tile)                                                                                                                                 | 1, **not solid** (the ground behind it is)                                                                |
| `info-board` (an information board), `bamboo`                                                                                                                                                                | 1 (`bamboo` **tall**)                                                                                     |
| `acacia` (a savanna tree)                                                                                                                                                                                    | 1, **tall**                                                                                               |
| `climbing-frame` (logs and ropes)                                                                                                                                                                            | 2, **tall**                                                                                               |
| `zoo-sign` (lettered: two lines), `food-stall` (lettered: one line, **tall**, glows at night)                                                                                                                | 3                                                                                                         |
| `gift-shop` (lettered: one line)                                                                                                                                                                             | 5 wide × 2 deep, **tall**                                                                                 |
| `zoo-arch` (lettered: two lines), `lantern-gate` (lettered: two lines, glows)                                                                                                                                | 6, **not solid** and **tall**: walked under                                                               |
| `lion-lantern`, `panda-lantern` (glow)                                                                                                                                                                       | 2 (`lion-lantern` **tall**)                                                                               |
| `lantern-post` (glows), `lotus-lantern` (glows; **not solid**, place it on water)                                                                                                                            | 1 (`lantern-post` **tall**)                                                                               |
| `lantern-tree` (a tree of glowing flowers), `festival-sign` (lettered: two lines, glows)                                                                                                                     | 3 (`lantern-tree` **tall**)                                                                               |
| `lantern-tunnel` (an arch of lights to walk through)                                                                                                                                                         | 3, **not solid**, **tall**                                                                                |
| `dragon-lantern` (glows)                                                                                                                                                                                     | 8 wide × 2 deep, **tall**                                                                                 |
| `thompson-library` (lettered: one line)                                                                                                                                                                      | 18 wide × 4 deep, **tall**                                                                                |
| `ohio-stadium` (the rotunda and stands; lettered: one line)                                                                                                                                                  | 16 wide × 3 deep, **tall**                                                                                |
| `orton-hall` (with its bell tower), `campus-hall` (lettered: one line)                                                                                                                                       | 8 wide × 3 deep, **tall**                                                                                 |
| `university-hall` (with its clock tower)                                                                                                                                                                     | 10 wide × 3 deep, **tall**                                                                                |
| `campus-gate` (brick piers and an iron arch; lettered: two lines)                                                                                                                                            | 6, **not solid** and **tall**: walked under                                                               |
| `building-sign` (a hall's name; lettered: two lines), `direction-sign` (lettered: two lines)                                                                                                                 | 3                                                                                                         |
| `campus-bench`, `bike-rack`, `campus-map`, `lawn-blanket` (two students studying)                                                                                                                            | 2                                                                                                         |
| `buckeye` (**tall**), `campus-lamp` (with scarlet and gray banners, **tall**)                                                                                                                                | 1                                                                                                         |
| `lake-fountain`                                                                                                                                                                                              | 1, **not solid**: place it on water                                                                       |
| `geisel-library` (UC San Diego's library: a tower of floors widening upward, on struts)                                                                                                                      | 12 wide × 4 deep, **tall**                                                                                |
| `student-center` (lettered: one line)                                                                                                                                                                        | 12 wide × 3 deep, **tall**                                                                                |
| `campus-building` (a modern hall; lettered: one line)                                                                                                                                                        | 9 wide × 3 deep, **tall**                                                                                 |
| `trolley` (a red trolley car; stand it on `track`)                                                                                                                                                           | 8, **tall**                                                                                               |
| `trolley-shelter` (lettered: one line), `campus-sign`, `coast-sign` (lettered: two lines)                                                                                                                    | 3 (`trolley-shelter` **tall**)                                                                            |
| `cafe-coral`, `cafe-teal`, `cafe-yellow` (a cafe with a striped awning; lettered: one line)                                                                                                                  | 5 wide × 2 deep, **tall**                                                                                 |
| `patio-table` (under an umbrella, **tall**), `club-table` (flyers), `lifeguard-tower` (**tall**), `surfboards` (**tall**)                                                                                    | 2                                                                                                         |
| `eucalyptus`, `fan-palm`, `date-palm`, `jacaranda` (in bloom)                                                                                                                                                | 1, **tall**                                                                                               |
| `coast-railing` (an iron railing along a bluff; joins up tile to tile)                                                                                                                                       | 1                                                                                                         |
| `fairytale-castle` (pink walls, blue spires, an open gate in the middle; glows at night)                                                                                                                     | 16 wide × 5 deep, **not solid**, **tall**: see below                                                      |
| `storefront-pink`, `storefront-mint`, `storefront-blue`, `storefront-yellow` (a two-story shop; lettered: one line)                                                                                          | 5 wide × 3 deep, **tall**                                                                                 |
| `town-hall` (a cupola with a clock; lettered: one line)                                                                                                                                                      | 7 wide × 3 deep, **tall**                                                                                 |
| `train-station` (on the embankment, in front of the track; lettered: one line)                                                                                                                               | 9 wide × 2 deep, **tall**                                                                                 |
| `berm-tunnel` (a stone arch under the railroad)                                                                                                                                                              | 3 wide × 4 deep, **not solid**, **tall**: walked through                                                  |
| `ticket-booth` (lettered: one line), `ride-sign` (a marquee with bulbs; lettered: two lines)                                                                                                                 | 3 (`ticket-booth` **tall**)                                                                               |
| `churro-cart`, `popcorn-cart`, `ice-cream-cart`, `balloon-cart`                                                                                                                                              | 2, **tall**                                                                                               |
| `gas-lamp`, `flagpole` (the U.S. flag), `topiary` (all **tall**), `turnstile`                                                                                                                                | 1                                                                                                         |
| `carousel`                                                                                                                                                                                                   | 7 wide × 5 deep, a ride: see below                                                                        |
| `teacups`                                                                                                                                                                                                    | 6 wide × 4 deep, a ride                                                                                   |
| `rocket-spinner`                                                                                                                                                                                             | 5 wide × 5 deep, a ride                                                                                   |
| `snow-mountain` (a snowy peak at the park's edge)                                                                                                                                                            | 10 wide × 4 deep, **tall**                                                                                |
| `space-mountain` (a white ribbed dome with three spires; glows blue at night)                                                                                                                                | 9 wide × 4 deep, **tall**                                                                                 |
| `thunder-mountain` (red rock spires, a trestle and a mine train)                                                                                                                                             | 9 wide × 4 deep, **tall**                                                                                 |
| `haunted-mansion` (white, with columns and a cupola)                                                                                                                                                         | 7 wide × 3 deep, **tall**                                                                                 |
| `pirates-house` (pink, with iron lace balconies; lettered: one line)                                                                                                                                         | 6 wide × 3 deep, **tall**                                                                                 |
| `jungle-temple` (stone, with torches that glow at night)                                                                                                                                                     | 6 wide × 3 deep, **tall**                                                                                 |
| `jungle-boat` (a striped-canopy river boat), `river-raft` (a round raft): stand them on `water`                                                                                                              | 3 and 2, **not solid**                                                                                    |
| `park-gate` (two pylons and a band; lettered: two lines)                                                                                                                                                     | 7, **not solid**, **tall**: walked under                                                                  |
| `carthay-theatre` (a white theatre with a tower; lettered: one line, the marquee)                                                                                                                            | 8 wide × 3 deep, **tall**                                                                                 |
| `grizzly-peak` (a granite peak shaped like a bear, with pines and a stream)                                                                                                                                  | 10 wide × 4 deep, **tall**                                                                                |
| `pier-coaster` (a white lattice coaster with a loop)                                                                                                                                                         | 12 wide × 3 deep, **tall**                                                                                |
| `ferris-wheel` (its gondolas go round)                                                                                                                                                                       | 7 wide × 2 deep, **tall**, a ride                                                                         |
| `red-rocks` (red peaks like old cars' tail fins)                                                                                                                                                             | 12 wide × 3 deep, **tall**                                                                                |
| `drop-tower` (a tall industrial tower)                                                                                                                                                                       | 5 wide × 3 deep, **tall**                                                                                 |
| `seashell`, `sandcastle`, `tower-viewer` (a coin telescope, **tall**)                                                                                                                                        | 1                                                                                                         |
| `beach-umbrella` (only its pole is solid, **tall**), `beach-chairs`                                                                                                                                          | 2                                                                                                         |
| `dory` (a wooden boat on the sand), `beach-cruisers` (two bikes), `fish-market` (a striped stall, "FISH", **tall**)                                                                                          | 3                                                                                                         |
| `volleyball-net`                                                                                                                                                                                             | 5, **tall**                                                                                               |
| `pier-shack` (a little cafe with a sign, lit at dusk)                                                                                                                                                        | 5 wide × 2 deep, **tall**                                                                                 |
| `cottage-blue`, `cottage-yellow`, `cottage-mint`, `cottage-pink` (beach cottages, windows lit at dusk)                                                                                                       | 5 wide × 3 deep, **tall**                                                                                 |
| `noren`, `noren-red` (a curtain in a doorway), `wall-menu` (2); `wall-scroll` (1)                                                                                                                            | **Hanging**: not solid, lifted up the wall. Put a curtain on the `facade-base` row over a door's opening. |
| `shop-sign` (lettered: one line), `neon-sign` (glowing; lettered: one or two lines)                                                                                                                          | 3, **not solid**, lifted: hung on a shopfront                                                             |
| `name-sign` (a wide hanging board, lit; lettered: one or two lines)                                                                                                                                          | 4, **not solid**, lifted: hung on a shopfront                                                             |
| `red-lantern` (glows), `shop-window` (2, lit at night)                                                                                                                                                       | 1, **not solid**, lifted: hung on a shopfront                                                             |
| `menu-board` (a chalk board), `host-stand` (with a lucky cat)                                                                                                                                                | 1                                                                                                         |
| `stock-pots` (steaming, **tall**), `ramen-table` (two steaming bowls), `kimchi-jars`, `market-table`, `drinks-table`                                                                                         | 2                                                                                                         |
| `bbq-table` (a grill in the middle, smoking; **tall**), `skewer-grill` (smoking, **tall**)                                                                                                                   | 2                                                                                                         |
| `ramen-counter` (steaming bowls)                                                                                                                                                                             | 5                                                                                                         |
| `stools` (a row of five, in front of the counter)                                                                                                                                                            | 5, **not solid**                                                                                          |
| `sushi-belt` (a conveyor belt with plates going round)                                                                                                                                                       | 8 wide × 2 deep, a ride                                                                                   |
| `boba-stall`, `sweets-stall`, `coffee-stall`, `dumpling-stall` (lettered: one line; glow)                                                                                                                    | 4 wide × 2 deep, **tall**                                                                                 |
| `meal-counter` (lettered: one line; glows)                                                                                                                                                                   | 5 wide × 2 deep, **tall**                                                                                 |
| `dumpling-window` (a window onto a kitchen where cooks fold dumplings; glows)                                                                                                                                | 6, **hanging**: not solid, on a back wall                                                                 |
| `round-table` (bamboo steamers, steaming; with stools), `stove` (a pot simmering), `kitchen-sink`, `kitchen-table` (for two)                                                                                 | 2                                                                                                         |
| `cheesecake-case` (a glass case of cakes; glows)                                                                                                                                                             | 4                                                                                                         |
| `booth` (a booth with a table), `kitchen-counter` (things to cook on it)                                                                                                                                     | 3                                                                                                         |
| `fridge`                                                                                                                                                                                                     | 1, **tall**                                                                                               |
| `pot-rack` (pans hanging from a rail)                                                                                                                                                                        | 3, **hanging**: not solid, lifted up the wall                                                             |
| `burrito-bar`, `wing-shop`, `burger-stand`, `mezze-bar`, `wok-house`, `pho-house` (a restaurant front: its name on the sign along the roof, a lit window showing its food, a door; lettered: one line; glow) | 5 wide × 2 deep, **tall**                                                                                 |
| `taco-stand`, `korean-stall`, `mango-stall` (lettered: one line; glow)                                                                                                                                       | 5 wide × 2 deep, **tall**                                                                                 |
| `market-arch` (red pillars, lanterns; lettered: two lines)                                                                                                                                                   | 6, **not solid**, **tall**: walked under                                                                  |
| `gallery-wall` (a board of food photos; lettered: one line)                                                                                                                                                  | 6, **tall**                                                                                               |
| `path-lantern` (dark until it lights the way: see below)                                                                                                                                                     | 1, **tall**                                                                                               |
| `garden-gate` (an arch with bulbs, dark until it lights the way)                                                                                                                                             | 3, **not solid**, **tall**: walked through                                                                |
| `gazebo` (white, with a domed roof, lanterns and fairy lights; lit with the garden)                                                                                                                          | 5 wide × 3 deep, **tall**                                                                                 |
| `rose-arch` (an arch grown over with roses, bulbs among them; lit with the garden)                                                                                                                           | 3, **not solid**, **tall**: walked under                                                                  |
| `glowbells`, `glow-roses`, `moonflowers` (flowers that glow blue, pink and violet; put them on `bed`)                                                                                                        | 1, **not solid**                                                                                          |
| `fairy-lights` (a string of bulbs along a balustrade or hedge)                                                                                                                                               | 3, **not solid**                                                                                          |
| `memory-line` (photos pegged on a string between two posts, with bulbs)                                                                                                                                      | 4                                                                                                         |
| `floating-candles` (candles on lily pads; stand it on `water`)                                                                                                                                               | 3, **not solid**                                                                                          |
| `blossom-tree` (a cherry tree in flower)                                                                                                                                                                     | 3, **tall** (only its trunk is solid)                                                                     |
| `keepsake-racket`, `-skate`, `-leaf`, `-house`, `-giraffe`, `-buckeye`, `-palm`, `-castle`, `-shell`, `-boba` (on a pedestal)                                                                                | 1                                                                                                         |
| `telescope` (on a tripod), `book-stand` (an open book on a lectern, glowing)                                                                                                                                 | 1, **tall**                                                                                               |
| `stargazing-bench` (seen from behind, for watching the sky)                                                                                                                                                  | 2                                                                                                         |
| `carved-tree` (an old tree with a heart carved in its trunk, and initials as its `text`)                                                                                                                     | 3, **tall**                                                                                               |
| `folded-note` (a note under a stone), `tucked-photo` (a photo tucked in the grass)                                                                                                                           | 1, **not solid**                                                                                          |

A **wide prop**'s `x` is its leftmost tile. Its art is centered on its whole footprint.
A **deep prop** (a house, a shop) also covers rows above `y`: a house at `y` 11 stands on
rows 9–11, all solid, and she can walk behind it on row 8, where it fades so she stays
visible. Its `x`, `y` are still its front-left tile, and it must fit inside the map.
**Hanging props** go on the wall's face (a `backdrop` or `lobby-wall` tile); they are
drawn a few pixels up the wall and nobody bumps into them. One with an interaction is
used from the floor tile right in front of it, so give it `"from": ["up"]`.

**A solid prop's collision box** is usually smaller than its tiles (`body` in
`maps/props.ts`, standing on the prop's bottom edge; `propBody` in
`maps/collision.ts` works it out). She can stand in the part of a prop's tile its box
doesn't cover, say right beside a flower bed, and a spot saved there is used again on
Continue. Walking straight into the corner of a box or a wall, she slips up to 6 pixels
sideways past it (`utils/cornerNudge.ts`), so a lamp post in the middle of a path
doesn't catch her.

**The castle** stands on solid `stone` (its footing) except for two columns of a
walkable tile under its gate, so she walks in under the arch and out the back; it fades
when she is behind it. Put a moat in front (`water`, with `bridge` tiles at the gate) and
a `drawbridge` decal on the bridge. At night it is floodlit pink, with lamps in its
windows and a glowing rose window.

**Rides** turn by themselves: the `carousel`'s horses go round and up and down on gold
poles, the `teacups` go round with each cup spinning, and the `rocket-spinner`'s rockets
circle on arms, rising and dipping. The riders are drawn separately from the ride (see
`maps/rides.ts`); those on the far side pass behind its middle. The `ferris-wheel` is a
ride standing up (`upright` in `maps/rides.ts`): its gondolas go round its rim, hanging
from it, behind its legs and hub. The `sushi-belt` is a flat ride too: plates go round
it, passing behind the counter in its middle. A ride is solid all over, so nobody walks
behind its riders. With reduced motion they stop.

**Steam and smoke** rise by themselves from props that cook: the `stock-pots`, the
`ramen-counter`'s and `ramen-table`'s bowls, the `dumpling-stall`'s steamers, the
`coffee-stall`'s machine, the `meal-counter`, the `round-table`'s steamers, the
`stove`'s pot, the `korean-stall` and the `pho-house`'s kitchen vent steam; the
`bbq-table`, `skewer-grill`, `taco-stand` and the `wok-house`'s vent smoke. Where each wisp starts is set per kind in `maps/steam.ts`. Wisps
only rise near the view, and none rise with reduced motion. Nothing to add to the map.

**Lights along the way.** `path-lantern` and `garden-gate` are dark when she arrives.
They light up, with their glows, when a `light-the-way` step plays (chapter 10's finale:
the camera visits them nearest first), and once the chapter is complete they are lit on
every visit. Line the way on with them, ending at the gate on the `next` exit.

**The garden's lights** (`gazebo`, `rose-arch`, the glowing flowers, `fairy-lights`,
`memory-line`, `floating-candles` and the keepsakes) are lights along the way too, but
nothing tours them: on a map with `"reveal": true` they light up one after another,
nearest her first, the first time she arrives (see below), and they are lit on every
later visit. On a map without `reveal` they are simply lit. A non-solid prop on water
(`floating-candles`) is used from the bank: give it an interaction only where a walkable
tile is right next to it, with `from` facing the water.

### Lettering

Shops and signs say what their `text` says, in small pixel capitals (lowercase is
written as capitals): `"text": "ICE CREAM"` or `"text": ["WELCOME TO", "SOLON"]`.
Without `text` they show a default (`SHOP`, `WELCOME`, `WELCOME HOME`, `EXHIBIT`,
`SNACKS`, …). Each has room
for a set number of lines and pixels per line:

| Kind                                                           | Lines | Room per line             |
| -------------------------------------------------------------- | ----- | ------------------------- |
| `shop-…`                                                       | 1     | 54 px (about 13 letters)  |
| `town-sign`                                                    | 2     | 42 px (about 10 letters)  |
| `neighborhood-sign`                                            | 2     | 32 px (about 8 letters)   |
| `zoo-sign`                                                     | 2     | 44 px (about 11 letters)  |
| `food-stall`                                                   | 1     | 44 px (about 11 letters)  |
| `gift-shop`                                                    | 1     | 56 px (about 14 letters)  |
| `zoo-arch`                                                     | 2     | 84 px (about 21 letters)  |
| `lantern-gate`                                                 | 2     | 64 px (about 16 letters)  |
| `festival-sign`                                                | 2     | 44 px (about 11 letters)  |
| `thompson-library`                                             | 1     | 120 px (about 30 letters) |
| `ohio-stadium`                                                 | 1     | 64 px (about 16 letters)  |
| `campus-hall`                                                  | 1     | 72 px (about 18 letters)  |
| `building-sign`                                                | 2     | 40 px (about 10 letters)  |
| `campus-gate`                                                  | 2     | 72 px (about 18 letters)  |
| `direction-sign`                                               | 2     | 40 px (about 10 letters)  |
| `student-center`                                               | 1     | 96 px (about 24 letters)  |
| `campus-building`                                              | 1     | 64 px (about 16 letters)  |
| `trolley-shelter`                                              | 1     | 36 px (about 9 letters)   |
| `cafe-…`                                                       | 1     | 52 px (about 13 letters)  |
| `campus-sign`                                                  | 2     | 40 px (about 10 letters)  |
| `coast-sign`                                                   | 2     | 42 px (about 10 letters)  |
| `storefront-…`                                                 | 1     | 60 px (about 15 letters)  |
| `town-hall`                                                    | 1     | 56 px (about 14 letters)  |
| `train-station`                                                | 1     | 100 px (about 25 letters) |
| `ticket-booth`                                                 | 1     | 36 px (about 9 letters)   |
| `ride-sign`                                                    | 2     | 40 px (about 10 letters)  |
| `pirates-house`                                                | 1     | 52 px (about 13 letters)  |
| `park-gate`                                                    | 2     | 72 px (about 18 letters)  |
| `carthay-theatre`                                              | 1     | 72 px (about 18 letters)  |
| `pier-shack`                                                   | 1     | 44 px (about 11 letters)  |
| `shop-sign`                                                    | 1     | 36 px (about 9 letters)   |
| `neon-sign`                                                    | 2     | 30 px (about 7 letters)   |
| `name-sign`                                                    | 2     | 56 px (about 14 letters)  |
| `burrito-bar`, `wing-shop`, `burger-stand`, `mezze-bar`, …     | 1     | 62 px (about 15 letters)  |
| `taco-stand`, `korean-stall`, `mango-stall`                    | 1     | 66 px (about 16 letters)  |
| `boba-stall`, `sweets-stall`, `coffee-stall`, `dumpling-stall` | 1     | 50 px (about 12 letters)  |
| `meal-counter`                                                 | 1     | 66 px (about 16 letters)  |
| `market-arch`                                                  | 2     | 40 px (about 10 letters)  |
| `gallery-wall`                                                 | 1     | 60 px (about 15 letters)  |

A letter is 3 px wide plus a 1 px gap (`M`, `N` and `W` are 5 px, a space 2 px).
`npm run validate` reports text that is too long, says by how much, and warns about
characters the font doesn't have (letters, digits and `: . , ! ' - & / ? +` are fine).

### Decals

Decals are flat pictures, drawn by the game, laid at (`x`, `y`) in tiles: the top-left
corner of the picture. Ground decals lie on the floor, under everything that stands;
air decals float over everything as light.

| Kind               | Layer  | What                                                                                                            |
| ------------------ | ------ | --------------------------------------------------------------------------------------------------------------- |
| `court-lines`      | ground | The white lines of a whole court, 8 × 16 tiles, with 1 px to spare around the edge.                             |
| `loose-balls`      | ground | A few tennis balls left lying around.                                                                           |
| `light-pool`       | air    | The soft pool under a ceiling light (about 5 × 3 tiles); it glows gently.                                       |
| `light-shaft`      | air    | Daylight slanting in from a high window (about 4 × 8 tiles), with dust floating in it.                          |
| `rink-markings`    | ground | Faded hockey markings for a sheet of ice exactly 32 × 15 tiles; place it on the ice's top-left tile.            |
| `ice-glare`        | ground | A ceiling lamp's soft reflection in the ice (5 × 2 tiles); it glows gently.                                     |
| `footbridge`       | ground | A wooden footbridge with rails, for a crossing 2 tiles wide and 3 long; place it on its top-left tile.          |
| `fallen-leaves`    | ground | A few autumn leaves on the grass.                                                                               |
| `lily-pads`        | ground | Lily pads (one in flower), on water.                                                                            |
| `wildflower-patch` | ground | Little wildflowers in the grass.                                                                                |
| `street-glow`      | ground | A lamp post's warm pool of light on the ground (4 × 2½ tiles): place it 2 tiles left of the post and 1 tile up. |
| `hopscotch`        | ground | A chalk hopscotch grid, 1 × 3 tiles, for a sidewalk or driveway.                                                |
| `manhole`          | ground | A manhole cover, for a road.                                                                                    |
| `lantern-garland`  | air    | A string of little red and gold lanterns across a path, 3 tiles wide; they glow at night.                       |
| `drawbridge`       | ground | The lowered drawbridge (planks between low granite walls), for a 2 × 2 crossing; on its top-left tile.          |
| `bulb-garland`     | air    | A string of bulbs across a street, 7 tiles wide; they glow at night. Place it on a lamp's tile, 2 rows up.      |
| `beach-towel`      | ground | A striped towel on the sand, coral and white, 2 × 1 tiles.                                                      |
| `beach-towel-blue` | ground | Another towel, teal with a yellow band, 2 × 1 tiles.                                                            |
| `shells`           | ground | A few little shells on the sand.                                                                                |
| `footprints`       | ground | A trail of footprints across the sand; put several in a row.                                                    |
| `heart-plaza`      | ground | A round plaza of pale stone, 9 × 9 tiles, with a rose-colored heart in the middle; on its top-left tile.        |
| `star-stair`       | ground | The bottom of a stair of starlight, 2 × 4 tiles, glowing; over `star-stair` tiles where a stair arrives.        |

The glow and the dust stand still when reduced motion is on.

### Skaters

`"skaters": 3` puts three people skating laps around the ice in the background:
counterclockwise, each in their own lane and at their own pace, pushing and gliding.
They never block anyone: they swerve around her and him. They are generic looks defined
in `src/game/config/skaters.ts`, not characters from `characters.json`. Everyone on the
ice also gets a faint reflection. With reduced motion the skaters stand still.

### Routes

A route is a named line through the map that the two of them walk side by side (the
`walk` step in the content guide). It is a list of at least two points in tiles. A point
can be on a tile's middle (`8.5`) or between two tiles (`8`), which is where the middle of
a 2-wide path is:

```json
"routes": {
  "lakeside": [
    { "x": 30.5, "y": 12.5 },
    { "x": 43.5, "y": 12.5 },
    { "x": 43.5, "y": 24.5 }
  ]
}
```

They walk from the first point to the last, in straight lines with gently rounded turns.
She walks on the route's right, he on its left, about a tile apart. Keep the route in the
middle of a path, with room on both sides. `npm run validate` walks every route with
both of them and reports where one would bump into something. While they walk, collision
is off, so a route can't get them stuck, but it can make them walk through a fence.

### Birds, ducks, fireflies, leaves and light

- **Birds** (`"birds": 6`) hop and peck on open ground: tiles with nothing solid around
  them, away from the exits. When anyone comes close they fly off, up and away, and land
  somewhere else a few seconds later.
- **Gulls** (`"gulls": 6`) are birds that stand about on `sand`, flying off and landing
  like the others. On a map with both, the birds keep to the grass and the gulls to the
  sand.
- **Ducks** (`"ducks": 3`) paddle slowly about water tiles with water all round,
  keeping two tiles away from a `bridge`. They need water in the tileset.
- **Leaves** (`"leaves": true`) fall on a gentle, changing breeze, land and fade.
- **Fireflies** (`"fireflies": 16`) drift slowly about the screen, each blinking softly
  every few seconds. They come back in view when she walks on.
- **Light**: `"afternoon"` tints the scene warmly with a golden glow from the upper
  left; `"sunny"` is bright, clear midday light (California), barely tinted;
  `"sunset"` is a warm orange and pink evening with the sun going down low on the left
  and softly darkened corners; `"golden-hour"` is an evening sun low on the left, rosier, with gently darkened
  corners; `"sundown"` is the sun going down ahead, low over the sea, peach to violet
  (chapter 9); `"dusk"` is just after sunset, lavender and pink, with the lamps lit;
  `"night"` is a deep blue evening with a faint moonlight from the upper right
  and darker corners; `"lamplight"` is warm light indoors at night, lamps fully lit
  (chapter 10's restaurants, as a region's light); `"starlight"` is a clear night under
  the stars, cool blue and silver, with a soft glow from above (chapter 11's garden);
  `"enchanted"` is the same night made magical, rose and gold and brighter (the garden
  after the ending, as its `completedLight`). At night, **lanterns glow**: every prop or decal that glows (the
  lantern kinds above, food stalls, the garland) adds a soft colored light around
  itself, breathing gently (steady with reduced motion). By day the glows are off; at
  dusk they are most of the way on.
- A **region can have its own light** (`"light": "night"` on the region): when she has
  been in it a moment, the light fades to it over about a second and a half, and back
  when she leaves. Where she arrives, its light is there from the start. Chapter 5's
  lantern festival works this way: night behind the lantern gate, day in the rest of the
  zoo. Chapter 7 does it too: sunny on campus, sunset on the coast.
- A **map can change its light once its chapter is done**: `"completedLight": "night"`
  (chapter 8) holds from the moment the chapter is completed, and on every later visit.
  A region's own light still wins inside it.

None of them block anyone. With reduced motion there are no falling leaves or
fireflies, and birds and ducks stay still.

**Things that come from the map by themselves** (nothing to add):

- **Footsteps** sound like the ground tile under her feet: grass, gravel (`path`,
  `dirt`), sand, boards, stone or floor, carpet, the stair of starlight, and skates on
  ice. Each tileset's walkable tiles are listed with their sound in
  `src/game/audio/surfaces.ts` (a test fails if a new walkable tile has none). Gravel and
  sand also kick up a little dust.
- **Glints of light** come and go on `water` and `pool` tiles with water all round
  (not the sea, which has its own waves).
- **The night sounds**: where a place has evening ambience (the zoo's festival,
  Disneyland after its show, Newport after sunset), it plays whenever the light has its
  lamps mostly lit (`dusk`, `night`, `lamplight`, `starlight`, `enchanted`).
- **The music and ambience** are chosen by the place's id; see CONTENT_GUIDE, "Music and
  sounds".

### The sky over the sea (horizon)

A beach map with the sea along its top can show the sky above it:

```json
"horizon": { "rows": 6, "sun": 50, "island": 39, "afterSunset": "dusk" }
```

- `rows`: how many rows at the top are sky. They must all be sea (the check warns if
  she could walk into the sky). The horizon is the bottom of those rows.
- `sun`: the column the sun sits over, low above the horizon, with its path of glints
  on the water below it.
- `island` (optional): the column of an island on the horizon (Catalina, in chapter 9).
- `afterSunset` (optional): the light once the sun has set (for example `"dusk"`).

The sky is banded sunset colors, with clouds; a few gulls glide over the sea far off.
The sun goes down only when they sit together (the `sit` step): it sinks behind the
horizon over about 24 seconds while the sky fades to dusk and the light changes to
`afterSunset`, which then stays for the rest of the visit. With reduced motion the
glints and far gulls keep still. Put their `sit-her` and `sit-him` spots (see Spots)
close below the sun, so the whole sun shows above them, with them above the words;
`npm run validate` warns when they are too far down and says which row would work.

### The starry sky, motes and the garden lighting up

A night map can have a sky full of stars along its top, and other touches for a garden:

```json
"starrySky": 8,
"motes": 26,
"reveal": true
```

- `starrySky`: how many rows at the top are sky. Make them solid (`sky` tiles in the
  `garden` tileset; the check warns if she could walk into the sky). The sky is painted
  over them: a night of stars, the milky way, a crescent moon and far hills, with some
  stars twinkling over the night's light (so they shine) and now and then a shooting
  star. At the ending it grows brighter and the shooting stars come more often.
- `motes` (up to 40): little motes of light that rise slowly from the ground, sway and
  fade, all over the view.
- `reveal: true`: the first time she arrives, the garden starts dark, with no stars and
  no motes. Then the stars come out, the light changes from `night` to the map's own, and
  every light (the props that light the way) comes on one after another, nearest her
  first, with a sparkle here and there; the camera then goes to see him and comes back
  to her. Escape lights everything at once; with reduced motion it fades in. On later
  visits it is lit already.

With reduced motion the stars don't twinkle, no shooting stars fall, and the motes stay
hidden.

### Hidden stars, pets and the secret path

```json
"stars": [{ "id": "star-2", "x": 12, "y": 3 }],
"pets": [{ "kind": "kitten", "x": 40, "y": 19, "interaction": "kitten" }],
"secretPath": { "x": 18, "y": 8 }
```

- **`stars`**: the five hidden stars (their messages are in `secrets.json`), each on the
  tile where she finds it by walking onto it. A star is faint, glimmering only when she
  is within about 4 tiles. It must be on a walkable tile she can reach, and away from
  tall props and roofs that would hide it (the stars are drawn on the ground). Each id
  may be on one map only; the validator warns about a star on no map. They are on
  chapters 1, 3, 5, 7 and 9 now.
- **`pets`**: a little animal (`kitten`, the only kind) that sits and blinks at (`x`,
  `y`) until she uses its `interaction` once; from then on it follows a step behind her
  on that map, on every visit. Its tile must be walkable.
- **`secretPath`**: the hidden gate, on the chapter where the secret opens (the garden),
  given by its left tile: the gate is two tiles wide. The gate's row and every row above
  it, in both columns, must be walkable (`star-stair` tiles, which look like sky), up to
  a `secret` exit at the top. Until the secret opens, the gate stands closed with five
  dark star hollows and blocks the way; each star found lights a hollow. Once she has
  all five stars and has seen the ending, the camera goes to the gate, the hollows
  light, the gate opens and the stair lights up from the bottom to the top. The map
  needs a `secret` exit (the check warns otherwise).

The secret place, `next-chapter.json`, is a normal map using the `garden` tileset: an
island of meadow in `cloud`, with the sky along the top (`starrySky`), the stair arriving
at the bottom with the `star-stair` decal, and a `previous` exit back down. Its spots
`constellation-1` … `constellation-5` are the five stars of the constellation in the sky;
like `fireworks`, they needn't be walkable. `sit-her` and `sit-him` are on the bench.

### Walkways, students and squirrels

**Walkways** are paths drawn as lines, so they can run at any angle, like the
diagonals across the Oval. Each is a list of at least two points in tiles (halves
allowed, as for routes), a `width` in tiles (1–4, default 2) and a `paving`: `"brick"`
(the default) or `"concrete"` (pale slabs, as at UC San Diego):

```json
"walkways": [
  { "points": [{ "x": 38, "y": 12.5 }, { "x": 38, "y": 33 }, { "x": 38, "y": 54 }], "width": 2 },
  { "points": [{ "x": 24, "y": 22.5 }, { "x": 38, "y": 33 }, { "x": 52, "y": 43.5 }] }
]
```

The game paints them over the ground as smooth brick (or concrete) with a pale curb and
rounded ends. Over tiles of the same paving (`brick` or `concrete`) they paint nothing,
so a walkway runs into a plaza without a seam. They are paint only: everyone can walk on and off them as on grass. A point may
sit on the map's edge (`x` equal to its width), so a walkway can run off the map.

**Students** (`"students": 8`) walk the walkways. Walkways that share a point exactly
join there, and students choose a way at each junction, sometimes stopping for a moment.
They keep to the right, step aside for her, him and each other, and wait if someone
stands right in front of them; they never block anyone. Where a walkway ends without
joining another, students fade out (going into a building) and later fade in at an end
(coming out), so put those ends at a building's door (just under its front edge) or at
the trees. A few start inside. They are generic looks with backpacks, defined in
`src/game/config/students.ts`. With reduced motion they stand still.

**Visitors** (`"visitors": 16`, up to 16) walk the walkways the same way, as park
visitors in bright clothes, some holding a balloon that bobs above them
(`"balloons": false` for none, as at the night market). They are defined in
`src/game/config/visitors.ts`. A map can have both students and visitors. In
chapter 8 every walkway runs over brick, so they paint nothing and the visitors' routes
don't show. Walkways join only where they share a point, so a branch must start at one
of the other walkway's points (not partway along a segment).

**Squirrels** (`"squirrels": 5`) forage on grass and lawn tiles away from walkways and
roads, sit up now and then, bound a little way, and dash off across the grass when
anyone comes close. With reduced motion they keep still.

### Regions

`regions` name parts of a map, such as the two towns in chapter 4. When she walks into
one, its name appears for a couple of seconds at the top of the screen, with a line
either side. It shows when she has been in the new region for a moment, so stepping
back and forth over a border doesn't flash names, and not again until she has been in
another one. Where regions overlap, the first one listed wins. Outside every region,
nothing shows.

The pause menu's **Area Map** writes each region's name on the map (once per name, at
the middle of its biggest rectangle), and **Hint** names the region a memory is in
("around Mirror Lake"). Names that would overlap on the small map are left out, earlier
ones first, so list the most important regions first; a big region that covers the rest
(like a whole campus) is best listed last.

```json
"regions": [
  { "name": "Beachwood", "x": 0, "y": 0, "width": 40, "height": 42 },
  { "name": "Solon", "x": 40, "y": 0, "width": 40, "height": 42 }
]
```

### Animals

`animals` are the zoo's animals (and the festival's lion dancers). Each entry is a group
of one kind wandering a rectangle of tiles, its exhibit:

```json
"animals": [
  { "kind": "giraffe", "count": 3, "x": 4, "y": 41, "width": 11, "height": 7 },
  { "kind": "flamingo", "count": 5, "x": 20, "y": 32, "width": 8, "height": 5 }
]
```

Kinds: `giraffe`, `zebra`, `elephant`, `kangaroo`, `lemur`, `gorilla`, `red-panda`,
`tiger`, `flamingo`, `penguin`, `lion-dancers` and `sea-lion` (chapter 7's, on the
cove's rocks). `count` is 1–6 (default 1). Each
animal walks a little way, pauses, sometimes does its thing (grazes, raises its trunk,
sits up, sunbathes, rests on one leg, lies down, barks), and walks on, always inside its
rectangle. Kangaroos hop, and the lion dance prances about its stage. They stand only on
tiles with no solid prop, and keep out of water, except elephants and flamingos, which
wade. Animals have no collision of their own: make the exhibit's ground solid (see
"Exhibit ground") so she stays out. With reduced motion they stand still.

To show different animals, change a group's `kind`, and the matching `spot` step and
lines in the chapter's `content.json`.

### Spots

Spots are named places for scripted moments, so a scene never hard-codes a position. The
tennis rally uses `rally-her` (where she stands to hit) and `rally-him` (where he feeds
the balls from), across the net from each other. If a spot is missing, the rally falls
back to standing them in front of each other. A spot must be somewhere she could walk.

The **fireworks** step uses `fireworks-her` and `fireworks-him` (where they watch from,
side by side, facing the show) and `fireworks`, the middle of the show in the sky. The
`fireworks` spot is the one spot that needn't be walkable: put it just above whatever
they watch (in chapter 8, the castle's spires, over the carousel behind it). The camera
looks a little below it, so the bursts fill the top of the screen with the castle
below them, above the dialogue box. Without it the fireworks go off just above her,
and `npm run validate` warns.

The **sit** step uses `sit-her` and `sit-him`: where they sit side by side (him on her
right, so she leans on his shoulder), facing what they watch. On a map with a horizon,
put them under its sun (see above). Without `sit-her` they sit where she is, and
`npm run validate` warns.

### Exits

Walking into an exit travels to the neighbouring chapter, with a fade and the chapter's
title card. The `previous` exit is always open, so earlier chapters can be revisited.
A `secret` exit leads to the secret place: on the last chapter only, it opens with the
secret path (above) and until then simply isn't there (no arrow, no message). From the
secret place, its `previous` exit leads back to the top of the garden's stair. The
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

Adding a **tileset** means listing its tile names (and solid, ice and terrain ones) in
`maps/tilesets.ts` and a painter in `art/proceduralTextures.ts` (the club's is in
`art/clubTileset.ts`, the rink's in `art/rinkTileset.ts`, the park's in
`art/parkTileset.ts`, the suburb's in `art/suburbTileset.ts`, the theme park's in
`art/themeparkTileset.ts`, the garden's in `art/gardenTileset.ts`; painted terrain and curbs
are in `art/terrain.ts`). Adding a **prop kind** means its art (`art/clubProps.ts`,
`art/rinkProps.ts`, `art/parkProps.ts`, `art/suburbProps.ts`, `art/themeparkProps.ts`,
`art/resortProps.ts`, `art/beachProps.ts`, `art/gardenProps.ts`; a
ride's riders in `art/rideArt.ts` and `maps/rides.ts`), a collision box, a shadow
and optionally a width, a `depth`, `solid: false`, `tall`, a `lift` or `lettering` in
`maps/props.ts`. A lettered prop's painter takes its lines and goes in
`LETTERED_PAINTERS`. A **decal kind** needs a painter (`art/clubDecals.ts`,
`art/rinkDecals.ts`, `art/parkDecals.ts`, `art/suburbProps.ts`, `art/beachProps.ts`)
and an entry in `maps/decals.ts`. The beach's sky, sun and glints are in
`art/beachSky.ts`, and the pier's deck in `art/terrain.ts`. The garden's night sky is in
`art/starrySkyArt.ts` and `scenes/location/StarrySky.ts`, its motes in
`scenes/location/Motes.ts`. The stars, the gate, the stair, the kitten and the secret
place's props are in `art/secretArt.ts`; the systems that use them in
`scenes/location/HiddenStars.ts`, `SecretPath.ts`, `Pets.ts` and `SecretEnding.ts`.

`public/maps/mvrc.json`, `ice-skating.json`, `beachwood-park.json` and `cleveland.json`
keep their long
arrays one entry per line, so they stay readable and diff well. Prettier formats map
files like any other JSON.
