# 5YearsOfUs — _Our Little World_

A personalized, browser-based pixel-art adventure made as a five-year anniversary gift.
It is a top-down exploration game through the places and memories of our relationship,
built with **Phaser 3**, **TypeScript** and **Vite**. It runs entirely in the browser and
deploys as a static site to GitHub Pages: no backend, accounts or API keys.

> **Status:** Iteration 4 of 22 (dialogue and photograph engine). The game boots into a
> development sandbox where you can walk around, have a conversation with portraits and
> expressions, and open a memory board of sample photos. See [PROGRESS.md](PROGRESS.md)
> for the plan, decisions and known limitations.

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
| `npm run check`        | Type check + lint + format check + tests in one go.           |

## Controls (so far)

| Input               | Action                                                       |
| ------------------- | ------------------------------------------------------------ |
| WASD or arrow keys  | Walk (diagonals are normalized)                              |
| E, Space or Enter   | Interact; in dialogue, finish the page, then next page       |
| Escape              | Close dialogue or photos (first leaves the enlarged photo)   |
| ← → or A D          | Photos: previous / next                                      |
| E, Space or Enter   | Photos: next, closing after the last one                     |
| Z                   | Photos: enlarge / shrink                                     |
| Touch: lower left   | Drag: floating joystick                                      |
| Touch: round button | Interact (lights up when something is nearby)                |
| Touch: dialogue box | Finish the page, then next page                              |
| Touch: photos       | Swipe or ◀ ▶ to browse, tap the photo to enlarge, ✕ to close |
| C                   | Swap which character you control (development only)          |
| `` ` `` (backtick)  | Show/hide the dev overlay (development only)                 |

To interact, walk up to something and face it. A small bubble appears above it: faint
when you're close, solid when pressing interact will use it. The touch controls appear
automatically on touch screens. Add `?touch=1` to the URL to show them on a laptop
(drag or click with the mouse), or `?touch=0` to hide them. The pause menu arrives
with the menus in Iteration 7.

## Customizing the characters

Edit `src/game/config/characters.ts`: names, body type, hairstyle (`long`, `bob`,
`short`, `fluffy`), top (`sweater`, `tee`), bottom (`pants`, `skirt`, `shorts`), and
skin, eye, hair, clothing and shoe colors. Shading is generated automatically.

To preview changes, run `npm run dev` and open
<http://localhost:5173/dev/characters.html>. This development-only page shows both sprite
sheets, live idle/walk animations in all four directions, a height comparison, every
hairstyle, and each dialogue portrait expression with its blink and talking frames. It
reloads automatically when you save.

Dialogue portraits are generated from the same settings. To use your own portrait
images instead (drawings, or edited photos), add `portraits` to a character, e.g.
`portraits: { neutral: 'content/portraits/her-neutral.png', happy: '…' }`, with the files
in `public/content/portraits/`. Expressions you leave out use `neutral`, and a missing
file falls back to the generated portrait.

## Dialogue and photos

Interactions are written as data. Until Iteration 5 moves content to JSON files, the
sandbox examples live in `src/game/scenes/sandbox/sandboxInteractions.ts`:

- **Dialogue**: `{ type: 'dialogue', speaker: 'him', expression: 'happy', pages: [...] }`.
  Write each page as naturally as you like: long text continues on the next page
  automatically. A page can also be `{ speaker: 'her', expression: 'blush', text: '…' }`
  to switch speaker mid-conversation. Expressions: `neutral`, `happy`, `blush`,
  `surprised`, `sad`, `thinking`. Leave out `speaker` for narration.
- **Photos**: `{ type: 'photos', title: '…', date: '…', photos: [{ src, caption }] }`.
  `src` is a path inside `public/`, e.g. `content/photos/beach.jpg`. Until a photo is
  ready, write a label in square brackets instead (`'[INSERT PHOTO FROM THE BEACH]'`):
  the game shows a "photo coming soon" card. A wrong path shows the same card, plus the
  path in development builds. Photos are shown at full resolution and never pixelated.
  Keep files reasonably sized for the web (about 2000 px on the long side is plenty).

Text speed is `textSpeed` in `src/game/config/gameConfig.ts`.

## Project structure

```text
5YearsOfUs/
├── index.html               Page shell; the game mounts into #game-root
├── dev/characters.html      Dev-only character viewer (not in the build)
├── public/                  Copied as-is into the build
│   ├── favicon.svg
│   ├── content/examples/    Labeled sample photos used by the sandbox
│   └── assets/              Hand-placed art, audio and fonts (empty for now)
│       ├── characters/  portraits/  tilesets/  environments/
│       └── objects/     ui/         audio/     fonts/
├── src/
│   ├── main.ts              Entry point
│   ├── styles/main.css      Page layout, touch controls, dialogue and photo viewer
│   ├── dev/                 Dev-only tools (character viewer script)
│   └── game/
│       ├── createGame.ts    Phaser game configuration
│       ├── services.ts      Long-lived helpers shared by all scenes
│       ├── config/          Central settings (game, ✏️ characters)
│       ├── characters/      Character art parts, sheet composer, animations, portraits
│       ├── scenes/          Phaser scenes (Boot, development Sandbox)
│       ├── interactions/    Interactables, targeting, indicators, interaction runner
│       ├── systems/         Scaling, input, input lock, camera, depth, canopy fading
│       ├── entities/        Game objects (Character)
│       ├── maps/            Map data (procedural sandbox test map)
│       ├── art/             Pixel art drawn in code (tiles, props, UI frames)
│       ├── ui/              UI layer, dialogue box, photo viewer, dev overlay
│       └── utils/           Pure, Phaser-free logic (math, color, input mapping)
├── tests/                   Vitest unit tests for the pure logic
├── PROGRESS.md              Iteration tracker, decisions, known issues
└── vite.config.ts           Build + test configuration
```

Personal content (dialogue, photos, letters) will live under `public/content/`, kept
apart from game code, starting in Iteration 5.

## Display and scaling

The game renders at a fixed **480×270** logical resolution with **16×16** tiles and is
scaled up with nearest-neighbor filtering. By default (`scaling.mode: 'auto'` in
`src/game/config/gameConfig.ts`) it picks the largest scale where each game pixel covers a
whole number of physical screen pixels, which keeps the pixel art perfectly even. If that
would leave more than 20% of the screen unused, it falls back to filling the screen.

- `'integer'` always keeps pixels perfectly even (bigger borders on some screens).
- `'fit'` always fills the screen (pixels may differ by one screen pixel).
- `minIntegerFill` (default `0.8`) tunes when `'auto'` switches.

## Changing the title

Edit `title` in `src/game/config/gameConfig.ts`. In Iteration 5 this moves to
`public/content/game-config.json`, so it can be changed without touching code.

## Deployment

`npm run build` produces a fully static `dist/` folder. All URLs in it are **relative**
(`base: './'` in `vite.config.ts`), so it works under a GitHub Pages project path such as
`https://<user>.github.io/5YearsOfUs/` without hardcoding the repository name. The
automated GitHub Actions deployment is set up in Iteration 22.

> **Privacy heads-up:** GitHub Pages sites are public, and anything inside `public/` is
> downloadable by anyone with the link. Iteration 22 adds full guidance and an optional
> local-only build for content you'd rather keep private.

## Assets and licenses

- All current visuals are original and drawn in code (`src/game/art/`,
  `src/game/characters/`). No third-party art or audio is used yet.
- The sample photos in `public/content/examples/photos/` are original images made for
  this project and labeled "SAMPLE PHOTO".
- **Font:** [Jersey 10](https://github.com/scfried/soft-type-jersey) by The Soft Type
  Project Authors, SIL Open Font License 1.1, bundled via the `@fontsource/jersey-10`
  package (the license ships in `node_modules/@fontsource/jersey-10/LICENSE`).
- [Phaser](https://phaser.io) is MIT-licensed.

Any third-party asset added later will be listed here with its license.
