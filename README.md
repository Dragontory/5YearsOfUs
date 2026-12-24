# 5YearsOfUs — _Our Little World_

A personalized, browser-based pixel-art adventure made as a five-year anniversary gift.
It is a top-down exploration game through the places and memories of our relationship,
built with **Phaser 3**, **TypeScript** and **Vite**. It runs entirely in the browser and
deploys as a static site to GitHub Pages: no backend, accounts or API keys.

> **Status:** Iteration 21 of 22 (testing, accessibility and performance). The game
> opens on an
> animated title screen with Start / Continue, Settings and Credits. Chapter 1 is an
> indoor tennis club with a lobby and two lit courts, two memories to find, things to look
> at and talk about, and an optional tennis rally mini-game with him. Chapter 2 is an
> indoor ice rink, Thornton Park Ice Arena, where she really skates (gentle momentum and gliding on the ice), with
> reflections, people skating laps, winter decorations, two memories and an optional lap
> skating together with him. Chapter 3 is a park on a sunny afternoon: winding trails,
> woods, a pond with ducks, birds, falling leaves, three memories, and him joining her
> for the walk, with an optional stroll side by side round the pond while they talk.
> Chapter 4 is a golden-hour evening in Beachwood and Solon: houses and lawns, shops,
> sidewalks, parked cars, welcome signs and fireflies, with each town's name shown as
> she walks in, three memories, and him walking with her. Chapter 5 is Cleveland
> Metroparks Zoo: fenced exhibits with animated giraffes, zebras, elephants, kangaroos,
> lemurs, gorillas, red pandas, tigers and flamingos, signs and information boards, a
> gift shop and food stalls, and, through a lantern gate, the Asian Lantern Festival at
> night with glowing dragons, lions and a lion dance. Four memories, and an optional
> animal-spotting card. Chapter 6 is the Ohio State campus: the Oval and its brick
> walkways, Thompson Library, Ohio Stadium, the halls around the Oval and Mirror Lake,
> with students walking about with their backpacks, squirrels on the lawns and four
> memories; leaving west, a little plane flies across the chapter map to California.
> Chapter 7 is UC San Diego and La Jolla in bright California sun: Price Center, Library
> Walk and Geisel Library, students and a red trolley, then a trail through the
> eucalyptus down to the coast at sunset, with a beach, palms, sea lions on the rocks of
> the cove, waves washing up the sand and three little cafes, and four memories.
> Chapter 8 is Disneyland and California Adventure, side by side across the Esplanade.
> In Disneyland: under the railroad into Town Square, up Main Street, U.S.A. with its
> shops, gas lamps and strings of bulbs, to a fairytale castle over a moat and through
> it to a turning carousel, spinning teacups and a snowy mountain, with red rock spires
> and a mine train, a haunted mansion, a pirates' house, a jungle temple and river
> boats, and a white space dome. In California Adventure: under its gate, up Buena Vista
> Street to a theatre with a tower, a granite peak shaped like a bear, red rocks like
> tail fins, a bay, a pier with a coaster and a turning Ferris wheel, and a tall drop
> tower. Visitors hold balloons, and there are five memories. Finding the last one sets
> off a fireworks show over the castle, and both parks stay lit up at night.
> Chapter 9 is Newport Beach at sundown: the sun low over the sea with its path of
> glints, waves washing up the sand, a wooden pier out over the water to a little cafe,
> the dory fleet's boats, umbrellas, towels, a sandcastle, seashells and gulls, the
> boardwalk, beach cottages and the street. Four memories, a walk with him along the
> water, and, at their towel, an optional moment sitting together, her head on his
> shoulder, while the sun sets and the sky turns to dusk.
> Chapter 10 is a night market: a ramen shop, a sushi bar with plates going round a
> conveyor belt and a Korean barbecue with smoking grills, all warm with lamplight
> inside; a brick street under strings of lanterns, with stalls for boba, sweets,
> coffee and dumplings; steam rising from bowls and pots; a food photo wall; and an
> optional "make a meal together" game, picking a dish from each course with him. The
> restaurants and dishes are examples to replace. Four memories; finding the last
> lights a path of lanterns through a garden to a gate, and a paper lantern drifts
> across the map to the one place left.
> Chapter 11, "Somewhere Just for Us", is a garden at night under a sky full of stars,
> and it lights up around her as she arrives: lanterns, glowing flowers, rose arches,
> fairy lights along a terrace, candles floating on a pond, and a gazebo. He waits at
> the middle of a heart-shaped plaza, ringed by a keepsake from every chapter (each shows
> that chapter's memories). Reaching him begins the ending: they walk to each other,
> talk, hug, and turn hand in hand to the stars while the garden grows brighter and
> lanterns drift up; then the memories she found, "Happy 5 Years!", and an anniversary
> card with a letter, photos and a signature. Afterwards she can stay in the garden as
> long as she likes, look at a final photo gallery, and watch the ending or read the card
> again. After the card, a handwritten letter (your scanned pages) arrives in an envelope
> with a heart: the seal pops, and the letter comes out crumpled in a ball and unfolds to
> be read. Off the main path, five hidden stars glimmer in five chapters; with all five
> and the ending seen, a stair of starlight opens in the garden, up to a secret place
> with a telescope, a book and one more ending. A kitten, initials carved in a tree and
> a tucked-away photo are there to be found too; none of it is needed to finish the
> game. Every place has its own original music and sounds (made in code, no recordings
> needed): the game's theme on the title screen, in the garden and at the ending; wind,
> birds, crowds, the sea or crickets by place and time of day; footsteps by the ground
> underfoot, voices in dialogue, fireworks, chimes and fanfares. Any of it can be
> swapped for your own recordings in `public/assets/audio/audio.json`. Emotes pop up over
> whoever is speaking, the screen closes to a heart as she walks on to the next place,
> and dust, glints and little hops bring the world and interface to life. Finding a
> chapter's memories opens the way to the next. Escape pauses: a memory journal to reread memories and see their photos, an
> illustrated chapter map from Ohio to California, settings (volumes, text speed, reduced
> motion, touch controls, fullscreen) and a safe progress reset. Progress and settings
> save automatically in the browser. All personal content lives in JSON under
> `public/content/`. The whole adventure, from a new game to both endings, is checked by
> the tests on every `npm run check`. See [PROGRESS.md](PROGRESS.md) for the plan,
> decisions and known limitations.

**To add your own content, read [CONTENT_GUIDE.md](CONTENT_GUIDE.md).** No TypeScript
needed.

## Requirements

- Node.js **22.12 or newer** (`.nvmrc` pins Node 22) and npm.

## Quick start

```bash
npm install
npm run dev
```

Open the URL Vite prints (normally <http://localhost:5173>).

## Scripts

| Command                | What it does                                                  |
| ---------------------- | ------------------------------------------------------------- |
| `npm run dev`          | Start the dev server with hot reload.                         |
| `npm run build`        | Type-check, then build the static site into `dist/`.          |
| `npm run preview`      | Serve the production build locally (<http://localhost:4173>). |
| `npm run typecheck`    | TypeScript strict type check only.                            |
| `npm run lint`         | ESLint (type-aware rules).                                    |
| `npm run format`       | Format everything with Prettier.                              |
| `npm run format:check` | Verify formatting without changing files.                     |
| `npm test`             | Run the Vitest unit tests once.                               |
| `npm run test:watch`   | Run tests in watch mode.                                      |
| `npm run validate`     | Check all content files, photos, maps and audio.json.         |
| `npm run check`        | Type check + lint + format check + tests + content check.     |

Development pages (served by `npm run dev` only, not part of the build):
`/dev/characters.html` previews the characters, and `/dev/audio.html` is a sound board
that plays every piece of music, ambience and sound, with a **Check levels** button that
measures how loud each one is.

## Controls (so far)

| Input               | Action                                                                       |
| ------------------- | ---------------------------------------------------------------------------- |
| WASD or arrow keys  | Walk (diagonals are normalized)                                              |
| E, Space or Enter   | Interact; in dialogue, finish the page, then next page                       |
| Escape              | Close dialogue or photos (first leaves the enlarged photo)                   |
| Escape              | Otherwise: pause menu; in menus, go back one step                            |
| Menus               | Arrows/WASD to choose, E/Space/Enter to select, ← → change                   |
| Mouse / touch       | Menu button (top right) pauses; click or tap menu items                      |
| ← → or A D          | Photos: previous / next                                                      |
| E, Space or Enter   | Photos: next, closing after the last one                                     |
| Z                   | Photos: enlarge / shrink                                                     |
| Touch: lower left   | Drag: floating joystick                                                      |
| Touch: round button | Interact (lights up when something is nearby)                                |
| Touch: dialogue box | Finish the page, then next page                                              |
| Touch: photos       | Swipe or ◀ ▶ to browse, tap the photo to enlarge, ✕ to close                 |
| Walk into an exit   | Go to the next or previous chapter (arrow = open)                            |
| Tennis rally        | E / Space / tap to swing as the ball meets the ring; Escape or Stop ends it  |
| On the ice          | Movement keys / joystick push off; let go to glide                           |
| Skating together    | Skate a lap any way you like; Escape or Stop ends it                         |
| Walking together    | Pages turn by themselves; interact turns one sooner; Escape ends the walk    |
| Fireworks           | Pages turn by themselves during the show; Escape ends it early               |
| The ending          | Escape skips ahead: to the memories, the title, the card; Skip (touch)       |
| Anniversary card    | ↑ ↓ read, ← → choose a photo, E view it, Escape or ✕ close; touch: scroll    |
| Handwritten letter  | E or tap the heart to open; ↑ ↓ read, ← → pages, Z bigger, Escape or ✕ close |
| Hidden star         | Walk onto it (it glimmers when she's near)                                   |
| Telescope           | E, Escape or a tap looks away                                                |
| C                   | Swap which character you control (development only)                          |
| `` ` `` (backtick)  | Show/hide the dev overlay (development only)                                 |
| Shift+R             | Reset all progress, after a confirmation (development only)                  |

Progress can be reset from **Settings → Reset progress…** (pause menu or title screen).
The erase button stays inactive for a moment, and "Keep my progress" is selected first.

To interact, walk up to something and face it. A small bubble appears above it: faint
when you're close, solid when pressing interact will use it. The touch controls appear
automatically on touch screens. Add `?touch=1` to the URL to show them on a laptop
(drag or click with the mouse), or `?touch=0` to hide them. Settings → Touch controls
does the same permanently (the URL parameter wins while it's there).

The game saves automatically; **Continue Adventure** on the title screen picks up where
it was left (see "Saved progress" in the
[content guide](CONTENT_GUIDE.md#saved-progress)). In development, add
`?location=<id>` to skip the title and start anywhere without changing the save's
progress, for example `?location=sandbox` for the test area or `?location=zoo`.

## Personal content

Everything personal is plain JSON under `public/content/`, read when the game starts:

- `game-config.json`: the title and the anniversary date (shown on the anniversary
  card and under "Happy 5 Years!", never on the title screen);
- `characters.json`: names, looks (body, hairstyle, clothes, colors) and optional
  hand-made portrait images;
- `locations/NN-name/content.json` + `photos/`: each chapter's intro, dialogue,
  conversations, memories and photos;
- `locations/11-anniversary/letter.json`: the anniversary card (title, headline, letter,
  photos, signature) and the handwritten letter (`"handwritten"`: one scanned image per
  page); the ending's words are in that chapter's `content.json` (`"ending"`);
- `secrets/secrets.json`: the five hidden star messages and the secret ending's book;
  `secrets/content.json`: the lines in the secret place.

[CONTENT_GUIDE.md](CONTENT_GUIDE.md) explains every field with examples. Mistakes never
crash the game: the broken part is skipped or replaced by a default, and
`npm run validate` points to the exact file and line. To preview character changes, open
<http://localhost:5173/dev/characters.html> while `npm run dev` runs (development only).

Code-level settings, such as text speed (`textSpeed`) and walking speed, stay in
`src/game/config/gameConfig.ts`. Maps are JSON too (`public/maps/`, see
[docs/maps.md](docs/maps.md)).

## Project structure

```text
5YearsOfUs/
├── index.html               Page shell; the game mounts into #game-root
├── dev/characters.html      Dev-only character viewer (not in the build)
├── dev/audio.html           Dev-only sound board and level check (not in the build)
├── public/                  Copied as-is into the build
│   ├── favicon.svg
│   ├── content/             ✏️ All personal content (see CONTENT_GUIDE.md)
│   │   ├── game-config.json  characters.json
│   │   ├── locations/       01-mvrc/ … 11-anniversary/ (content.json + photos/)
│   │   ├── secrets/         Hidden stars and the secret ending
│   │   └── sandbox/         Test area content and labeled sample photos
│   ├── maps/                Map layouts (JSON): sandbox, mvrc (chapter 1),
│   │                        ice-skating (chapter 2), beachwood-park (chapter 3),
│   │                        cleveland (chapter 4), zoo (chapter 5),
│   │                        ohio-state (chapter 6), ucsd-san-diego (chapter 7),
│   │                        disneyland (chapter 8), newport-beach (chapter 9),
│   │                        food (chapter 10), anniversary (chapter 11),
│   │                        next-chapter (the secret place)
│   └── assets/              Hand-placed files
│       ├── audio/audio.json  ✏️ Which music and sounds play (built-in, none, or yours)
│       ├── characters/  portraits/  tilesets/  environments/
│       └── objects/     ui/         fonts/   (empty for now)
├── scripts/validate-content.mjs   `npm run validate`
├── docs/maps.md             Map file format
├── src/
│   ├── main.ts              Entry point
│   ├── styles/main.css      Page layout, touch controls, dialogue, photos, menus, journal
│   ├── dev/                 Dev-only tools (character viewer, sound board)
│   └── game/
│       ├── createGame.ts    Phaser game configuration
│       ├── services.ts      Long-lived helpers shared by all scenes
│       ├── audio/           Music (songs as chord charts and melodies, arranged and
│       │                    played by a Web Audio synthesizer), ambience, sounds,
│       │                    footstep surfaces, audio.json, the AudioDirector
│       ├── config/          Code settings; fallback characters if the JSON is broken
│       ├── content/         Content types, loading, checking (shared with validate)
│       ├── characters/      Character art parts, sheet composer, animations, portraits
│       ├── scenes/          Phaser scenes (Boot, Title, Location: plays any map +
│       │                    content, exits, travel, his following and walks, birds,
│       │                    ducks, leaves and light, rides, the fireworks, steam,
│       │                    lighting the way; Menu:
│       │                    title/pause menus over them)
│       ├── interactions/    Interactables, targeting, indicators, interaction runner
│       ├── systems/         Scaling, input, input lock, camera, depth, canopy fading,
│       │                    preferences (applies the settings)
│       ├── entities/        Game objects (Character)
│       ├── maps/            Map format, parser, temporary maps, tilesets, props,
│       │                    decals, routes, wildlife rules, rides, steam, collision
│       │                    and reachability checks
│       ├── companion/       What content can ask of him (follow, stay, walk)
│       ├── minigames/       The tennis rally, skating together and making a meal
│       │                    (rules are pure and tested)
│       ├── progress/        Progression rules (pure) and the Progress service
│       ├── journal/         What the journal and map show (pure, from save + content)
│       ├── save/            Versioned save data and settings, migrations, storage
│       ├── art/             Pixel art drawn in code (tiles, props, UI frames, title
│       │                    scene, journey map, the tennis club, the ice rink, the
│       │                    park, the suburb, painted paths/water/woods/curbs, birds,
│       │                    ducks, leaves, fireflies, a pixel font, the skyline)
│       ├── ui/              UI layer, dialogue box, photo viewer and gallery, title
│       │                    card, chapter counter and notices, menus (title, pause,
│       │                    settings, journal, map, credits), map layout, dev overlay
│       └── utils/           Pure, Phaser-free logic (math, color, input mapping,
│                            ice physics, routes, following, fireworks)
├── tests/                   Vitest unit tests (also validate the real content)
├── CONTENT_GUIDE.md         How to edit the personal content
├── PROGRESS.md              Iteration tracker, decisions, known issues
└── vite.config.ts           Build + test configuration
```

## Display and scaling

The game renders at a fixed **480×270** logical resolution with **16×16** tiles and is
scaled up with nearest-neighbor filtering. By default (`scaling.mode: 'auto'` in
`src/game/config/gameConfig.ts`) it picks the largest scale where each game pixel covers a
whole number of physical screen pixels, which keeps the pixel art perfectly even. If that
would leave more than 20% of the screen unused, it falls back to filling the screen.

- `'integer'` always keeps pixels perfectly even (bigger borders on some screens).
- `'fit'` always fills the screen (pixels may differ by one screen pixel).
- `minIntegerFill` (default `0.8`) tunes when `'auto'` switches.

## Performance

The game is built to run on a phone browser:

- **Nothing loads before it's needed.** The first download is about 550 KB compressed
  (Phaser and the game), plus the small content files. Photos load only when shown, and
  the next one in the viewer is fetched ahead.
- **Photos shown small** (the journal, galleries, card and montage) are copied at the
  size they appear, so a 12-megapixel phone photo doesn't have to be decoded at full
  size for a thumbnail. The photo viewer shows the original. Even so, keep photos under
  about 2000 px on the long side (see CONTENT_GUIDE); `npm run validate` warns above
  3 MB.
- **Art is drawn in code once, behind the title card.** Each place's large pictures
  (terrain, sea, sky, light) are let go two places later, so memory stays level however
  long she plays.
- **A struggling phone slows the game down** (below 15 frames a second) rather than
  letting her step through things.

## Deployment

`npm run build` produces a fully static `dist/` folder. All URLs in it are **relative**
(`base: './'` in `vite.config.ts`), so it works under a GitHub Pages project path such as
`https://<user>.github.io/5YearsOfUs/` without hardcoding the repository name. The
automated GitHub Actions deployment is set up in Iteration 22.

> **Privacy heads-up:** GitHub Pages sites are public, and anything inside `public/`
> (photos, the letter and the "secret" ending included) is downloadable by anyone with
> the link. Phone photos also carry GPS location data unless it is removed. See
> [CONTENT_GUIDE.md › Privacy](CONTENT_GUIDE.md#privacy); Iteration 22 adds full
> deployment guidance.

## Assets and licenses

- All current visuals are original and drawn in code (`src/game/art/`,
  `src/game/characters/`), including the title scene, the journey map, the tennis club
  (floors, walls, nets, court lines, benches, equipment, lighting), the ice rink (boards,
  ice and markings, rental counter, winter decorations, the background skaters), the
  park (painted paths, water and woods, trees, benches, flowers, the footbridge, birds,
  ducks and falling leaves), the suburb (houses, shops, cars, roads and curbs, street
  furniture, welcome signs, fireflies), the zoo (its animals, exhibits, fences, signs,
  gift shop and food stalls, and the lantern festival's lanterns, dragons, lions and
  lion dance), the campus (its brick walkways, library, stadium, halls, gateway, lamps,
  benches, students and their backpacks, squirrels; drawn as impressions, with no
  university logos or marks), UC San Diego and La Jolla (concrete walkways, Geisel
  Library, Price Center and the halls, the trolley and its shelter, club and patio
  tables, eucalyptus, palms and jacarandas, the sea with its surf, sandstone rocks, the
  lifeguard tower, surfboards, cafes, signs and the sea lions; impressions too, with no
  university logos or marks), the theme parks (the castle, Main Street's shops, City Hall,
  the station and railroad, gas lamps and strings of bulbs, ticket booths, carts, the
  carousel, teacups, rocket ride, Ferris wheel and their riders, the snowy mountain,
  the red spires and mine train, the mansion, the pirates' house, the jungle temple and
  boats, the space dome, the second park's gate, theatre, bear-shaped peak and raft,
  red rocks, pier coaster and drop tower, the visitors and their balloons, the
  fireworks and the night sky; impressions with no Disney logos, characters or
  artwork), the beach (the sunset sky with its clouds, sun, glints, island and far
  gulls, the pier and its cafe and telescope, dories and the fish stall, umbrellas,
  chairs, towels, the sandcastle, shells, footprints, the volleyball net, beach
  cruisers, cottages and the gulls; impressions too), the night market (the restaurant
  rooms and shopfronts, the sushi belt and its plates, grills, stalls, the 18 dishes,
  the steam and smoke, string lights, the arch, the photo wall, the garden's lanterns
  and gate; examples, with no restaurant names or logos), the anniversary garden (its
  tiles, the night sky with its stars, moon and shooting stars, the gazebo, rose arches,
  glowing flowers, fairy lights, floating candles, blossom trees, the heart plaza, the
  ten keepsakes, the photo line, the sky lanterns and motes of light), the hidden stars,
  the old gate and its stair of starlight, the secret place (clouds, bench, telescope,
  book stand, the constellation and the telescope's view), the kitten, the carved tree,
  the envelope with its heart seal and the crumpled paper (shaded in code; the writing on
  it is your own scan), the characters'
  hug and hand-holding poses, the anniversary card's frame, the characters' sitting poses,
  the plane, car and paper lantern of the journeys, the small
  capital letters on signs (a 3 × 5
  pixel font made for this project), the Cleveland skyline on the chapter 4 title card
  (a generic silhouette, not traced from a photo), the characters' outfits and skates,
  the emote bubbles, the heart wipe, dust and water glints. They are pixel art made for
  this project, not professional artwork. No third-party art is used. The in-game
  credits list the same.
- **All music, ambience and sound effects are original**, written for this project and
  played by its own synthesizer in code (`src/game/audio/`): the songs are chord charts
  and melodies in `songs.ts`, and the instruments, sounds and ambience are built from
  oscillators and noise with the browser's Web Audio API. No recordings, samples or
  third-party audio are used, and no existing songs or game soundtracks are imitated.
  Recordings you add through `public/assets/audio/audio.json` must be your own or
  licensed for this use (see CONTENT_GUIDE.md).
- The sample photos in `public/content/sandbox/photos/` are original images made for
  this project and labeled "SAMPLE PHOTO".
- **Font:** [Jersey 10](https://github.com/scfried/soft-type-jersey) by The Soft Type
  Project Authors, SIL Open Font License 1.1, bundled via the `@fontsource/jersey-10`
  package (the license ships in `node_modules/@fontsource/jersey-10/LICENSE`).
- **Handwriting font (the anniversary card, the envelope, the telescope's caption):** [Caveat](https://github.com/googlefonts/caveat)
  by The Caveat Project Authors, SIL Open Font License 1.1, bundled via the
  `@fontsource/caveat` package (the license ships in
  `node_modules/@fontsource/caveat/LICENSE`). Only its Latin files are downloaded.
- [Phaser](https://phaser.io) is MIT-licensed.

Any third-party asset added later will be listed here with its license.
