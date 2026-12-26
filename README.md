# 5YearsOfUs — _Our Little World_

A personalized, browser-based pixel-art adventure made as a five-year anniversary gift.
It is a top-down exploration game through the places and memories of our relationship,
built with **Phaser 3**, **TypeScript** and **Vite**. It runs entirely in the browser and
deploys as a static site to GitHub Pages: no backend, accounts or API keys.

> **Status: complete.** All eleven chapters, the ending, the secret ending, music and
> sounds, saving, the journal, the chapter map, a map of each place and memory hints are
> built, tested and ready to publish.
> The personal words and photos are `[INSERT …]` placeholders until you fill them in:
> see [CONTENT_GUIDE.md](CONTENT_GUIDE.md). No TypeScript needed.

## What's in the game

The game opens on an animated title screen with Start / Continue, Settings and Credits,
then follows eleven chapters:

1. **An indoor tennis club** with a lobby and two lit courts, two memories, things to
   look at and talk about, and an optional tennis rally with him.
2. **Thornton Park Ice Arena**, where she really skates (momentum and gliding on the
   ice), with reflections, people skating laps, winter decorations, two memories and an
   optional lap skating together.
3. **A park on a sunny afternoon**: winding trails, woods, a pond with ducks, birds,
   falling leaves, three memories, and him joining her, with an optional stroll side by
   side round the pond.
4. **A golden-hour evening in Beachwood and Solon**: houses and lawns, shops, parked
   cars, welcome signs and fireflies, each town's name shown as she walks in, three
   memories, and him walking with her.
5. **Cleveland Metroparks Zoo**: exhibits with giraffes, zebras, elephants, kangaroos,
   lemurs, gorillas, red pandas, tigers and flamingos, a gift shop and food stalls, and,
   through a lantern gate, the Asian Lantern Festival at night with glowing dragons,
   lions and a lion dance. Four memories and an optional animal-spotting card.
6. **The Ohio State campus**: the Oval, Thompson Library, Ohio Stadium and Mirror Lake,
   students and squirrels, and four memories; leaving west, a little plane flies across
   the chapter map to California.
7. **UC San Diego and La Jolla**: Price Center, Library Walk and Geisel Library, the
   trolley, then a trail through the eucalyptus to the coast at sunset, with sea lions on
   the rocks, waves on the sand, little cafes and four memories.
8. **Disneyland and California Adventure** side by side: Main Street, the castle, the
   carousel and teacups, the mountains, the mansion and the jungle, then Buena Vista
   Street, the pier with its coaster and Ferris wheel, and the drop tower. Five memories;
   the last sets off fireworks over the castle, and the parks stay lit at night.
9. **Newport Beach at sundown**: the sun low over the sea, waves, a pier out to a cafe,
   the dory fleet, the boardwalk and cottages, four memories, a walk along the water and
   an optional moment sitting together while the sun sets.
10. **Your food places**, along a street at night: Ramen Nagi, Din Tai Fung, Korean
    BBQ, The Cheesecake Factory and the kitchen where you cooked together, as rooms to
    walk into; a taco stand, In-N-Out, Chipotle, Wingstop, a Korean food stall, Pho Lee,
    Chef Fei, Brassica and Mango Mango along the street; a food photo wall and an
    optional "make a meal together" game at the kitchen stove. Fourteen memories, one
    for each place; the last lights a path of lanterns to the one place left. The names
    are plain lettering on the signs, with no logos (they belong to their owners).
11. **"Somewhere Just for Us"**, a garden at night that lights up as she arrives. He
    waits in a heart-shaped plaza ringed by a keepsake from every chapter. The ending:
    they walk to each other, talk, hug and turn to the stars; then the memories she found,
    "Happy 5 Years!", an anniversary card, and a handwritten letter (your scans) that
    arrives in an envelope, pops its heart seal, and unfolds from a crumpled ball.

