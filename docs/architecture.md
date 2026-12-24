# How the game is built

A map of the code for whoever works on it next. To change the story, photos or words,
you don't need any of this: see [CONTENT_GUIDE.md](../CONTENT_GUIDE.md). The reasons
behind the bigger choices are in [PROGRESS.md](../PROGRESS.md) ("Architectural
decisions").

## The short version

- **Phaser 3** runs the world (scenes, sprites, arcade physics, cameras, tweens);
  **TypeScript** (strict) and **Vite** build it into a static site.
- **Everything personal is data**: JSON under `public/content/` (words, photos, the
  letter, the secret), maps under `public/maps/`, audio choices in
  `public/assets/audio/audio.json`. The code never contains personal text.
- **All art and music are made in code** at runtime: pixel art is painted onto canvases
  (`src/game/art/`), music is written as chord charts and melodies and played by a small
  Web Audio synthesizer (`src/game/audio/`). No image or audio files are needed.
- **The interface** (dialogue, menus, photos, the journal, the card, the letter) is
  plain HTML and CSS in a layer over the canvas, drawn in the same game pixels.
- **Rules are pure functions**, kept apart from Phaser so they're tested in Node:
  progression, saving, map checks, content parsing, the mini-games' rules, movement.
- **No server.** Progress is saved in the browser's localStorage.

## Starting up

```text
index.html ──▶ src/main.ts
                 ├─ reads game-config.json, characters.json, audio.json (fetch)
                 └─ createGame()  (src/game/createGame.ts)
                      ├─ Phaser.Game: 480×270, pixel art, arcade physics, no Phaser audio
                      ├─ services: one set of long-lived helpers for every scene
                      └─ scenes: Boot ─▶ Title ─▶ Location (+ Menu over either)
```

`main.ts` loads the few files needed before anything shows, then hands them to
`createGame`, which builds the **services** (`src/game/services.ts`) and starts the
scenes. Scenes get the services with `getServices(scene)`:

| Service         | What it is                                                               |
| --------------- | ------------------------------------------------------------------------ |
| `content`       | The game config, characters and each chapter's content, loaded on demand |
| `progress`      | The save: what's found, finished, unlocked; saves as it changes          |
| `preferences`   | The settings (volumes, text speed, reduced motion, touch controls)       |
| `audio`         | The `AudioDirector`: all music, ambience and sounds                      |
| `uiLayer`       | The HTML layer over the canvas, scaled with it                           |
| `touchControls` | The joystick and the action button on touch screens                      |
| `titleCard`     | The chapter title card shown on arrival                                  |
| `journey`       | The little trips across the chapter map (plane, car, lantern)            |
| `placeTextures` | Which big per-place pictures to keep, and which to let go                |
| `overlayRoot`   | Where full-screen overlays (photos, letter) go                           |

## Scenes

- **Boot** (`scenes/BootScene.ts`): makes the procedural textures (props, tiles,
  characters), then goes to the title (or, in development, `?location=<id>`).
- **Title** (`scenes/TitleScene.ts`): the animated title screen and its menu.
- **Location** (`scenes/location/LocationScene.ts`): plays **any** place. It loads the
  place's map and content, builds the world, puts the characters in, and runs
  everything that happens there. A place's features live in their own classes in the
  same folder, created by the scene and given what they need: `Outdoors` (light, lamps),
  `Wildlife`, `Animals`, `Students`, `Rides`, `Surf`, `Horizon`, `Fireworks`,
  `Companion` (him following and walking with her), `Reunion` and `SecretEnding` (the
  endings), `HiddenStars`, `SecretPath`, `WayTrail`, `Pets` and others. Each is quiet on maps that
  don't use it. `buildWorld.ts` lays out the tiles, terrain, props and collision;
  `travel.ts` moves between places.
- **Menu** (`scenes/MenuScene.ts`): the pause and title menus (settings, journal, chapter
  map, credits), run over the paused scene.

Going somewhere is always the same path: fade or heart wipe out, an optional journey,
restart the Location scene with the new place, title card, fade in. The scene cleans up
everything it made when it shuts down; each cleanup step is guarded, so one failing can
never stop her leaving.

## Content

```text
public/content/*.json ──fetch──▶ parse (content/parse*.ts) ──▶ typed objects
                                     └─ issues (content/issues.ts)
                                          ├─ in the game: logged, defaults fill in
                                          └─ npm run validate: printed with file + field
```

- `content/` reads and checks every file. A mistake never crashes the game: the broken
  part is skipped or replaced, and the issue says where. `npm run validate`
  (`scripts/validate-content.mjs`) runs **the same checks** without starting the game,
  plus map checks and a count of placeholders left.
- `content/locations.ts` lists the chapters in order (folder, map, chapter number).
- Paths in content are relative to the file's folder; a leading `/` means the
  `public/` folder. URLs are made relative to the page (`utils/assetUrl.ts`), so the
  same build works at any address, such as a GitHub Pages project path.

## Maps

Maps are JSON (`public/maps/`, format in [maps.md](maps.md)): ground tiles from a
legend, props, interaction areas, exits, spots, routes and place features (light,
animals, waves, stars). `maps/parseMap.ts` checks them; `maps/collision.ts` and
`maps/placement.ts` work out what's solid and where someone can stand, and a test walks
every map from her start to make sure everything that matters can be reached.

## Interactions

What happens when she presses interact is content: an interaction's `steps` (dialogue,
photos, a choice, a mini-game, walking together, the ending…) run in order through
`interactions/runActions.ts`, with one handler per step type
(`interactions/actionHandlers.ts`). `InteractionSystem` finds what she faces, shows the
bubble, and records what she's seen. Adding a new kind of step means a new type in
`content/types.ts`, its parsing, and a handler.

