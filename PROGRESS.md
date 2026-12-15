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

- [x] **1. Project initialization and foundation** (completed 2026-12-15, committed)
- [x] **2. Character sprites and movement** (completed 2026-12-15, awaiting review)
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

## Iteration 2: what was built

- **Two original pixel-art characters**, drawn in code from layered text pixel grids
  (paper-doll style: head, hair, torso, legs, skirt). He is 28 px tall and she is 26 px:
  a visible but modest difference, close to the real 5'10" vs 5'6" ratio. Faces use a
  simple two-pixel-eye style, the same for both, with no exaggerated features.
- **Configurable look** in `src/game/config/characters.ts`: body type, four hairstyles,
  two tops, three bottoms and every color. Shading is derived from the base colors.
  Names are `[HER NAME]` / `[HIS NAME]` placeholders.
- **Animations in four directions**: idle (gentle breathing plus an occasional blink) and
  a four-step walk cycle. The left view is a mirror of the right view.
- **Collision** with trees, bushes, rocks, fences, the other character and the map edges.
  Collision boxes sit at the base of each object, so characters can walk behind a tree's
  canopy. Canopies fade to half opacity while hiding the player.
- **Depth sorting** by feet position, with soft ground shadows under characters and props.
- **Smooth camera** that eases toward the player, scrolls in whole pixels (no shimmer) and
  stops at map edges.
- **Touch controls**: a floating pixel-art joystick for phones and tablets with 8
  directions and a dead zone. It shows automatically on touch screens; `?touch=1` or
  `?touch=0` in the URL overrides that. Portrait phones get a small "turn sideways" hint.
- **Sandbox scene** with both characters, props and a fence with a gate. In development
  builds, **C** swaps which character you control.
- **Dev character viewer** (`/dev/characters.html`, dev server only): both sprite sheets,
  live animations, a height comparison and every hairstyle on both bodies.
- 146 unit tests (up from 28).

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
12. **Characters are generated, not hand-drawn sheets.** Each 16×32 frame is composed from
    shared part grids and recolored from a palette derived from a few base colors.
    Changing a hairstyle or outfit regenerates all 20 frames, keeping proportions,
    outlines and animation timing consistent between both characters. Feet always sit on
    the frame's bottom row.
13. **Five frames per facing** (stand, breathe, blink, two strides) cover both animations.
    Frame durations are per frame, so idle can linger and blink quickly. Turning while
    walking keeps the stride phase, so there is no stutter on direction changes.
14. **Depth = feet y** for everything standing in the world. Ground and shadows use fixed
    low depths (`systems/depth.ts`), and `Overhead` is reserved for things like roofs.
15. **Props collide with invisible base boxes**, separate from their art, so tall objects
    can overlap characters standing behind them. `OcclusionFader` fades tall props that
    would hide the player.
16. **Our own camera smoothing** (`systems/CameraFollow.ts`): frame-rate-independent
    easing, clamping, and whole-pixel scrolling. Character visuals and the camera update
    in `POST_UPDATE`, after physics, so the camera never lags a frame behind.
17. **Arcade physics uses a variable time step** (`fixedStep: false`) so walking is
    smooth on 90/120/144 Hz screens, not only 60 Hz.
18. **Touch controls are DOM, not canvas**: they stay thumb-sized whatever the game's
    pixel scale, and they produce the same `DirectionalInput` as the keyboard
    (`systems/MovementInput.ts` merges both).
19. **Long-lived helpers are shared through the game registry** (`services.ts`), so scenes
    don't create duplicate DOM controls on restart.
20. **The character viewer is a separate dev page** (`dev/characters.html`) and is not
    part of the production build.

## Known issues and limitations

- **All art is still placeholder-quality**, drawn in code for this project (original, no
  third-party assets). The characters are a solid, consistent base, but they are not
  professional final art. Their default colors and hairstyles are generic. Adjust them
  in `src/game/config/characters.ts` to resemble you both (preview with the dev
  character viewer). Real environments start in Iteration 8.
- The sandbox map is still generated test terrain with hard grass/path edges. Real maps
  and the content structure come in Iteration 5.
- **He stands still** in the sandbox. Companion behavior is not part of this iteration.
- Arcade physics has no corner nudging: walking straight into the corner of an obstacle
  stops you, while moving diagonally slides along it. This can be revisited during polish
  (Iteration 20).
- With the variable time step, a very low frame rate (under ~12 FPS) makes each movement
  step bigger. Thin obstacles still hold at normal frame rates; performance is reviewed
  in Iteration 21.
- Touch controls only move for now. The interact button arrives with the interaction
  engine (Iteration 3), and a setting to hide the joystick comes with the menus
  (Iteration 7).
- On portrait phones the game stays small, with a non-blocking "turn sideways" hint. A
  fuller mobile layout pass is part of Iteration 21. In development builds the hint can
  overlap the dev overlay.
- No in-game text or pixel font yet. A licensed pixel font will be chosen with the
  dialogue UI (Iteration 4).
- In `auto` scaling mode a screen may show wide borders (e.g. 960×540 inside a
  1366×657 window) because whole-pixel scaling is preferred. Tune `minIntegerFill` or
  switch `mode` in `gameConfig.ts` if filling the screen matters more.
- A character's head can overlap the top map edge by a few pixels, because collision is
  measured at the feet. This is expected for top-down games and will be handled by map
  design.

## Verification log

- **Iteration 1**: `npm run check` (type check, lint, format, 28 tests) passes, and
  `npm run build` passes. A headless Chromium smoke test ran against the dev server, the
  production preview, and the build served from a `/5YearsOfUs/` subpath. It covered five
  viewports (1080p, Retina laptop, 1366×657, phone landscape and phone portrait): every
  one rendered pixel-perfect with no console errors or failed requests. Movement right and
  up-left worked, and the player stopped at the map edge.
- **Iteration 2**: `npm run check` (type check, lint, format, 146 tests) passes, and
  `npm run build` passes. Headless Chromium covered several areas:
  - **Keyboard movement:** all four directions, the walk and idle animations, and C to
    swap characters.
  - **Depth:** she passes behind a tree, and its canopy fades, then in front of it.
  - **Collision:** six scripted checks against a tree trunk from both sides, sliding
    diagonally past a trunk, a fence, him (he isn't pushed) and the map edge.
  - **Touch:** an emulated phone in landscape shows the joystick and drags move the
    character. Portrait shows the rotate hint, and desktop hides both.
  - **Production:** the build served from `/5YearsOfUs/` loads with no dev tools.

  No console errors or failed requests occurred.