Off the main path, five hidden stars glimmer in five chapters; with all five and the
ending seen, a stair of starlight opens in the garden to a secret place with a telescope,
a book and one more ending. A kitten, initials carved in a tree and a tucked-away photo
wait to be found too. Every place has its own original music and sounds, made in code.
Once every memory in a place is found, a faint trail of arrows on the ground shows the way
to the next place. Escape pauses: a map of the place she's in (where she and he are, the memories she's
found, the ways on and back, the names of its areas), a hint that points toward a memory
she hasn't found yet, a memory journal, an illustrated chapter map, settings (volumes,
text speed, the trail to the next place, reduced motion, touch controls, fullscreen) and a safe progress reset. Progress
saves automatically in the browser. It plays with a keyboard or a touch screen.

## Documentation

| Read                                         | For                                                                                                                                                                                             |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [CONTENT_GUIDE.md](CONTENT_GUIDE.md)         | Everything personal: photos, dialogue, adding memories, characters, the card and the handwritten letter, the secret ending, music, Easter eggs, a checklist before publishing, troubleshooting. |
| [docs/deployment.md](docs/deployment.md)     | Publishing with GitHub Pages, privacy, and a private copy for things that shouldn't be public.                                                                                                  |
| [docs/architecture.md](docs/architecture.md) | How the code is organized, for changing or extending it.                                                                                                                                        |
| [docs/maps.md](docs/maps.md)                 | The map format: tiles, props, places for memories, exits and everything that moves.                                                                                                             |
| [PROGRESS.md](PROGRESS.md)                   | How it was built, iteration by iteration: decisions, known limitations, test results.                                                                                                           |

## Privacy