## Art

`art/` paints everything onto canvases with a small `PixelBuffer` (hex colors, drawn in
one copy per picture), then registers it as a Phaser texture. Tiles and props are made
once at boot; a place's large pictures (terrain, sea, sky, light) are painted when she
arrives, behind the title card, and let go two places later. Characters are composed
from parts (`characters/`) according to `characters.json`.

## Interface

`ui/` builds the HTML interface: `UiLayer` sizes it to the canvas, so `--px` is one game
pixel. Dialogue (`ui/dialogue/`), photos (`ui/photos/`), menus (`ui/menu/`), the
endings (`ui/ending/`: montage, card, handwritten letter, telescope) and notices
(`ui/progress/`). All words the interface itself uses (button labels, hints) are in
`ui/strings.ts`.

The pause menu's area map is made when the menu opens: `scenes/location/areaMapView.ts`
gathers what it shows from the scene (her, him, found memories, the exit gates, regions)
and the hint from `progress/hints.ts` (pure: nearest unfound memory, compass direction,
region); `scenes/location/areaPicture.ts` redraws the place at full size from the
world's own textures (tiles, terrain, ground decals, props; never the stars or the secret
path). `ui/menu/screens/AreaMapScreen.ts` shrinks it to fit, places the markers and
names (`maps/areaMap.ts`, pure: spots, labels, zoom and pan) and lets go of the big
picture when it closes.

The trail to the next place is `scenes/location/WayTrail.ts`. When the `next` exit gate
opens it asks `maps/route.ts` (pure, tested without Phaser) for a distance field: how far
every tile is from the exit, walking round walls and solid props, with small extra costs
beside walls and just behind props. Going downhill from her tile is the way; it is
straightened into runs with room either side, and marks are placed along it at whole
multiples of 24 pixels from the end, so they stay put as she walks. The way is kept while
she stays on it or beside it, and worked out again only when she strays. Each mark is a
ground image (just above shadows, under props and people) plus, at night, an additive
gold copy above the night tint. It shows only while she can walk and the setting
(`wayTrail`, read through `Preferences`) is on; the art is `art/trailArt.ts`, drawn in code.

## Audio

One `AudioDirector` (`audio/AudioDirector.ts`) owns all sound. It starts at the first
key press or tap (a browser rule), schedules music a moment ahead, crossfades between
places, and quiets music under important moments. Songs are data (`audio/songs.ts`);
`audio/catalog.ts` says what plays where; `audio.json` can swap any piece for a
recording. Footsteps follow the ground under her feet (`audio/surfaces.ts`).

## Saving

`save/` keeps a versioned save in localStorage (`5yearsofus:save`). Older saves are
upgraded by migrations, and a save with problems is repaired as far as it can be (or, if
unreadable, replaced by a new game); either way the original is first copied to
`5yearsofus:save-backup`. If storage is blocked or full, the game keeps playing without
saving. `progress/rules.ts` decides what's unlocked; `progress/Progress.ts` applies it
and saves.

## Input

Keyboard and touch go through the same actions (`systems/ActionInput.ts`,
`MovementInput`); `InputLock` pauses movement during dialogue, cinematics and menus.
Touch controls appear on touch screens (`systems/TouchControls.ts`).

## Tests

`tests/` (Vitest, in Node) covers the rules, parsing, maps, progression, saving, audio
arranging and rendering helpers, and **checks the real content**: every map, every
chapter's content, and a full play-through from a new game to both endings by the
game's own rules. The tests are written to keep passing once the placeholders are
replaced with real words and photos. `npm run check` runs the type check, lint,
formatting, tests and the content check.

## Adding things

- **A memory or object in an existing chapter**: content plus a place on the map; no
  code (CONTENT_GUIDE, "Adding a memory").
- **A character**: `characters.json`; no code.
- **A prop or tile**: draw it in `art/` (a painter function), register its size and
  collision in `maps/props.ts` or `maps/tilesets.ts`, then use it in a map.
- **A chapter**: a content folder, a map, an entry in `content/locations.ts`, music in
  `audio/catalog.ts`, and a stop on the chapter map (`ui/map/mapLayout.ts`). The temporary
  map means a chapter is playable from its content before its map exists.
- **A new kind of step**: a type in `content/types.ts`, parsing in
  `content/parseLocation.ts`, a handler in `interactions/actionHandlers.ts`.

## Build

`vite.config.ts` uses a relative base (`./`), puts the code in `dist/bundle/` with
Phaser in its own file, and (`vite.plugins.ts`) leaves the development sandbox out of
the build and adds `private/` in the private copy. Development-only pages
(`dev/characters.html`, `dev/audio.html`) and the dev overlay are not in the build.
Publishing is `.github/workflows/deploy.yml` (see [deployment.md](deployment.md)).
