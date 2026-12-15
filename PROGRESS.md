# Progress

Project **5YearsOfUs**, the game **Our Little World** (working title, configurable).

## Workflow rules

- The game is built in 22 iterations, **one at a time**. Each iteration ends with a review
  stop, and the next starts only after explicit approval.
- The owner reviews, commits and pushes. Tooling never runs `git add`, `git commit` or
  `git push`.
- Every iteration must leave `npm run check` and `npm run build` passing and the game
  runnable.
- Personal content always uses clearly labeled `[INSERT …]` placeholders. No memories,
  dates or details are invented.

## Iterations

- [x] **1. Project initialization and foundation** (completed 2026-12-15, awaiting review)
- [ ] 2. Character sprites and movement
- [ ] 3. Interaction engine
- [ ] 4. Dialogue and photograph engine
- [ ] 5. Content configuration and map architecture
- [ ] 6. Progression and save system
- [ ] 7. Main menu and memory journal
- [ ] 8. Chapter 1: Mayfield Village Racquet Club
- [ ] 9. Chapter 2: Ice skating rink
- [ ] 10. Chapter 3: Beachwood Park
- [ ] 11. Chapter 4: Cleveland, Beachwood and Solon
- [ ] 12. Chapter 5: The zoo
- [ ] 13. Chapter 6: Ohio State University
- [ ] 14. Chapter 7: UCSD and San Diego
- [ ] 15. Chapter 8: Disneyland
- [ ] 16. Chapter 9: Newport Beach
- [ ] 17. Chapter 10: Food adventure
- [ ] 18. Chapter 11: Anniversary garden and main ending
- [ ] 19. Hidden collectibles and secret ending
- [ ] 20. Audio and visual polish
- [ ] 21. Testing, accessibility and performance
- [ ] 22. GitHub Pages deployment and documentation

## Iteration 1: what was built

- Vite 8 + TypeScript 6 (strict) + Phaser 3.90 project, with ESLint 10 (type-aware),
  Prettier 3 and Vitest 5.
- Fixed 480×270 canvas with pixel-perfect scaling that adapts to window size, orientation,
  browser zoom and moving between monitors with different pixel densities.
- A procedurally generated 40×30-tile test map: grass variants, winding crossing paths and
  a heart-shaped flower bed.
- A temporary, single-frame player sprite with a feet-level physics body, WASD/arrow
  movement with normalized diagonals, map-edge collision and a basic following camera.
- A development-only overlay showing FPS, the current scale and the player's tile position.
- 28 unit tests covering scaling math, movement, pixel-grid parsing, map generation and
  the RNG.

## Architectural decisions

1. **Phaser 3.90.0**, the final Phaser 3 release, as requested. npm's `latest` is now
   Phaser 4; upgrading would be a deliberate decision, not an accident (`~3.90.0` pin).
2. **TypeScript 6.0**, not 7.0: `typescript-eslint` currently supports TypeScript < 6.1.
3. **Import Phaser as `import * as Phaser from 'phaser'`**: Phaser's ESM build has no
   default export.
4. **Relative base path (`base: './'`)**: one build works on a GitHub Pages subpath, a
   custom domain or locally. Verified by serving `dist/` from `/5YearsOfUs/`.
5. **Generated JS/CSS goes to `dist/bundle/`** so it never mixes with hand-placed files
   from `public/assets/`. Phaser is split into its own chunk for better caching.
6. **Custom scaling instead of Phaser's `FIT` mode**: Phaser runs in `Scale.NONE` and
   `ViewportScaler` sets the zoom. The scale is chosen in _device_ pixels, so Retina and
   125%-scaled Windows screens get perfectly even pixels too. The math is a pure function
   (`utils/scaling.ts`) and is unit-tested.
7. **Pure logic lives outside Phaser** (`utils/`, `maps/`, `art/pixelGrid.ts`), so tests
   run in Node without a browser or canvas.
8. **Placeholder art is drawn in code from text pixel grids** (`art/pixelGrid.ts`): one
   character per pixel plus a palette. This is easy to review in diffs and needs no
   binary files. The same technique may be used for real sprites in Iteration 2.
9. **The dev overlay is plain DOM**, loaded only behind `import.meta.env.DEV`, so it is
   stripped from production builds.
10. **Input is device-independent**: keyboard keys map to a `DirectionalInput`, which
    becomes a movement vector. Touch controls (Iteration 2) will feed the same shape.
11. **Collision happens at the feet**: the player's physics body is a small box at its
    feet and its origin is between the feet, ready for depth sorting.

## Known issues and limitations

- **All visuals are temporary placeholders.** The player is one static frame (no walk or
  idle animation, no facing direction), and the test map has hard grass/path edges.
  Real characters come in Iteration 2 and real environments from Iteration 8.
- No tile collision yet (only the map edges); the camera follow is basic with no
  smoothing. Both are Iteration 2.
- **No touch controls yet**, so phones can display the game but can't move. On a portrait
  phone the game is small and letterboxed; a rotate hint and mobile layout come with
  touch controls (Iteration 2) and the accessibility pass (Iteration 21).
- No in-game text or pixel font yet. A licensed pixel font will be chosen with the
  dialogue UI (Iteration 4).
- In `auto` scaling mode a screen may show wide borders (e.g. 960×540 inside a
  1366×657 window) because whole-pixel scaling is preferred. Tune `minIntegerFill` or
  switch `mode` in `gameConfig.ts` if filling the screen matters more.
- The temporary sprite's head can overlap the top map edge by a few pixels, because
  collision is measured at the feet. This is expected for top-down games and will be
  handled by map design.

## Verification log

- **Iteration 1**: `npm run check` (type check, lint, format, 28 tests) passes, and
  `npm run build` passes. A headless Chromium smoke test ran against the dev server, the
  production preview, and the build served from a `/5YearsOfUs/` subpath. It covered five
  viewports (1080p, Retina laptop, 1366×657, phone landscape and phone portrait): every
  one rendered pixel-perfect with no console errors or failed requests. Movement right and
  up-left worked, and the player stopped at the map edge.