> **Everything published with GitHub Pages is public.** Anyone with the address can play
> the game and download every file in it: photos, the scanned letter, the card and the
> "secret" ending included. With a free GitHub account the repository, and its whole
> history, is public too. Phone photos carry GPS location data unless it's removed.
> Anything that shouldn't be public can go in a **private copy** that's never pushed or
> published. Read [docs/deployment.md › Privacy](docs/deployment.md#privacy) before
> publishing.

## Installation

You need **Node.js 22.12 or newer** (with npm, which comes with it) and **git**.
`.nvmrc` pins Node 22: with [nvm](https://github.com/nvm-sh/nvm), run `nvm use`; or
install the current Node 22 or newer from [nodejs.org](https://nodejs.org).

```bash
git clone git@github.com:<your-username>/5YearsOfUs.git
cd 5YearsOfUs
npm install
```

## Local development

```bash
npm run dev
```

Open the address Vite prints (normally <http://localhost:5173>). Code changes reload by
themselves; after editing content JSON, reload the page.

Development-only helpers (none of them are in the published game):

- `?location=<id>` skips the title and starts anywhere, without touching the save's
  progress, for example `?location=zoo` or `?location=sandbox` (a test area);
- the dev overlay (top left) shows the frame rate, scale, where she stands (**tile
  (x, y)**, handy for placing things on maps) and the save; `` ` `` hides it.
  **Shift+R** resets progress, and **C** swaps which character you control;
- <http://localhost:5173/dev/characters.html> previews the characters, and
  <http://localhost:5173/dev/audio.html> is a sound board for every piece of music and
  sound, with a level check.

Anywhere, published game included, `?touch=1` shows the touch controls on a laptop and
`?touch=0` hides them (see [Controls](#controls)).

Before committing a code change, run `npm run check` (types, lint, formatting, tests and
content). For content changes, `npm run validate` is enough.

## Production builds

```bash
npm run build     # type-check and build the static site into dist/
npm run preview   # play that build at http://localhost:4173
```

`dist/` is the whole game: an `index.html`, the code in `bundle/`, and the content and
maps copied from `public/`. Every path in it is relative, so it works from any address.
The development pages, the dev overlay and the test sandbox are left out.

`npm run build:private` builds a **private copy** into `dist-private/`, with the files
from `private/` added (see [docs/deployment.md](docs/deployment.md#a-private-copy)).

## Deployment

Pushing to `main` publishes the game to GitHub Pages
(`.github/workflows/deploy.yml`): it checks the content, builds the game and publishes
`dist/` to `https://<your-username>.github.io/5YearsOfUs/`. A content error stops the run
and leaves the live site as it was. One-time setup: **Settings → Pages → Source: GitHub
Actions**. Step by step, and what to do when a run fails:
[docs/deployment.md](docs/deployment.md).

## Scripts

| Command                    | What it does                                                  |
| -------------------------- | ------------------------------------------------------------- |
| `npm run dev`              | Start the dev server with hot reload.                         |
| `npm run build`            | Type-check, then build the static site into `dist/`.          |
| `npm run preview`          | Serve the production build locally (<http://localhost:4173>). |
| `npm run dev:private`      | The dev server with `private/` added (a private copy).        |
| `npm run build:private`    | Build the private copy into `dist-private/`.                  |
| `npm run preview:private`  | Serve the private copy locally.                               |
| `npm run typecheck`        | TypeScript strict type check only.                            |
| `npm run lint`             | ESLint (type-aware rules).                                    |
| `npm run format`           | Format everything with Prettier.                              |
| `npm run format:check`     | Verify formatting without changing files.                     |
| `npm test`                 | Run the Vitest unit tests once.                               |
| `npm run test:watch`       | Run tests in watch mode.                                      |
| `npm run validate`         | Check all content files, photos, maps and audio.json.         |
| `npm run validate:private` | The same, with `private/` added.                              |
| `npm run check`            | Type check + lint + format check + tests + content check.     |

Development pages (served by `npm run dev` only, not part of the build):
`/dev/characters.html` previews the characters, and `/dev/audio.html` is a sound board
that plays every piece of music, ambience and sound, with a **Check levels** button that
measures how loud each one is.

## Controls

| Input               | Action                                                                       |
| ------------------- | ---------------------------------------------------------------------------- |
| WASD or arrow keys  | Walk (diagonals are normalized)                                              |
| E, Space or Enter   | Interact; in dialogue, finish the page, then next page                       |
| Escape              | Close dialogue or photos (first leaves the enlarged photo)                   |
| Escape              | Otherwise: pause menu; in menus, go back one step                            |
| Menus               | Arrows/WASD to choose, E/Space/Enter to select, ← → change                   |
| Mouse / touch       | Menu button (top right) pauses; click or tap menu items                      |
| Area Map            | Z closer / whole map, arrows look around (closer), H hint; drag on touch     |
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

The pause menu's **Area Map** shows the place she's in, in miniature: her (with a heart)
and him, a gold heart for each memory she's found here, the ways forward and back (a lock
while the way forward is closed) and the names of its areas. **Hint** opens the same map
with a soft gold circle around roughly where a memory she hasn't found yet is, and a line
like "A memory is waiting a little way to the north-west, around Mirror Lake." It points
to the nearest memory needed to finish the chapter first, then the extras; at the garden,
to him. Memories she hasn't found aren't marked, and the hidden stars and the secret path
never appear on it (a stair shows only once it has opened). Each memory can have its own
hint line in the content: see the
[content guide](CONTENT_GUIDE.md#hints-and-the-area-map).

Once every memory a place needs is found and the way forward opens, a short line of faint,
pale gold chevrons appears on the ground a step or two ahead of her, following the walking
route to the next place (round walls and buildings, along paths), with a soft glow drifting
along them; at night they glow a little so they still show. Five show at a time, staying
put as she walks; they fade out while she can't walk (a conversation, the menu, a scene)
and near the exit, whose own arrow takes over. **Settings → Show the way** turns them off
(and on again); it's on unless she turns it off, and the choice is saved.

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
├── .github/workflows/deploy.yml   Publishes to GitHub Pages on every push to main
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
│   └── assets/audio/        ✏️ audio.json: which music and sounds play (built-in, none,
│                            or your recordings, which go here too)
├── private/                 ✏️ Private copy only: never committed (see its README)
├── scripts/validate-content.mjs   `npm run validate`
├── docs/
│   ├── deployment.md        Publishing, privacy, the private copy
│   ├── architecture.md      How the code is organized
│   └── maps.md              Map file format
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
│       ├── scenes/          Phaser scenes: Boot, Title, Menu (title and pause menus
│       │                    over them) and Location, which plays any map + content,
│       │                    with each place feature in its own class (light, animals,
│       │                    waves, rides, fireworks, the endings, the stars…)
│       ├── interactions/    Interactables, targeting, indicators, interaction runner
│       ├── systems/         Scaling, input, input lock, camera, depth, canopy fading,
│       │                    preferences (applies the settings)
│       ├── entities/        Game objects (Character)
│       ├── maps/            Map format, parser, temporary maps, tilesets, props,
│       │                    decals, routes, wildlife rules, rides, steam, collision
│       │                    and reachability checks, the area map's layout, the way
│       │                    to the next place (pure)
│       ├── companion/       What content can ask of him (follow, stay, walk)
│       ├── minigames/       The tennis rally, skating together and making a meal
│       │                    (rules are pure and tested)
│       ├── progress/        Progression rules and memory hints (pure), and the
│       │                    Progress service
│       ├── journal/         What the journal and map show (pure, from save + content)
│       ├── save/            Versioned save data and settings, migrations, storage
│       ├── art/             Pixel art drawn in code: every tile, prop, place, sky and
│       │                    sea, the title scene, the journey map, a pixel font
│       ├── ui/              UI layer, dialogue box, photo viewer and gallery, title
│       │                    card, chapter counter and notices, menus (title, pause,
│       │                    settings, journal, map, credits), the endings (montage,
│       │                    card, handwritten letter, telescope), dev overlay
│       └── utils/           Pure, Phaser-free logic (math, color, input mapping,
│                            ice physics, routes, following, fireworks)
├── tests/                   Vitest unit tests (also check the real content and play
│                            the whole adventure by its rules)
├── CONTENT_GUIDE.md         How to edit the personal content
├── PROGRESS.md              Iteration tracker, decisions, known issues
├── vite.config.ts           Build + test configuration
└── vite.plugins.ts          Leaves the sandbox out of the build; adds private/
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

## Troubleshooting

- **Something in the game looks wrong or is missing:** run `npm run validate`; it names
  the file and field. The table in
  [CONTENT_GUIDE.md › Troubleshooting](CONTENT_GUIDE.md#troubleshooting) covers the
  usual messages.
- **A run failed in the Actions tab, or the published site is out of date:**
  [docs/deployment.md › When a run fails](docs/deployment.md#when-a-run-fails).
- **`npm install` or `npm run dev` fails straight away:** check `node --version` is
  22.12 or newer. If port 5173 is busy, Vite picks the next one and prints it.
- **`npm run check` fails after editing content:** run `npm run validate` to see the
  content problem; if it's a test failing after a code change, its message says what's
  expected.
- **No sound:** press a key or tap first (browsers only allow sound after that), check
  Mute and the volumes in Settings, and on an iPhone the silent switch.
- **Starting over:** Settings → Reset progress (on the title screen or in the pause
  menu).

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
  cruisers, cottages and the gulls; impressions too), the food places (the restaurant
  rooms and shopfronts, the dumpling window, cheesecake case and booths, the kitchen's
  fridge, stove, counter, sink and pots, the restaurant fronts and stalls along the
  street, the sushi belt and its plates, grills, the 18 dishes, the steam and smoke,
  string lights, the arch, the photo wall, the garden's lanterns and gate; impressions
  of each kind of food, with the restaurants' names as plain lettering and no logos or
  trade dress), the anniversary garden (its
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
