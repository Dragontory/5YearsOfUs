# Content guide

Everything personal in the game is in plain text files under `public/content/`: names,
dialogue, photos, captions, the title, the anniversary date, the anniversary letter and the
secret ending. **You never need to edit TypeScript to change any of it.**

Every placeholder looks like `[INSERT …]`. Replace them at your own pace: the game runs
fine with placeholders, and `npm run validate` tells you how many are left.

- [Where everything lives](#where-everything-lives)
- [Seeing your changes](#seeing-your-changes)
- [JSON in two minutes](#json-in-two-minutes)
- [Title and anniversary date](#title-and-anniversary-date)
- [Credits](#credits)
- [Characters](#characters)
- [Chapters, dialogue and memories](#chapters-dialogue-and-memories)
  - [Adding a memory](#adding-a-memory)
- [Finishing a chapter](#finishing-a-chapter)
- [Photos](#photos)
- [The anniversary card](#the-anniversary-card)
- [The handwritten letter](#the-handwritten-letter)
- [Hidden stars and the secret ending](#hidden-stars-and-the-secret-ending)
- [Easter eggs](#easter-eggs)
- [Music and sounds](#music-and-sounds)
- [Checking your content](#checking-your-content)
- [Saved progress](#saved-progress)
- [The journal and the chapter map](#the-journal-and-the-chapter-map)
  - [Hints and the area map](#hints-and-the-area-map)
- [Before you publish](#before-you-publish)
- [Privacy](#privacy)
- [Troubleshooting](#troubleshooting)

Publishing the game, and keeping some of it private, is covered in
[docs/deployment.md](docs/deployment.md).

## Where everything lives

```text
public/content/
├── game-config.json             Game title, anniversary date and credits
├── characters.json              Names, looks and optional portrait images
├── locations/
│   ├── 01-mvrc/
│   │   ├── content.json         This chapter's dialogue and memories
│   │   └── photos/              This chapter's photos
│   ├── 02-ice-skating/          (same layout for every chapter)
│   ├── 03-beachwood-park/
│   ├── 04-cleveland/
│   ├── 05-zoo/
│   ├── 06-ohio-state/
│   ├── 07-ucsd-san-diego/
│   ├── 08-disneyland/
│   ├── 09-newport-beach/
│   ├── 10-food/
│   └── 11-anniversary/
│       ├── content.json
│       ├── letter.json          The anniversary card and the handwritten letter
│       └── photos/
├── secrets/
│   ├── secrets.json             Hidden star messages and the secret ending's book
│   ├── content.json             The secret place, The Next Chapter (its lines)
│   └── photos/
└── sandbox/                     The development test area (not part of the story)

public/assets/audio/
└── audio.json                   Which music and sounds play (built in, off, or yours)
```

**Don't rename the chapter folders.** The game finds each chapter by its folder name, and
the validator warns if a folder doesn't match.

## Seeing your changes

- **While developing** (`npm run dev`): save the file and reload the page, then choose
  **Continue Adventure** (see [Saved progress](#saved-progress)). To skip the title and
  jump to any chapter, add `?location=` and its id to the address, for example
  `http://localhost:5173/?location=zoo` (development only).
- **On the published site:** commit and push to `main`, and the change goes live a
  minute or two later, as long as `npm run validate` finds no errors (see
  [docs/deployment.md](docs/deployment.md)). Content files are read when the game
  starts, so editing them in an already built `dist/` folder works too, without
  rebuilding.

All eleven chapters have their real environments, from the tennis club to the
anniversary garden. If a chapter's map ever fails to load, the game falls back to a
**temporary layout** built from its content: a grassy path with a board for each memory,
a sign for each object, and him standing near the start. It's plain, but it still shows
your text and photos. You can also try things
out in `public/content/sandbox/content.json`, which is not part of the story.

## JSON in two minutes

The content files are JSON: a strict but simple format.

```json
{
  "displayName": "Newport Beach",
  "intro": ["First page of narration.", "Second page."],
  "chapter": 9
}
```

- Text goes in **straight double quotes**: `"like this"`.
- Items in a list (`[ … ]`) and fields in an object (`{ … }`) are separated by
  **commas**, with **no comma after the last one**.
- Inside text, write a double quote as `\"`, or use curly quotes `“ ”`, which need
  nothing special. Apostrophes (`'`) and emoji are fine as they are.
- JSON has no comments. Fields starting with `_`, like `"_note": "…"`, are ignored by the
  game, so use them for notes to yourself.
- Use an editor that highlights mistakes, such as VS Code. It underlines a missing comma
  immediately.

A mistake never crashes the game: the broken part is skipped or replaced by a default,
and `npm run validate` tells you exactly where the problem is.

## Title and anniversary date

`public/content/game-config.json`:

```json
{
  "title": "Our Little World",
  "anniversaryDate": "[INSERT ANNIVERSARY DATE]",
  "credits": [ … see Credits below … ]
}
```

- `title` appears in the browser tab and, large, on the title screen. Keep it short
  enough for one line (about 20 characters).
- `anniversaryDate` is written however you like ("June 1, 2021", "1.6.2021", "five years
  ago today") and appears on the anniversary card and under "Happy 5 Years!" at the end
  (never on the title screen). Make it `""` to show no date.

## Credits

The Credits screen (on the title screen) starts with your own sections, from
`credits` in `game-config.json`:

```json
"credits": [
  { "heading": "Made with love by", "lines": ["[INSERT YOUR NAME]"] },
  { "heading": "For", "lines": ["[INSERT HER NAME]"] },
  { "heading": "Special thanks", "lines": ["[INSERT SPECIAL THANKS, OR DELETE THIS SECTION]"] }
]
```

- Each section has a `heading` and a list of `lines`. Add, reorder or remove sections
  freely; an empty list (`"credits": []`) shows only the technical credits.
- The technical credits (the code-drawn art, the font and its license, the libraries)
  always follow yours and are not edited here.

## Characters

`public/content/characters.json` has one entry per character. `her` (the player) and `him`
(the companion) are required. You can add others, such as a friend or a pet's owner, with
any lowercase id.

```json
"her": {
  "name": "[HER NAME]",
  "appearance": {
    "body": "female",
    "build": "regular",
    "skin": "#f3cfae",
    "eyes": "#2b1d2a",
    "hair": { "style": "long", "color": "#3b2c3e" },
    "top": { "style": "jacket", "color": "#c9433f", "inner": "#f4ead8" },
    "bottom": { "style": "jeans", "color": "#4f6fa6" },
    "shoes": "#5e4144",
    "skates": "#f2ede4"
  }
}
```

| Field          | Options                                                                                                    |
| -------------- | ---------------------------------------------------------------------------------------------------------- |
| `name`         | Shown in dialogue. Any text.                                                                               |
| `body`         | `female` (26 px tall) or `male` (28 px tall)                                                               |
| `build`        | Optional: `regular` (default) or `muscular` (broader shoulders and arms, same height; for the `male` body) |
| `hair.style`   | `long`, `bob`, `short`, `fluffy`                                                                           |
| `top.style`    | `sweater`, `tee`, `hoodie` (hood and drawstrings) or `jacket` (open, over a shirt)                         |
| `top.inner`    | Optional, for a `jacket`: the color of the shirt underneath (default off-white)                            |
| `bottom.style` | `pants`, `jeans` (faded at the knees), `joggers` (cuffed at the ankle), `skirt`, `shorts`                  |
| `skates`       | Optional: the color of the ice skates worn on the ice (default white for `female`, blue for `male`)        |
| `bag`          | Optional: a backpack in this color (the pack from behind, straps from the front); the students wear one    |
| colors         | Hex colors like `"#e98ea4"`. Shading is generated automatically                                            |

**Preview:** run `npm run dev` and open <http://localhost:5173/dev/characters.html>. It
shows both characters walking and skating in every direction, a height comparison, every
hairstyle, every top on both builds, every bottom and every portrait expression. Reload it after
saving.

Today she wears a red jacket over an off-white top with jeans, and he wears a pink
hoodie with black joggers, with the muscular build.

### Portrait images (optional)

Dialogue portraits are generated from the appearance above. To use your own pictures
instead (a drawing, or an edited photo), put the images in `public/content/portraits/`
and list them per expression:

```json
"her": {
  "name": "[HER NAME]",
  "appearance": { "…": "…" },
  "portraits": {
    "neutral": "portraits/her-neutral.png",
    "happy": "portraits/her-happy.png"
  }
}
```

Expressions: `neutral`, `happy`, `blush`, `surprised`, `sad`, `thinking`. Any you leave
out use `neutral`, and a missing file falls back to the generated portrait. Square images
work best; they are shown in a 40×40 game-pixel frame, so pixel art at 40×40 (or any
multiple of it) looks crispest.

## Chapters, dialogue and memories

Each chapter's `content.json` looks like this:

```json
{
  "id": "mvrc",
  "chapter": 1,
  "displayName": "Mayfield Village Racquet Club",
  "intro": ["[INSERT INTRODUCTION TO MVRC]"],
  "interactions": [
    {
      "id": "tennis-racket",
      "type": "memory",
      "title": "[INSERT MEMORY TITLE]",
      "date": "[INSERT DATE]",
      "steps": [
        { "type": "dialogue", "pages": ["[INSERT MEMORY ABOUT OUR FIRST TIME AT MVRC]"] },
        {
          "type": "photos",
          "photos": [{ "src": "photos/first-game.jpg", "caption": "[INSERT CAPTION]" }]
        }
      ]
    }
  ]
}
```

- **`id` and `chapter`**: leave these as they are.
- **`displayName`**: the place's name as shown in the game.
- **`intro`**: narration shown the first time she arrives (not on later visits). Use
  `[]` for none.
- **`interactions`**: everything the player can examine or talk to in this place.
- **`journeyOn`** (optional): how she travels on to the next chapter, shown as a short
  trip across the chapter map instead of going straight to the next title card:
  `"plane"`, `"car"` or `"lantern"`. Chapter 6 has `"journeyOn": "plane"` (Ohio to
  California) and chapter 10 `"lantern"`. See
  [The journey to California](#the-journey-to-california).

### Interactions

| Field      | Meaning                                                                         |
| ---------- | ------------------------------------------------------------------------------- |
| `id`       | Name used by the chapter's map. Lowercase letters, digits and dashes            |
| `type`     | `"memory"` (goes in the memory journal) or `"object"` (default)                 |
| `title`    | Memory title (memories only)                                                    |
| `date`     | Memory date label, written any way you like (memories only, optional)           |
| `hint`     | A line said first by the pause menu's **Hint** (memories only, optional)        |
| `required` | `true` or `false`: needed to finish the chapter? (see below)                    |
| `icon`     | Bubble shown above it: `talk`, `read`, `inspect` or `memory` (usually leave it) |
| `steps`    | What happens, in order                                                          |

**Keep the existing ids.** When a chapter's map is built, every interaction gets a place
on it by id. You can add new interactions at any time; the validator warns about any
that do not have a place on the map yet.

Memories become journal entries automatically: their title, date, photos and dialogue
text (see [The journal and the chapter map](#the-journal-and-the-chapter-map)).

### Adding a memory

A new memory needs two things: its words and photos in the chapter's `content.json`, and
a place on the chapter's map where she finds it.

1. **Write it.** Add an interaction to the chapter's `"interactions"` list, with a new
   id (lowercase letters, digits and dashes):

   ```json
   {
     "id": "first-snow",
     "type": "memory",
     "title": "Our first snow",
     "date": "December 2021",
     "steps": [
       { "type": "dialogue", "pages": ["The first time it snowed, we…"] },
       { "type": "photos", "photos": [{ "src": "photos/snow.jpg", "caption": "So cold!" }] }
     ]
   }
   ```

   Mind the commas between interactions (see [JSON in two minutes](#json-in-two-minutes)).
   It's required to finish the chapter unless you add `"required": false`. You can also
   give it a `"hint"` (see [Hints and the area map](#hints-and-the-area-map)).

2. **Put it on the map.** Each chapter's map is `public/maps/` plus the folder's name
   without its number (`05-zoo` → `zoo.json`, `04-cleveland` → `cleveland.json`). Find a
   spot: run `npm run dev`, walk to where it should be, and read **tile (x, y)** in the
   development overlay in the top-left corner (`` ` `` shows or hides it). Then add an
   area there to the map's `"areas"` list:

   ```json
   { "interaction": "first-snow", "x": 24, "y": 17, "width": 1, "height": 1 }
   ```

   She finds it standing on or right next to those tiles, and the bubble shows above it.
   To attach it to something you can see instead, add `"interaction": "first-snow"` to a
   prop in the map's `"props"` that doesn't have one, or add a new prop (the kinds are
   listed in [docs/maps.md](docs/maps.md#props)).

3. **Check it:** `npm run validate` confirms the memory is on the map and that she can
   walk to it. Then reload the game and find it.

To **remove** a memory, delete its interaction from `content.json` and its
`"interaction"` from the map (the validator points out any it can't match).

### Chapter 1: what is where

Chapter 1 has its real map: the tennis club, with a lobby and two indoor courts. Its
interactions, and where to find them:

| Id               | Type             | In the game                                                                |
| ---------------- | ---------------- | -------------------------------------------------------------------------- |
| `wall-photo`     | memory           | The framed photo on the lobby wall, left of the court door                 |
| `tennis-racket`  | memory           | The racket left on the bench beside the left court                         |
| `companion`      | object           | Him, waiting by the bench                                                  |
| `tennis-balls`   | object, optional | The basket of practice balls on the left court; ends with the tennis rally |
| `court-entrance` | object           | The court sign above the door from the lobby                               |
| `reception-desk` | object           | The front desk in the lobby                                                |
| `trophy-case`    | object           | The trophy case beside the court door                                      |

The two memories are required; everything else is optional. You can change any of their
words and photos, drop the mini-game step from `tennis-balls`, or mark more things
`"required": true`. Moving something to another spot in the club is a map change
(`public/maps/mvrc.json`, see [docs/maps.md](docs/maps.md)).

### Chapter 2: what is where

Chapter 2 has its real map: an indoor ice rink with a lobby, modeled loosely on
**Thornton Park Ice Arena** in Shaker Heights. Its signs say "Thornton Park Ice Arena",
banners for Shaker hockey and figure skating hang on the far wall with a hockey
scoreboard, and a "Friday Night Skate" board stands in the lobby. The inside of the
real arena isn't published anywhere, so the layout is a generic community rink; tell me
what you remember (or share photos) and it can be changed to match. The chapter's name
is `displayName` in `02-ice-skating/content.json`. On the ice she skates: speed builds
up gently and she glides a little after letting go. Its interactions:

| Id               | Type   | In the game                                                                      |
| ---------------- | ------ | -------------------------------------------------------------------------------- |
| `ice-skates`     | memory | The pair of skates on the bench beside the gate onto the ice                     |
| `photograph`     | memory | The photo spot (a snowy backdrop in a frame) by the tree in the lobby            |
| `companion`      | object | Him, on the ice by the gate; he asks, then you skate a lap together, then a line |
| `rental-counter` | object | The skate rental counter in the lobby                                            |
| `rink-entrance`  | object | The sign on the boards beside the gate                                           |

The two memories are required. If you'd rather not skate together, remove the
`skate-together` step from `companion` (and its line afterwards). Moving things is a map
change (`public/maps/ice-skating.json`, see [docs/maps.md](docs/maps.md)).

### Chapter 3: what is where

Chapter 3 has its real map: Beachwood Park on a sunny afternoon, with winding trails, a
pond and a creek with a footbridge. Its interactions:

| Id                 | Type   | In the game                                                                       |
| ------------------ | ------ | --------------------------------------------------------------------------------- |
| `park-bench`       | memory | The bench by the pond, north of the water (he waits beside it)                    |
| `scenic-viewpoint` | memory | The viewer on the stone lookout, south of the pond                                |
| `photograph`       | memory | The photo spot (a camera sign) by the path east of the pond, near the footbridge  |
| `companion`        | object | Him, by the bench: he joins her, then offers the walk round the pond, then a line |
| `trail-sign`       | object | The trail map by the path, just inside the entrance                               |
| `flower`           | object | The wildflowers east of the trail sign (with a sparkle)                           |

The three memories are required. **How the walk works:** the first time she talks to him,
he joins her (a `companion` step with `follow`) and walks with her from then on. The next
time, he suggests a walk: a `walk` step takes them both round the pond on the map's
`lakeside` route while its pages turn by themselves. After that, his last visit repeats.
If you'd rather skip the walk, remove the `walk` step from his second visit. Whether he
follows is not saved: on a later visit to the park he waits by the bench again.

### Chapter 4: what is where

Chapter 4 has its real map: a golden-hour evening in two suburbs joined by an avenue.
**Beachwood** is the west half and **Solon** the east. Each has a residential street of
houses with lawns, driveways and mailboxes, a row of shops on the avenue, street
corners, parked cars and lamp posts. Solon also has a small town green with a pond.
Fireflies come out over the grass. When she crosses from one town into the other, its
name appears at the top of the screen. Its interactions:

| Id                  | Type   | In the game                                                                    |
| ------------------- | ------ | ------------------------------------------------------------------------------ |
| `neighborhood-sign` | memory | The "Welcome Home" sign between stone pillars, on Solon's corner by the avenue |
| `storefront`        | memory | The cafe, first in Beachwood's row of shops, just across from the way in       |
| `photograph`        | memory | The photo spot (a camera sign) on Solon's green, west of the pond              |
| `companion`         | object | Him, on the sidewalk by his red car at the way in: he joins her, then a line   |
| `car`               | object | The red car parked at the curb by the way in                                   |
| `street-corner`     | object | The street sign at Beachwood's corner, where the side street meets the avenue  |
| `beachwood-sign`    | object | The "Welcome to Beachwood" sign just inside the way in                         |
| `solon-sign`        | object | The "Welcome to Solon" sign at the city line                                   |

The three memories are required. The houses, shops and streets are generic on purpose:
none is a real address or a particular house.

**Changing what the signs and shops say** is a map change, in
`public/maps/cleveland.json`: each sign or shop has a `text`, for example
`"text": ["WELCOME TO", "SOLON"]` or `"text": "ICE CREAM"`. The shop names (Cafe, Bakery,
Flowers, Books, Diner, Ice Cream, Market, Hardware) are only placeholders, so rename them
to places you went together if you like. Lettering is drawn in small capitals: a shop has
room for about 13 letters, a town sign for two lines of about 10, and the neighborhood
sign for two lines of about 8. `npm run validate` tells you if a name is too long. The
town names that appear on screen are the map's `regions`. See [docs/maps.md](docs/maps.md).

### Chapter 5: what is where

Chapter 5 has its real map: **Cleveland Metroparks Zoo** by day, with its **Asian Lantern
Festival** at night behind a lantern gate at the far end. She comes in through the
entrance arch at the bottom; the areas are named after the real zoo's, and each name
appears as she walks in: Welcome Plaza, African Savanna, Waterfowl Lake, African
Elephant Crossing, Asian Highlands, Wilderness Trek, Primate Forest, Australian Adventure
and the Asian Lantern Festival. Walking through the lantern gate, night falls and the
lanterns light up; walking back out, it is day again. The way on to chapter 6 is the
festival's east path, through the tunnels of light. Its interactions:

| Id               | Type   | In the game                                                                  |
| ---------------- | ------ | ---------------------------------------------------------------------------- |
| `giraffes`       | memory | Looking in at the giraffes, from the path along the savanna's south fence    |
| `red-pandas`     | memory | Looking in at the red pandas (Asian Highlands, top left)                     |
| `dragon-lantern` | memory | The green dragon lantern north of the path at Dragons Landing (the festival) |
| `photograph`     | memory | The photo spot (a camera sign) by the flower-lantern tree (the festival)     |
| `companion`      | object | Him, in the Welcome Plaza: he joins her, then a line                         |
| `zebras`         | object | Looking in at the zebras (the savanna's east half)                           |
| `elephants`      | object | Looking in at the elephants, from the path south of them                     |
| `kangaroos`      | object | Looking in at the kangaroos (Australian Adventure, top right)                |
| `lemurs`         | object | Looking across the lake at Lemur island, from its south bank                 |
| `gorillas`       | object | Looking in at the gorillas (Primate Forest)                                  |
| `tigers`         | object | Looking in at the tigers (Wilderness Trek)                                   |
| `flamingos`      | object | Looking at the flamingos in the lake's shallows, from its south bank         |
| `giraffe-info`   | object | The information board beside the savanna's sign: a short fact about giraffes |
| `lantern-info`   | object | The "Dragons Landing" sign at the festival                                   |
| `lion-dance`     | object | The lion dance on the festival stage                                         |
| `food-market`    | object | The "Food Market" stall by the festival gate                                 |
| `gift-shop`      | object | The gift shop on the lawn east of the Welcome Plaza                          |
| `snack-stand`    | object | The "Snacks" stall beside the gift shop                                      |
| `ice-cream`      | object | The "Ice Cream" stall beside it                                              |

The four memories are required. Every exhibit has an information board beside its sign
(`giraffe-info`, `zebra-info`, `elephant-info`, `kangaroo-info`, `lemur-info`,
`gorilla-info`, `red-panda-info`, `tiger-info`, `flamingo-info`). They already have short,
general facts about each animal (true of the species, nothing personal); change them
freely. Every animal's own interaction starts with a `spot` step (see
[Animal spotting](#animal-spotting) below).

**Changing the animals and exhibits** is a map change, in `public/maps/zoo.json`:

- **Which animals are where:** each entry in `animals` is one exhibit's animals:
  `{ "kind": "giraffe", "count": 3, "x": 4, "y": 41, "width": 11, "height": 7 }`. The
  kinds are `giraffe`, `zebra`, `elephant`, `kangaroo`, `lemur`, `gorilla`, `red-panda`,
  `tiger`, `flamingo`, `penguin` and `lion-dancers`. To show the animals you actually
  saw, change a `kind` (for example `"tiger"` to `"penguin"`), and change the matching
  interaction's `spot` step and lines in `content.json` to match. Up to 6 animals per
  exhibit.
- **Exhibit names** on the wooden signs are their `text`, for example
  `"text": ["AFRICAN", "SAVANNA"]` (two lines of about 11 letters). The names that
  appear on screen are the map's `regions`. The arch says
  `["CLEVELAND METROPARKS", "ZOO"]` and the gate `["ASIAN LANTERN", "FESTIVAL"]`; the
  food stalls and the festival signs are lettered the same way.
- `npm run validate` warns if a `spot` step names an animal the map doesn't show.

**About the real zoo:** the area names are the real zoo's, and so is the evening
lantern festival, which the zoo holds on summer nights (no zoo event called a Lunar New
Year festival was found). The festival here uses the imagery the two share: red
lanterns, dragons, guardian lions, a lion dance. The layout is an interpretation, not a
map of the zoo: it is much smaller, and only some exhibits are there. There are no
penguins at this zoo, so the penguin is drawn but not placed; use it if you saw penguins
somewhere else.

### Chapter 6: what is where

Chapter 6 has its real map: the **Ohio State campus** around the Oval, on a fall
afternoon. To keep the buildings facing the camera, the map is turned so that **up is
west**: Thompson Library is at the top, the right side is the north side of the Oval and
the left side the south side. She comes in from High Street at the bottom, through a
brick and iron gateway, and walks up the Long Walk. Each area's name appears as she
walks in: High Street, The Oval, Thompson Library, Ohio Stadium (top right), Orton Hall
(top left), Hagerty Hall, Mirror Lake (with Pomerene Hall), University Hall and Hayes
Hall. The way on to chapter 7 is the brick path at the top, between the library and the
stadium, by the "West to California" sign. Its interactions:

| Id                 | Type   | In the game                                                                             |
| ------------------ | ------ | --------------------------------------------------------------------------------------- |
| `thompson-library` | memory | The front of Thompson Library, at the top of the Long Walk                              |
| `the-oval`         | memory | A bench on the Oval, right of the Long Walk, below the middle                           |
| `mirror-lake`      | memory | Mirror Lake's right-hand shore, beside the walkway round it                             |
| `ohio-stadium`     | memory | The stadium's rotunda gate (top right)                                                  |
| `companion`        | object | Him, beside the Long Walk: he joins her, then a line                                    |
| `orton-hall`       | object | Orton Hall's name sign: a short fact about the building                                 |
| `university-hall`  | object | University Hall's name sign: a short fact                                               |
| `hayes-hall`       | object | Hayes Hall's name sign: a short fact                                                    |
| `campus-map`       | object | The campus map board beside the gateway                                                 |
| `studying`         | object | Two students on a blanket on the Oval, left of the Long Walk                            |
| `west-sign`        | object | The "West to California" sign by the way out: "WEST TO CALIFORNIA.", then a placeholder |

The four memories are required. The building signs have short, general, true lines
(nothing personal); change them freely.

**Changing the campus** is a map change, in `public/maps/ohio-state.json`:

- **Building names:** the library, stadium and the plain halls are lettered from their
  `text` (`"THOMPSON LIBRARY"`, `"OHIO STADIUM"`, `"HAGERTY HALL"`…), and the name signs
  from theirs (`["ORTON", "HALL"]`, two lines of about 10 letters). The gateway says
  `["THE OHIO STATE", "UNIVERSITY"]` and the way out `["WEST TO", "CALIFORNIA"]`. The
  names that appear on screen are the map's `regions`.
- **Walkways** are drawn from the map's `walkways`: each is a list of points (in tiles,
  halves allowed) and a width in tiles (1–4, default 2), for example
  `{ "points": [{ "x": 38, "y": 12.5 }, { "x": 38, "y": 54 }], "width": 2 }`. Walkways that
  share a point join there. Where a walkway ends without joining another, students go
  in and out (put those ends at a building's door, or at the trees).
- **How lively it is:** `"students": 8` (up to 10) and `"squirrels": 6` (up to 8).
  Students need walkways; `npm run validate` warns if there are none. Their looks are in
  `src/game/config/students.ts`, made from the same parts as her and him, each with a
  backpack.

**About the real campus:** the Oval, the Long Walk from the library to High Street, its
diagonal walks, the halls' sides of the Oval, Mirror Lake by Pomerene Hall and the
stadium by the river follow the real campus. The layout is an interpretation, not a
map: it is much smaller, only some buildings are there, and the buildings are
impressions drawn in code, with no university logos or marks.

### Chapter 7: what is where

Chapter 7 has its real map: **UC San Diego and La Jolla**, two areas joined by a trail.
North is up and the sea is on the left, as in life. She arrives at the **trolley stop**
at the bottom of campus. The campus is in bright sunshine:

- **Price Center**'s plaza is just above the trolley stop.
- **Library Walk** runs up from it, with student clubs' tables, to **Geisel Library**
  at the top.
- **Center Hall** is on the left and a lecture hall on the right.

A trail runs west through the **Eucalyptus Grove** to Coast Boulevard and the coast,
where the light turns to sunset:

- **La Jolla Shores** (the beach, top left);
- **La Jolla Cove** (a park on the bluff, with sea lions on the rocks below);
- **La Jolla Village** (three cafes, bottom left).

Each area's name appears as she walks in. The way on to chapter 8 is at the top of Coast
Boulevard, by the "North to Anaheim" sign. Walking back onto the trolley platform flies
her back to Ohio. Its interactions:

| Id                 | Type   | In the game                                                                       |
| ------------------ | ------ | --------------------------------------------------------------------------------- |
| `geisel-library`   | memory | The front of Geisel Library, at the top of Library Walk                           |
| `campus-walkway`   | memory | A bench on Library Walk, on its left, near the bottom                             |
| `cafe`             | memory | The coffee shop, the middle of the three cafes in La Jolla Village                |
| `scenic-viewpoint` | memory | The bluff at the cove, by the railing, looking out to sea                         |
| `companion`        | object | Him, on Price Center's plaza: he joins her, then a line                           |
| `geisel-sign`      | object | The "Geisel Library" sign: two short facts about the building                     |
| `price-center`     | object | Price Center's doors: what is inside                                              |
| `club-table`       | object | A student club's table on Library Walk                                            |
| `trolley-stop`     | object | The trolley shelter                                                               |
| `sea-lions`        | object | The bluff above the sea lions (top of the cove)                                   |
| `viewer`           | object | The coin-operated viewer on the bluff                                             |
| `taco-shop`        | object | The taco shop (left cafe)                                                         |
| `gelato`           | object | The gelato shop (right cafe)                                                      |
| `north-sign`       | object | The "North to Anaheim" sign on the beach: "NORTH TO ANAHEIM.", then a placeholder |

The four memories are required. The signs and shops have short, general, true lines
(nothing personal); change them freely. If your memories were somewhere else in San
Diego, rename the places (see below) and rewrite the lines.

**Changing the map** is a map change, in `public/maps/ucsd-san-diego.json`:

- **Names:** Price Center and the halls are lettered from their `text` (`"PRICE
CENTER"`, `"CENTER HALL"`, `"LECTURE HALL"`), the campus signs from theirs
  (`["GEISEL", "LIBRARY"]`, two lines of up to 10 letters) and the coast signs too
  (`["NORTH TO", "ANAHEIM"]`, `["LA JOLLA", "COVE"]`). The three cafes say `"TACOS"`,
  `"COFFEE"` and `"GELATO"` (up to about 10 letters); their awning colors are their
  kinds (`cafe-coral`, `cafe-teal`, `cafe-yellow`). The names that appear on screen are
  the map's `regions`.
- **The light:** the map's `"light": "sunny"`, and each coast region's
  `"light": "sunset"`. Change a region's light (or remove it) to change what she sees
  there.
- **Sea lions** are an animal group (`"kind": "sea-lion"`) on the cove's rocks; change
  `count` (up to 6) or remove the group.
- **Walkways** are concrete here: `"paving": "concrete"` on each.
- **How lively it is:** `"students": 8` (up to 10), `"squirrels": 3` and `"birds": 4`.

**About the real places:**

- Geisel Library's tower of floors widening upward, with its angled supports, is the
  real building's shape. It stands at the head of a canyon, north of Price Center, and
  Library Walk runs between them.
- The eucalyptus are the campus's most common tree.
- The Blue Line trolley has a stop on campus.
- La Jolla, the cove and its park on the bluff are part of the City of San Diego, next
  to campus.

The layout is an interpretation, not a map. The coast is really a couple of miles from
Geisel, only some buildings are here, and they are impressions drawn in code, with no
university logos or marks.

### Chapter 8: what is where

Chapter 8 has its real map: **Disneyland and California Adventure**, side by side,
joined along the bottom by the **Esplanade**. She arrives on the Esplanade (bottom left)
with him beside her. Disneyland is on the left, California Adventure on the right; each
is walked up from its gate.

**Disneyland**, going up from its turnstiles:

- the railroad's embankment, with **Main Street Station** on top, and a tunnel under it
  on either side;
- **Town Square**: City Hall, the flagpole, the balloon cart;
- **Main Street, U.S.A.**: shops on both sides, gas lamps and strings of bulbs;
- **Central Plaza**, in front of the castle: the churro cart, the photo spot, the
  castle's information board and the "Fireworks Tonight" sign;
- **Sleeping Beauty Castle**, over the moat: she crosses the drawbridge and walks
  through the gate into **Fantasyland**, with the carousel, the teacups, the snowy
  mountain and the ice cream cart;
- to the left (west): **Frontierland** (the red spires and mine train, top left), **New
  Orleans Square** (the mansion and the Pirates house) and **Adventureland** (the
  temple and the jungle river);
- to the right (east): **Tomorrowland**, with Space Mountain, the rocket ride and the
  popcorn cart.

**California Adventure**, going up from its gate:

- **Buena Vista Street**, with shops on both sides, and **Avengers Campus** to its
  right (the drop tower);
- **Carthay Circle**: the theatre with its tower. **Grizzly Peak** and its river are to
  the left, **Cars Land** and the red rocks to the right;
- behind the theatre, **Paradise Bay**, with a promenade along its shore, and across
  it **Pixar Pier**: the coaster, the Ferris wheel and a churro cart.

Each area's name appears as she walks in. The way on to chapter 9 is at the bottom right
of the Esplanade, by the "Newport Beach" sign; the way back to chapter 7 is at the bottom
left. Its interactions:

| Id                     | Type   | In the game                                                                 |
| ---------------------- | ------ | --------------------------------------------------------------------------- |
| `castle`               | memory | The castle, from the drawbridge                                             |
| `ride-entrance`        | memory | The "Carousel" sign in Fantasyland, left of the carousel                    |
| `photo-spot`           | memory | The photo spot (a post with a camera) on the right of Central Plaza         |
| `food-stand`           | memory | The churro cart on Pixar Pier, right of the Ferris wheel                    |
| `california-adventure` | memory | The shore of Paradise Bay, behind the theatre: face the water in the middle |
| `companion`            | object | Him, on the Esplanade: he joins her, then a line                            |
| `ticket-booth`         | object | The left ticket booth: "TICKETS.", a fact, then a placeholder               |
| `train-station`        | object | Main Street Station                                                         |
| `main-street`          | object | The cinema, the bottom-left shop on Main Street                             |
| `balloons`             | object | The balloon cart in Town Square                                             |
| `castle-plaque`        | object | The information board on the left of Central Plaza: three castle facts      |
| `fireworks-sign`       | object | The "Fireworks Tonight" sign in Central Plaza                               |
| `churros`              | object | The churro cart on the left of Central Plaza                                |
| `carousel`             | object | The carousel                                                                |
| `teacups`              | object | The teacups                                                                 |
| `snow-mountain`        | object | The snowy mountain                                                          |
| `ice-cream`            | object | The ice cream cart in Fantasyland                                           |
| `thunder-mountain`     | object | The red spires and mine train in Frontierland                               |
| `haunted-mansion`      | object | The white mansion in New Orleans Square                                     |
| `pirates`              | object | The pink "Pirates" house in New Orleans Square                              |
| `indiana-jones`        | object | The temple in Adventureland                                                 |
| `jungle-cruise`        | object | The "Jungle Cruise" sign by the river                                       |
| `space-mountain`       | object | The white dome in Tomorrowland                                              |
| `rocket-spinner`       | object | The rocket ride in Tomorrowland                                             |
| `popcorn`              | object | The popcorn cart in Tomorrowland                                            |
| `dca-gate`             | object | The information board by California Adventure's turnstiles                  |
| `carthay-theatre`      | object | The theatre at Carthay Circle                                               |
| `grizzly-river-run`    | object | Grizzly Peak (face it from beside its river)                                |
| `cars-land`            | object | The red rocks, from the road                                                |
| `world-of-color`       | object | The "World of Color" sign on the bay's shore                                |
| `incredicoaster`       | object | The coaster on Pixar Pier                                                   |
| `ferris-wheel`         | object | The Ferris wheel                                                            |
| `drop-tower`           | object | The tall tower in Avengers Campus                                           |
| `newport-sign`         | object | The "Newport Beach" sign: "TO NEWPORT BEACH.", then a placeholder           |

The five memories are required. Finding the last one plays the **fireworks** over the
castle, with a line from him and one from her (placeholders in the chapter's `finale`;
see [The finale](#the-finale)). After that, both parks are at night, and stay so on later
visits. The signs, rides and carts have short, general, true lines (nothing personal);
change them freely.

**Changing the map** is a map change, in `public/maps/disneyland.json`:

- **Names:** each shop is lettered from its `text` (up to about 14 letters, like
  `"ICE CREAM"`); its color is its kind (`storefront-pink`, `storefront-mint`,
  `storefront-blue`, `storefront-yellow`). City Hall says `"CITY HALL"`, the station
  `"MAIN STREET STATION"`, the gate `["CALIFORNIA", "ADVENTURE"]`, the theatre
  `"CARTHAY CIRCLE"` and the pink house `"PIRATES"`. The ride signs have one or two
  lines of up to about 9 letters (`["FIREWORKS", "TONIGHT"]`), and the coast sign two
  (`["NEWPORT", "BEACH"]`). Wide letters like M and W take more room; `npm run validate`
  says if a line is too long. The names that appear on screen are the map's `regions`.
- **The light:** `"light": "afternoon"` until the chapter is done, then
  `"completedLight": "night"`. Remove `completedLight` to keep it afternoon.
- **Where the fireworks go off:** the spot `fireworks` (a point in the sky, above the
  castle's spires), and where they watch from, `fireworks-her` and `fireworks-him`.
- **How lively it is:** `"visitors": 16` (up to 16) and `"birds": 6`.

**About the real places:**

- Disneyland opened on July 17, 1955. Main Street, U.S.A. was made to look like an
  American small town around 1900, and the railroad goes all the way around the park.
- Sleeping Beauty Castle is 77 feet tall; its stones get smaller toward the top, so it
  looks taller than it is. Its drawbridge has been lowered only twice: on opening day,
  and when Fantasyland reopened in 1983.
- King Arthur Carrousel has turned since 1955, and all its horses are jumpers. The
  Matterhorn's bobsleds have run since 1959. Fireworks have been set off over the castle
  since the 1950s.
- Big Thunder Mountain Railroad opened in 1979, the Haunted Mansion in 1969, Pirates of
  the Caribbean in 1967 (the last ride Walt Disney helped design) and Space Mountain in 1977. The Jungle Cruise opened with the park, and Indiana Jones Adventure in 1995.
- Disney California Adventure opened on February 8, 2001. Buena Vista Street and the
  Carthay Circle Theatre opened in 2012; the theatre recalls the Los Angeles movie
  palace where Snow White premiered in 1937.
- Grizzly River Run's rafts seat eight, and Grizzly Peak is shaped like a bear.
  Radiator Springs Racers opened in 2012, under peaks shaped like old Cadillacs' tail
  fins. World of Color has played on Paradise Bay since 2010, with almost 1,200
  fountains. The Incredicoaster opened in 2001 as California Screamin' and got its name
  in 2018. Guardians of the Galaxy – Mission: BREAKOUT! opened in 2017.

The layout is an interpretation, not a map: the real parks face each other across the
Esplanade, and each is much bigger, with many more rides. Everything is drawn in code as
an impression, with no Disney logos, characters, artwork or music.

**Talking to him.** An interaction with the id `companion` is what he says when she talks
to him in that chapter. In temporary layouts he is given it automatically; real maps place
it on him like any other interaction.

### Chapter 9: what is where

Chapter 9 has its real map: **Newport Beach** at sundown, with the sea to the north and
the sky above it. She arrives on **Balboa Boulevard**, the street along the bottom,
coming from chapter 8 on the left. From the street up:

- **Balboa Boulevard:** beach cottages, palms, and the "Newport Beach" sign (left end)
  and "Food, this way" sign (right end).
- **McFadden Square,** the brick square at the foot of the pier, with the "Newport
  Pier" sign and a surf shop.
- **The Boardwalk,** a promenade along the top of the beach, with a bench.
- **Newport Beach,** the sand: the dory boats and fish stall at the foot of the pier,
  the volleyball net (left), a lifeguard tower, umbrellas and towels, the sandcastle,
  and a little point of sand under the sun with their towel at its tip.
- **Newport Pier,** out across the sand and the sea to a T-shaped end with a little
  cafe and a coin telescope.

Each area's name appears as she walks in. The way on to chapter 10 is the right end of
the street, and the way back to chapter 8 the left end. Its interactions:

| Id                | Type   | In the game                                                                    |
| ----------------- | ------ | ------------------------------------------------------------------------------ |
| `pier`            | memory | The end of the pier, by the rail, on the right of the cafe                     |
| `shoreline`       | memory | The water's edge, between the pier and their towel                             |
| `seashell`        | memory | A big seashell on the sand, right of the footprints                            |
| `boardwalk`       | memory | The bench on the boardwalk                                                     |
| `companion`       | object | Him, on the street: he joins her; then the walk along the water; then a line   |
| `sunset`          | object | Their towel at the tip of the point: they sit together while the sun goes down |
| `newport-pier`    | object | The "Newport Pier" sign in McFadden Square: "NEWPORT PIER.", then a fact       |
| `dory-fleet`      | object | The dory fleet's fish stall at the foot of the pier: two facts                 |
| `dory`            | object | A dory on the sand by the stall                                                |
| `pier-cafe`       | object | The cafe at the end of the pier                                                |
| `catalina`        | object | The coin telescope at the end of the pier: Catalina Island                     |
| `lifeguard-tower` | object | The lifeguard tower right of the pier                                          |
| `volleyball`      | object | The volleyball net                                                             |
| `sandcastle`      | object | The sandcastle                                                                 |
| `welcome-sign`    | object | The "Newport Beach" sign: "NEWPORT BEACH.", then a placeholder                 |
| `food-sign`       | object | The "Food, this way" sign: "FOOD, THIS WAY.", then a placeholder               |

The four memories are required. Sitting together (`sunset`) is optional; its first
visit sits them for the sunset, and later visits sit them under the evening sky (see
the [sit step](#steps)). Put what you said, or would say, as the sun went down in its
pages. The walk along the water is his second visit (a [walk step](#steps) on the
`shoreline` route). The signs and objects have short, general, true lines (nothing
personal); change them freely.

**Changing the map** is a map change, in `public/maps/newport-beach.json`:

- **The sky:** `"horizon": { "rows": 6, "sun": 50, "island": 39, "afterSunset": "dusk" }`.
  `rows` is how many rows at the top are sky (they must all be sea). `sun` is the
  column the sun sets over (keep their towel under it), `island` the column of
  Catalina (leave it out for open sea), and `afterSunset` the light once the sun has
  set.
- **Where they sit:** the spots `sit-her` and `sit-him` (side by side, facing up), and
  the `sunset` area over the towel. Keep them close to the horizon: the check warns if
  the sun wouldn't show above the words.
- **The light:** `"light": "sundown"`.
- **Names:** the signs' `text` (`["NEWPORT", "PIER"]`, two lines of up to 10 letters)
  and the cafe's `"CAFE"` (up to about 8 letters). The names that appear on screen are
  the map's `regions`.
- **How lively it is:** `"gulls": 6` (up to 6) gulls on the sand.

**About the real place:**

- The McFadden brothers built the wharf that became Newport Pier in the late 1880s;
  today's pier replaced it around 1940.
- The Newport Dory Fishing Fleet was founded in 1891 at the foot of the pier, and its
  fishermen still sell their catch there. The market became a local historical landmark
  in 1969.
- Catalina Island is about 26 miles off and shows on the horizon on a clear day.

The layout is an interpretation: a short stretch of the beach, with the sun and Catalina
placed for the view. The buildings are impressions drawn in code.

### Chapter 10: what is where

Chapter 10 has its real map: **your food places**, along a street at night. Each place
is one of the restaurants you named; its name is plain lettering on its sign (no logos,
and the names belong to their owners). The pictures are impressions of each kind of
food, not of the real restaurants. She arrives under the red "NIGHT MARKET" arch at the
bottom left, coming from chapter 9. Along the top, five rooms, walked into through the
doorway in each shopfront and warm with lamplight inside. Left to right:

- **Ramen Nagi:** a counter with stools and steaming bowls, stock pots, two tables, red
  lanterns and a wall menu.
- **Din Tai Fung:** a window onto the kitchen where cooks fold dumplings, a wall menu and
  four round tables with bamboo steamers.
- **Korean BBQ:** three tables with grills, kimchi jars and a wall menu.
- **The Cheesecake Factory:** a glass case of cheesecakes and three booths.
- **The Kitchen:** where you made food together: a fridge, a stove with a pot on it, a
  counter with things to cook, a sink, pots hanging above and a little table for two.

Then **The Photo Wall**, a courtyard with the "FOOD MEMORIES" board. Below the rooms,
along the street from the arch, nine places, each with its name on its sign: the
**taco stand**, **In-N-Out**, **Chipotle**, **Wingstop**, a **Korean food** stall (just
below Korean BBQ), **Pho Lee**, **Chef Fei**, **Brassica** and **Mango Mango**; tables
in front of them, and a little plaza with more tables at the end. To the east is **The
Garden Path**, dark, with lanterns along it up to a garden gate: the way on to chapter 11. The way back to chapter 9 is under the arch. Its interactions:

| Id                   | Type   | In the game                                                       |
| -------------------- | ------ | ----------------------------------------------------------------- |
| `ramen-nagi`         | memory | The counter in Ramen Nagi (standing at the stools)                |
| `din-tai-fung`       | memory | The top-left round table in Din Tai Fung                          |
| `korean-bbq`         | memory | The top-left table in Korean BBQ                                  |
| `cheesecake-factory` | memory | The cheesecake case in The Cheesecake Factory                     |
| `kitchen`            | memory | The counter in The Kitchen                                        |
| `taco-stand`         | memory | The taco stand, first along the street                            |
| `in-n-out`           | memory | In-N-Out, from the street in front                                |
| `chipotle`           | memory | Chipotle                                                          |
| `wingstop`           | memory | Wingstop                                                          |
| `korean-food`        | memory | The Korean food stall (Korean food other than barbecue)           |
| `pho-lee`            | memory | Pho Lee                                                           |
| `chef-fei`           | memory | Chef Fei                                                          |
| `brassica`           | memory | Brassica                                                          |
| `mango-mango`        | memory | The Mango Mango stall, last along the street                      |
| `companion`          | object | Him, beside her at the arch: he joins her; then a line            |
| `kitchen-stove`      | object | The stove in The Kitchen: his line, the meal game, his line after |
| `food-gallery`       | object | The "FOOD MEMORIES" board on the photo wall: the food photos      |
| `ramen-menu`         | object | The wall menu in Ramen Nagi: a line, then a placeholder           |
| `ramen-table`        | object | The upper table in Ramen Nagi                                     |
| `ramen-board`        | object | The chalk board outside Ramen Nagi                                |
| `dumpling-window`    | object | The dumpling window in Din Tai Fung                               |
| `dtf-menu`           | object | The wall menu in Din Tai Fung                                     |
| `dtf-table`          | object | The top-right round table in Din Tai Fung                         |
| `bbq-menu`           | object | The wall menu in Korean BBQ                                       |
| `kimchi-jars`        | object | The kimchi jars in Korean BBQ                                     |
| `bbq-board`          | object | The chalk board outside Korean BBQ                                |
| `cheesecake-booth`   | object | The top booth in The Cheesecake Factory                           |
| `cheesecake-board`   | object | The chalk board outside The Cheesecake Factory                    |
| `fridge`             | object | The fridge in The Kitchen                                         |
| `kitchen-table`      | object | The little table in The Kitchen                                   |
| `street-table`       | object | The table in front of the taco stand                              |
| `drinks-table`       | object | The table with drinks in front of In-N-Out                        |

All fourteen memories are required, and each is titled with its place's name; put your
memory of that place in each (its date, words and photo are placeholders). To make one
optional, add `"required": false` to it; to drop a place, remove its memory here and its
prop from the map (or change the prop to a plain one without `"interaction"`). The meal
and the photo wall are optional. The meal's courses, dishes and his answers are in the
`kitchen-stove` interaction (see [Making a meal together](#steps)); the photo wall's
photos are in `food-gallery` (see [A photo gallery](#steps)). The menus, boards, tables
and the fridge have short, general lines (nothing personal); change them freely.

When the last memory is found, the chapter's `finale` plays: his line, then the
lanterns along the garden path light one by one while his hint at one last place shows
(a [light-the-way step](#steps)). Through the gate, a paper lantern drifts across the
chapter map to the last stop (`"journeyOn": "lantern"`, see
[The journey to California](#the-journey-to-california)).

**Changing the map** is a map change, in `public/maps/food.json`:

- **Names as she walks in, on the area map and in hints:** the map's `regions`. The
  rooms are `"Ramen Nagi"`, `"Din Tai Fung"`, `"Korean BBQ"`, `"The Cheesecake
Factory"` and `"The Kitchen"`; each place on the street has a small region of its own
  over its front (`"Taco Stand"`, `"In-N-Out"`, …), used by the area map and the hints;
  then `"The Photo Wall"`, `"The Night Market"` and `"The Garden Path"`.
- **The signs:** over each room's door, the `text` of its `name-sign` (one or two lines
  of about 14 letters, like `["THE CHEESECAKE", "FACTORY"]`), and Korean BBQ's
  `neon-sign` (`["KOREAN", "BBQ"]`, two lines of about 7). Along the street, each
  place's `text`: the restaurant fronts about 15 letters (`["CHIPOTLE"]`), the stalls
  about 16 (`["MANGO MANGO"]`). The arch is two lines of about 10 letters
  (`["NIGHT", "MARKET"]`), the photo wall one line of about 15 (`["FOOD MEMORIES"]`).
  Wide letters like M and W take more room; the check warns if a name doesn't fit.
- **The light:** `"light": "night"` outside; each room's region has
  `"light": "lamplight"`.
- **The crowd:** `"visitors": 14` (up to 16), and `"balloons": false` so they don't
  carry balloons here.
- **Swapping what a place is** (a different restaurant on the street, say) means
  changing its prop's kind and `text`: the fronts are `taco-stand`, `burger-stand`,
  `burrito-bar`, `wing-shop`, `korean-stall`, `pho-house`, `wok-house`, `mezze-bar` and
  `mango-stall`, and any can carry any name. See [docs/maps.md](docs/maps.md) for all
  the kinds.

### Chapter 11: what is where

Chapter 11 has its real map: **an anniversary garden** at night, "Somewhere Just for Us".
She arrives at the bottom of **The Rose Walk**, coming from chapter 10's garden gate. The
first time, the garden is dark: then its lights come on one after another, nearest her
first (the lanterns, the glowing flowers, the rose arches, the fairy lights, the gazebo),
the stars come out, and the camera goes to see him waiting before coming back to her
(Escape lights everything at once). Then the intro. On later visits it is lit already.

- **The Rose Walk:** a path between hedges and glowing flower beds, under three rose
  arches, up to the plaza.
- **The Heart of the Garden:** a round stone plaza with a heart at its middle, where he
  waits; a gazebo behind it; and around it **ten keepsakes on pedestals**, one from each
  chapter, numbered 1 to 10: a tennis racket, an ice skate, an autumn leaf, a little
  house, a giraffe, a buckeye, a palm tree, a castle, a seashell and a cup of boba.
- **The Starlit Terrace:** along the top, under the night sky, with fairy lights on the
  balustrade and two benches.
- **The Memory Line:** to the west, photos pegged on a string between two posts (the
  final photo gallery), blossom trees and a bench.
- **The Lantern Pond:** to the east, candles floating on the water, roses round it and a
  bench.

There is no way forward (it is the last chapter); the way back to chapter 10 is at the
bottom. Its interactions:

| Id                           | Type   | In the game                                                       |
| ---------------------------- | ------ | ----------------------------------------------------------------- |
| `companion`                  | object | Him, after the ending: his line, then the ending again (a choice) |
| `keepsake-1` … `keepsake-10` | object | The keepsakes: a line, then that chapter's memories she found     |
| `memory-line`                | object | The photos on the string: a line, then the final photo gallery    |
| `gazebo`                     | object | The gazebo                                                        |
| `pond`                       | object | The candles on the pond (from the bank below them)                |
| `terrace-bench`              | object | The left bench on the terrace                                     |
| `blossom-bench`              | object | The bench under the blossom trees                                 |
| `pond-bench`                 | object | The bench by the pond                                             |

**Nothing here is required**, so there's no heart counter: the chapter is finished by
the ending (below). The keepsakes' lines just describe them; add a page of your own to any
of them, or change the chapter number in its `memories` step. The memory line's photos
are a [gallery step](#steps) (up to 12): put your favourite photos there, in
`11-anniversary/photos/`.

**The ending** is the chapter's `"ending"`: what they say when she reaches him, while
they look at the stars, and after the card. See [The ending](#the-ending).

**Changing the map** (`public/maps/anniversary.json`): the region names are the map's
`regions`; the light is `"starlight"`, turning `"enchanted"` (brighter, rose-gold) once
the ending has been seen (`"completedLight"`). `"starrySky": 8` is how many rows of sky
there are at the top, `"motes": 26` the motes of light drifting up, `"fireflies": 18`, and
`"reveal": true` makes it light up the first time. See [docs/maps.md](docs/maps.md).

### Steps

**Dialogue:**

```json
{
  "type": "dialogue",
  "speaker": "him",
  "expression": "happy",
  "pages": [
    "Each page is one piece of text.",
    { "speaker": "her", "expression": "blush", "text": "A page can switch speaker." }
  ]
}
```

- `speaker`: `"her"` or `"him"` (or another character id) shows their name and
  portrait. Any other text, like `"Receptionist"`, shows just that name. Leave it out for
  narration.
- `expression`: `neutral` (default), `happy`, `blush`, `surprised`, `sad`, `thinking`.
- **Write as much as you like on a page.** Text that doesn't fit in the box continues
  on the next page automatically.

**Photos:**

```json
{
  "type": "photos",
  "photos": [
    { "src": "photos/beach.jpg", "caption": "Our first sunset", "alt": "Us on the pier" },
    { "src": "photos/beach-2.jpg" }
  ]
}
```

Inside a memory, the photos use the memory's title and date. You can give a photos step
its own `"title"` and `"date"` instead. Several photos can be browsed one by one. See
[Photos](#photos) for the files themselves.

**Effects:** `{ "type": "effect", "effect": "shake" }` (shake the object) or
`"sparkle"` (sparkles around it).

**Mini-game:** `{ "type": "minigame", "game": "tennis", "balls": 5 }` starts a short,
forgiving tennis rally: he feeds her balls across the net and she swings (E / Space, or
a tap) as each ball meets the shrinking ring. `balls` is optional (1–10, default 5). The
first balls come slowest, the timing window is generous, a miss just brings the next
ball, and she can stop at any time with Escape or the Stop button.

**Skating together:** `{ "type": "minigame", "game": "skate-together", "laps": 1 }` (on a
map with ice, such as chapter 2). She skates around the rink any way she likes, in
either direction, while he skates beside her. Hearts fill as she goes around; after the
lap(s) they glide to a stop together and the next step follows. `laps` is optional (1–3,
default 1). It only starts if she is on the ice with him; she can stop at any time with
Escape, the Stop button, or by stepping off the ice.

**Walking with him:** `{ "type": "companion", "action": "follow" }` makes him walk with
her from then on (a few steps behind, stopping when she stops); `"stay"` makes him wait
where he is. "Walking together" appears briefly when he joins. It needs him on the
chapter's map.

**Walking side by side:**

```json
{
  "type": "walk",
  "route": "lakeside",
  "speaker": "him",
  "expression": "happy",
  "pages": ["[INSERT WHAT YOU TALK ABOUT ON THE WALK, PART 1]", "…"]
}
```

The screen fades, and they reappear at the start of the map's route (here `lakeside`, see
[docs/maps.md](docs/maps.md)). They walk it together side by side while the pages turn by
themselves: each page stays long enough to read it, and pressing interact (or a tap)
turns it sooner. The last page waits to be closed. At the end of the route they stop and
face each other, and he walks with her afterwards. `speaker` and `expression` work like a
dialogue step, and pages can switch speaker the same way. Escape ends the walk early.
Like mini-games, a walk is optional and nothing is lost by stopping it.

**Fireworks:**

```json
{
  "type": "fireworks",
  "pages": [
    { "speaker": "him", "text": "[INSERT WHAT HE SAYS DURING THE FIREWORKS]" },
    { "speaker": "her", "text": "[INSERT WHAT SHE SAYS DURING THE FIREWORKS]" }
  ]
}
```

The screen fades, and she and he stand at the map's `fireworks-her` and `fireworks-him`
spots. The camera rises to the sky over the `fireworks` spot, night falls, and a show of
about 15 seconds plays, ending with a heart. The pages appear once the show is under
way and turn by themselves while it plays; the last one waits to be closed. Afterwards
the camera comes back to her and he walks with her. `speaker` and `expression` work like a
dialogue step; leave out `pages` for a show without words. Escape ends it early. It's
meant for a chapter's [finale](#the-finale), but works in any interaction.

**Sitting together:**

```json
{
  "type": "sit",
  "speaker": "him",
  "pages": ["[INSERT WHAT YOU TALK ABOUT AS THE SUN GOES DOWN, PART 1]", "…"]
}
```

The screen fades, and she and he sit side by side at the map's `sit-her` and `sit-him`
spots (or where she is, if the map has none); after a moment she leans on his
shoulder. On a map with a sky (`horizon`, chapter 9), the camera looks up at the sun and
it sets over about 24 seconds, the sky turning to dusk; it stays dusk for the rest of
the visit. Elsewhere they sit quietly for a while. The pages appear once they're
sitting and turn by themselves; the last one waits to be closed. Then they get up and he
walks with her. `speaker` and `expression` work like a dialogue step; leave out `pages`
to sit without words. Escape gets them up early.

**Making a meal together** (a mini-game):

```json
{
  "type": "minigame",
  "game": "meal",
  "title": "Make a meal together",
  "courses": [
    {
      "name": "Something warm",
      "choices": [
        { "dish": "ramen", "name": "Ramen", "says": "[INSERT WHAT HE SAYS IF YOU PICK RAMEN]" },
        { "dish": "curry", "name": "Curry rice" }
      ]
    }
  ]
}
```

A panel shows one course at a time; she picks a dish (← → and E, or a tap) and it lands
on the tray, and his `says` line for that dish appears. After the last course: "Your meal
is ready!", and E or a tap ends it, so the next step (his line about it, say) follows.
There's nothing to get wrong, and Escape or Stop leaves at any time.

- `courses`: 1–5 courses, each with a `name` and 2–4 `choices`.
- Each choice: a `dish` (the picture), and optionally a `name` (default: the dish's usual
  name) and `says` (his answer; leave it out for none).
- The dishes: `ramen`, `sushi`, `dumplings`, `bibimbap`, `tteokbokki`, `fried-chicken`,
  `kimbap`, `onigiri`, `curry`, `boba`, `coffee`, `matcha`, `fruit-tea`, `cake`, `mochi`,
  `ice-cream`, `taiyaki`, `bingsu`. A dish's picture stays the same whatever you call it,
  so "Tonkotsu" can be a `ramen`, "Iced latte" a `coffee`.
- `title` (optional): the panel's heading.

**A photo gallery:**

```json
{
  "type": "gallery",
  "title": "[INSERT GALLERY TITLE]",
  "photos": [
    { "src": "photos/dinner.jpg", "caption": "[INSERT CAPTION]" },
    { "src": "photos/dessert.jpg", "caption": "[INSERT CAPTION]" }
  ]
}
```

A grid of up to 12 photos with their captions. She picks one (arrows and E, or a tap) to
see it full size in the photo viewer, then comes back to the grid; Escape or ✕ closes it.
Photos are written like a [photos step](#steps)'s. Inside a memory, the title defaults
to the memory's. For more than 12, use a second gallery.

**Lighting the way:**

```json
{
  "type": "light-the-way",
  "speaker": "him",
  "pages": ["[INSERT A HINT THAT THERE IS ONE LAST PLACE TO GO]"]
}
```

The camera glides to the lanterns along the way on (`path-lantern` and `garden-gate`
props on the map) and lights them one by one, nearest first, while the pages show; then
it comes back to her. With reduced motion they all light at once, and Escape hurries it.
Once the chapter is complete, those lanterns are lit on every visit anyway. It's meant
for a [finale](#the-finale) (chapter 10's), and needs the lanterns on the map (the check
warns otherwise); `speaker` and `expression` work like a dialogue step, and `pages` can
be left out.

**A chapter's memories:**

```json
{ "type": "memories", "chapter": 3 }
```

The memories she has found in that chapter (1–10), as a [gallery](#steps): each memory's
photos, captioned with its title (a memory without photos shows the "photo coming soon"
picture). Memories not found yet stay hidden; with none found, a line says so. `title`
(optional) is the gallery's heading; by default it's the chapter's name. The keepsakes in
chapter 11 use it.

**The ending:** `{ "type": "ending" }` (nothing else to set). It belongs to the chapter
that has an `"ending"` (chapter 11), on his interaction. Before the ending has been seen
it plays it; afterwards it asks: **Watch it again**, **Read the card** or **Stay a
while**. The check warns if a chapter has the step but no ending, or an ending but no
step (it couldn't be watched again).

### Animal spotting

**Spotting:** `{ "type": "spot", "animal": "giraffe" }` ticks an animal off the chapter's
spotting card the first time it runs. A card with a picture of every animal to spot
appears at the top of the screen ("Spotted: Giraffes, 1 of 9 animals"): spotted animals
in color, the rest as dark shapes. A paw counter appears beside the hearts in the corner
of any chapter with spot steps. Once every animal is spotted, "Every animal spotted!"
shows and the paw turns gold.

- `name` is optional: what the card calls it (default: the animal's name, like
  `"Giraffes"` or `"Red pandas"`).
- The card lists every animal named by a `spot` step, once each, in the order they
  appear in `content.json`. To leave an animal out, remove its `spot` step.
- Spotting is optional: it never counts toward finishing the chapter. Spotted animals are
  saved, like collected memories.
- Put the `spot` step first in an interaction, so the card shows while she looks.

Mini-games are always optional: they don't count toward finishing the chapter, and
nothing is lost by skipping them. Put one after a dialogue step, so she knows what's
coming. After a mini-game, stopped early or not, the interaction carries on with its
next step, so write a closing line that fits either way.

### Different text on repeat visits

Use `visits` instead of `steps`: a list with what happens the 1st, 2nd, 3rd… time. The
last one repeats forever.

```json
{
  "id": "companion",
  "visits": [
    [{ "type": "dialogue", "speaker": "him", "pages": ["First time we talk here."] }],
    [{ "type": "dialogue", "speaker": "him", "pages": ["Every time after that."] }]
  ]
}
```

## Finishing a chapter

Each chapter is finished by finding its **required** interactions. Finishing it opens the
way to the next chapter.

- **Memories are required** unless you add `"required": false`.
- **Everything else is optional** unless you add `"required": true`.
- Optional things still count: talking to him, reading signs and so on are remembered.

The player always knows where she stands:

- A small heart counter in the corner shows how many required things she has found (for
  example `♥ 1/2`). It turns gold once the chapter is complete, and stays gold on later visits.
- Each new memory shows a **Memory collected** note with the memory's title.
- When the last required thing is found, **Chapter complete!** appears, and an arrow marks
  the way forward.
- Walking to the way forward too early says what's left ("Not yet... there's still 2
  more memories to find here.") and the counter bounces to draw her eye.
- The way back to the previous chapter is always open, so any chapter can be visited
  again. Its memories can be replayed; they are only collected once.

**She can never get stuck.** A required interaction that isn't on the map yet (the
validator reports it as an error) is treated as optional until it is placed, and a chapter
with nothing required is complete as soon as she arrives. If you add a new required memory
to a chapter she has already finished, the chapter stays finished.

**Chapter 11 is different:** it has nothing required, and it is finished by its ending,
not on arrival. Seeing the ending (once the title has shown) marks the game's main ending
as seen and chapter 11 complete. It has no way forward.

### The finale

A chapter can end with something special: a `finale` in its `content.json` is a list of
steps (like an interaction's `steps`) that plays when the last required thing is found,
before **Chapter complete!** appears. Chapter 8's is the fireworks:

```json
"finale": [
  {
    "type": "fireworks",
    "pages": [
      { "speaker": "him", "text": "[INSERT WHAT HE SAYS DURING THE FIREWORKS]" },
      { "speaker": "her", "text": "[INSERT WHAT SHE SAYS DURING THE FIREWORKS]" }
    ]
  }
]
```

Chapter 10's is his line, then the lanterns lighting the way on:

```json
"finale": [
  { "type": "dialogue", "speaker": "him", "expression": "happy",
    "pages": ["[INSERT WHAT HE SAYS WHEN YOU HAVE FOUND EVERY FOOD MEMORY]"] },
  { "type": "light-the-way", "speaker": "him",
    "pages": ["[INSERT A HINT THAT THERE IS ONE LAST PLACE TO GO]"] }
]
```

Any steps work here (dialogue, photos, fireworks, lighting the way…). It plays once, when
the chapter is finished; remove `finale` for none. A map can also change its light once
its chapter is finished, with `"completedLight"` (chapter 8's parks turn to night); see
[docs/maps.md](docs/maps.md).

### The journey to California

Leaving chapter 6 by its way west plays a short trip across the chapter map before
chapter 7's title card: a little plane flies from the Ohio stop to the San Diego stop,
leaving a dotted trail, with "Ohio State University → UC San Diego & San Diego" below
(the two chapters' `displayName`s). Walking back from chapter 7 plays it the other way.
A key press or a tap skips to the end; with reduced motion the whole trip shows at once.

It is set in the chapter you leave from, in its `content.json`:

- `"journeyOn": "plane"`: the flight (chapter 6 has it).
- `"journeyOn": "car"`: a road trip instead, a little car with suitcases on its roof,
  on a lower path.
- `"journeyOn": "lantern"`: a paper lantern drifting gently, swaying, to a heart at the
  next stop (chapter 10 has it, on to the last chapter).
- Remove `journeyOn` for no trip: just the title card, as between the other chapters.

Any chapter can have one on to the next, as long as both are stops on the chapter map.
Travelling from the chapter map in the pause menu goes straight to the title card.

## Photos

1. **Drop the photo into the chapter's `photos/` folder**, for example
   `public/content/locations/09-newport-beach/photos/sunset.jpg`.
2. **Reference it from that chapter's `content.json`** as `"src": "photos/sunset.jpg"`.
3. Run `npm run validate` to confirm the game can find it.

- **Formats:** JPEG, PNG or WebP (GIF and AVIF also work). **iPhone HEIC photos don't
  display in most browsers**: export them as JPEG first. On a Mac, Photos → File →
  Export, or open them in Preview and use File → Export.
- **Capitalization must match exactly.** `Sunset.JPG` and `sunset.jpg` are different
  files on the published site, even if they look the same on your computer. The
  validator catches this.
- **Size:** about 2000 pixels on the long side keeps photos sharp while loading quickly
  on phones. The validator warns about files over 3 MB. Where photos are shown small (the
  journal, the galleries, the card and the end-of-game montage), the game makes small
  copies by itself, so you don't need to make thumbnails; the photo viewer shows your
  original. A photo straight off a phone (4000 pixels or more) still works, but each one
  takes longer to download and open.
- **Any shape works**: portrait, landscape and panoramas are all fitted into the frame.
  Photos are shown at full quality and never pixelated.
- **`caption`** is shown under the photo; keep it to a sentence or two. **`alt`** is an
  optional description for screen readers.
- **Not ready yet?** Keep a placeholder label like `"[INSERT PHOTO FROM THE BEACH]"`:
  the game shows a friendly "photo coming soon" card. A wrong path shows the same card,
  plus the path in development builds.
- **A photo used in several places** can live in one spot and be referenced from the
  `public/` folder with a leading slash: `"/content/shared/us.jpg"`.

## The ending

When she walks up to him in chapter 11 the first time, the ending plays:

1. They walk to each other, and the camera comes in close.
2. They talk: the `conversation`.
3. They hug, then turn hand in hand to the gazebo and the sky.
4. The camera draws back as every light in the garden grows brighter and lanterns drift
   up into the stars, then rises to the sky: the `together` words, turning by themselves.
5. The memories she found, one after another, each photo with its title and chapter,
   settling into a collage (at most 24, picked evenly from first to last).
6. "Happy 5 Years!" (the card's `title`) with the anniversary date under it.
7. The anniversary card opens.
8. After she closes the card, the camera comes back to them: the `afterwards` words.

Then she can stay as long as she likes: walk the garden (he walks with her), look at the
keepsakes and the memory line, and talk to him to watch it again or read the card again.
**Escape** skips ahead: past the garden part to the memories, past the memories (or tap
**Skip**) to the title, past the title to the card. With reduced motion there's no zoom,
no lanterns, and the memories and title simply fade in.

The words are in `public/content/locations/11-anniversary/content.json`:

```json
"ending": {
  "conversation": {
    "pages": [
      { "speaker": "him", "text": "[INSERT WHAT HE SAYS WHEN YOU FINALLY REACH HIM]" },
      { "speaker": "her", "text": "[INSERT WHAT SHE SAYS BACK]" },
      { "speaker": "him", "text": "[INSERT A SHORT LINE BEFORE THE HUG]" }
    ]
  },
  "together": {
    "speaker": "him",
    "pages": ["[INSERT A LINE FOR WHILE YOU LOOK AT THE STARS TOGETHER]"]
  },
  "afterwards": {
    "speaker": "him",
    "pages": ["[INSERT WHAT HE SAYS AFTER YOU READ THE CARD]"]
  }
}
```

Each part is written like a [dialogue step](#steps): `speaker`, `expression` and
`pages`, and each page can switch speaker. `conversation` is required; `together` and
`afterwards` can be left out. Keep `together` short (a page or two): it turns by itself
while they look at the stars. The ending needs him on the map (the check warns
otherwise).

## The anniversary card

`public/content/locations/11-anniversary/letter.json`. It opens at the end of the game,
as a big card: its cover (the title and a heart) swings open onto photos on the left and,
on the right, the date, the headline, the letter in a handwritten font, and the signature.

```json
{
  "title": "Happy 5 Years!",
  "headline": "[INSERT CARD HEADLINE]",
  "letter": ["First paragraph.", "Second paragraph.", "As many as you like."],
  "photos": [{ "src": "photos/us.jpg", "caption": "[INSERT CAPTION]" }],
  "signature": "[INSERT SIGNATURE]"
}
```

- `title`: the big title before the card, and on its cover ("Happy 5 Years!").
- `headline`: the first line inside, large.
- `letter`: one entry per paragraph, as long as you like: the card scrolls (↑ ↓, the
  mouse wheel, or a finger). A line break inside a paragraph (`\n`) is kept.
- `photos`: up to 4 show on the card; a tap or E opens them full size, with any more,
  in the photo viewer (← → to choose on the card). Leave the list empty for a card
  without photos, the letter then fills it. Photos go in the `11-anniversary/photos/`
  folder.
- `signature`: at the end, with a little heart.
- The date at the top is `anniversaryDate` from `game-config.json` (`""`: no date).

She can read the card again any time after the ending by talking to him.

## The handwritten letter

A letter you wrote by hand, scanned, arrives in **an envelope with a heart on it** right
after she closes the anniversary card. She opens it (E, or a tap on the heart): the seal
pops, the flap opens, and the letter comes out **crumpled in a ball**, floats to the
middle and **unfolds** into the pages you wrote, to read full size. With reduced motion
it simply fades in. She can read it again later: talk to him and choose **Read the
letter**.

It's the `"handwritten"` part of `public/content/locations/11-anniversary/letter.json`:

```json
"handwritten": {
  "envelope": "For you",
  "pages": ["photos/letter-1.jpg", "photos/letter-2.jpg"],
  "description": "A letter in my handwriting, two pages"
}
```

- `pages`: one **image** per page, in order, in the `11-anniversary/photos/` folder. The
  first page is the one that crumples and unfolds; the others follow below it.
- `envelope`: optional words on the envelope, under the heart, in handwriting. A few
  words read best ("For you", her name); longer text wraps onto a second line in
  smaller writing.
- `description`: optional, read aloud by screen readers instead of "A handwritten letter".
- No handwritten letter: delete the whole `"handwritten"` block. The card then ends the
  game as before.

**Making the images.** The letter must be images (JPG or PNG; WebP works too), **not a
PDF**: phone browsers can't show a PDF inside a page, and the validator says so if you
list one.

- **Scanning:** if your scanner or app can save JPG or PNG instead of PDF, choose that,
  one file per page.
- **Already a PDF:** on a Mac, open it in Preview and use _File → Export…_ with Format
  JPEG, once per page. With the free poppler tools on any computer,
  `pdftoppm -jpeg -r 150 letter.pdf letter` makes `letter-1.jpg`, `letter-2.jpg`, ….
- **A photo works too:** in daylight, straight above the page, filling the frame.
- **Size:** about 1500–2000 pixels on the long side is plenty to read and stays quick to
  load (the validator warns about files over 3 MB). Crop away the table around the paper;
  the page is shown exactly as the image is.

**In the secret ending instead (or as well):** the same `"handwritten"` block can go in
`secrets.json`, inside `"nextChapter"` (images in `secrets/photos/`). It then arrives
after the secret book. Leave it in `letter.json` too and she gets one letter at the main
ending and another in the secret one.

## Hidden stars and the secret ending

Five stars are hidden in five chapters, one per year. They are never needed to finish the
game, and nothing in the menus, journal or heart counter mentions them. A star is faint
until she comes close; then it glimmers and twinkles, and walking onto it finds it: it
rises with a sparkle and its message shows. Found stars are saved.

When **all five stars are found and the main ending has been seen** (in either order),
the garden reveals its secret: the five star-shaped hollows round the old gate in the
balustrade light up, the gate opens and **a stair of starlight** climbs into the sky.
At the top is the secret place, **The Next Chapter**: a hilltop above the clouds with a
bench, a telescope, an open book and him. Reading the book plays the secret ending: they
sit together, five stars light up one by one and join into a constellation, the book
opens on your secret message, then the words "This is not the end." / "Our adventure
continues...". She can go back down the stair at any time, and come back.

Where the stars are (for you, not her):

| Star     | Chapter           | Where                                                       |
| -------- | ----------------- | ----------------------------------------------------------- |
| `star-1` | 1. Tennis club    | Inside the hall, in the top-right corner under the windows. |
| `star-2` | 3. Beachwood Park | Where the meadow meets the woods, up from the carved tree.  |
| `star-3` | 5. Zoo            | The top-left corner of the lantern festival.                |
| `star-4` | 7. UCSD           | Behind Geisel Library, at the far corner of the lawn.       |
| `star-5` | 9. Newport Beach  | At the end of the pier, beside the coin binoculars.         |

To move a star, change its `x` and `y` in that chapter's map (`"stars"`, see
[docs/maps.md](docs/maps.md)); the validator checks she can reach it.

**The messages and the book** are in `public/content/secrets/secrets.json`:

```json
{
  "stars": [
    { "id": "star-1", "message": "[INSERT MESSAGE FOR STAR 1]" },
    { "id": "star-2", "message": "…" }
  ],
  "nextChapter": {
    "title": "The Next Chapter",
    "pages": ["[INSERT SECRET MESSAGE ABOUT OUR FUTURE]", "Another paragraph."],
    "photos": [{ "src": "photos/hidden.jpg", "caption": "[INSERT CAPTION]" }],
    "closing": ["This is not the end.", "Our adventure continues..."]
  }
}
```

- Change the stars' `message`s, but keep their ids: each star is placed on its map by id.
- `title`: on the book's cover and as its heading. (The name on the title card at the top
  of the stair is `displayName` in `secrets/content.json`.)
- `pages`: the secret message inside the open book, one entry per paragraph; it scrolls
  like the anniversary card.
- `photos`: up to 4 in the book (a tap or E opens them full size). Photos go in
  `secrets/photos/`.
- `closing`: the two lines shown last, big.
- `handwritten`: optional, a [handwritten letter](#the-handwritten-letter) after the book.

**The secret place's lines** are in `public/content/secrets/content.json`, written like a
chapter's: the intro on arriving, `telescope` (its `caption` is shown under the heart
constellation seen through the telescope), `bench` (they sit together), `companion`
(what he says up there, one line per visit) and `developer-note` (below).

> **"Secret" means hidden in the game, not private.** Anyone who has the site's address
> can open these files directly. See [Privacy](#privacy).

## Easter eggs

Small surprises, none of them needed for anything. Each is ordinary content, so its words
change in the chapter's `content.json`:

- **Initials carved in a tree** (Beachwood Park, west of the benches): the
  `carved-tree` interaction. The initials themselves are the tree's `"text"` in
  `public/maps/beachwood-park.json`: `"text": ["A+B"]` (`?+?` until you change it).
  There's room for two initials with a `+` between them, four characters at most
  (`"AB+C"`); `npm run validate` says if it's too long.
- **A kitten** by the garden pond (`kitten` in `11-anniversary/content.json`): after she
  says hello the first time, it follows her around the garden, on every later visit too.
- **A hidden photograph** tucked under the blossom tree in the garden's west corner
  (`tucked-photo`): put your photo in `11-anniversary/photos/` and its path in `src`.
- **The old gate** in the garden's balustrade (`old-gate`) hints at the secret.
- **A note from you** in the secret place (`developer-note` in `secrets/content.json`):
  an optional message from the game's maker. To leave it out, delete that interaction and
  the `folded-note` prop in `public/maps/next-chapter.json`.
- **Repeated visits:** the kitten, the tree, the gate and him in the secret place say
  something new each time she comes back. Any interaction can, with `"visits"` (see
  [Different text on repeat visits](#different-text-on-repeat-visits)).

**Adding your own:** an Easter egg is just an optional interaction in an out-of-the-way
spot. Add one to a chapter's `content.json` with `"required": false` (so finishing the
chapter never depends on it), with whatever it should say or show (dialogue, photos,
`"visits"` for something new each time), and give it a place on the map, exactly like
[adding a memory](#adding-a-memory): behind a building, at the end of a pier, in a
corner of the garden. Use `"type": "memory"` if it should go in the journal once found.
Props with nothing to say yet are good hiding places: a bench, a lamp post, a bush.

## Music and sounds

Every place has its own music and ambience, and the game has sounds for footsteps,
dialogue, menus, memories, fireworks and more. **All of it is built in**: written for
this game and played by its own synthesizer, so nothing needs adding. You can still turn
any of it off, or swap in a recording of your own, in **`public/assets/audio/audio.json`**,
without touching any code.

The file lists every id in three groups, each set to `"built-in"`:

```json
{
  "music": { "title": "built-in", "anniversary": "built-in", "…": "…" },
  "ambience": { "zoo": "built-in", "…": "…" },
  "sounds": { "memory": "built-in", "talk-her": "built-in", "…": "…" }
}
```

Each id can be:

| Value                                      | What plays                                                 |
| ------------------------------------------ | ---------------------------------------------------------- |
| `"built-in"`                               | The game's own (the default)                               |
| `"none"`                                   | Nothing                                                    |
| `"our-song.mp3"`                           | Your recording, from `public/assets/audio/`                |
| `{ "src": "our-song.mp3", "volume": 0.8 }` | Your recording, quieter (0 silent, 1 as recorded, up to 2) |

A file in a subfolder works too: `"songs/our-song.mp3"`.

### What plays where

**Music** (loops):

| Id              | Where                                                                                                                                                       |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `title`         | The title screen (the game's theme, on a music box), and the secret ending                                                                                  |
| `mvrc` … `food` | Each chapter, by its id: `mvrc`, `ice-skating`, `beachwood-park`, `cleveland`, `zoo`, `ohio-state`, `ucsd-san-diego`, `disneyland`, `newport-beach`, `food` |
| `anniversary`   | The anniversary garden (the theme, on piano)                                                                                                                |
| `ending`        | The main ending, from when she walks to him (the theme, in full)                                                                                            |
| `next-chapter`  | The secret place                                                                                                                                            |

**Ambience** (loops quietly under the music): one per place, by the same ids as the
chapters, plus `anniversary` and `next-chapter`. Built-in ambience changes at night (the
zoo's lantern festival, Disneyland after the fireworks, Newport after sunset); a
recording you use plays day and night.

**Sounds** (each plays once):

- footsteps: `step-grass`, `step-dirt` (gravel paths), `step-sand`, `step-wood`,
  `step-hard` (stone, pavement, floors), `step-carpet`, `step-star` (the stair of
  starlight), `skate` (on the ice);
- voices in dialogue: `talk-her`, `talk-him`, `talk` (everyone else, and narration);
- moments: `interact`, `memory`, `chapter-complete`, `spotted`, `sparkle`, `hearts`,
  `star`, `secret`, `stair`, `lights` (the lanterns along the way), `title-card`,
  `travel`, `blocked` (a way that's still closed);
- menus and screens: `menu-move`, `menu-select`, `menu-back`, `menu-open`, `photo`,
  `page`, `card`, `envelope`, `crumple`, `unfold`, `telescope`;
- the rest: `firework-launch`, `firework-burst`, `tennis-hit`, `tennis-bounce`, `dish`,
  `kitten`.

To hear them all, run `npm run dev` and open **<http://localhost:5173/dev/audio.html>**:
a sound board that plays each one exactly as the game would, your recordings included.

### Using your own recording

1. Put the file in `public/assets/audio/`, for example `our-song.mp3`.
2. In `audio.json`, change the id's value: `"anniversary": "our-song.mp3"`.
3. Run `npm run validate`, then listen in the game or on the sound board.

- **MP3 is the safest format** (every browser, every phone). M4A/AAC also works
  everywhere. WAV works but is large. OGG, Opus and WebM don't play on some iPhones and
  Macs (`npm run validate` warns).
- **Keep files small**: music as MP3 at 128–160 kbps is a few megabytes; a sound effect
  should be a second or two, well under half a megabyte. The validator warns about big
  ones.
- **Music and ambience loop**, so trim the silence at both ends and, if you can, end
  where it can start again smoothly. Sound effects play once each time.
- **If a recording is missing or won't play, the built-in sound plays instead** (the
  browser console says why), so a mistake never leaves the game silent.

> **Only use recordings you made or have permission to use.** The published site is
> public, so a copied song, film score or game soundtrack would be shared with anyone
> who visits. Your own voice memo or playing, a piece you've licensed, or a Creative
> Commons track (credit it in [Credits](#credits)) are fine. A recording of you two is
> also downloadable by anyone with the address; see [Privacy](#privacy).

### Good to know

- **Browsers allow sound only after the first key press or tap**, so the title music
  begins then, not when the page opens.
- The settings' **Music** and **Sound effects** volumes and **Mute** apply to recordings
  too (ambience follows the sound effects volume).
- **On an iPhone, the ring/silent switch silences the game.** If there's no sound, check
  that first.
- Sound pauses while the game's tab is in the background.

## Checking your content

```bash
npm run validate
```

The validator reads every content file, without starting the game, and reports:

- JSON mistakes (with the line and column), missing or misspelled fields, and unknown
  options, with "did you mean …?" suggestions;
- duplicate ids, and links between maps and content that don't match;
- required interactions that aren't placed on their chapter's map (so they can't be found),
  and chapters with nothing required;
- photos that are missing, wrongly capitalized, in an unsupported format, very large, or
  sitting in a `photos/` folder without being used;
- a per-chapter summary (interactions, how many are required, memories, photos, and
  whether the chapter has its real map yet), and how many `[INSERT …]` placeholders are
  left in each file.

**Errors** mean something will be skipped in the game; fix them. **Warnings** are worth a
look but harmless. `npm run check` runs the validator too.

While the game runs in development, the dev overlay (top left) shows `content: OK` or the
number of problems, and the browser console (F12) lists them.

## Saved progress

The game saves automatically after every meaningful moment: arriving somewhere, finishing
an interaction, collecting a memory, finishing a chapter, and when the tab is hidden or
closed. Opening the game again and choosing **Continue Adventure** returns to the same
chapter, on the same spot.

- **Saves are kept in the browser** (`localStorage`), on that device only. Nothing is
  sent anywhere, and the save holds only progress: chapter ids, interaction ids, counts,
  and where she stands. No names, text or photos.
- **Editing content does not reset progress.** Collected memories stay collected. If you
  rename an interaction's `id`, it counts as a new one.
- **Private browsing** or blocked storage: the game still plays, but progress lasts only
  until the tab closes.
- **A damaged save** (rare) is backed up under `5yearsofus:save-backup` and the game
  starts again from chapter 1, rather than failing to start.
- **Settings are saved too** (volumes, mute, text speed, reduced motion, touch controls),
  and so are the animals spotted at the zoo. Saves from before either existed are
  upgraded automatically.
- **Starting over:** _Settings → Reset progress…_ (from the pause menu or the title
  screen), or _Start Adventure_ when a save exists. Both ask first, with "Keep my
  progress" selected and the erase button inactive for a moment, so a stray key or tap
  can't erase anything. Settings are kept. In development, **Shift+R** also works.

## The journal and the chapter map

The pause menu (Escape, or the menu button in the top-right corner) opens two views of
the journey. Both are built from your content and the save; there is nothing extra to
fill in.

- **Memory Journal.** Each chapter lists its memories. A collected memory shows its
  `title`, `date` and first photo; opening it shows all its photos (with captions) beside
  the words of its dialogue, to reread. Memories not found yet are shown as "? ? ?", and
  chapters not visited yet as "???", so the journal never spoils what's ahead.
- **Chapter Map.** An illustrated map from Ohio to the California coast with a numbered
  stop per chapter: gold when complete, rose when visited, "?" when unlocked but not yet
  visited, grey when locked. She can travel to any visited or unlocked stop from here.
  The stop positions are part of the drawing, not content: to move one, edit its `x`/`y`
  in `src/game/ui/map/mapLayout.ts` (map pixels, 440 × 188, with Ohio on the right).

What the journal shows comes from each memory's fields, so filling in `title`, `date`,
the `photos` and their `caption`s, and the dialogue gives the journal its pages.

### Hints and the area map

The pause menu also has **Area Map** and **Hint**, for the place she's in. Both are made
from the chapter's map and content, so they work without anything filled in:

- **Area Map** shows the place in miniature: her and him, a gold heart for each memory
  she's found here, the ways forward and back, and the names of the map's areas (its
  `"regions"`, the same names that appear as she walks in). **Z** (or **Closer**) looks
  closer around her, and the arrow keys or a drag look around.
- **Hint** circles roughly where a memory she hasn't found yet is (the nearest one needed
  to finish the chapter, then the extras) and says which way it is: "A memory is waiting
  a little way to the north-west, around Mirror Lake." With every memory found, it says
  so; at the garden, it points to him.

The hidden stars and the secret path are never on the map or in a hint: a stair of
starlight shows only once it has opened.

To give a memory its own hint, add `"hint"` to it. It's said first, before the direction:

```json
{
  "id": "mirror-lake",
  "type": "memory",
  "title": "[INSERT MEMORY TITLE]",
  "hint": "Where we fed the ducks.",
  "steps": [{ "type": "dialogue", "pages": ["…"] }]
}
```

Keep it to one short line (about 60 characters): it shares two or three lines under the
map with the direction, and the validator warns about one longer than 90. A hint on
anything other than a memory is ignored, and the validator says so. Leave it out for the
plain direction alone.

**The way to the next place.** Once every memory a chapter needs is found (its way
forward opens), faint arrows on the ground lead from her to the `next` exit. They need no
content: the route is worked out from the map itself, round walls and solid props, along
the middle of paths, and out from just behind props where their art would hide it. A
place without a `next` exit (the garden) has no trail. If a trail goes somewhere odd,
the map's walls or props are usually what's wrong (see docs/maps.md). Players can turn
it off in **Settings → Show the way**.

## Before you publish

A last look before she plays:

- [ ] `npm run validate` shows **no errors**, and the placeholders left are only ones you
      mean to keep (it lists them by file).
- [ ] Her name and his in `characters.json`; the title, the anniversary date and the
      credits in `game-config.json`.
- [ ] Photos: location data removed (see [Privacy](#privacy)), around 2000 px, and each
      one shows in the game.
- [ ] The anniversary card and the handwritten letter read the way you want
      (`11-anniversary/letter.json`); the scans are JPG or PNG.
- [ ] The five star messages and the secret ending's book (`secrets/`).
- [ ] Decide what may be public and what goes in the private copy
      ([docs/deployment.md](docs/deployment.md#privacy)).
- [ ] Play it through once from a new game (Settings → Reset progress, or a private
      window), to the ending, on a phone and on a laptop. With all five stars, the secret
      too.
- [ ] Optional: the note from you in the secret place, and the music (`audio.json`).

Then publish: [docs/deployment.md](docs/deployment.md).

## Privacy

The game is published with GitHub Pages, and **published sites are public**. Anyone who
has the address can open the game, and can also download any file in `public/` directly:
photos, letters and `secrets.json` included. If the repository itself is public, all of it
is also readable on GitHub.

- Only add photos and words you are comfortable being public.
- **Photos from phones contain hidden location data (GPS)** that anyone can read from the
  file. Remove it before adding them: on an iPhone, tap _Options_ when sharing and turn
  off _Location_; when exporting from Photos on a Mac, turn off the location information
  option in the Export dialog; or use any "remove EXIF data" tool.
- Avoid addresses, phone numbers and other identifying details in text and captions.
- The same goes for recordings in `public/assets/audio/`: anyone can download them.

To keep some things out of the published game (the real letter, a particular photo),
put them in a **private copy** that is never pushed or published:
[docs/deployment.md › A private copy](docs/deployment.md#a-private-copy). More on what's
public, including the repository's history: [docs/deployment.md › Privacy](docs/deployment.md#privacy).

## Troubleshooting

| What you see                                   | What to do                                                                                |
| ---------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `This file is not valid JSON (… line 12 …)`    | Look near that line for a missing or extra comma, quote or bracket.                       |
| `Photo not found`                              | Check the file name and folder; `src` is relative to the content.json's folder.           |
| `capitalization must match exactly`            | Rename the file or fix `src` so the letters match exactly.                                |
| `Unknown field "captoin" is ignored`           | A typo in a field name; use the suggested spelling.                                       |
| `"hm" is not a character id`                   | A typo in `speaker`; use `her`, `him` or another id from characters.json.                 |
| `is not placed on the map`                     | The interaction has no place on the chapter's map yet, so it can't be found.              |
| `required to finish the chapter but is not …`  | Place it on the map, or add `"required": false` if it shouldn't be needed.                |
| `Nothing here is required`                     | Every memory says `"required": false`: the chapter finishes on arrival.                   |
| The way forward stays closed                   | Something required is still unfound: the heart counter shows how many are left.           |
| A "photo coming soon" card instead of my photo | The `src` is still a placeholder or the path is wrong. Run `npm run validate`.            |
| A name shows as `[HER NAME]`                   | Set `name` in `characters.json`.                                                          |
| `is a PDF, which phone browsers can't show`    | Save each page as a JPG or PNG; see [The handwritten letter](#the-handwritten-letter).    |
| `Recording not found`                          | Check the file is in `public/assets/audio/` and the name matches exactly.                 |
| `may not play on some iPhones and Macs`        | Convert the recording to MP3 (or M4A).                                                    |
| No sound at all                                | Press a key or tap first; check Mute and the volumes; on iPhone, the silent switch.       |
| The published game still shows the old version | Wait a few minutes and reload: GitHub Pages caches for about 10 minutes.                  |
| A red ✗ in the repository's Actions tab        | The change wasn't published; see [When a run fails](docs/deployment.md#when-a-run-fails). |
| The published address shows a 404 page         | Check Settings → Pages uses GitHub Actions, and the address ends in `/5YearsOfUs/`.       |
| Progress is gone                               | Saves are per browser and device; a private window forgets them when closed.              |
