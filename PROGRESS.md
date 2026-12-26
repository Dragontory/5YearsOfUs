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
- [x] **2. Character sprites and movement** (completed 2026-12-15, committed)
- [x] **3. Interaction engine** (completed 2026-12-15, committed)
- [x] **4. Dialogue and photograph engine** (completed 2026-12-15, committed)
- [x] **5. Content configuration and map architecture** (completed 2026-12-15, committed)
- [x] **6. Progression and save system** (completed 2026-12-15, committed)
- [x] **7. Main menu and memory journal** (completed 2026-12-15, committed)
- [x] **8. Chapter 1: Mayfield Village Racquet Club** (completed 2026-12-15, committed)
- [x] **9. Chapter 2: Ice skating rink** (completed 2026-12-20, committed)
- [x] **10. Chapter 3: Beachwood Park** (completed 2026-12-20, committed)
- [x] **11. Chapter 4: Cleveland, Beachwood and Solon** (completed 2026-12-20, committed;
      also renames chapter 2's rink as Thornton Park Ice Arena, as requested)
- [x] **12. Chapter 5: Cleveland Metroparks Zoo** (completed 2026-12-20, committed; with
      its lantern festival at night, as requested)
- [x] **13. Chapter 6: Ohio State University** (completed 2026-12-21, committed)
- [x] **14. Chapter 7: UCSD and San Diego** (completed 2026-12-21, committed)
- [x] **15. Chapter 8: Disneyland and California Adventure** (completed 2026-12-21,
      committed; reworked after review into both parks, with the Geisel memory's heart
      fixed)
- [x] **16. Chapter 9: Newport Beach** (completed 2026-12-22, committed)
- [x] **17. Chapter 10: Food adventure** (completed 2026-12-22, committed)
- [x] **18. Chapter 11: Anniversary garden and main ending** (completed 2026-12-22,
      committed)
- [x] **19. Hidden collectibles and secret ending** (completed 2026-12-22, committed;
      with the handwritten letter in an envelope, as requested)
- [x] **20. Audio and visual polish** (completed 2026-12-23, committed)
- [x] **21. Testing, accessibility and performance** (completed 2026-12-23, committed)
- [x] **22. GitHub Pages deployment and documentation** (completed 2026-12-23, committed)
- [x] **23. Area map and memory hints** (requested after Iteration 22; completed
      2026-12-23, committed)
- [x] **24. Trail to the next place** (requested after Iteration 23; completed
      2026-12-23, committed)
- [x] **25. Chapter 10 with your restaurants** (requested after Iteration 24; completed
      2026-12-24; awaiting review)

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

## Iteration 3: what was built

- **Interaction engine**: face something and press E / Space / Enter (or the touch
  button). Interactions are data: a list of steps (dialogue, effects) with variants that
  change on repeat visits.
- **Targeting** by facing and distance, with floating indicator bubbles (faint when near,
  solid when usable) that move above the player's head when she would hide them.
- **Input lock** while an interaction runs, so she can't walk off mid-conversation.
- **Effects**: shake (bush) and sparkle (flower bed). He turns to face her when spoken to.
- A sign, a bush, a rock, a tree, the flower bed and both characters are interactable in
  the sandbox. 188 unit tests.

## Iteration 4: what was built

- **Pixel-art dialogue box**: a nine-slice frame, a name plate, an animated portrait
  (blinks, and the mouth moves while text is typing), typewriter text with short pauses
  after sentences, and a bobbing ▼ when the page is complete. E / Space / Enter (or a tap
  on the box) finishes the page instantly, then moves on. Escape closes. Narration has no
  name plate and uses the full width.
- **Automatic pages**: text that doesn't fit the box continues on the next page, broken
  between words. Content never needs to be split by hand.
- **Conversations**: each page can switch speaker and expression. A speaker that is a
  character id shows that character's name and portrait; any other name (e.g.
  "Shopkeeper") shows just the name.
- **Portraits with expressions**, generated from the same character settings as the
  sprites: neutral, happy, blush, surprised, sad and thinking, each with blink and
  talking frames. Hand-made portrait images can replace them per expression (optional
  `portraits` in the character config).
- **Photo viewer**: photos in a Polaroid-style frame with a strip of tape, a memory
  title, a date label and captions. Real photos are shown at full resolution and never
  pixelated. Any shape works: portrait, landscape, panoramas and very large files. Long
  captions get a wider strip, and the photo shrinks to fit.
  - **Several photos**: ← → / A D, on-screen arrows or a swipe browse them, with dots
    for position. E steps forward and closes after the last.
  - **Enlarged view** (Z, or tap the photo) fills the window.
  - **Missing photos**: a placeholder label like `[INSERT PHOTO FROM THE BEACH]` or a
    missing file shows a friendly "photo coming soon" card instead of a broken image.
    The file path is shown in development builds only.
  - Photos fade in like a developing print, and the next photo is preloaded.
- **Pixel font**: Jersey 10 (SIL Open Font License), shown at its native pixel size so
  letters match the art's pixels.
- **The interface sits exactly on the game canvas** and scales with it. Touch controls
  hide while dialogue or photos are open, so taps reach them.
- **Sandbox examples**: a memory board (new heart indicator) with three labeled sample
  photos, a placeholder photo and a missing one. Talking to him shows a three-page
  conversation with expressions, then a long message that runs over several pages.
- Text speed setting (`textSpeed` in `gameConfig.ts`). 223 unit tests (up from 188).

## Iteration 5: what was built

- **All personal content is JSON** in `public/content/`, read at startup, so it can be
  edited without touching (or even rebuilding) the code:
  - `game-config.json`: title (now the browser tab title) and anniversary date;
  - `characters.json`: names, looks and optional portrait images (moved out of
    TypeScript; the TypeScript copy remains only as a fallback);
  - one folder per chapter, `locations/01-mvrc/` to `locations/11-anniversary/`, each with
    a `content.json` (display name, intro, interactions) and a `photos/` folder. They hold
    only `[INSERT …]` placeholders: a memory with a photo slot per place (two for
    UCSD/San Diego) and a line from him in each chapter;
  - `locations/11-anniversary/letter.json` (the anniversary card) and
    `secrets/secrets.json` (five star messages and the secret ending), ready for
    Iterations 18 and 19.
- **Interactions in JSON** mirror the engine: `steps` (dialogue, photos, effects) or
  `visits` for text that changes on repeat visits. Memories (`"type": "memory"`) have a
  title and date, which their photos inherit; `buildMemories()` turns them into journal
  entries for Iteration 7. Indicator icons are inferred (heart for memories, speech for
  characters, magnifier otherwise).
- **Photo paths are relative to the content file**: `"photos/beach.jpg"` in a chapter's
  content.json is that chapter's `photos/` folder. A leading `/` starts from `public/`.
- **Maps are data files** (`public/maps/<id>.json`): ground rows drawn with a character
  legend, props, interactive areas, the player's start and other characters. A generic
  `LocationScene` plays any map with its content, and the sandbox is now one such map:
  an exact snapshot of the old generated layout, which has been removed.
- **Validation**: `npm run validate` (also part of `npm run check`) checks JSON syntax
  with line and column, required fields and types, unknown fields with "did you mean"
  hints, duplicate ids, chapter ids and numbers, speaker and expression names, links
  between maps and content in both directions, missing or wrongly capitalized photos,
  HEIC and other unsupported formats, files over 3 MB, unused photos and renamed chapter
  folders. It ends with a per-chapter summary and a placeholder count. The game uses
  the same checks while loading: problems go to the browser console, the dev overlay
  shows a count, and broken parts fall back to safe defaults.
- **CONTENT_GUIDE.md** explains every file and field for someone who doesn't write code,
  including JSON basics, photos (formats, HEIC, capitalization, sizes, removing GPS
  data), privacy and troubleshooting. `docs/maps.md` documents the map format.
- 239 unit tests (up from 223), including the real content files validating cleanly.

## Iteration 6: what was built

- **The story is playable from start to finish.** The game starts at chapter 1 and the
  chapters follow in order. Each chapter has required interactions: memories by default,
  plus anything marked `"required": true` (and minus memories marked `false`). Finding
  them all completes the chapter and opens the way to the next.
- **Temporary maps.** Until a chapter has its real map (Iterations 8–18), or if its map
  fails to load, a layout is built from its content: a path from the way back to the way
  forward, a board for each memory, a sign for each object, trees, and him near the start
  with the chapter's `companion` line. This verifies progression now and lets the owner
  see every chapter's text and photos in the game.
- **Exits** in the map format (`"to": "next" | "previous"`, a tile rectangle and an
  arrival point). The way back is always open (revisiting). The way forward is closed
  until the chapter is complete; walking into it then shows how much is left ("Not
  yet... there's still one more memory to find here."), bounces the counter and steps her
  back. Open exits are marked by a small bobbing arrow.
- **Transitions:** walking into an open exit takes her off screen as the camera fades.
  A title card follows (the chapter number in rose, the place name large, a row of
  hearts) while the next place loads. The new place then fades in, and on a first visit
  its intro narration plays. Startup uses the same title card.
- **Clear feedback:** a heart counter in the top-right corner (`♥ 0/1`, gold when
  complete), a **Memory collected** note with the memory's title, a **Chapter
  complete!** banner, and a sparkle as the way forward opens.
- **Saving** (`src/game/save/`): a versioned save in `localStorage` (key
  `5yearsofus:save`), written after every meaningful event: arrival, each completed
  interaction, memory, chapter, and when the tab is hidden or closed. It records:
  - the current place and the player's position;
  - visited places, completed chapters, and interaction counts (so repeat-visit text
    continues across sessions);
  - collected memories, plus hidden stars and endings (both empty until Iterations 18 and
    19).
- **Continue:** the game resumes in the saved chapter, on the saved spot (from the
  title screen's Continue Adventure since Iteration 7).
- **Robust loading:**
  - An unreadable save is backed up (`5yearsofus:save-backup`) and replaced with a new
    one.
  - A partly damaged save is repaired field by field.
  - Saves from older versions go through a migration table.
  - A save from a newer version keeps what it understands.
  - If storage is blocked or full, the game keeps playing and saves nothing.
  - Saved positions that no longer make sense (off the map, on a prop, in an exit) fall
    back to the arrival point.
- **Development tools:**
  - `?location=<id>` starts anywhere, e.g. the sandbox, which is never saved.
  - Shift+R resets progress after a confirmation.
  - The dev overlay shows the save state and warns when storage is unavailable.
- **Validator:** an error for a required interaction that isn't on its chapter's map,
  which the game treats as optional so the way forward never stays closed; a warning for
  a chapter with nothing required; and the required count in the summary.
- 286 unit tests (up from 239) in 23 files, including temporary maps built from every
  real chapter.

## Iteration 7: what was built

- **Title screen.** The game now opens on a painted sunset meadow: a dithered sky with
  the sun low over two ranges of hills, drifting clouds, twinkling stars, falling petals
  and fireflies, and the two of them facing each other while a little heart rises between
  them now and then. The title comes from `game-config.json`; nothing of the ending is
  shown. The menu offers **Continue Adventure** (with the saved chapter, only when there
  is progress), **Start Adventure**, **Settings** and **Credits**.
- **Starting over is safe.** With a save, Start Adventure first asks "Start over?",
  listing what would be erased. The same confirmation guards Reset progress:
  - **Keep my progress** is selected first, and Escape cancels.
  - The erase button is inactive for one second after the dialog opens: a line fills it,
    and presses, Enter or clicks before that do nothing.
  - Settings are kept on a reset.
  - Reset is unavailable (and skipped by the arrows) when there is nothing to erase.
- **Pause menu.** Escape (when no dialogue or photos are open) or the new menu button
  in the top-right corner pauses the world and opens **Resume**, **Memory Journal**,
  **Chapter Map**, **Settings** and **Main Menu**, with the place's name and how many of
  its memories she has found. Her position is saved when the menu opens. Escape or the
  close button resumes.
- **Settings** (saved with the progress):
  - **Music** and **sound effects** volume, 0–10 (stored now; heard from Iteration 20).
  - **Mute**, applied to the game's sound at once.
  - **Text speed** (slow, normal, fast, instant), applied to dialogue at once, even while
    paused.
  - **Reduced motion**: auto follows the device, or on/off. It stills the title scene,
    the exit arrows and the interface animations.
  - **Touch controls**: auto, on or off. The `?touch=` test parameter still overrides it.
  - **Fullscreen**, on browsers that support it.
  - **Reset progress…**

  Each row shows a hint at the bottom. Left/right change values; Enter cycles them.

- **Memory Journal**, a two-page scrapbook:
  - **Left page:** every chapter with its found/total count (a gold heart when
    complete). Places not yet visited show only "???" and a lock, or no lock once
    unlocked.
  - **Right page:** the selected chapter's memories as cards (thumbnail, title, date,
    photo count). Missing ones are dashed "? ? ?" cards, so neither names nor titles of
    undiscovered content are revealed.
  - **Opening a memory** shows a spread: the photo taped to the left page with its
    caption (left/right through several photos), and the title, date, chapter and the
    memory's words to reread on the right. Enter or a click opens the full photo viewer
    over the journal.
- **Chapter Map**, "Our Journey": an illustrated map from Ohio (green, with Lake Erie)
  across plains, desert and mountains to the California coast:
  - each chapter is a numbered stop on a dotted route;
  - stops are gold when complete, rose when visited, "?" when newly unlocked, and grey
    when locked;
  - a heart bobs over the current stop;
  - visited and unlocked stops can be travelled to directly (**Travel here ▸**), with the
    usual title card. Locked stops can't be selected.
- **Credits:** an editable `credits` list in `game-config.json` (placeholders for your
  name, hers and special thanks), followed by the technical credits and licenses (the
  code-drawn art, the Jersey 10 font under the OFL, Phaser under MIT, TypeScript and
  Vite). The list fades at the bottom while there is more to scroll.
- **Main Menu** returns to the title screen, where Continue picks up again.
- **Controls everywhere:** arrows/WASD move, Enter/Space/E choose, Escape goes back.
  Mouse hover and clicks work on every item, and touch targets are enlarged on touch
  screens. Menu keys never reach the paused game.
- **Save version 2** adds the settings. Version 1 saves from Iteration 6 are upgraded
  automatically (settings get their defaults) without warnings or a backup.
- 304 unit tests (up from 286) in 25 files: settings repair, the real 1 → 2 migration,
  settings persistence and reset, the journal model (no names for unvisited chapters),
  the map layout, credits parsing, menu keys and color parsing.

## Iteration 8: what was built

- **The tennis club** (`public/maps/mvrc.json`, 31 × 36 tiles), the first real
  environment and the quality bar for the chapters to come:
  - **Lobby:** front doors with a mat; a reception desk; a carpeted seating area with
    chairs and a plant; a trophy case; a water cooler; a vending machine; a bench. A
    viewing window looks onto the courts.
  - **Courts:** two indoor hard courts side by side, separated by a curtain. Each has
    full court lines, a net with posts, and loose balls.
  - **Around the courts:** benches (one with a racket left on it), a basket of
    practice balls, racket bags and a ball machine.
  - **On the walls:** high windows, a club banner, a clock, a scoreboard, a notice
    board, a court sign over the door and a framed photo.
  - **Light and air:** pools of light under the ceiling lamps glow gently. Shafts of
    daylight slant in from the windows, with dust drifting in them. Both hold still
    with reduced motion.
  - Everything is drawn in code for this project: a 14-tile club tileset, 20 new props
    and 4 decal kinds. It is original placeholder pixel art, not professional artwork.
- **Walls and solid objects.**
  - Tilesets can mark tiles as solid. Walls block movement as merged collision boxes
    (a handful per map, not one per tile).
  - Props can be several tiles wide: the net spans a court, the desk is four tiles.
  - **Hanging props** (pictures, signs, the clock) sit on walls without blocking
    anyone. The doorway is drawn into the wall and can be walked through.
- **Decals and spots** are new map fields. Decals are flat pictures on the floor or
  in the air; spots are named places for scripted moments.
- **Reachability check.** The validator walks every map from her start and warns
  about anything she could never get to: an interaction, a character, an exit, an
  arrival point or a spot. Saved positions are also never restored onto a wall or a
  wide prop.
- **Chapter 1 content** (all placeholders):
  - two memories: the framed photo on the lobby wall and the racket on the bench;
  - him by the bench;
  - the basket of practice balls;
  - the court sign, the reception desk and the trophy case.

  The counter shows 0/2, and the front doors lead on to chapter 2 once both memories
  are found.

- **Tennis rally**, an optional mini-game (a new `minigame` content step), started from
  the basket of balls:
  - The screen fades; she and he take their places on either side of the net with
    rackets, and the camera frames both.
  - He feeds five balls (configurable, 1–10). Each ball flies over the net, bounces
    once, and a dotted ring closes around it as it reaches her. She swings with E,
    Space or a tap.
  - Feedback per ball: "Great shot!" (with a sparkle), "Nice return!", "A little
    early!" or "Missed... here comes another!". The panel shows the ball and the
    returns so far.
  - **Forgiving by design:**
    - a 520 ms window per ball;
    - the first balls come slowest, never faster than 1.15 s;
    - a miss just brings the next ball;
    - she can stop at any time (Escape, or the Stop button);
    - nothing is required, so the chapter never depends on it.
  - The result ("You returned 4 of 5! Great rally!") always ends warmly. Afterwards
    everyone is back where they stood.
- **New outfits** (`characters.json`):
  - **Her:** a red jacket over an off-white top, with jeans.
  - **Him:** a pink hoodie with black joggers, and a new **muscular build**: broader
    shoulders, thicker arms and some chest shading, the same height, noticeable without
    being cartoonish.

  New styles anyone can use: `hoodie` (hood and drawstrings) and `jacket` (open, with
  an `inner` shirt color) tops, `joggers` (cuffed) and `jeans` (faded) bottoms, and the
  `build` field. The portraits, the title screen and the dev character viewer (with a
  new outfit gallery) all follow.

- 353 unit tests (up from 304) in 27 files. New: club tiles and walls, collision box
  merging, wide and hanging props, decals, spots, reachability, saved positions on
  walls, the rally's timing and ball flight, the minigame step, outfits and builds, and
  the club art (every prop painted and sitting on its footprint, court line proportions).

## Iteration 9: what was built

- **The ice rink** (`public/maps/ice-skating.json`, 40 × 31 tiles):
  - **The rink:** a 32 × 15-tile sheet of ice inside white boards with a blue rail, a
    yellow kick plate and rounded corners. A gate in the near boards leads onto it.
    The ice carries faded hockey markings (center line, blue lines, faceoff circles, a
    snowflake at center ice), scuffs and the soft glare of the ceiling lamps.
  - **Around it:** a rubber-floored walkway, bleachers and a parked ice resurfacer
    behind the far boards, penguin skate aids by the gate, and benches (one with a pair
    of skates and mittens on it).
  - **Lobby:** a wooden floor; a skate rental counter with shelves of skates behind it;
    lockers; a hot-cocoa stand with chairs; a photo spot (a snowy backdrop in a frame)
    beside a decorated tree and a snowman; a water cooler and a vending machine.
  - **Winter decorations:** string lights, snowflake bunting and wreaths on the walls,
    and a clock.
  - Since Iteration 11 the rink is **Thornton Park Ice Arena** (see there): its own
    signs, banners and scoreboard replace the clock and a wreath.
  - Everything is drawn in code for this project: a 20-tile rink tileset, 15 new props
    and 2 decal kinds. It is original placeholder pixel art, not professional artwork.
- **Ice movement** (`utils/skating.ts`), on ice tiles only:
  - speed builds up over about half a second;
  - letting go, she glides on for two or three tiles and comes to rest on her own;
  - turning around takes about a quarter of a second, and the boards stop her dead;
  - while an interaction holds her still on the ice, she brakes quickly.

  Off the ice, walking is exactly as before. All the tuning is in one place
  (`SKATING`), and it is deliberately mild: easy to steer, never slippery.

- **Skating animations** for every character in every direction:
  - standing in skates (with breathing and blinking);
  - pushing off with either foot, leaning into it in side view;
  - gliding.

  On the ice, boots with a steel blade replace the shoes: white for her and blue for him
  by default, or any `skates` color in `characters.json`. A jogger's cuff sits over the
  boot.

- **Skating together**, a new mini-game (`"game": "skate-together"`, 1–3 laps):
  - After he asks, she skates however she likes, in either direction.
  - He skates at her side (toward the middle of the rink, a little behind) and pushes
    off when she does.
  - Four hearts per lap fill as she goes around. After the lap, hearts float up, both
    glide to a stop and face each other, and his next line follows.
  - Escape, the Stop button or stepping off the ice ends it early. Nothing can fail.
  - On touch screens the joystick steers; the panel sits top center and Stop sits top
    right.
- **Environmental details:**
  - Everyone on the ice has a faint reflection (an upside-down copy clipped to the ice).
  - Three people skate laps in the background (a new `skaters` map field, 0–6):
    counterclockwise, each in their own lane and pace, pushing and gliding, and
    swerving around her and him. They stand still with reduced motion.
  - The ice glare glows gently, like the club's light pools.
- **Chapter 2 content** (all placeholders):
  - two memories: the skates on the bench and the photo spot;
  - him on the ice by the gate, who asks to skate together and has a line afterwards;
  - the rental counter;
  - the rink sign by the gate.

  The counter shows 0/2. The east door leads on to chapter 3 once both memories are
  found, and the front doors lead back to chapter 1.

- **Validation:**
  - a skate-together step on a map without ice is reported;
  - so are skaters on a map without ice;
  - `laps` must be 1–3;
  - `laps` on a tennis step, or `balls` on a skate-together step, is reported and
    ignored.
- 383 unit tests (up from 353) in 28 files. New:
  - ice physics, the skaters' loop path, lap counting, his place beside her and the
    skaters' swerving;
  - ice tiles and bounds, and the chapter 2 layout (one sheet of ice, markings that fit
    it, boards closed but for the gate);
  - skates in every skating frame, boots and blades, and the lean;
  - parsing of `skates`, `laps` and `skaters`, and the rink art.

## Iteration 10: what was built

- **Beachwood Park** (`public/maps/beachwood-park.json`, 56 × 40 tiles), a calm park on
  a sunny afternoon:
  - **Walking trails:** a winding dirt path, two tiles wide, from the south entrance up
    past the trail sign, round the pond, over a wooden footbridge across the creek, and
    on to the east exit.
  - **Trees and foliage:** woods all round the edge and a copse in the north-west, drawn
    as a canopy of treetops with trunks along its lower edge; single oaks, maples in
    autumn orange, birches and pines; shrubs, a log, a stump and boulders.
  - **Water:** a pond with lily pads and reeds, and a creek running east under the
    bridge.
  - **Scenic areas:** a bench overlooking the pond, a stone lookout with railings and a
    viewer, a flower bed and wildflowers, a photo spot, a picnic table, lamp
    posts and a birdhouse.
  - Everything is drawn in code for this project: a 9-tile park tileset, 20 props and 4
    decal kinds. Paths, water and the woods' canopy are painted once per map as one
    picture over the tiles, so their edges are smooth curves rather than tile
    corners. It is original placeholder pixel art, not professional artwork.
- **Life in the park:**
  - **Falling leaves** drift on a gentle, changing breeze, flutter, land, rest a moment
    and fade.
  - **Birds** (sparrows, cardinals, robins) hop and peck on the grass. They take off
    when anyone comes near, fly away up and off-screen, and land again somewhere else a
    few seconds later.
  - **Ducks** paddle slowly about the pond and creek, stop and dabble, and never swim
    under the bridge or onto the bank.
  - **Soft afternoon light:** a warm, golden glow from the upper left over a gently
    tinted scene.
  - With reduced motion, there are no leaves, and birds and ducks stay still.
- **He joins her on the walk** (a new `companion` step: `follow` or `stay`):
  - Once he joins, he walks behind her along the way she went, keeping a few steps
    back, speeding up when she gets ahead and stopping when she stops. After a moment
    he turns to face her.
  - He can't be pushed, and he catches up by himself if he gets stuck or left far
    behind (for example, across the bridge).
  - "Walking together" appears briefly when he joins. Talking to him still works while
    he follows.
- **Walking side by side** (a new `walk` step), optional:
  - The screen fades, and they reappear at the start of a named route on the map. They
    walk it together, side by side (she on the right of the way, he on the left, a
    step behind), round the pond and over the bridge, while dialogue pages turn by
    themselves.
  - A page waits long enough to read it; pressing interact turns it sooner. The last
    page waits until it is closed.
  - At the end of the route they stop and face each other, then he follows her again.
  - Escape ends the walk early without opening the pause menu.
  - On touch screens, the joystick, buttons and pause button hide during the walk, and
    a tap turns the page.
- **Chapter 3 content** (all placeholders):
  - three memories: the park bench, the scenic viewpoint and the photograph;
  - him by the bench: he joins her, offers the walk round the pond (three pages), and
    has a line while they walk together;
  - the trail sign, and the wildflowers (with a sparkle).

  The counter shows 0/3. The east exit leads on to chapter 4 once all three memories
  are found, and the entrance leads back to chapter 2.

- **Validation:**
  - routes need at least two points, inside the map, in whole or half tiles;
  - a route too narrow for both of them is reported, with the tile where one would
    bump into something;
  - companion or walk steps on a map without him, and a walk on a route the map doesn't
    have, are reported (and skipped in play);
  - `light`, `leaves`, `birds` (0–8) and `ducks` (0–5) are checked, and ducks on a
    tileset without water are reported.
- 419 unit tests (up from 383) in 29 files. New:
  - route geometry (rounded turns, headings, sampling) and side-by-side placement;
  - the follow trail and catch-up speed;
  - terrain painting (smooth edges, nothing outside its tiles, map edges, a
    deterministic canopy) on test maps and the park itself;
  - birds' perches and fleeing, ducks' water and paddling;
  - parsing of routes, light, leaves, birds, ducks, and the companion and walk steps;
  - the new content warnings, the park art, and room to walk every route on every map.

## Iteration 11: what was built

- **Chapter 4: Beachwood and Solon** (`public/maps/cleveland.json`, 80 × 42 tiles), a
  golden-hour evening in two Ohio suburbs joined by an avenue:
  - **Two distinct areas:**
    - **Beachwood** (west): brick colonials and ranch houses, a shopping row (cafe,
      bakery, flowers, books, diner) on a brick plaza, a small parking lot, and backyards
      with a picket fence and a hedge.
    - **Solon** (east): sided capes, split-levels with garages, a row of shops (ice
      cream, market, hardware), a quiet dead-end street, a neighborhood entrance sign, and a town green with a pond, ducks, a bench and a photo spot.
    - A band of woods separates the towns north of the avenue; the avenue and its
      sidewalks join them.
  - **Neighborhood scenery:** front lawns in mown stripes, walks and driveways down to
    the sidewalk, flower beds, mailboxes, a basketball hoop, garbage bins, chalk
    hopscotch, trees in autumn colours, hydrants and benches.
  - **Roads:** a three-row avenue with a dashed center line, side streets, crosswalks,
    curbs and gutters painted where roads meet the sidewalk (none at driveways), and
    manhole covers. Cars parked on both sides (those on the far side face the other way),
    and more in the lot.
  - **Local signs:** "Welcome to Beachwood" at the way in, "Welcome to Solon" at the
    city line, a "Welcome Home" neighborhood sign, street signs and stop signs. The
    wording of every sign and shop is a `text` field in the map, checked against the
    room on the sign.
  - **Arriving in a town:** its name appears at the top of the screen, between two
    lines, as she walks in, and again whenever she crosses into the other (map
    `regions`).
  - **Nostalgic lighting and atmosphere:** a new `golden-hour` light (a low sun from the
    left, a rosier tint, gently darkened corners), lit windows, porch lights and shop
    windows, a warm pool of light under every lamp post, and **fireflies** blinking
    softly over the grass. With reduced motion there are no fireflies.
  - **Cleveland skyline** on the chapter 4 title card: a dusk silhouette of downtown
    towers with lit windows over a treeline, drawn in code. It is a generic skyline, not
    a traced photo.
  - No real houses, addresses or identifying landmarks: the houses and shops are generic,
    and the shop names are editable placeholders.
- **Environmental interactions** (all placeholders): three memories (the neighborhood
  sign, the photo spot on the green, and the cafe in Beachwood, moved there after review
  so each town has a memory); him by his car at the way in,
  who joins her and has a second line; the car; the street corner; and both welcome
  signs. The counter shows 0/3. The west exit leads back to the park, and the east one
  on to chapter 5 once the three memories are found.
- **New map features**, reusable by later chapters:
  - **Deep props:** a house or shop covers several rows (`depth`), all solid; she walks
    behind it, and it fades.
  - **Lettered props:** shops and signs draw their `text` in a new 3 × 5 pixel font
    (`art/pixelFont.ts`); each wording gets its own texture.
  - **Mirrored props** (`flip`), for cars facing the other way.
  - **Regions** with names shown on entry, **fireflies**, the **golden-hour** light,
    **roads with curbs**, and **title card art** per chapter.
  - The suburb tileset (18 tiles), 20 prop kinds and 3 decals, all original placeholder
    pixel art drawn in code, not professional artwork.
- **Following him, improved:** she stops when she walks into him (so it is easy to talk
  to him), but if she keeps pushing for a moment she slips past him. While he followed,
  he could stand in her way, for example when he joined her from in front.
- **Requested change: the rink is now Thornton Park Ice Arena** (Shaker Heights), as far
  as public information allows:
  - The chapter is called "Thornton Park Ice Arena".
  - On the far wall: a "Thornton Park Ice Arena" sign, a hockey scoreboard (clock,
    HOME / GUEST, period), and banners for Shaker hockey (red, for the Red Raiders) and
    the Shaker figure skating club.
  - In the lobby: a "Friday Night Skate" board, for the arena's public evening skates.
  - Sources: the City of Shaker Heights' Thornton Park and ice arena schedule pages,
    local news coverage, and the youth hockey association's and the high school team's
    pages. They describe a city-run indoor arena at Thornton Park with public skating,
    rentals, figure skating and hockey. No floor plan or interior photos were found, so
    the rink's layout stays a generic community rink.
- 450 unit tests (up from 419) in 31 files. New:
  - the pixel font;
  - sign text (lines, room, unknown characters, unlettered props), flipping, deep props
    and their collision, regions and the name watcher, fireflies and golden-hour
    parsing;
  - curbs, the suburb tileset, houses, shops and cars, the skyline;
  - slipping past him;
  - every map's props checked over their whole footprint.

## Iteration 12: what was built

- **Chapter 5: Cleveland Metroparks Zoo** (`public/maps/zoo.json`, 64 × 56 tiles), as
  requested: the zoo by day, and its evening **Asian Lantern Festival** at night behind a
  lantern gate.
  - **Areas named after the real zoo**, each named on screen as she walks in: Welcome
    Plaza, African Savanna, Waterfowl Lake, African Elephant Crossing, Asian Highlands,
    Wilderness Trek, Primate Forest, Australian Adventure and the Asian Lantern Festival.
  - **Animal exhibits:** fenced enclosures on their own ground (meadow, dry savanna,
    packed earth, bark chips, red outback earth), each with a wooden name sign and an
    information board, and furnished to suit: acacias, bamboo, climbing frames, oaks,
    pines, birches, rocks and pools. Waterfowl Lake has Lemur island and the flamingos'
    shallows, with ducks on the water.
  - **Walking paths:** two promenades across the zoo, a path from the entrance up to the
    lantern gate, and a path along the savanna from the Welcome Plaza.
  - **Trees, food stalls and a gift shop:** the Welcome Plaza's entrance arch (lettered
    "Cleveland Metroparks Zoo"), flower beds, benches and lamps; a gift shop with toys in
    its windows, a snack stand and an ice cream stand on the lawn beside it.
  - **33 animated animals of ten kinds:** giraffes, zebras, elephants, kangaroos,
    lemurs, gorillas, red pandas, tigers and flamingos, plus two lion dancers on the
    festival stage. Each wanders its exhibit, pauses, and sometimes does its thing:
    giraffes browse, zebras and kangaroos graze, elephants raise their trunks, lemurs
    sit up to sunbathe, gorillas sit, red pandas stand up, tigers lie down, and
    flamingos rest on one leg. Kangaroos hop, and elephants and flamingos wade. A
    penguin is drawn too, ready to use, but not placed (this zoo has none).
  - **The lantern festival:** through the red lantern gate, flanked by guardian lion
    lanterns, night falls over about a second and a half and the lanterns light up in
    color: Dragons Landing with two great dragon lanterns, a lion dance on a stage, a
    food market, a tree of glowing flowers with butterflies (the photo spot), lotus
    lanterns floating on a pond, panda lanterns, lantern posts and garlands, and three
    tunnels of light on the way out to chapter 6. Walking back through the gate, it is
    day again.
- **Interactions** (personal ones are placeholders): four memories (the giraffes, the
  red pandas, the dragon lantern and the photo at the festival); him in the Welcome
  Plaza, who joins her and has a second line; the other seven animals (a placeholder
  line each); nine information boards with short, general, true facts about each animal;
  a sign about the lanterns; the lion dance; the food market; the gift shop, snacks and
  ice cream. The counter shows 0/4. The entrance leads back to chapter 4, and the
  festival's east path on to chapter 6 once the four memories are found.
- **Animal spotting (optional):** looking at an animal ticks it off. A card shows its
  name and a row of all nine (spotted ones in color, the rest as dark shapes), a paw
  counter sits beside the hearts in the corner, and "Every animal spotted!" celebrates
  the ninth. It is a content step (`spot`), saved with the progress (save version 3;
  older saves are upgraded with nothing spotted), and never needed to finish the
  chapter.
- **New features**, reusable by later chapters:
  - map `animals` (groups wandering a rectangle);
  - a `night` light, and a `light` per region, faded between as she walks;
  - glows on props and decals at night;
  - the `spot` step and its card;
  - tileset `grounds` (solid tiles that props may stand on);
  - the zoo tileset (16 tiles), 18 prop kinds and a garland decal, all original
    placeholder pixel art drawn in code, not professional artwork.
- **Area names make way for notices:** a notice (a spotting card, a memory, "Chapter
  complete!") sends a showing area name away early, and a name that comes during a
  notice waits until it has gone. They share the top of the screen, and testing showed
  the card covering the name. This applies in every chapter.
- **Requested change in chapter 4:** the storefront memory moved from Solon's ice cream
  shop to Beachwood's cafe, so each town has a memory.
- **About the real zoo** (from its own attractions pages, Wikipedia, and local news on
  the festival):
  - The area names are the zoo's own. The savanna is by the entrance, as there; the
    rest is arranged to fit.
  - Its night event is the **Asian Lantern Festival**, held on summer evenings since
    2018, with hand-made lanterns, Dragons Landing, a tree of glowing flowers,
    walk-through tunnels, acrobats and a food market. No zoo event called a Lunar New
    Year festival was found. The festival here uses the imagery it shares with Lunar New
    Year (red lanterns, dragons, guardian lions, a lion dance), and every sign's wording
    is editable.
  - The zoo has no penguins, so none are placed.
  - The layout is an interpretation, not a map: much smaller, with only some of the
    exhibits.
- 479 unit tests (up from 450) in 32 files. New:
  - animal groups (reading, mistakes), where animals may stand, walk and start, their
    pauses and strides;
  - the night light and region lights, lantern glows on their lanterns;
  - spot steps, the spotting card, spotting rules, the map check for animals that
    aren't there, and save version 3;
  - the zoo art (animal frames and icons, tiles, room for lettering), exhibit ground;
  - the zoo map (room for every group, night behind the gate, every animal spottable).

## Iteration 13: what was built

- **Chapter 6: Ohio State University** (`public/maps/ohio-state.json`, 76 × 62 tiles): a
  pixel-art interpretation of the campus around the Oval, in original art (no university
  logos or marks; the scarlet and gray are just colors).
  - **Turned so the buildings face the camera:** up is real west, so real north is on
    the right and real south on the left.
  - **Thompson Library** at the top of the Oval, with its stack tower, columns, tall
    arched windows, scarlet banners and a stone plaza with flower beds.
  - **The Oval:** a big striped lawn in an oval of brick walkways. The **Long Walk** runs
    from the library's steps across it to a brick and iron **gateway** on High Street,
    and diagonal walks cross at the middle. Lamps with scarlet and gray banners, benches,
    a trash bin, students on blankets, and buckeye, oak and maple trees in fall color.
  - **Around it** (each named as she walks in):
    - **Ohio Stadium** at the top right (north-west, by the river): its domed rotunda
      with stained glass, arcades and flags.
    - On the north side (right): **University Hall** with its clock tower, and **Hayes
      Hall**.
    - On the south side (left): **Orton Hall**, banded stone with a bell tower; **Hagerty
      Hall**; and **Pomerene Hall** beside **Mirror Lake**, with its fountain.
    - **High Street** at the bottom, with a crosswalk.
  - **Signs:** each hall's name sign, a campus map ("You are here"), and "West to
    California" by the way out.
  - **Students** with backpacks (ten looks) walk the walkways: they keep right, step
    aside for her, him and each other, stop for a moment at junctions, and go in and out
    of the buildings (fading at the doors). They never block anyone. **Squirrels**
    forage on the lawns, sit up, bound about, and dash off when anyone comes close.
    Birds and falling leaves too, in afternoon light.
- **Interactions** (personal ones are placeholders): four memories (Thompson Library,
  a bench on the Oval, Mirror Lake's shore, Ohio Stadium's gate); him beside the Long
  Walk, who joins her and has a second line; short, general, true lines on the Orton,
  University and Hayes Hall signs; the campus map; the students on a blanket; and the
  west sign (a placeholder line). The counter shows 0/4.
- **The journey to California:** leaving by the way west, once the four memories are
  found, the screen fades to the chapter map. A little plane flies from Ohio to San
  Diego in an arc, with its shadow and a dotted trail, and the two names below: "Ohio
  State University → UC San Diego & San Diego". Then chapter 7's title card.
  - It takes about 3.4 s and is skipped with a key or a tap. With reduced motion, the
    whole trip shows at once.
  - Coming back from chapter 7, the same journey plays the other way.
  - It's one setting in the chapter's content: `"journeyOn": "plane"` (or `"car"`, for
    a road trip with suitcases on the roof). Leaving the other way (to the zoo) shows
    the title card as usual.
- **New features**, reusable by later chapters:
  - map `walkways` (brick paths at any angle, with a pale curb and rounded ends, which
    join brick plazas seamlessly), `students` and `squirrels`;
  - backpacks on any character (`bag` in a character's appearance);
  - the journey between chapters (`journeyOn`);
  - the campus tileset (14 tiles) and 15 prop kinds, all original placeholder pixel art
    drawn in code, not professional artwork.
- **About the real campus** (from Ohio State's library and archives pages, Wikipedia
  and Ohio State news; see the final report for links):
  - The Oval is about 11 acres of lawn, with Thompson Library at its west end. The Long
    Walk runs from the library east across it to the 15th Avenue and High Street
    entrance. Its diagonal walks grew from students' own shortcuts.
  - Orton Hall (1893, 155 South Oval Mall) is built of forty kinds of Ohio stone and
    has a bell tower. Hagerty Hall is on the south side too, and University Hall
    (North Oval Mall) stands on the original campus's highest point. Hayes Hall (North
    Oval Mall) is one of the two oldest buildings on campus.
  - Mirror Lake is south of the Oval, by Pomerene Hall.
  - Ohio Stadium (1922) is a horseshoe on the Olentangy River, west and a little north
    of the Oval. Its north rotunda is modeled on the Pantheon's dome, with stained glass.
  - The layout is an interpretation, not a map: much smaller, with only some buildings,
    and their places approximate.
- 510 unit tests (up from 479) in 33 files. New (`tests/campus.test.ts`):
  - walkways (reading, mistakes, the graph and its doors, the inside measure, the
    bricks' joints);
  - students (where they go next, keeping right and stepping aside, waiting, their
    looks and backpacks);
  - squirrels (bounding, being startled, dashing away);
  - the campus art (tiles, props, lettering room, squirrel frames, the vehicles);
  - the journey (reading `journeyOn`, which way it plays, the arc, the trail, the
    easing);
  - the real map (walkways all joined, every walkway ending at a door or the trees,
    squirrels on the grass, the areas, the way west).

## Iteration 14: what was built

- **Chapter 7: UC San Diego & San Diego** (`public/maps/ucsd-san-diego.json`, 100 × 62
  tiles): two connected areas on one map, the campus on the right and the coast of La
  Jolla (a neighborhood of the City of San Diego, next to campus) on the left. North is
  up and the sea is west, as in life. It's all original art, with no university logos
  or marks.
  - **She arrives by trolley:** the red trolley waits at a stop at the bottom of
    campus. Coming from chapter 6 she steps off there, and walking back onto the
    platform flies her back to Ohio (the chapter 6 plane, reversed).
  - **The campus** (bright sunshine, pale concrete):
    - **Price Center**, the student center, on a plaza with patio tables, palms in
      planters and terracotta bands.
    - **Library Walk** runs north from it: club tables with flyers, lamps and benches,
      jacarandas and eucalyptus on the lawns.
    - **Geisel Library** stands at the head of Library Walk, by the canyon. It's a
      Brutalist tower of five glass floors, each wider than the one below, held up by
      angled concrete struts over a two-story base.
    - **Center Hall** and a lecture hall on either side, campus signs ("Geisel
      Library", "UC San Diego", "Library Walk"), and woods along the top and right.
    - Students walk the walkways and go in and out of the buildings (and the trolley).
      There are also squirrels and birds.
  - **The eucalyptus grove:** a dirt trail runs west from campus through a belt of
    blue-grey eucalyptus, which on this map have their own canopy colors. It comes out
    on Coast Boulevard.
  - **The coast**, where the light turns to **sunset** as she walks in:
    - **La Jolla Shores:** a beach with a lifeguard tower, surfboards and dunes, and a
      sign, "North to Anaheim", at the way on (up Coast Boulevard).
    - **La Jolla Cove:** a park on the bluff with fan and date palms, benches, a
      coin-operated viewer and a railing. Below it, **sea lions** lie on the sandstone
      rocks: they shuffle about, now and then raise their heads to bark, and keep to the
      rocks. A small cove beach is beside them.
    - **La Jolla Village:** a taco shop, a coffee shop and a gelato shop with striped
      awnings and patio tables, across the street from a lawn by the sea.
    - **The sea** is deep blue going out to turquoise shallows, with foam, wet sand and
      sun glints. Sets of waves wash up the sand in turns, and with reduced motion
      the sea is calm.
- **Interactions** (personal ones are placeholders): four memories (Geisel Library, a
  bench on Library Walk, the coffee shop, the scenic viewpoint at the cove); him on
  Price Center's plaza, who joins her and has a second line; short, general, true lines
  on the Geisel sign, Price Center, a club table, the trolley stop, the sea lions, the
  viewer, the taco and gelato shops; and the north sign (a placeholder line). The
  counter shows 0/4.
- **New features**, reusable by later chapters:
  - two lights, `sunny` (bright, clear midday) and `sunset` (warm orange and pink);
  - `paving` on walkways: `brick` (the default) or `concrete`, which joins concrete
    plazas the way brick walkways join brick ones;
  - an `ocean` terrain with animated surf, and a `rocks` terrain painted as boulders;
  - canopy colors per tileset (the eucalyptus);
  - the `california` tileset (21 tiles), 19 prop kinds and a `sea-lion` animal, all
    original placeholder pixel art drawn in code, not professional artwork.
- **About the real places** (from UC San Diego's library pages, Wikipedia, UC San Diego
  news, the San Diego Reader and San Diego History Center, and La Jolla guides; see the
  final report for links):
  - Geisel Library (William L. Pereira & Associates, opened 1970) is concrete and
    glass, eight stories. Its arches and floors are meant to look like hands holding up
    a stack of books. It's at the center of campus, at the head of a canyon, north of
    Price Center. It was named for Audrey and Theodor Seuss Geisel in 1995.
  - Library Walk is the main walkway, running north and south between Price Center and
    Geisel, with tables for student groups. Price Center has places to eat, a
    bookstore, a theater and study rooms.
  - Most of the campus's trees are eucalyptus, planted in San Diego's "blue gum boom"
    of the early 1900s.
  - The trolley's Blue Line has served campus since November 2021.
  - Ellen Browning Scripps Park sits on the bluffs above La Jolla Cove, with palms and
    sunsets. Sea lions haul out on the rocks nearby, and visitors are asked to keep
    their distance.
  - The layout is an interpretation, not a map: the coast is really a couple of miles
    from Geisel, and only some buildings are here, in approximate places.
- 535 unit tests (up from 510) in 34 files. New (`tests/california.test.ts`):
  - the tileset (opaque tiles; concrete tiles that match concrete walkways; what is
    solid and what props may stand on);
  - the props (all painted; room for their words; cafes differing only in their
    awnings) and the sea lion;
  - the sea (walkway paving, concrete walkways leaving concrete plazas showing, the
    ocean's depth, foam and boulders, the surf's sets, the waves' timing, the new
    lights);
  - the real map (walkways joined and ending at doors, the trolley, the trail or the
    trees; Geisel and Price Center at either end of Library Walk; sunny campus and
    sunset coast; the grove trail; sea lions on the rocks; the ways in and out; the
    eucalyptus canopy's color).

## Iteration 15: what was built

- **Chapter 8: Disneyland and California Adventure** (`public/maps/disneyland.json`,
  120 × 84 tiles): the two parks side by side, joined along the bottom by the
  Esplanade, where she arrives (bottom left, from chapter 7) and leaves (bottom right,
  for chapter 9). Each is entered from the Esplanade and walked up from its gate. The
  map is a decent size, not the whole of either park: the best-known lands and rides of
  each. It's all original pixel art drawn in code, with no Disney logos, characters,
  sprites or music. The castle, buildings and rides are impressions, not likenesses.
  - **The Esplanade:** a brick promenade with ticket booths ("TICKETS"), each park's
    turnstiles, palms and lamps, and a sign at the way on, "Newport Beach".
  - **Disneyland**, on the left, with north up:
    - **The railroad:** a grassy embankment with a track along its top, and "Main
      Street Station" on it, with two tunnels under it into Town Square.
    - **Town Square:** City Hall, a flagpole with the U.S. flag, a lawn, a balloon
      cart, benches and a gift shop.
    - **Main Street, U.S.A.:** streetcar rails, brick sidewalks and six shops in pink,
      mint, blue and yellow (Emporium, Candy, Cinema, Cameras, Ice Cream, Market), gas
      lamps and strings of bulbs across the street.
    - **Central Plaza:** the hub before the castle, with a planted bed, benches, a
      churro cart, a photo spot, the castle's plaque and "Fireworks Tonight".
    - **Sleeping Beauty Castle:** pink walls and blue spires behind a moat. She crosses
      the drawbridge and walks through its gate into Fantasyland, and the castle fades
      when she is behind it. At night it is floodlit pink.
    - **Fantasyland:** the carousel, the teacups, a snowy mountain, a toy shop and an
      ice cream cart.
    - **Frontierland:** red rock spires in bands on dusty ground, with a mine train on
      a wooden trestle ("Big Thunder").
    - **New Orleans Square:** a white mansion with columns and a cupola, and a pink
      house with iron lace balconies ("Pirates").
    - **Adventureland:** a stone temple in the jungle with torches, and a jungle river
      with two striped-canopy boats ("Jungle Cruise").
    - **Tomorrowland:** a white ribbed dome with three spires ("Space Mountain"), the
      rocket ride and a popcorn cart.
  - **California Adventure**, on the right:
    - **The gate:** two streamlined pylons and a band, "California Adventure", walked
      under from the turnstiles.
    - **Buena Vista Street:** streetcar rails and six shops (Five and Dime, Camera
      Shop, Sweets, Hats, Cafe, Candy) up to **Carthay Circle**, a white theatre with
      a tall tower and a marquee, and a round bed before it.
    - **Grizzly Peak:** a granite mountain whose top is a bear's head, with pines and a
      stream down its face into a river with a round raft.
    - **Cars Land:** red rocks whose peaks lean back like old cars' tail fins, over a
      desert road ("Racers").
    - **Avengers Campus:** concrete by the gate and a tall industrial drop tower.
    - **Paradise Bay:** a lagoon behind the theatre with a promenade along its shore
      ("World of Color").
    - **Pixar Pier,** on the far side of the bay: a white lattice coaster with a loop,
      and a Ferris wheel whose gondolas go round.
  - **Rides that move:** the carousel's horses go round and up and down; the teacups
    go round, each one spinning; the rockets circle a planet; the Ferris wheel turns,
    its twelve gondolas hanging from the rim. They stop with reduced motion.
  - **Visitors:** sixteen visitors in bright clothes walk both parks and the Esplanade
    between them, seven holding balloons. They come and go at the rides, the doors and
    the edges, like the students on campus.
  - **Lighting:** afternoon until the chapter is done, then night in both parks, with
    lamps, bulb strings, shop windows, the rides, the mansion, the temple's torches,
    the theatre's marquee, the wheel and the coaster lit up. It stays night when she
    comes back.
- **The fireworks cinematic.** When the last memory closes, the screen fades and she
  and he stand side by side in the plaza, facing the castle. The camera rises to the
  sky above it, night falls, and a night sky with stars fades in behind the castle.
  Then comes a show of about 15 seconds:
  - peonies, rings, willows, crackles and hearts in six colors, each rocket rising
    with a trail;
  - a quick finale, and a last heart.
    His words and then hers appear during the show (placeholders), turning by themselves
    while it plays. Afterwards the camera comes back down, it stays night, he walks with
    her, and the chapter-complete notice shows.
  - Escape ends the show early.
  - With reduced motion, the camera doesn't pan and each burst appears in place,
    without moving sparks.
  - The show is a new step, `{ "type": "fireworks" }`, in a new `finale` list in the
    chapter's content.json, so a later chapter can reuse it. Its words, and whether
    there are any, are content.
- **Interactions** (personal ones are placeholders):
  - five memories: the castle (on the drawbridge), the carousel sign, the photo spot,
    the churro cart on Pixar Pier, and the shore of Paradise Bay (California
    Adventure). The counter shows 0/5.
  - him, who joins her and has a second line.
  - true lines on the ticket booth, the station, Main Street, the castle's plaque, the
    fireworks sign, the carousel, the teacups, the snowy mountain, Big Thunder, the
    mansion, Pirates, the temple, the Jungle Cruise sign, Space Mountain, the rockets,
    California Adventure's information board, the theatre, Grizzly Peak, Cars Land,
    World of Color, the coaster and the drop tower.
  - short lines at the balloon, ice cream, popcorn and churro carts and the Ferris
    wheel, and the Newport Beach sign (a placeholder line).
- **New features**, reusable by later chapters:
  - the `finale` steps, run when the chapter's memories are all found, and the
    `fireworks` step;
  - `completedLight` on maps: the light once the chapter is done;
  - `visitors` on maps: up to 16 park visitors who walk the walkways, like students;
  - the map spots `fireworks` (a point in the sky, which need not be reachable),
    `fireworks-her` and `fireworks-him`;
  - rides as props: their riders are drawn separately and go round, on a flat circle
    or (the Ferris wheel) an upright one;
  - the `themepark` tileset (18 tiles), 36 prop kinds, and two decals (a drawbridge and
    a string of bulbs).
- **About the real places** (from the Disneyland Resort's pages, D23, the Disney Parks
  Blog and Wikipedia; see the final report for links):
  - **Disneyland** opened on July 17, 1955. Main Street, U.S.A. was modeled on an
    American small town around 1900, and the railroad circles the park.
  - **Sleeping Beauty Castle** is 77 feet tall and uses forced perspective, with
    stones that get smaller toward the top. Its drawbridge has been lowered only
    twice: on opening day and when Fantasyland reopened in 1983.
  - **King Arthur Carrousel** has turned since 1955, and all its horses are jumpers.
    The Matterhorn Bobsleds opened in 1959. Fireworks have been set off over the
    castle since the 1950s.
  - **Big Thunder Mountain Railroad** opened in 1979, **the Haunted Mansion** in 1969
    (999 happy haunts, with room for a thousand), **Pirates of the Caribbean** in New
    Orleans Square in 1967 (the last ride Walt Disney helped design), and **Space
    Mountain** in 1977. **The Jungle Cruise** opened with the park in 1955, and
    **Indiana Jones Adventure** in 1995, when its river was rerouted to make room.
  - **Disney California Adventure** opened on February 8, 2001. **Buena Vista Street**
    and its **Carthay Circle Theatre**, recalling the Los Angeles movie palace where
    Snow White premiered in 1937, opened in 2012.
  - **Grizzly River Run** (round rafts for eight; the peak is shaped like a bear)
    opened with the park. **Radiator Springs Racers** opened in Cars Land in 2012;
    the peaks of its Cadillac Range are shaped like the tail fins of old Cadillacs.
  - **World of Color** has played on Paradise Bay since 2010, with almost 1,200
    fountains.
  - **The Incredicoaster** opened in 2001 as California Screamin' and was renamed in
    2018, when Pixar Pier opened.
  - **Guardians of the Galaxy – Mission: BREAKOUT!** opened in 2017 and is now in
    Avengers Campus.
  - The layout is an interpretation: in reality the two parks face each other across
    the Esplanade, and each is much bigger, with many more rides.
- **Also fixed after review (chapter 7):** the Geisel Library memory's heart sat above
  the library's roof, off the top of the screen while she stood at its doors. A prop's
  indicator now rises at most 88 pixels above the prop's base (`INDICATOR_MAX_RISE`).
  Over a tall building it sits on the front, where she can see it, and nothing shorter
  changes.
- 579 unit tests (up from 535) in 35 files. New (`tests/themepark.test.ts`):
  - the tileset (opaque; brick and concrete matching their walkways; what is solid);
  - the props (all painted; room for their words; the castle's open gate and its
    glows; shops differing only in color; lights; the drawbridge's size; the gate
    walked under and the boats on the water);
  - the rides (riders for every ride; their circles, direction, full turns, poles and
    spinning cups; the Ferris wheel upright, its gondolas round the rim);
  - the fireworks (the schedule, bursts near the middle, spark counts and spread,
    drag and fall, fading, the heart's shape, rockets);
  - the content (the fireworks step and finale, visitors and `completedLight`, the
    missing-spot warning, the visitors' looks);
  - the real map (reachable; the castle passage over the drawbridge; Main Street's and
    Buena Vista Street's rails, shops, gate and theatre; the rides in their lands in
    both parks; the bay memory over the water; walkways hidden under brick and joined
    up; night and the fireworks spots; ways in and out on the Esplanade; every
    interaction placed).
  - In `tests/interactions.test.ts`: the indicator over a short prop, and over a tall
    one (capped, so it shows while she stands at its doors).

## Iteration 16: what was built

- **Chapter 9: Newport Beach** (`public/maps/newport-beach.json`, 80 × 37 tiles), at
  sundown, with the sea to the north. From the top down:
  - **The sky and the sea.** The top six rows are sky: bands of sunset color, dithered,
    warmest around the sun, with a few clouds and Catalina Island on the horizon. The
    sun rests low over the sea, its path a column of glints on the water that twinkle.
    Gulls glide far off. Waves wash up the beach, as in chapter 7.
  - **Newport Pier:** a wooden deck on pilings, from the boardwalk out across the sand
    and the sea to a T-shaped end, with rails over the water, gas lamps, a little
    "CAFE" at the end and a coin telescope pointing at Catalina. The sea runs under
    it, and the waves don't wash over the deck.
  - **The beach:** the dory fleet's boats and its fish stall ("FISH") at the foot of
    the pier, a volleyball net, two lifeguard towers, umbrellas with beach chairs,
    towels, a sandcastle, surfboards, seashells, footprints and gulls standing on the
    sand. A little point of sand comes out under the sun, with their towel at its tip.
  - **The boardwalk:** a concrete promenade the width of the map, with a bench.
  - **McFadden Square,** at the foot of the pier: brick, date palms, the "Newport Pier"
    sign, a surf shop and two beach cruisers.
  - **Balboa Boulevard:** beach cottages in blue, yellow, mint and pink behind fan
    palms, then the street, where she arrives (from the left, from chapter 8) and
    leaves (to the right, for chapter 10). There's a "Newport Beach" sign at one end
    and "Food, this way" at the other.
- **Sitting together.** At the towel (optional), the screen fades and they are sitting
  side by side at the tip of the point, a little closer than a tile apart: she sits
  down, then he does. The camera drifts up until the sun is near the top of the screen
  and the two of them are just above the words. After a moment she leans her head on
  his shoulder.
  - The sun sets over about 24 seconds, slowly at first, sinking behind the horizon.
    The sky deepens to dusk with the first stars, and the light follows. Their words
    (placeholders) turn by themselves while they watch.
  - Then a moment of quiet; they get up, he walks with her again, and it stays dusk,
    with the lamps lit, for the rest of the visit. Arriving again, it's sundown.
  - Sitting again later, they watch the evening sky (a second placeholder line).
  - Escape gets them up at once; with reduced motion the camera doesn't drift and the
    glints and gulls keep still. Sitting is a new step, `{ "type": "sit" }`, placed by
    the map's `sit-her` and `sit-him` spots, so a later chapter can reuse it.
- **Walking together by the water.** His second line starts a walk along the
  `shoreline` route, from the pier toward the far end of the beach, with three
  placeholder lines on the way and his line at the end (the `walk` step from chapter
  3).
- **New character poses:** crouching (halfway down or up), sitting (legs out, as seen
  from the front, back and side, for both builds), sitting with a breath, and sitting
  leaning left or right.
- **Interactions** (personal ones are placeholders):
  - four memories: the end of the pier (by its rail), the water's edge, the seashell
    and the boardwalk bench. The counter shows 0/4.
  - him: he joins her, then the walk by the water, then a later line.
  - the towel (optional): sitting together for the sunset.
  - true lines on the Newport Pier sign, the dory fleet's stall, a dory, the pier cafe,
    the telescope (Catalina), a lifeguard tower, the volleyball net and the sandcastle;
    the "Newport Beach" and "Food, this way" signs each have a placeholder line.
- **New features**, reusable by later chapters:
  - `horizon` on maps: rows of sky over the sea, the sun's column, Catalina's column,
    and the light after sunset (`afterSunset`);
  - the `sit` step, with `sit-her` and `sit-him` spots;
  - the lights `sundown` (the sun going down ahead) and `dusk` (after it, lamps lit);
  - `gulls` on maps: up to 6 gulls on the sand, like the birds on the grass;
  - the pier tiles (`pier` over the sea, `pier-sand` over the beach) and their deck;
  - 14 prop kinds (umbrella, beach chairs, sandcastle, seashell, dory, fish stall,
    volleyball net, beach cruisers, pier cafe, four cottages and a coin telescope) and
    four decals (two towels, shells and footprints).
- **About the real place** (see the final report for links):
  - The McFadden brothers built the wharf that became **Newport Pier** in the late
    1880s; the pier that stands now replaced it around 1940.
  - The **Newport Dory Fishing Fleet** was founded in 1891 at the foot of the pier, and
    its fishermen still sell their catch there. The market became a local historical
    landmark in 1969.
  - **Catalina Island** is about 26 miles off; it shows on the horizon on clear days.
  - The layout is an interpretation: the real beach runs for miles, and the town
    behind it is much bigger.
- **Also fixed:**
  - Turning back after a talk: a character turned back the way they had faced a moment
    after a conversation, even if they had sat down since. He could turn from the
    sunset to face the street. Sitting characters now stay as they are.
  - The wide sky pictures were first drawn a pixel at a time, which stalled the
    graphics card for seconds on arrival (she couldn't move for nine seconds in the
    test browser). They now go onto their canvases in one go, and arrival takes under a
    second.
- 604 unit tests (up from 579) in 36 files. New (`tests/beach.test.ts`):
  - the sky (bands, warmer by the sun; dusk and stars; the island; the sun; glints
    narrow at the horizon; the far gulls);
  - the horizon (the sun resting and sinking; parsing and its warnings; framing the
    sunset with the whole sun showing and them above the words; the warning for a
    `sit-her` spot too far down);
  - the pier (walkable over the sea; rails only over open water; no waves on its deck);
  - gulls (on sand only; the warning for a tileset with none);
  - sitting (the folded legs and the drop; touching the ground; the lean; the
    animations; the `sit` step and its warning; the scene or, without one, just the
    words);
  - turning back after a talk (not once seated);
  - the real map (reachable; the sky over the sea; the towel under the sun at the tip
    of the point; the pier from the boardwalk over the sea; the beach and town; every
    interaction placed; the walk).
  - Elsewhere: the California tileset's pier tiles, cuffs on joggers when sitting, and
    the light lists in two error messages.

## Iteration 17: what was built

- **Chapter 10: the night market** (`public/maps/food.json`, 80 × 30 tiles), at night.
  The restaurants and dishes are replaceable examples, not places the two of you went:
  every name can be changed in the map and content.
  - **Three restaurants** along the top, seen cut away like chapter 1's clubhouse (back
    wall, floor, front wall with a doorway), each warm with lamplight inside:
    - the **Ramen Shop:** plaster walls, a plank floor, a wall menu, steaming stock pots,
      a counter of steaming bowls with five stools, and two tables;
    - the **Sushi Bar:** slatted walls, pale wood, a conveyor belt with 12 plates going
      round, wall scrolls, and a lucky cat on the host stand;
    - **Korean BBQ:** brick walls, a slate floor, three tables with smoking grills, and
      big kimchi jars.
  - Their **shopfronts** face the street: curtains (noren) in the doorways, the signs
    "RAMEN", "SUSHI" and a neon "BBQ", lit windows, red lanterns and chalk menu boards.
  - **The Photo Wall:** a little courtyard with a "FOOD MEMORIES" board, which opens the
    food photo gallery.
  - **The street:** brick, under strings of lanterns and bulbs, with 12 visitors
    strolling (no balloons here). The stalls face the seating: "BOBA", "SWEETS",
    "CAFE", "MAKE A MEAL", "DUMPLINGS" and a skewer grill, with tables in front.
  - **The way in:** a red "NIGHT MARKET" arch at the bottom left, where she arrives from
    chapter 9.
  - **The garden path:** to the east, grass, flowers and trees, and a path lined with
    ten lanterns, all dark, up to a garden gate at the top, which is the way on.
- **Steam and smoke.** Steam rises from the pots, the bowls, the dumpling steamers, the
  coffee machine and the meal counter; smoke from the barbecue grills and the skewer
  grill. Each is a few soft wisps that drift up, sway and fade. They only rise near the
  view, and none rise with reduced motion.
- **Make a meal together** (optional) at the "MAKE A MEAL" counter: his line, then a
  panel with four courses ("Something warm", "Something to share", "Something to drink",
  "Something sweet"), four dishes each. Pick with ← → and E, or by tapping. Each pick
  lands on the tray (hot dishes steam) and he answers it (a placeholder per dish). Then
  "Your meal is ready!", and E or a tap ends it, followed by his line about it. Escape
  leaves at any time. There's nothing to get wrong, and it never counts as a memory.
  18 dishes are drawn: ramen, sushi, dumplings, bibimbap, tteokbokki, fried chicken,
  kimbap, onigiri, curry, boba, coffee, matcha, fruit tea, cake, mochi, ice cream,
  taiyaki and bingsu.
- **The food photo gallery:** a grid of up to 12 photos with captions (8 placeholders
  here). Arrows choose and E opens, or tap a photo; it opens in the usual viewer and
  returns to the grid. Escape or ✕ closes it.
- **The ending: the way lights up.** When the last memory is found, his line plays (a
  placeholder). Then the camera glides east to the garden, and the lanterns light one
  by one from the nearest, then the bulbs along the gate's arch, while his hint that
  there is one last place to go (a placeholder) shows. The camera comes back to her,
  the chapter is complete, and the gate is open. Escape hurries it, and with reduced
  motion everything lights at once. The way stays lit on every later visit.
- **The journey on:** through the gate, a paper lantern drifts across the travel map to
  a heart at the last stop, then chapter 11's title card.
- **Interactions** (personal ones are placeholders):
  - four memories: the ramen counter, the sushi belt, a barbecue table and the sweets
    stall. The counter shows 0/4.
  - him: he joins her, then a later line;
  - the meal counter (optional) and the photo wall;
  - general lines (nothing personal) on the three wall menus and three chalk boards,
    the ramen table, the lucky cat, the kimchi jars, the boba, coffee and dumpling
    stalls, the skewer grill and two street tables. The ramen menu and the boba stall
    each have a placeholder page too.
- **New features**, reusable by later chapters:
  - the `market` tileset (21 tiles) and the `lamplight` light for rooms;
  - 29 prop kinds (the fittings, the three restaurants' furniture, five stalls, the
    skewer grill, tables, the arch, the photo wall, the garden gate and path lanterns);
  - steam and smoke for props (`STEAM_SPECS`);
  - the `gallery` step;
  - the `meal` minigame, its courses written in the content;
  - the `light-the-way` step, and props that light up along the way (`way`);
  - the `lantern` journey;
  - `"balloons": false` on maps, for visitors without balloons.
- **Also fixed:** a place name could show on top of the photo wall's grid or the meal
  panel if one had just appeared. Place names now wait while those are open, as they do
  during the fireworks.
- 636 unit tests (up from 607) in 37 files. New (`tests/food.test.ts`):
  - the tileset (opaque; the street paved like the walkways; walls solid, floors open;
    `lamplight`);
  - the props (art at least as wide as they stand; room for every sign's words; walking
    under the arch and through the gate; the sushi belt and its plates);
  - the lights along the way (the lanterns and the gate, each with a lit look of the same
    size; the gate's glows on its bulbs);
  - steam and smoke (rising from places on the art; no wisp reused while still in the
    air);
  - the dishes (all drawn, different, named);
  - the meal (picking course by course; wrapping the selection; reading courses, with
    the usual names; every mistake explained);
  - the gallery (title from its memory; up to 12; none; without the panel, the photos
    one by one);
  - lighting the way (the step; the warning on a map with no lanterns; without the
    scene, just the words; the lantern journey);
  - the real map (reachable; the restaurants in lamplight with their doors; what is in
    each room and on the street; the lanterns to the gate at the way on; the arch;
    every interaction placed and the finale).
  - Elsewhere: the lists of lights, minigames and step types in five error messages.

## Iteration 18: what was built

- **Chapter 11: the anniversary garden** (`public/maps/anniversary.json`, 46 × 38 tiles),
  "Somewhere Just for Us", on a hilltop at night under the `starlight` light:
  - **The Rose Walk:** she arrives at the bottom, from chapter 10's garden gate, on a
    path between clipped hedges and beds of glowing flowers (blue glowbells, pink glow
    roses, violet moonflowers), under three rose arches with bulbs among the roses.
  - **The Heart of the Garden:** a round plaza of pale stone with a rose-colored heart in
    the middle, where he waits; a white gazebo with lanterns behind it; and around the
    plaza **ten keepsakes on pedestals**, one per chapter, numbered: a tennis racket, an
    ice skate, an autumn leaf, a little house, a giraffe, a buckeye, a palm tree, a
    castle, a seashell and a cup of boba.
  - **The Starlit Terrace:** along the top, a stone balustrade hung with fairy lights,
    flagstones, two benches, and the **starry sky** beyond: the milky way, a crescent
    moon, far hills, twinkling stars and now and then a shooting star.
  - **The Memory Line:** to the west, photos pegged on a string between posts (the final
    photo gallery), blossom trees and a bench.
  - **The Lantern Pond:** to the east, candles floating on lily pads, roses round the
    water and a bench.
  - Fireflies, and **motes of light** rising slowly from the ground all over the view.
- **The garden lights up as she arrives** (the first time): it starts dark, with no
  stars. The stars come out, the light warms from night to starlight, and all 82 lights
  come on one after another, nearest her first, with sparkles; then the camera glides to
  him waiting in the plaza and back to her, and the intro plays. Escape lights it all at
  once; reduced motion fades it in. On later visits it is lit already.
- **The ending**, when she walks up to him the first time:
  1. She walks to his side and they walk to meet; hearts rise and the camera comes in
     close (2×).
  2. **The conversation** (placeholders: him, her, him).
  3. **They hug** (new hug poses for both, his arms around her, both leaning in), with
     hearts and a sparkle, then **turn hand in hand** toward the gazebo.
  4. The camera draws back while every light in the garden grows brighter, the light
     turns `enchanted` (rose and gold), the stars brighten, shooting stars come more
     often and 14 **sky lanterns** drift up from beside them. The camera rises to the
     sky as **his words while they look at the stars** turn by themselves.
  5. **The memory montage:** each memory she found, in story order, as a photo card
     (photo, title, "Chapter N · place") that arrives in the middle and settles into a
     collage spiralling out around it (at most 24, picked evenly; 1.1–1.8 s each, about
     28 s in all).
  6. **"Happy 5 Years!"**: the title letter by letter, gently floating, with a beating
     heart and the anniversary date under it.
  7. **The anniversary card** opens: a cover with the title and a heart swings open onto
     up to 4 photos (tap or E for the viewer, ← → to choose) and a scrolling page with the
     date, the headline, the letter in a handwritten font (Caveat), and the signature,
     inside a gold-lined frame with corner hearts and sparkles.
  8. Closing the card returns the camera to them for **his words afterwards**.

  Escape skips ahead at every stage (the garden part, the montage, the title), and
  touch has a Skip button. With reduced motion: no zoom, no sky lanterns, and the
  montage and title fade instead of moving. The ending is saved (`endings.main`) once
  the title has shown, and that completes chapter 11.

- **After the ending: staying in the garden.** He walks with her; the garden stays
  enchanted (also on later visits); talking to him gives his line and then a choice:
  **Watch it again**, **Read the card** or **Stay a while**.
- **The keepsakes** each describe themselves, then show that chapter's memories she has
  found as a gallery (each memory's first photos, captioned with its title); with none
  found, "No memories from here yet." **The memory line** is the final photo gallery
  (8 placeholders). Lines for the gazebo, the pond and three benches.
- **Content** (`11-anniversary/content.json`): a new `"ending"` with `conversation`
  (required), `together` and `afterwards`, written like dialogue steps. The card is
  `letter.json` as before, its date `anniversaryDate`. All personal text is placeholders.
- **New features**, reusable:
  - the `garden` tileset (12 tiles, two flagstone layouts), 19 prop kinds (gazebo, rose
    arch, three glowing flowers, fairy lights, memory line, floating candles, blossom
    tree, ten keepsakes), the `heart-plaza` decal, the `violet` glow;
  - the `starlight` and `enchanted` lights;
  - map fields `starrySky`, `motes` and `reveal`;
  - steps `memories` (a chapter's found memories as a gallery) and `ending`;
  - poses `hug`, `reach-left` and `reach-right` in every body, with animations `hug`,
    `hold-left` and `hold-right`;
  - the `"ending"` content and its checks (him on the map; an ending step without an
    ending; an ending nobody can watch again).
- **Also:** the Caveat font (OFL) for the card; its credit in README and the in-game
  credits.
- 712 unit tests (up from 636) in 38 files. New (`tests/anniversary.test.ts`):
  - the tileset (opaque, solid sky and walls, two flagstone layouts) and the props (lit
    looks the same size as dark ones, glows on the art, keepsakes all different);
  - the sky (rows must be solid), `motes` and `reveal` read and checked;
  - the real map (reachable, him in the plaza, every interaction placed and usable, the
    keepsakes around him, the lights);
  - the ending's content (reading and every mistake), the map checks, the letter;
  - the montage cards (story order, first photo, sampling over 24) and keepsake
    memories (found only, captions, none);
  - finishing (the ending completes the chapter, nothing else does) and the new poses.
  - Elsewhere: the lists of lights, way kinds and step types in four test files.

## Iteration 19: what was built

- **The handwritten letter** (as requested): right after she closes the anniversary
  card, an envelope with a red heart seal (and optional words in handwriting) appears.
  E or a tap opens it: the seal pops, the flap swings open, and the letter rises out
  **crumpled into a ball**, floats to the middle of the screen, turns to face her and
  **unfolds** flat; then it becomes the readable pages, full screen (↑ ↓ or a finger to
  read, ← → between pages, Z bigger, ✕ or Escape to close). The crumpled paper is the
  first scanned page itself, on a 3D creased sheet drawn with WebGL and shaded in
  facets, so it's her letter that unfolds. With reduced motion it fades straight to the
  pages, and without WebGL it skips the ball and fades in. Afterwards, his choice in the
  garden adds **Read the letter**. Content: `"handwritten"` in `letter.json` (`pages`,
  one image per page; `envelope`; `description` for screen readers). Pages not added yet
  show a placeholder page drawn in the handwriting font. The same block can go in
  `secrets.json` (`nextChapter`) for a letter after the secret ending instead or as well.
- **Five hidden stars**, one per year, in chapters 1, 3, 5, 7 and 9 (map field `stars`):
  faint on the ground, glimmering more as she comes within 4 tiles. Walking onto one
  finds it: it rises, spins and bursts into sparkles, then "A hidden star! (n of 5)" and
  its message from `secrets.json`. Saved; never required; not mentioned in the menus,
  the journal or the heart counter.
- **The secret path** in the garden (map field `secretPath`): an old iron gate in the
  balustrade with five star-shaped hollows round its arch; each star found lights one.
  Once all five are found **and** the main ending has been seen (in either order; it
  plays on arriving in the garden or right after the ending), the camera
  goes to the gate, the hollows flare, the gate swings open and **a stair of
  starlight** lights up step by step into the sky, then "A stair of starlight leads up
  into the sky...". Saved (save version 4, `secretPath`); the gate stays open.
- **The secret place, "The Next Chapter"** (`next-chapter.json`): a hilltop meadow above
  the clouds under the starry sky, with a stargazing bench, a telescope, an open book on
  a stand, lanterns and glowing flowers; he comes up with her. Its title card has five
  stars for a kicker. It is not a chapter: it's remembered as visited, but Continue
  still goes to the garden, and the way down leads back to the top of the stair.
  - **The secret ending** (reading the book): they sit on the bench, the camera rises to
    the sky, the sky brightens, and **five stars light up one by one** and join into a
    constellation as she leans on him; then **the book** opens (the card's layout as a
    navy, starry book with a gold star) on the secret message and photos; then the
    handwritten letter if there is one; then "This is not the end." / "Our adventure
    continues...". Saved (`endings.secret`); afterwards the constellation stays lit. Escape
    skips ahead at every stage.
  - **The telescope**: a round lens view of the night where a heart of ten stars draws
    itself among twinkling stars, with a caption in handwriting (placeholder).
  - The bench (sitting together), his lines (one per visit) and **an optional developer
    note** under a stone.
- **Easter eggs** (all optional, all content):
  - **initials carved in a tree** in Beachwood Park (a heart with the map's `text`,
    `?+?` for now);
  - **a kitten** by the garden pond that follows her around once she says hello (map
    field `pets`), on later visits too;
  - **a hidden photograph** tucked under a blossom tree in the garden's corner;
  - **the old gate**, which hints at the secret;
  - **repeated interaction** changes the dialogue (the tree, the kitten, the gate, him up
    in the secret place), using the existing `visits`.
- **New features**, reusable: map fields `stars`, `pets`, `secretPath`; the `secret` exit;
  garden tiles `star-stair` and `cloud`; props `stargazing-bench`, `telescope`,
  `book-stand`, `carved-tree`, `folded-note`, `tucked-photo`; the `star-stair` decal; steps
  `secret-ending` and `telescope`; the card's `book` look; `"handwritten"` letters.
- **Validation:** a PDF in place of an image is an error that explains how to make
  images; stars on no map, on two maps, with no message, or without a secret path are
  flagged; the stair must be walkable up to a `secret` exit; a star or pet must be on a
  walkable tile, and reachable.
- 754 unit tests (up from 712) in 39 files. New (`tests/secrets.test.ts`, 39 tests):
  - the crumpled paper (closed is a small ball, open is flat and facing front, the
    writing never ends up backwards, shading);
  - the handwritten letter in content (pages, envelope, in the secret ending, PDFs);
  - stars (reading, unreachable or duplicate ones, nearness, the real five placements
    and messages, the validator's warnings);
  - the secret path (reading, the walkable stair, the exit warning, the sky), the garden
    map (gate, stair, exit, kitten, photo), the art, the kitten;
  - the save upgrade to version 4; the rules (each star once, ready only after all five
    and the ending, once); **the main game finishes without any of it**;
  - the secret place (reached from the garden and back, arrival direction, saved as
    visited but not as the place to continue, its map and content, the new steps, the
    telescope's heart) and the real content validating with no warnings.
  - Elsewhere: the exits, step types, save version and location lists in five test
    files.

## Iteration 20: what was built

- **Sound everywhere, all of it original and made in code.** Nothing is downloaded or
  licensed: the music, ambience and sound effects are played by a small synthesizer
  built on the browser's Web Audio API (`src/game/audio/`), so there are no audio files
  to ship and nothing copyrighted.
- **Music**: one piece per place, plus the title screen and the ending (14 in all),
  each written for this game, arranged from chord charts and melodies
  (`audio/songs.ts`):
  - **the game's theme, "Our Little World"** (a gentle waltz), on a music box on the
    title screen; it comes back on piano in the anniversary garden, and in full (strings
    and bells) for the ending. The secret ending brings back the title's music box under
    the stars;
  - the racquet club upbeat, the rink a skating waltz, the park a flute in the breeze,
    Cleveland a lo-fi evening, the zoo a marimba bossa, Ohio State a brass march, San
    Diego a breezy bossa, Disneyland bells and strings, Newport a slow piano, the food
    street a swinging vibraphone jazz, and the secret place a slow, starry pad.
  - Music crossfades between places, starting under each title card; the fireworks
    lower it while the show plays.
- **Ambience** for every place (`audio/ambiences.ts`): wind and birdsong in the park,
  ball and shoe squeaks at the club, blade scrapes at the rink, the crowd and chatter at
  Disneyland and the food street, gulls and waves at Newport and San Diego, a wind chime
  and a passing car in Cleveland, crickets and an owl in the garden, twinkles above the
  clouds. **By night it changes**: the zoo's lantern festival, Disneyland after the
  fireworks and Newport after sunset get their evening sounds.
- **41 sound effects** (`audio/sounds.ts`):
  - **footsteps** on each stride, by what's underfoot: grass, gravel, sand, boards,
    stone, carpet, the stair of starlight, and skates on the ice. His steps are softer
    and placed to the side;
  - **dialogue voices**: a blip every few letters, higher for her, lower for him, and
    a voice of its own for anyone else; a soft tick turning a page;
  - interacting, **a memory collected** (a rising chime), chapter complete (a fanfare),
    an animal spotted, the way out opening, walking into a closed way, travelling, the
    title card;
  - menus (move, choose, back, open), the settings (each volume step plays a sound at
    the new level), photos (open, turn), the meal's dishes;
  - **fireworks** (each rocket whistling up, then a boom and crackle, left or right
    where it bursts), the lanterns lighting along the way, the tennis rally (his feed,
    her hits, a missed ball), the kitten's mew;
  - **the secret**: a star found, the gate's stars lighting, the reveal, each step of
    the stair; the telescope; the card opening; **the letter**: the seal popping, the
    paper crumpling as it rises and rustling open.
- **Sound starts only after her first key press or tap** (as browsers require); until
  then the game remembers what should play. It pauses while the tab is hidden. The
  settings' music and sound volumes (0–10) and Mute now work, and a limiter keeps
  everything together from ever clipping.
- **Replaceable without touching code**: `public/assets/audio/audio.json` lists every
  music, ambience and sound id as `"built-in"`. Any of them can be `"none"` (silence) or
  a recording put in that folder (`"our-song.mp3"`, or `{ "src": "our-song.mp3",
"volume": 0.8 }`). A recording that's missing or won't play falls back to the built-in
  sound; a missing or broken audio.json means everything built in. `npm run validate`
  checks the file: unknown ids (with "did you mean"), missing recordings and wrong
  capitalization, formats some iPhones can't play, and big files.
- **Visual polish:**
  - **emotes**: a little bubble over whoever is speaking when their expression changes
    (a note for happy, a heart for blush, "!" for surprised, "?" for thinking, a tear
    for sad), so the world shows it as well as the portrait;
  - **a heart-shaped wipe** when she walks out through an exit: the screen closes down
    to a heart around her, then the title card (a plain fade with reduced motion);
  - **dust puffs** behind the heels on gravel paths and sand;
  - **glints of light on ponds and pools**, fainter at night;
  - **the heart counter hops** (and flashes gold) when a memory is found, as does the
    paw counter at the zoo;
  - consistency pass: every chapter and the secret place were screenshotted and reviewed
    together (palette, outlines, light, interface); no debug shapes or geometric
    placeholders were left in the game's code.
- **A sound board for development**: `npm run dev`, then `/dev/audio.html`. It plays
  every piece, ambience (day or night) and sound through the game's own audio code, with
  volume sliders, and **Check levels** renders each one offline and reports how loud it
  peaks. It is not part of the build.
- 773 unit tests (up from 754) in 40 files. New (`tests/audio.test.ts`, 19 tests):
  - reading notes, chords and melody grids;
  - every song arranges, loops in 30 seconds to 3 minutes, keeps its notes in range,
    and **puts a chord note under every strong beat of every melody** (a check on the
    harmony, since I can't listen);
  - chord voicing, drum patterns, the theme's return;
  - music and ambience for every place, a recipe for every sound, and **a footstep
    sound for every walkable tile** of every tileset;
  - audio.json: missing (all built in), recordings, silence, volumes, mistakes, the real
    file; the validator's missing, misspelled and oversized recordings; the volume curve.

## Iteration 21: what was built

- **The whole adventure, tested end to end** (`tests/adventure.test.ts`): on the real
  content and maps, by the game's own rules, every chapter is loaded; each way forward
  arrives at the next chapter's way back (and the reverse), on a spot she can stand on;
  the garden leads up to the secret place and back to the top of the stair; every
  chapter but the last has something to find, and none of it is a game to win. From a
  fresh save the adventure is played to the ending, **saving and reloading after every
  chapter**, with Continue, the locks and the memories checked along the way; going back
  to a chapter keeps everything and counts the new visit; the five stars open the secret
  only after the ending, and its ending is saved.
- **In the browser** (dev server and the production build on the GitHub Pages path):
  - **every chapter reached through the chapter map**, as a player would, then back and
    forth between two chapters six times with memory checked each time;
  - **keyboard only**: walking (arrows and WASD), talking, paging, the pause menu, the
    settings (music volume, Mute), backing out, then reloading and **Continue** to the
    same spot with the settings kept;
  - **touch only**, landscape and portrait: the joystick, the action button, tapping
    through dialogue, the pause button, Settings, the volume arrows, Mute and closing;
  - the endings, the secret ending, the letter, the stars, the kitten and the audio
    scripts from earlier iterations, run again;
  - leaving places in unusual states: with the kitten following, walking together, in
    the middle of the rally, with a dialogue open.
- **A progress-blocking bug, found and fixed**: leaving the anniversary garden before
  the secret path was revealed (through its exit, the chapter map or Main Menu) left her
  stuck behind the title card. The garden's closing cleanup removed the path's blocker
  from the walls after Phaser had already cleared them, which threw and stopped the next
  place from starting. The cleanup no longer touches them, and every cleanup step now
  runs on its own, so one going wrong is reported but can never stop her leaving again.
- **Smaller bugs fixed**: Continue sent her back to the chapter's start if she had
  saved standing close beside a prop (a flower bed, a bench) inside its tile, because
  saved spots were checked by tile; they are now checked against the props' actual
  collision boxes. Tapping the rally's Stop while the court was still fading in did
  nothing; it now stops the rally as soon as it is ready. A long inscription on the
  envelope ran off the paper; it now wraps, smaller.
- **Performance** (measured in the same software-rendered browser before and after):
  - **arriving somewhere new took up to 22 seconds there (Disneyland; Ohio State 14 s)
    and now takes about 3**, the title card included. Two causes: the letter painted and
    encoded its envelope pictures in every place (now only when it first opens, once a
    session), and all procedural art was drawn onto its canvases a pixel at a time,
    thousands of drawing calls per picture for the graphics chip to work through (now
    one copy per picture; a test checks every texture of the game is drawn that way);
  - **memory**: each place's big pictures (terrain, waves, skies, light) were kept for
    the whole session, so textures grew from 6 MB at the title to 61 MB by the garden.
    Now a place's pictures are let go two places later: they peak at about 33 MB (in
    Disneyland, with UCSD still kept) and settle back. The JavaScript heap stays level
    over repeated trips;
  - **photos shown small** (the journal, galleries, the card, and the montage, which
    shows every memory at once) are copied at the size they are shown, two at a time,
    instead of decoding every full-size photo: a phone photo decodes to about 48 MB
    however small it is drawn. The photo viewer still shows the original;
  - **terrain painting** 30–50% faster (the same picture, checked pixel for pixel);
  - portraits and the meal's dishes are encoded once a session instead of in every place;
  - logic costs 0.2–0.5 ms a frame in every chapter; the production game boots to the
    title in about 1 second locally, downloading 10 files.
- **Movement**:
  - **corner nudging**: walking straight into the corner of a post or a wall slips her
    past it (up to 6 pixels sideways), still facing the way she pushes;
  - **on a struggling phone** (under 15 frames a second) the game slows down rather than
    taking steps big enough to pass through a lantern post; a test ties the limit to the
    thinnest post and the fastest mover.
- **Accessibility and mobile**:
  - every touch button (the menus' and journal's ✕, the pause button, the rally's,
    skating's and meal's Stop, the photo wall's and card's ✕, the montage's Skip and
    the rest) takes taps from at least 44 × 44 screen pixels around it, without changing
    how it looks (the menu's ✕ was 12 pixels wide on a portrait phone);
  - the rally ring marks where it will close, and shows the whole time a swing returns
    the ball by size as well as color;
  - screen readers: the game view is labeled with the game's title and how to play, and
    notices ("Memory collected", "Chapter complete!") are read out (dialogue already
    was);
  - checked: all touch targets at three phone sizes, both orientations, reduced motion.
- 799 unit tests (up from 773) in 45 files. New: the whole adventure (7), drawing art in
  one copy (4), letting go of old places' pictures (4), corner nudging (5), thumbnails
  (3), long frames (1), saved spots beside props (1), the rally's swing window (1).

## Iteration 22: what was built

- **Publishing with GitHub Pages** (`.github/workflows/deploy.yml`): every push to
  `main` (or a manual run) checks that Pages is set up, installs the locked dependencies,
  **checks the content**, builds the game and publishes `dist/` with GitHub's own Pages
  actions. A content error (a missing photo, broken JSON) stops the run before anything
  is published, so the live game is never half-updated. One-time setup: Settings → Pages
  → Source: GitHub Actions.
- **Checked for GitHub Pages**: on a clean copy of exactly what git would push, the
  workflow's steps (`npm ci`, `npm run validate`, `npm run build`) all pass; the build
  has no absolute paths, no keys or tokens, no personal details and no development
  files, and plays correctly from a `/5YearsOfUs/` address: content, maps, a real photo
  in the viewer and the journal, and saving across a reload.
- **A private copy** for anything that shouldn't be public: files in `private/` (ignored
  by git, so never pushed or published) replace the same files from `public/` in
  `npm run dev:private`, `build:private` (into `dist-private/`, also ignored) and
  `preview:private`; `npm run validate:private` checks the combined content and names
  which files came from `private/`. `private/README.md` explains it in place.
- **The tests keep passing once the game is personal.** Filling every placeholder in a
  copy of the project (298 text placeholders, 63 photos and letter pages) used to fail 5
  tests, which required the template's placeholders; they now check that the content is
  there and well-formed instead. Personal content is also no longer format-checked, so
  saving it from any editor can't fail `npm run check`. With everything filled in, the
  validator reports 0 placeholders and every test passes.
- **Smaller published site**: the development sandbox (its content, sample photos and
  map) is left out of the build, and the empty asset folders from the project's
  scaffolding are gone. The page asks search engines not to list it (`noindex`).
- **Documentation**:
  - `README.md` rewritten: what's in the game, a documentation map, a privacy warning,
    installation, local development, production builds, deployment, scripts and
    troubleshooting;
  - `docs/deployment.md` (new): how publishing works, first-time setup, updating, what
    to do when a run fails, checking the published game, **privacy** (what's public,
    the repository's history, search engines, GPS data) and **the private copy** (how to
    use it, and how to play it on another computer or a phone);
  - `docs/architecture.md` (new): how the code is organized, from startup and services
    to scenes, content, maps, interactions, art, the interface, audio, saving, input,
    tests and how to add things;
  - `CONTENT_GUIDE.md`: a step-by-step **Adding a memory** (content, a place on the map,
    checking it), adding your own Easter eggs, a **Before you publish** checklist, and
    deployment notes in Privacy and Troubleshooting.

## Iteration 23: what was built

Requested after Iteration 22: a map of each place in the pause menu, and a hint for the
memories there.

- **Area Map** (pause menu, after Resume): the place she's in, in miniature, redrawn from
  the world's own textures (tiles, painted terrain, ground markings and props). On it:
  her head with a bobbing heart, his head, a gold heart for each memory she's found
  here, the ways back (arrow) and forward (arrow, or a lock while closed), and the names
  of the map's regions, kept apart from each other and from her and him. Under it:
  "You're around Mirror Lake · ♥ 2/4 found". The whole place fits at first; **Z** (or
  **Closer**) looks closer around her, at least half size, and the arrow keys or a drag
  look around. Esc or ✕ goes back to the pause menu.
- **Hint** (pause menu, or **H** / **Hint** on the map): the map with a soft, pulsing gold
  circle around roughly where a memory she hasn't found yet is (never centered on it, the
  same each time), and a line such as "A memory is waiting a little way to the
  north-west, around Mirror Lake." It picks the nearest memory needed to finish the
  chapter, then the extras ("An extra memory is hiding…"); says "very close" within 3
  tiles; with everything found says so (and that the way forward is open); at the garden
  points to him while the ending waits; elsewhere "There are no memories to find here."
- **Personal hints**: a memory can have `"hint"` in its content, said first. The
  validator warns about a hint on anything but a memory, or one over 90 characters.
- **Never a spoiler**: unfound memories aren't marked; the hidden stars and the secret
  path are never drawn or hinted (they aren't props); the stair of starlight's arrow
  shows only once it has opened.
- **Portrait phones**: the pause menu, now seven items, goes in two columns there (one
  column cut off Settings and Main Menu); on touch screens the map's two buttons sit
  side by side, so each button's fingertip tap area stays its own.
- **Docs**: README (what's in the game, controls, the pause menu), CONTENT_GUIDE
  (`hint`, "Hints and the area map"), docs/maps.md (region names on the map),
  docs/architecture.md (how the area map is made).

## Iteration 24: what was built

Requested after Iteration 23: once every memory is collected, a subtle waypoint or path of
arrows to the next place ("you can see it but it isn't obnoxious"), with a setting to
turn it off and on.

- **The trail**: once a chapter's way forward opens (every memory it needs is found:
  in this game's content that's every memory there), five small pale gold chevrons appear
  on the ground ahead of her, a tile and a half apart, starting about two tiles in front
  (past her head as she walks up). They follow the walking route to the `next` exit,
  round walls, buildings and fences, along the middle of paths, in straight runs, and
  point the way at each bend. A soft glow drifts along them every couple of seconds. They
  stay put as she walks (new ones join ahead), fade in and out, and stop short of the
  exit, whose own arrow takes over.
- **Faint, but visible everywhere**: about half see-through, with a soft dark edge so
  they show on grass, stone, sand and brick; under props and people. At night a gold
  copy glows through the dark, stronger the darker it is (checked on the Disneyland and
  food street nights).
- **Only when it helps**: hidden while she can't walk (dialogue, menus, scenes, walking
  together), never in the garden (no next place), and with reduced motion the glow
  doesn't move.
- **Settings → Show the way** (On / Off, after Text speed), with the hint "Once every
  memory here is found, faint arrows lead to the next place." On by default; saved with
  the other settings (older saves get On).
- **Settings on a phone held upright**: the rows now scroll inside the panel where they
  don't all fit (Touch controls, Fullscreen and Reset progress were already out of reach
  there before this row was added); keys keep the chosen row in view. On a landscape
  phone (844×390) all nine rows still fit (the gap above the hint is 2 pixels smaller).
- **Docs**: README (what's in the game, the trail, the settings list, the folder
  guide), CONTENT_GUIDE ("The way to the next place"), docs/maps.md (the trail walks the
  map), docs/architecture.md (`WayTrail` and `maps/route.ts`).

## Iteration 25: what was built

Requested after Iteration 24: chapter 10 with these places instead of the examples:
Ramen Nagi, Din Tai Fung, Brassica, Chipotle, Wingstop, Korean BBQ and other Korean
food, a kitchen where you made food, Chef Fei, Pho Lee, Mango Mango, a taco stand,
In-N-Out and The Cheesecake Factory.

- **A wider street** (110 × 30 tiles, was 80): five rooms along the top, walked into
  through doorways and lamplit inside. **Ramen Nagi** (the ramen shop, renamed, with a
  ramen order sheet); **Din Tai Fung** (in place of the sushi bar: a window onto cooks
  folding dumplings and round tables with steamers); **Korean BBQ** (kept, its neon sign
  now two lines, "KOREAN / BBQ"); **The Cheesecake Factory** (new: wallpaper, terracotta
  floor, a cheesecake case and booths); **The Kitchen** (new: a kitchen-tiled room with a
  checkered floor, fridge, stove, counter, sink, pans and a table for two). Then the
  photo wall and the garden path, as before, moved east.
- **Nine places along the street**, each with its name on its sign: a taco stand,
  In-N-Out, Chipotle, Wingstop, a Korean food stall (just below Korean BBQ), Pho Lee,
  Chef Fei, Brassica and Mango Mango; tables in front, a plaza with tables at the end.
  Six are restaurant fronts (a sign along the roof, a lit window showing the food, a
  door, a kitchen vent with steam or smoke), three are stalls.
- **Fourteen memories**, one for each place (Korean BBQ and other Korean food are one
  each), all needed to finish the chapter, each titled with its place's name; date,
  words and photo are placeholders. The meal game moved to the kitchen's stove. Other
  looks: the dumpling window, menus, the booth, the fridge, tables.
- **Plain names, no logos**: the names are lettering in the map (`text`), drawn in the
  game's own pixel font; the fronts are impressions of each kind of food in the market's
  palette, not the restaurants' trade dress. The prop kinds are generic (`burrito-bar`,
  `wing-shop`, `burger-stand`, `mezze-bar`, `wok-house`, `pho-house`, `taco-stand`,
  `korean-stall`, `mango-stall`), so any can carry any name.
- **New art** (`art/eateryProps.ts`): the name sign (one or two lines), six restaurant
  fronts, three stalls, the dumpling window, round table, cheesecake case, booth, stove,
  kitchen counter, sink, fridge, pot rack and kitchen table; **new tiles** in the market
  set: `wallpaper`, `kitchen-tiles` (walls, each with a base row), `terracotta` and
  `checker` (floors; footsteps sound hard on them).
- **The area map's names step aside from hearts**: a region name that would cover a
  found memory's heart (or her, or him) now sits just below it, or above, instead of
  under it; if neither spot is free it's hidden, as names over her already were. Seen
  on this street, where each place's name and heart are at the same spot.
- **Docs**: CONTENT_GUIDE ("Chapter 10: what is where" rewritten: places, the 32
  interactions, renaming), README (chapter 10, art notes), docs/maps.md (tiles, prop
  kinds, letter room, steam, rooms and street places).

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
21. **Interactions are data plus a small runtime.** Definitions (`interactions/types.ts`)
    contain no code, so Iteration 5 can load them from JSON. Each action type has one
    handler (`interactions/actionHandlers.ts`), so a new kind of step means one union
    member and one handler. Code-only behavior (an NPC turning to face you) lives in the
    interactable's `begin`/`end` hooks.
22. **Targeting is a pure function** (`interactions/targeting.ts`): the feet position,
    the facing and each object's footprint go in, and the target plus nearby objects
    come out. It is fully unit-tested without Phaser.
23. **Button presses belong to one frame and one consumer** (`systems/ActionInput.ts`).
    Open dialogue reads input before the world does. So the press that closes a dialogue
    can't also start the next interaction, and a press nothing used is dropped instead
    of firing later.
24. **One input lock with named holders** (`systems/InputLock.ts`), so menus and
    cutscenes can lock input later without fighting dialogue. Interactions hold it from
    start to finish and always release it, even if a step fails.
25. **Dialogue is behind an interface** (`ui/dialogue.ts`). The temporary panel is a few
    lines of DOM, and Iteration 4 replaces it without touching the interaction code.
26. **Visit counts** (`InteractionLog`) drive variants now and will feed progress and
    the save file in Iteration 6.
27. **The interface is DOM over the canvas, measured in game pixels.** `#ui-layer` covers
    the canvas exactly, and `UiLayer` publishes the scale as the CSS variable `--px`, so
    `calc(N * var(--px))` is N game pixels. This gives real, crisp text and
    full-resolution photos, while frames stay pixel art: they are drawn in code
    (`art/uiArt.ts`) and used as CSS nine-slice `border-image`s.
28. **Jersey 10 at its native size.** The font is drawn on a grid of 1/18.67 em, so at
    `font-size: 18.67 game px` one font pixel is exactly one game pixel, and a 16 px line
    height puts every baseline on a whole pixel. Pixelify Sans was tried first and
    rejected: its Z and 2, S and 5, and O and 0 look identical, which matters in a game
    full of dates.
29. **Pagination and the typewriter are pure and tested** (`ui/dialogue/paginate.ts`,
    `Typewriter.ts`). Page breaks are measured on a hidden copy of the text box. The
    typewriter counts graphemes, so emoji and accented letters appear whole. Text not yet
    typed stays laid out but invisible, so words never jump to the next line mid-typing.
30. **Presenters behind interfaces** (`DialoguePresenter`, `PhotoPresenter`). Interactions
    describe _what_ to show; the box and viewer decide _how_. A `photos` step is plain data
    like `dialogue`, ready for JSON in Iteration 5.
31. **Photo paths are relative to `public/`** and resolved with Vite's base URL
    (`utils/assetUrl.ts`), so they work locally and on the GitHub Pages subpath. A
    source in square brackets is a placeholder label and is never fetched.
32. **Keyboard input stays in one place.** The photo viewer's on-screen buttons respond to
    pointer input only and never take focus, so Space or Enter can't trigger both the
    game's key handling and a focused button.
33. **Portraits are generated** from the sprite settings (`characters/portrait.ts`), so
    changing a hairstyle or color updates sprites and portraits together.
34. **Content is fetched at runtime, not bundled.** JSON in `public/` is copied as-is,
    so content can change without a rebuild, and the code never hardcodes a personal
    word. Requests use `cache: 'no-cache'`, so a reload always picks up edits. The title
    and characters load before Phaser starts; each location loads when it starts.
35. **Hand-written validators instead of a schema library.** A few small readers
    (`content/read.ts`) give exact paths and plain-language messages for a non-developer,
    with no extra dependency. Every reader returns something usable, so one mistake
    skips one interaction or step and never a whole chapter.
36. **One loader for the game and the validator.** `loadContent.ts` takes a
    `TextReader`: the game reads over HTTP, `scripts/validate-content.mjs` reads from
    disk (running the TypeScript through Vite's `runnerImport`, with no new dependency)
    and the tests read through `import.meta.glob`. What the validator accepts is exactly
    what the game accepts.
37. **Maps and content are separate files linked by interaction id.** Maps (layout) will
    be built by code-side work for each chapter; content (words and photos) is the
    owner's. Neither has to be edited to change the other, and the validator checks the
    links both ways.
38. **ASCII ground rows with a legend** keep maps readable and diffable, like the pixel
    grids (decision 8). Tilesets and prop kinds are registries in code
    (`maps/tilesets.ts`, `maps/props.ts`); maps refer to tiles by name. `maps/` has no
    Phaser or canvas imports, so the validator can run it in Node.
39. **The chapter list is fixed in code** (`content/locations.ts`), in story order, and
    folder names are derived from it. Content can't reorder chapters by accident.
40. **Fallback characters stay in TypeScript** (`config/characters.ts`), so a broken
    characters.json still leaves drawable characters. Roles are code: the player is
    `her` and the companion is `him`.
41. **Progression rules are pure functions over plain save data** (`progress/rules.ts`),
    with no Phaser or storage. `Progress` is a thin service that applies them and writes
    the result. They are easy to test exhaustively, and Iteration 7's journal and
    chapter map read the same data.
42. **Unlocked chapters are derived, not stored**: chapter _n_ is unlocked when chapter
    *n*−1 is complete. A save can't contain an unlocked chapter with nothing leading to
    it, and there is one fewer list to keep consistent.
43. **"Required" means required _and reachable_.** Only interactions that are both
    required and placed on the map count, and a chapter with none is complete on arrival.
    Completed chapters stay completed even if content later adds a requirement. Together
    these mean she can never be stuck behind a closed exit, whatever the content says.
44. **Save keys are prefixed with the project name** (`5yearsofus:save`). Every GitHub
    Pages site of an account shares one origin (`<user>.github.io`), and therefore one
    `localStorage`.
45. **Saves are sanitized field by field, not all-or-nothing.** A typo-level corruption
    loses one list rather than five years of memories; the raw text is backed up whenever
    anything was repaired. Migrations are an explicit table from version _n_ to _n_+1,
    tested with an injected table, so Iteration 7 (settings) can add version 2 safely.
46. **Temporary maps are ordinary `MapDefinition`s**, so the real maps of Iterations
    8–18 replace them without changes to the scene or progression code. Even then a
    temporary map stays as the fallback when a map file fails to load.
47. **Exits are edge-triggered**: walking into one fires once, and she must step out
    before it fires again. Being put back at `arrive` can't loop, and holding a direction
    key doesn't spam the "not yet" hint.
48. **One `LocationScene`, restarted per place** with `{data, map, arrival}`. Travel
    loads the next place behind the title card and then restarts the scene, so every
    place starts from a clean scene, and HTML interface pieces are destroyed on shutdown.
49. **Menus are HTML in the UI layer, run by a separate `MenuScene`** launched over the
    title scene or over the paused `LocationScene`. Real text, focus and clicks come for
    free, and pausing the world is just `scene.pause()`. The host scene receives the
    player's choice through a callback and stops the menu itself, so exactly one scene
    decides what happens next.
50. **A small screen stack (`ui/menu/MenuStack.ts`)** handles the keyboard for all menus:
    one capture-phase listener that maps keys to up/down/left/right/confirm/back and
    `preventDefault`s them (and their key-up), so Phaser never sees menu keys. Escape at
    a screen the screen doesn't handle goes back one level. The stack is suspended while
    the photo viewer (driven by Phaser keys, as in the world) is open.
51. **Dangerous choices are armed, not just confirmed.** The safe option is selected
    first and the destructive one ignores every input for a second. A double Enter or a
    stray tap can't erase five years of memories.
52. **Settings live in the save (version 2), and reset keeps them.** A `Preferences`
    service applies them (sound mute, `reduced-motion` class on `<html>`, touch-control
    mode, text speed) and notifies scenes, so changes made while paused are already in
    effect on resume.
53. **Reduced motion is a class, not a media query.** The CSS that used
    `prefers-reduced-motion` now keys off `.reduced-motion`, which the setting sets
    ("auto" mirrors the device and follows it live). Phaser-side motion (title scene,
    exit arrows) listens to the same service.
54. **The journal and map derive everything from the save plus content** (`journal/
journal.ts`, pure and tested). A chapter's name and memories are only included once
    it has been visited, so undiscovered content can't leak into the page, even in
    the HTML. All chapter content is loaded once and cached (`content/ChapterContent.ts`).
55. **Map stop positions are layout, not content** (`ui/map/mapLayout.ts`): the map is a
    drawing, and its stops have to fit the art. Moving a stop is one number pair;
    content files never need it.
56. **Walls are tiles; furniture is props.** Solidity is a property of the tileset
    (`solid` tile names), so a map file stays a plain grid of characters and can't
    forget a wall's collision. Solid tiles merge into a few rectangles per map
    (`maps/collision.ts`), which keeps Arcade physics cheap.
57. **One walkability model** (`blockedTiles`) serves the validator's reachability check,
    the restoring of saved positions and the tests. "Can she get there?" has exactly one
    answer everywhere.
58. **Props declare their footprint** (`width`, `solid`, `lift`) instead of special cases
    in the scene. A hanging picture is just a non-solid prop lifted up the wall, and a
    doorway is a non-solid prop drawn into one. A hanging prop's interaction is used
    from the floor in front of the wall.
59. **Decals are pictures, not tiles.** Court lines, scattered balls and light don't fit a
    16 px grid. Drawn as single images at fixed depths (floor or air, light additive),
    they cost one sprite each and keep the tileset small. Ambience (glow, dust) lives in
    one `Ambience` object that follows the reduced-motion setting.
60. **Named spots instead of coordinates in code.** The rally asks the map for
    `rally-her` and `rally-him`; moving them is a map edit, and future chapters can
    script moments the same way.
61. **Mini-games are a content step** (`{ "type": "minigame", "game": "tennis" }`) behind
    a small presenter interface, like dialogue and photos. A chapter decides whether and
    where to offer one, and the interaction runner holds the input lock while it plays.
    The rules (timing windows, ball flight, the ring) are pure functions in
    `minigames/tennis/rally.ts`, tested without Phaser.
62. **Outfits are layers over the body grids** (`characters/parts/outfits.ts`): a hoodie
    or jacket redraws a few pixels of the torso (hood, drawstrings, lapels) and joggers
    or jeans a few of the legs, for every direction and walk frame. New styles never
    need new sprite sheets, and every style works on every body and build.
63. **A build changes the shape, not the height.** The muscular build is a torso variant of
    the male body, so collision, depth sorting, portrait framing and every animation
    stay the same.
64. **Ice is a tile property, like walls.** A tileset names its `ice` tiles, and
    `isIceAt` looks at the tile under a character's feet. The scene switches each
    character between walking and skating every frame, so a gate, a frozen pond or a
    patch of ice in a later chapter needs no new code.
65. **Momentum is smoothing toward the input.** Each frame, the velocity moves toward
    "input × top speed" at a speed-up, coasting or braking rate, independent of frame
    rate, and snaps to zero below a rest speed. Arcade collisions zero the velocity, so
    walls absorb momentum with no special cases. The numbers are mild by design: a top
    speed of 92 px/s against 80 walking, and a glide of about 40 px.
66. **Skating is more animations, not new characters.** The skate poses are extra sheet
    columns built from the same layered grids, with boots and a lean. `Character` picks
    the walk or skate animations from whether it is on ice. The background skaters use
    the same parts with generic looks defined in code (`config/skaters.ts`), since they
    aren't personal content.
67. **Skating together lets her drive.** Instead of an on-rails sequence, the interaction
    keeps the input lock but lets the player move (`freeMovement`). He follows a place
    beside her by matching her velocity plus a spring toward that place. Laps are the
    angle swept around the rink's center (either direction counts; backing up undoes
    progress), so any route works and nothing can fail.
68. **The minigame step routes by game id** to one presenter per game. They share one
    contract: stoppable at any time, never required, and the interaction carries on
    afterwards. A game that needs something from the map (ice) is checked by the
    validator rather than failing in play.
69. **Reflections and background skaters are cheap.** A reflection is a mirrored sprite
    under a geometry mask built from the ice tiles, updated after animation each frame,
    with no render textures or shaders. The skaters follow rounded-rectangle loops and
    have no physics bodies; they only swerve, so they can never block her.
70. **Corner controls take turns.** While skating together the touch joystick and button
    stay in use at the bottom, so Stop goes top right, and the pause button and chapter
    counter step aside for it.

71. **Paths, water and woods are painted, not tiled.** A tileset can name `terrains`
    (`path`, `water`, `woods`). The tiles underneath stay simple (grass, forest floor),
    and the terrain is painted once per map into one picture from the tile grid, with
    rounded, slightly wobbly edges, rims and banks. It is cached per map and costs one
    sprite. Collision still comes from the tiles, so the picture never changes where
    she can walk. Painting is deterministic (seeded by the map id), so it looks the
    same on every visit.
72. **The woods are a canopy, not a row of tree props.** A wall of individual trees
    would be hundreds of sprites. Instead the canopy is painted as overlapping treetops,
    lit from the upper left, with trunks showing along its lower edge. Single trees
    stay props so they can be walked behind.
73. **Routes are map data, in half tiles.** A scripted walk follows a named route on
    the map (`routes`), whose points may be on tile middles or between two tiles. The
    route is straight legs with rounded turns, so its heading is always known and
    both of them can be placed beside it. The validator walks every route with both
    sets of feet, so a route that runs into a fence is caught before play.
74. **Following uses her trail, not pathfinding.** He walks to the point a set distance
    back along the way she went, so he follows round corners and over the bridge
    without a navigation grid. He can't be pushed while following, and he catches up
    by himself if stuck or left far behind. Simple and robust for a calm park.
75. **The walk is a content step with its own pages.** `walk` names a route and its
    dialogue; the dialogue box gained an `autoAdvance` mode (pages turn once read,
    sooner on interact, never past the last page). The step resolves only after both
    the walk and the dialogue finish, so the interaction runner continues as with any
    other step.
76. **Companion behaviour is a presenter**, like dialogue, photos and mini-games: the
    content says `follow`, `stay` or `walk`, and the scene's `Companion` object does it.
    Whether he follows is not saved: on a return visit he waits at his spot again,
    which keeps saves simple and the chapter's start predictable.
77. **Wildlife is decoration with simple rules.** Birds and ducks have no physics
    bodies and never block anyone. Their choices (where to perch, which way to flee,
    where a duck may paddle) are pure functions over the map, tested without Phaser.
    They are placed from the tiles, so a new map gets them from two numbers.
78. **Afternoon light is two screen-sized layers**, a multiplied tint and an additive
    glow, drawn once into canvas textures. It costs two sprites, needs no shaders and
    works on every renderer.

79. **Sign lettering is a pixel font in code** (`art/pixelFont.ts`, 3 × 5 capitals).
    Words on signs are data, so they can change without redrawing art, and stay crisp
    at every scale (unlike a web font drawn into a texture). The parser measures text
    with the same font, so "too long" is caught by `npm run validate`.
80. **A lettered prop gets one texture per wording**, keyed by kind and text and
    created on first use. Default wordings are made at boot, like every other prop
    texture.
81. **Props can be deep.** `depth` adds footprint rows above the base row. Collision,
    validation and the overlap tests all use the same `propTiles` list, so a house is
    solid over its whole footprint while depth sorting stays at its base, as for any
    other prop.
82. **`flip` mirrors the sprite only**: the footprint and collision are symmetric, so
    one car painting serves both directions. Lettered props refuse it (mirrored text).
83. **Regions are rectangles in the map**, and their names are UI, not dialogue. A small
    pure watcher shows a name only after she has been in a new region for 350 ms, and
    not again until she enters another, so walking along a border doesn't flicker.
84. **Roads are tiles, curbs are painted.** The road tiles stay simple (asphalt, lines,
    crosswalks); curbs and gutters are painted into the terrain picture wherever a road
    meets something else, except driveways. One picture per map, as for paths and water.
85. **Lights are presets.** `afternoon` and `golden-hour` share one implementation (a
    tint, a glow from one side, and optionally darkened corners), so a new mood is a few
    numbers rather than new code.
86. **Fireflies follow the camera, not the map.** A dozen or two images wander the
    screen and come back in view when she walks on, so a large map costs the same as a
    small one, with no physics.
87. **Title card art is per chapter, drawn in code** (`TITLE_CARD_ART`) and turned into
    an image once. A chapter without art shows the card as before.
88. **She can slip past him while he follows.** Collisions between them stay on (she
    stops at him, which makes talking easy) until she pushes into him for 400 ms; then
    they are off until their feet are apart. The rule is a small pure class
    (`SlipPast`), tested without Phaser.

89. **Animals are decoration with rules, like birds.** They have no physics bodies; the
    exhibit's solid ground keeps her out, and their own choices (where they may stand,
    where to walk, how long to pause, how a hop arcs) are pure functions over the map
    (`maps/animals.ts`), tested without Phaser.
90. **Each animal kind is one sheet of three frames** (standing, mid-step, doing its
    thing), drawn from shapes in code and mirrored to face left. Few frames, but the
    poses differ enough to read as alive.
91. **Lights can belong to regions.** The scene makes every light a map uses up front and
    fades between them as she moves, using a second region watcher, so the light changes
    even during a scripted walk. The light she arrives in has no fade.
92. **Lantern glows are tinted copies of one soft texture**, drawn additively and as
    bright as it is dark, with a slow, gentle breathing. Glow spots are declared with the
    prop or decal kind, so a lantern placed on a map glows with no further setup. No
    shaders, every renderer.
93. **Spotting is content, not a list.** The card is every animal named by a `spot` step
    of an interaction on the map, so adding or removing an animal is one edit. Spotted
    animals are stored by animal (`zoo/giraffe`), apart from interaction counts, so
    reorganizing interactions keeps them. Spotting is never required.
94. **Exhibit ground is solid but furnishable** (tileset `grounds`). The check that keeps
    props off walls now tells walls from grounds, so exhibits can hold trees, rocks and
    fences while visitors stay on the paths.
95. **Exhibits face a path to their south**, because signs and boards are read from
    below (a prop's interaction box is at its base). The savanna was turned to face a
    path of its own after testing showed its signs couldn't be read from the north.
96. **A newer spotting card replaces one still waiting** in the notice queue, so the card
    never shows an out-of-date count.
97. **Notices and area names take turns at the top of the screen.** The notice queue
    reports when it starts and finishes showing (`onBusy`), and the area name holds back
    meanwhile, so neither component needs to know the other's layout.

98. **A map can be turned so its buildings face the camera.** Buildings are drawn from
    the front, so the campus puts real west at the top (the library's front faces the
    Oval). The map says so in its generator notes, and the area names keep her
    oriented.
99. **Walkways are lines, not tiles.** A walkway is a list of points (in half tiles) and
    a width. The terrain picture paints them as smooth brick strips at any angle, after
    the curbs and before paths and water, so diagonals across a lawn look like
    diagonals. They are only paint: she walks anywhere, as on grass. Over brick plaza
    tiles they paint nothing, so a walkway joins a plaza without a seam (the bricks'
    joints line up every tile).
100. **Students walk the walkways as a graph.** Points shared by two walkways are
     junctions; a walkway's loose end is a door, where students fade in and out of a
     building (or the trees). Their rules (where next, keeping right, stepping aside,
     waiting) are pure functions in `maps/students.ts`. They have no physics bodies, so
     they can never block her or him; positions ease toward their lane, so turning a
     corner never jumps.
101. **Students are ordinary characters with a backpack.** Ten looks live in
     `config/students.ts`, made from the same parts as her and him. A `bag` color adds a
     pack (seen from behind), straps (from the front) or its edge (from the side) to the
     torso grid, so any character can wear one.
102. **Squirrels are decoration with rules, like birds.** They forage only on grass and
     lawn tiles away from walkways (`squirrelSpots`), bound a little way, and dash away
     from whoever comes close, to the spot that leads most directly away.
103. **The journey is a DOM overlay, like the title card**, drawn on the chapter map's
     own picture (painted once and shared with the map screen). It plays inside
     `travelTo`, between leaving and the next title card, when she walks out through an
     exit; continuing a saved game goes straight to the title card. The trail is a row
     of small elements rather than a canvas, so the page keeps a single canvas.
104. **Which journey plays is content.** The chapter being left on to the next decides
     (`journeyOn`); walking back plays the same chapter's journey in reverse. Any pair
     of neighboring chapters can have one by adding the field, as long as both are
     stops on the chapter map.
105. **Places on campus follow the real compass.** Testing the first layout against
     public sources showed Orton and Hagerty Halls on the wrong side and the stadium in
     the wrong corner; the map was rearranged so that north is right and south is left
     throughout.
106. **Chapter 7's two areas share one map.** The campus and the coast are joined by a
     trail through a eucalyptus grove, rather than being two scenes with a door
     between them. Walking between them is continuous, students and sea lions keep
     going, and the place names and lights change by region (decision 91), so each
     area still feels like its own place.
107. **The sea is terrain, and its surf is a few pictures.** The `ocean` terrain is
     painted once into the terrain picture, from two coverage fields: a near one for
     the shore (wet sand, foam, surf) and a far one for depth and the swell lines. The
     moving waves are three pictures of the strip of wet sand, each covering its own
     stretches of shore, faded in and out in turn (`Surf`). There is no per-frame
     drawing, so it costs almost nothing.
108. **Rocks and woods are painted the same way.** Both are drawn as rounded crowns
     with natural edges; the colors come from the tileset (eucalyptus for California,
     sandstone for the rocks). Rock tiles are solid but count as ground, like the zoo's
     exhibit ground, so she stays off them while props may stand on them.
109. **Walkways say what they're paved with.** `paving` picks the paint (brick or
     concrete) and the plaza tile that a walkway joins without a curb. Brick stays the
     default, so older maps didn't change.
110. **Sea lions are animals like the zoo's.** They use the same wandering system in a
     rectangle of rocks, with a slow waddle and a bark as their action. This gives
     the coast life without a new system.
111. **The fireworks are a step, played by a chapter's `finale`.** `finale` is an
     optional list of steps in content.json, run with the same action runner as any
     interaction once the chapter's memories are all found, before the
     chapter-complete notice. The `fireworks` step is one kind of step, so a later
     chapter (the anniversary garden, say) can end with fireworks, words or anything
     else without new code. Its words are dialogue pages, edited in content.
112. **The show is computed, not simulated.** `utils/fireworks.ts` is pure: a fixed
     schedule of launches (seeded), and each spark's position as a closed-form
     function of time (straight-line drag plus gravity). `Fireworks.ts` only draws the
     current moment into one Graphics each frame. Nothing accumulates, the same show
     plays every time, and the math is unit-tested.
113. **The night sky is a picture with a depth line.** During the show, a canvas of
     deep blue with stars, fading out at its bottom, is placed with its depth equal to
     its bottom edge. Everything standing further down the map than that (the castle
     and the plaza) draws in front of it, and the busy park behind the castle
     disappears. Lantern glows behind the sky are hidden while it shows. This avoids
     a separate camera or masks.
114. **The fireworks spot is a point in the sky.** It is the only spot exempt from the
     reachability check, so it can sit above the castle's spires (over the carousel).
     Where she and he watch from (`fireworks-her`, `fireworks-him`) are checked like
     any spot. Without these spots the show goes off just above her, with a
     validation warning.
115. **A map can have a light for after its chapter.** `completedLight` turns the park
     to night once the chapter is done, and on every later visit. A region's own
     light still wins inside that region, so the zoo's night area is unchanged.
116. **Rides are props with riders drawn on top.** The ride's base and its top (the
     canopy, the centre post) are pictures; riders are separate images moved each
     frame on an ellipse by `riderAt` (pure, tested). Riders on the far half draw
     behind the top, riders on the near half in front, so they pass behind the pole.
     Rides stay solid props, so the usual collisions and interactions apply.
117. **Visitors reuse the students.** `visitors` adds up to 16 park visitors to the same
     walkway walkers that carry students (decision 98), with an optional balloon that
     follows each one. Walkways here are hidden under the brick, so visitors keep to
     routes without painted paths showing.
118. **Place names wait during the show.** A name that would appear while the
     fireworks play (or while a notice is showing) waits until it ends, so nothing
     covers the sky.
119. **Both parks are one map.** Disneyland and California Adventure share one map and
     one chapter, side by side and joined by the Esplanade, so visitors walk between
     them, the fireworks still play over the castle, and the chapter keeps one ending
     (decision 111). In reality the parks face each other across the Esplanade; side
     by side fits the 16:9 screen and the way in and out at the bottom.
120. **A Ferris wheel is a ride standing up.** `upright` on a ride puts its riders on a
     circle facing her instead of a flat ellipse. They hang from the rim (drawn from
     their tops), all behind the wheel's legs and hub, with no shadow or bob. The same
     `riderAt` and `Rides` system draws them.
121. **Indicators stop at the front of tall buildings.** An indicator rises at most 88
     pixels above its prop's base. A building taller than that (Geisel Library is 152
     pixels) gets its indicator on its front, which is on screen whenever she is close
     enough to use it. Its roof isn't on screen then.
122. **The sea is up, with the sky above it.** A beach map's top rows are sky (the
     `horizon`), painted as a picture behind everything over the sea. The sun, its glow
     and its glints are separate images, so it can sink behind the horizon (cropped at
     it) while the sky fades to dusk. With the sea up, the couple are seen from behind
     watching the sun go down. Those rows must be sea, so no one walks into the sky; the
     parser warns otherwise.
123. **New lights for the sunset.** Chapter 7's coast already uses `sunset`, so the beach
     has its own `sundown` (the glow ahead, low in the sky) and `dusk` (lavender, lamps
     lit). How much a light lights the lamps is now a number per light (`lamps`), so
     dusk lights them most of the way and night fully.
124. **The sun sets once a visit.** The sit step sets it and changes the light to the
     map's `afterSunset`; the scene then keeps that light (`lightFor`) for the rest of
     the visit. Arriving again starts at sundown, so the moment can be seen again.
125. **Sitting is a step with spots, like the fireworks.** `sit` fades them to the
     `sit-her` and `sit-him` spots, sits them down and frames the view. With a horizon,
     the sun sets during it; without one, they sit quietly a while. Without a scene to
     play it in (tests), it shows the words. The framing math (`sunsetViewTop`) is pure
     and shared with the parser, which warns when a spot is too far below the horizon to
     show the sun above the words.
126. **A pier is sea underneath.** `pier` tiles count as ocean when the sea is painted,
     so the water runs under the deck; then the deck is painted on top, with rails only
     where it meets open water. The tiles themselves are walkable. It follows the
     drawbridge over the moat in chapter 8.
127. **Gulls are birds that stand on sand.** They join the birds that land and take off
     (decision 64), each bird with its own perches: songbirds on grass, gulls on sand.
128. **No visitors on the beach.** The park visitors carry balloons and walk paved
     walkways. A quiet beach suits the chapter; the gulls and the waves bring the life.

129. **The market is one map, its restaurants cut-away rooms.** As with chapter 1's
     clubhouse, each restaurant is a room on the same map (back wall, floor, front wall
     with a doorway), so walking in is one step through a door, with no loading. Each
     room is a region with its own name and the `lamplight` light (decision 115). The
     street is brick like the walkways, so the visitors' walkways stay hidden
     (decision 117).
130. **Steam is per prop kind.** `STEAM_SPECS` lists where wisps rise from each kind (from
     the middle of its base, like a glow). A small system (`Steam`) sends them up, only
     near the view, from a fixed random seed. Each vent keeps as many wisps as fit in one
     wisp's life, so none restarts while still visible. Reduced motion hides them all.
131. **The sushi belt is a ride.** Its plates are riders (decision 116) on a flat ellipse,
     with the belt's inner counter drawn on top, so plates pass behind the far side.
132. **A gallery is a step that opens a grid.** Choosing a photo opens the usual viewer,
     which returns to the grid. Without the panel (in tests), the photos show one after
     another. Twelve fit on one screen, so a gallery holds up to 12; the parser warns
     about more.
133. **The meal's menu is content.** The meal game reads its courses from the step (1–5
     courses of 2–4 dishes), so names, dishes and his answers change without code. Dishes
     come from 18 drawn ones; the name shown defaults to the dish's usual name. There is no
     score, it is never required, and nothing is saved: it's a moment, not a test (as
     the spec asks for optional, easy mini-games).
134. **Lights along the way are props that light up.** A prop with `way` starts dark and
     has a lit picture (`prop-<kind>-lit`); its glows fade in only once lit. The
     `light-the-way` step tours them nearest first, and completing the chapter lights
     them all, on this and every later visit. The way on stays lit even if the finale is
     changed or removed.
135. **The last journey goes by lantern.** A third vehicle for the travel map: a paper
     lantern on a gentle arc, slower than the plane, swaying, with a heart marking the
     last stop instead of a dot.
136. **`balloons` can be turned off.** Visitors (decision 117) carry balloons unless the
     map says `"balloons": false`. The night market's crowd doesn't carry any.
137. **Place names also wait under panels.** Decision 118 extends to the photo wall and the
     meal: a name doesn't show over them, and one showing fades.

138. **The ending finishes the last chapter.** Chapter 11 has nothing required. It is
     not completed on arrival (as an empty chapter would be) nor by its objects: seeing
     the ending, once the title has shown, saves `endings.main` and completes the
     chapter. Escaping out before the title leaves both unsaved, so it plays again.
139. **The ending is two stages and four DOM components.** `GardenReveal` (lighting up
     as she arrives) and `Reunion` (the ending) script the scene like the fireworks and
     sitting together, holding the input lock and him (`hold`/`resume`). The montage,
     title, card and choice are DOM in the UI layer (`ui/ending/`), so text stays sharp
     and the letter can scroll and use a handwriting font. Each component only takes
     input while it is open.
140. **It begins by walking up to him.** The ending starts when she comes within
     44 px of him in a chapter with an `"ending"`, the first time; nothing to press. After
     that it is his interaction's `ending` step that offers it again, with the card on
     its own, so the most important scene can always be rewatched.
141. **Keepsakes reuse the gallery.** The `memories` step builds a gallery from the
     memories found in a chapter (their first photos, or the "photo coming soon" picture),
     so photos added to earlier chapters appear in the garden with no extra content.
142. **The montage is built from the save.** Its cards are the memories found, in story
     order, each with its first photo; over 24 they are sampled evenly, so the length
     stays about 28 seconds however much content there is.
143. **The letter is loaded on the way.** `letter.json` is read with the chapter's
     content when travelling to a chapter with an `"ending"`, so the card opens
     instantly. A missing or broken letter, or any field of it, falls back to the
     placeholder text, and the problem is reported like any other content problem.
144. **Garden lights are lights along the way.** The gazebo, arches, flowers, candles and
     keepsakes are `way` props (decision 134). `reveal` lights them on arrival instead
     of a step; the keepsakes are `way` only for their glow, with no lit picture.
145. **The sky is a picture with live stars on top.** The starry sky is painted once (the
     map's width × `starrySky` rows), under the night's light; twinkles and shooting stars
     are drawn over the light so they shine. Motes are a small pool of sprites reused as
     they fade.
146. **The poses are in every sheet.** The hug and hand-holding frames (columns 18–23)
     are painted for every character, visitors too: one sheet takes about 11 ms, so
     drawing them only for the two of them wasn't worth the special case.

147. **The handwritten letter is in the main ending.** It arrives right after the card,
     so she is sure to see it; the secret ending can have one too (or instead), by the
     same `"handwritten"` block in `secrets.json`.
148. **Letters are images, not PDFs.** Phone browsers can't show a PDF inside a page, and
     drawing one would need pdf.js (about 1 MB more). One JPG or PNG per page works
     everywhere, loads fast and can be zoomed. The validator turns a PDF away with the
     way to convert it.
149. **The crumpled ball is the real letter.** A grid of points has a flat, a creased and
     a crumpled place for each; the unfolding blends between them and is drawn with a
     small WebGL renderer textured with the first scanned page, shaded by the facets'
     angle. It turns to face the front as it opens, so the writing is never backwards.
     The readable pages are DOM images (sharp, scrollable, zoomable); the ball fades into
     them. Without WebGL or with reduced motion the ball is skipped.
150. **Stars are map content, messages are secrets content.** Each chapter's map places
     its star by id; `secrets.json` holds the words. Moving a star is a map edit, and
     the validator checks every id is placed once, reachable, and has a message.
151. **Finding a star is stepping on it.** No button and no bubble, so nothing in the
     interface gives a star away; it only brightens as she comes close.
152. **The secret opens when both conditions hold, in either order.** All five stars and
     the main ending: the reveal plays right after the ending, or on her next arrival in
     the garden (or at once, should a star ever be placed in the garden itself). The
     last star's line says the stars are waiting for the end of the story, or, with the
     ending seen, that something has begun to glow in the garden.
153. **The secret place is a location but not a chapter.** It's in `LOCATIONS` (so it has
     a map, content, a title card and travel) with `secret: true`: it counts as visited,
     but not toward chapters, completion or the journal, and the save's location stays
     the garden, so Continue never starts her up in the sky. Exits gain a `secret`
     target, closed (silently, with no arrow) until the path opens.
154. **The stair is a column of walkable sky.** `star-stair` tiles look like sky but
     can be walked on; the gate blocks them (an obstacle) until the path opens, and the
     stair's lit steps are drawn over them. The rule that the sky must be solid exempts
     only the stair's two columns.
155. **The book is the card.** The secret book reuses the anniversary card with a
     `book` look (cover, colors, a star instead of a heart), so it scrolls, shows photos
     and works on touch the same way.
156. **Save version 4.** One new field, `secretPath`; version 3 saves upgrade with the
     path closed, and stars found before are kept.
157. **Pets are a small system of their own.** A pet sits until befriended (its
     interaction used once, which the save already records), then follows a step behind
     her, teleporting if left far behind. Nothing new is saved.

158. **All built-in audio is synthesized at runtime with Web Audio.** No audio files ship,
     so there is nothing to license or download and the build stays small; the cost is a
     synthesizer's sound (music box, bells, simple instruments) rather than recordings.
     Real recordings can replace any piece through audio.json.
159. **Music is written as chord charts and melody grids** (`songs.ts`), arranged at
     runtime into notes (`arrange.ts`: voice-led chords, bass and drum patterns, swing,
     a little variation in loudness). Songs are data, so tests can check every one
     arranges and that melodies sit on their chords.
160. **One AudioDirector owns all sound** (`AudioDirector.ts`): created with the game,
     it waits for the first pointerdown, keydown or touchend to make the AudioContext,
     schedules music 0.3 s ahead on a 50 ms timer, crossfades tracks, and suspends while
     the tab is hidden. Phaser's own sound system is turned off (`audio: { noAudio: true }`).
161. **Buses:** master (mute) → limiter; music = (musicVolume/10)² × level × duck; sounds
     and ambience = (soundVolume/10)². The squared curve makes each step sound even.
162. **Levels were set by measurement**, not by ear: each sound has a trim in decibels
     (`SOUND_TRIM_DB`), and the music and ambience levels were chosen from offline
     renders (music about −20 dB RMS, ambience about −35 dB under it, sounds peaking
     −20 to −6 dB, nothing clipping).
163. **A tiny sound board module** (`soundBoard.ts`: `playSound`, `playMusic`,
     `duckMusic`) lets the interface and the cinematics play sounds without being handed
     the audio; it is silent until the director is set (so tests need nothing).
164. **audio.json is read at startup alongside the core content**, never required: a
     missing file is a warning and everything is built in. Recordings load on first use
     (sound effects are preloaded once sound starts) and fall back to the built-in
     sound if they fail.
165. **Footsteps come from the walk animation** (`Character.onStep`, on the stride
     frames), and the ground from the tile under her feet (`surfaces.ts` maps every
     walkable tile name to a surface; a test keeps it complete).
166. **Night ambience follows the light**: when the lamps are mostly lit
     (`Outdoors.nightness` ≥ 0.5), a place with a night variant switches to it.
167. **Emotes come from the dialogue's expressions**, shown only when the speaker is in
     the world and their expression changes, so repeated lines don't keep popping.
168. **The heart wipe is an SVG mask over the canvas**, drawn in the game's pixels and
     closing in whole pixels; once covered, the camera fades instantly underneath and the
     wipe is removed, so the journey and the title card work exactly as before.
169. **The whole adventure is tested by the game's own rules on the real content**
     (`tests/adventure.test.ts`) rather than by a scripted browser playthrough: the
     progression rules, map links and placement are pure code, so the full path from a
     fresh save to both endings runs in milliseconds on every check. Browser scripts
     cover what only the browser can (input, rendering, audio, the build).
170. **Pixel art goes onto canvases in one copy** (`PixelBuffer.draw`): the pixels are
     put into a scratch canvas and drawn over the target with `drawImage`, which keeps
     the old blending (transparent pixels leave what is under them). Art with CSS color
     functions falls back to pixel-by-pixel drawing; a test fails if any texture does.
171. **Pictures for the interface are encoded once a session, when first needed**
     (`cachedDataUrl`): encoding a PNG is slow, and the letter, portraits and dishes were
     being encoded again in every place.
172. **Large per-place textures are claimed and let go** (`PlaceTextures`, a service):
     each place claims the terrain, waves, skies and light it uses while it is built;
     at the end of building, textures no longer used by it or the place before are
     removed. Two places are kept so walking back through an exit needs no repainting.
     Shared art (props, characters) is small and stays.
173. **Long frames are capped at 1/15 s** (`fps.min`) instead of switching to fixed
     physics steps: the variable step keeps walking smooth on 90–144 Hz screens, and the
     cap keeps every step shorter than the thinnest post plus the feet (a test checks it
     against the props and the fastest mover).
174. **Corner nudging is a pure function** (`utils/cornerNudge.ts`) asked of the
     physics' static bodies (`overlapRect`) each frame while walking: it only ever moves
     her into space that is free, never chooses when both sides are equal, and isn't used
     on ice, on exits or in scripted walks.
175. **Saved spots are checked against collision boxes**, not tiles (`isUsablePosition`
     with `propBody`, which the world builder now also uses, so the two can't disagree).
176. **Photos shown small are copied at the size they are shown** (`thumbnails.ts`):
     the frame's size in game pixels × the interface scale × the screen's pixel ratio,
     made two at a time and kept for the session as small JPEG (or PNG) blobs. A photo
     that can't be loaded or copied falls back to its own address, so the "coming soon"
     picture still appears for a missing file.
177. **Portrait screens are not given their own layout.** The interface is built in game
     pixels over a 16:9 game; reflowing every screen for a tall, narrow one would be a
     second interface to keep working. Instead the game asks to be turned sideways, and
     in portrait every control still works with finger-sized tap areas.
178. **A place's cleanup runs step by step, each guarded**: the next place starts only
     after this one has shut down, so a single failing step used to block travel. Now it
     is logged (and the browser checks fail on logged errors) but never blocks.
179. **Phaser's full ESM build is kept.** Its arcade-only build would save about 30 KB
     compressed but ships only as a UMD script, a riskier import for little gain.
180. **Deployment uses GitHub's own Pages actions** (configure, upload artifact, deploy)
     rather than a `gh-pages` branch: nothing generated is committed, and each run is
     either published whole or not at all. The actions are pinned to their current major
     versions.
181. **The workflow gates on the content check and the build, not on `npm run check`.**
     Formatting, lint and unit tests guard code changes and run locally; the person
     publishing is mostly editing content, and the validator is the check written for
     that (it names the file and field). Content errors block publishing; warnings and
     placeholders don't.
182. **Tests must pass on personal content.** Tests that read the real files check
     structure (everything present, placed and reachable), never the template's words or
     that placeholders remain. This was verified by filling every placeholder and photo
     in a copy and running the whole suite.
183. **Personal content is not format-checked** (`public/content/` in `.prettierignore`):
     the validator checks it whatever its layout.
184. **The private copy is a Vite mode** (`vite.plugins.ts`): in development a small
     middleware serves `private/` ahead of `public/`; in a build the folder is copied
     over the output, in its own `dist-private/`. Being ignored by git is what keeps it
     private, so it can never be pushed by accident. The game needs no change: paths
     are the same.
185. **The sandbox stays out of the build** (removed after copying `public/`), since
     only `?location=sandbox` in development uses it.
186. **`noindex` is on by default.** A gift isn't meant to be found by searching; the
     docs are clear that it isn't protection.
187. **The area map is built when the menu opens, not kept.** `areaMapView.ts` reads the
     scene once (positions, found memories, exit gates); the full-size picture is
     painted only when the map is shown and let go when it closes (a theme park's is
     1920 × 1344), so the pause menu costs nothing until it's used.
188. **The picture is the world redrawn, not a screenshot**: the tileset by tile index,
     the terrain canvas, ground decals and props by depth, at scale 1, then halved step
     by step to the map's size (keeps thin paths and water visible). No people, light,
     weather, stars or secret path, so nothing secret can leak into it.
189. **Hints are pure** (`progress/hints.ts`): given her position, the unfound memories'
     spots and a region lookup, they choose the target and the words. Required memories
     come first because they're what moves the story on. The circle is offset by a hash
     of the memory's id, so it says "around here" and is the same every time.
190. **Interaction spots come from the map** (`maps/areaMap.ts`: props by their solid
     base, areas by their middle, people and pets where they start), the same places
     targeting uses; a test checks every memory in every place has one.
191. **Names are measured, not guessed**: the interface font's width (canvas
     `measureText`) and a 12 px line height, so the overlap check matches what's drawn;
     names not wholly in sight in the closer view are hidden and come back as it pans.
192. **Z and H are menu keys** (`zoom`, `hint`); other screens ignore them.
193. **The trail is a distance field from the exit** (`maps/route.ts`, pure): worked out
     once when the way opens (8 directions, no cutting corners past walls), so from any
     tile the way is simply downhill. Small extra costs for steps beside walls and just
     behind solid props keep it in the middle of paths and in sight.
194. **Marks are fixed in the world**: the way is straightened into runs with 5 pixels'
     room either side, and marks sit at whole multiples of 24 pixels from its end, so
     walking along never makes them slide; only new ones appear ahead.
195. **One way is kept while she's on or beside it** (within a tile): in the open many
     ways are equally short, and switching between them would make the marks jump. Only
     straying further works it out again.
196. **On the ground, with a night copy**: marks draw just above shadows, so props and
     people stand over them; above the multiply night tint a gold additive copy is
     scaled by how dark it is, so they show at night without glowing by day.
197. **Shown while she can walk** (the same check as the hidden stars), and triggered by
     the way forward opening. Memories marked as extras (none in the current content)
     wouldn't hold it up, matching when the story moves on.
198. **"Show the way" is on by default**: it was asked for as a help; anyone who'd rather
     explore turns it off. Stored as `wayTrail` in the saved settings, so older saves
     need no migration.
199. **The settings list scrolls where it doesn't fit** rather than getting a second
     layout for upright phones (keeping decision 177): finger-sized rows stay
     finger-sized, and every row is reachable.
200. **Real names only as map lettering**: restaurant names live in `food.json` (`text`
     and region names) and `content.json` (memory titles), never in code; prop kinds
     describe the food (`wok-house`), so a place can be renamed or swapped without
     touching TypeScript, and nothing ships a logo or brand look.
201. **One memory per place, all required**, as the list was "include these
     restaurants". Korean BBQ and "Korean other food" are two places (a room and a
     stall below it). Making any optional is one `"required": false`.
202. **Street places get small solid regions** over their fronts' bottom rows, listed
     before the street's region: the area map and hints name them ("around Mango
     Mango"), but she never stands in one, so no name pops up every few steps along the
     street.
203. **The meal game moved to the kitchen stove** (`kitchen-stove`, was `meal-counter`
     on a stall): making a meal together belongs in the kitchen where you cooked.
204. **Old example kinds stay** (`sushi-belt`, `boba-stall`, `meal-counter`, …), unused
     by this map but documented, so a place can be swapped back in from the map alone.
205. **Area names step aside only from markers** (hearts, her, him), never from other
     names: names that collide with each other are still left out, as before, so the
     other chapters' maps only change where a name sat on a heart.

## Known issues and limitations

- **All art is drawn in code for this project** (original, no third-party assets): a
  consistent pixel-art style, but not professional final art. The characters' default
  colors and hairstyles are generic. Adjust them in `public/content/characters.json` to
  resemble you both (preview with the dev character viewer).
- The sandbox map is still test terrain with hard grass/path edges, stored as
  `public/maps/sandbox.json`.
- **Every transition takes about 3 seconds** (fade out, title card at least 1.5 s, fade
  in). This is deliberate, but `TITLE_CARD_MS` in `scenes/location/travel.ts` tunes it.
- **Map stop positions are approximate**, placed by hand to tell the story (Ohio in the
  east, the California coast in the west) rather than to scale. The order of the Ohio
  stops is a guess; move them in `src/game/ui/map/mapLayout.ts` if you like.
- **Reduced motion keeps two tiny cues**: the 1-pixel bob of interaction indicators and
  the 1-pixel shake of a prop when interacted with. They are small and show what can be
  used. Fades (screens, the title card) also remain, as they don't move anything.
- **The chapter map's "travel" skips the journey in between**: it goes straight to the
  chosen place (arriving at its start), which is the point of a chapter-select screen.
- **Fullscreen** is offered only where the browser supports it (not on iPhone Safari).
  Leaving fullscreen with the browser's own Escape also updates the setting's label.
- **The title screen's characters stand still**: they breathe and blink, but don't move
  about.
- In development builds the dev overlay covers part of the title (press `` ` `` to hide
  it). Release builds have no overlay.
- The position is saved on arrival, after each interaction and when the tab is hidden or
  closed. If the browser is killed abruptly, she may continue a few steps from where she
  was; progress itself is saved immediately.
- An intro plays only on the first visit to a place; there is no way to replay it yet.
- The placeholder chapter content suggests one memory per place, based on the spec's
  "potential interactions". The real number of memories per chapter is up to the owner;
  each chapter's map will be built around its content.json.
- Content JSON changes need a page reload in development (no hot reload for content).
- The `.gitkeep` files that keep empty `photos/` folders in Git are copied into the
  build. They are empty and harmless.
- **He stands still** (in the sandbox and by the club's bench); he only moves for the
  tennis rally. Following her around is not planned so far.
- **The tennis rally is deliberately simple**: one button, no aiming, no scoring beyond
  "returned". Returned balls fly back to him and he doesn't hit them again; it is a
  feeding drill, not a match.
- **The rally's ring is the timing cue.** The ball's shadow helps judge its height.
  Since Iteration 21 a faint ring marks where the closing dots will meet, and the dots
  grow and turn white for the whole time a swing returns the ball (not only at the last
  instant), so the moment shows by size as well as color. The rally still can't be
  lost, and Escape stops it.
- **The club map is wider than the screen** (31 × 36 tiles); the camera follows her. Its
  walls are drawn as a top-down cutaway, so the courts' back wall and the lobby walls
  show their face while the side walls show only their top.
- **The courts are a little short.** A court is 8 × 16 tiles (2:1, a real one is about
  2.2:1) so that both ends fit the screen during the rally. The lines inside (alleys,
  service boxes) follow real proportions.
- The muscular build is drawn for the `male` body only. On the `female` body the
  validator warns and the character is drawn as usual.
- **Corner nudging** (Iteration 21) slips her up to 6 pixels sideways past the corner
  of something she walks straight into. It works on walls and props, not on other
  characters (walking into him still stops her), and not on the ice, where she glides.
  Walking dead center into a post stops her, as both ways round are equally far.
- **Below 15 frames a second the game slows down** rather than taking bigger steps (a
  longer frame counts as 1/15 s), so nobody can step through the thinnest post on a
  struggling phone. Above that it keeps real time.
- **Portraits are placeholder art**, like the sprites: consistent and expressive, but
  not final artwork. They follow the character config, or can be replaced with
  hand-made images per expression.
- **Sample photos**: `public/content/sandbox/photos/` holds three original, clearly
  labeled sample images used by the sandbox memory board. They are not personal content.
  The board no longer includes a deliberately missing file, because shipped content must
  validate cleanly; the missing-photo card is still verified by temporarily editing the
  JSON (see the verification log).
- **"Secret" content is not private.** `secrets.json`, the letter and every photo are
  downloadable by anyone with the site's address. CONTENT_GUIDE.md and
  docs/deployment.md say so, and the private copy (Iteration 22) keeps chosen files out
  of the published site.
- Very long photo captions are cut short in the frame (with a development warning) and
  shown in full in the enlarged view. Keep captions to a sentence or two; longer text
  belongs in dialogue.
- The enlarged view never stretches a photo beyond its own resolution, so a small photo
  stays small rather than becoming blurry.
- Jersey 10 covers Latin and Latin Extended letters. Other scripts and emoji fall back to
  system fonts, so they look smoother than the pixel text.
- At non-integer scales (`fit` mode, e.g. 1280×720), text and frames are scaled
  smoothly and are slightly less crisp, like the game itself.
- The photo viewer's buttons are for mouse and touch. Keyboard players use the keys shown
  in the hint line. Dialogue text is announced to screen readers through a live region.
  Iteration 21's pass: the game view is labeled with the game's title and how to play;
  dialogue and the "Memory collected" style notices are read out through live regions;
  dialogs (photos, card, letter, telescope, meal, rally) are labeled. The game is played
  with its own keys rather than Tab: the interface buttons are for touch and mouse, and
  every screen lists its keys in a hint line.
- In development builds the dev overlay can cover the top-left of the photo viewer (press
  `` ` `` to hide it).
- Small objects (the sign, the rock) are hidden behind the player when approached from
  directly below, because characters are taller than these props. Their indicator moves
  above the player's head so it stays visible. Chapter maps will place props with this in
  mind.
- **On portrait phones the game stays small**, with a non-blocking "turn sideways" hint:
  the game and its menus scale with the screen's width, so text is small (about half its
  landscape size). Everything works: the joystick and button sit in the space below, the
  photo viewer's buttons and every small button take taps from at least 44 × 44 screen
  pixels, and tapping a photo shows it full screen. Reflowing the interface for a
  portrait screen was left out on purpose (Iteration 21, decision 177). In development
  builds the hint can
  overlap the dev overlay.
- In `auto` scaling mode a screen may show wide borders (e.g. 960×540 inside a
  1366×657 window) because whole-pixel scaling is preferred. Tune `minIntegerFill` or
  switch `mode` in `gameConfig.ts` if filling the screen matters more.
- A character's head can overlap the top map edge by a few pixels, because collision is
  measured at the feet. This is expected for top-down games and will be handled by map
  design.
- Stopping skating together early (Escape, Stop, or stepping off the ice) still goes on
  to his next line, as the tennis rally does. Write that line so it fits either way.
- Skating together is skipped if she isn't on the ice when it starts, or if he isn't on
  the map. The validator reports a map without ice, but not a missing companion.
- Background skaters avoid her and him but not each other. Their lanes are 16 px apart,
  so two of them can briefly overlap when one passes another.
- Reflections are a simple vertical flip of the characters. Props and the boards are
  not reflected, and a reflection is cut off at the edge of the ice.

- **Chapter 3:** he isn't saved as following. Leaving the park and coming back (or
  reloading) puts him back by the bench, and talking to him again offers the walk.
- During the walk together, both of them pass through props and each other (collision
  is off while it is scripted). Routes are checked so they stay clear of everything
  solid; a route edited by hand that clips a fence is reported by `npm run validate`.
- He follows her trail but does not plan a path. If she doubles back through a narrow
  gap he may bump into it briefly. After about 1 second stuck, or more than about 7
  tiles away, he simply appears a step behind her on her trail.
- Birds and ducks don't avoid each other, and ducks ignore the reeds. Flying birds can
  cross over trees.
- The terrain picture is painted at load (about 150 ms on a desktop for the park, once
  per visit and cached). Very large maps would take proportionally longer.
- **Chapter 4:** he isn't saved as following, as in chapter 3: on a later visit he
  waits by his car again.
- The roads are for walking on: there is no traffic, and the cars are parked props.
- Fireflies are drawn over the whole screen, so one can drift in front of a roof or the
  woods for a moment.
- The town names come from the map's `regions`, not from `content.json`, because they
  describe the layout. The banner can briefly cover a shop sign at the top of the
  screen (it fades after about 2½ seconds).
- Sign lettering is capitals only, in a 3 × 5 font: accented and non-Latin letters show
  as a gap (with a validation warning).
- She slips past him after pushing into him for 0.4 s; for that moment their sprites
  overlap.
- The skyline on the chapter 4 title card is an impression of a downtown at dusk, not an
  accurate drawing of Cleveland.
- **Thornton Park Ice Arena:** the arena's name, teams and Friday night skates come from
  public sources, but its inside does not, so the layout (lobby, rental counter,
  bleachers) is a generic community rink. It can be changed to match memories or photos.

- **Chapter 5:** the zoo's layout is an interpretation of Cleveland Metroparks Zoo, not
  a map: distances are much shorter, and many exhibits (the RainForest, the carousel,
  the train, among others) aren't there. Area names, the festival and the exhibit signs
  can be renamed in the map.
- The festival is drawn as a summer lantern festival with Lunar New Year imagery; the
  real zoo's event is in summer (see Iteration 12).
- The light follows the region she is in, over the whole screen: just inside the gate,
  the day zoo at the bottom of the screen is dark too, and just outside, the festival
  at the top is in daylight.
- Animals walk through each other and don't react to her or him. Lemurs stay on their
  island and flamingos in their shallows.
- Birds can land at the festival at night, and the ducks may paddle on the lantern
  pond.
- He isn't saved as following, as in chapters 3 and 4: on a later visit he waits in the
  Welcome Plaza again.
- The spotting card shows small pictures at half size; on very small screens (where the
  game draws at 1 px per pixel) they lose some detail.

- **Chapter 6:** the campus is an interpretation, not a map: turned so up is west, much
  smaller, with only some buildings, and their places approximate. The buildings are
  impressions drawn in code, not likenesses. Building names, signs and the west sign
  can be changed in the map and content.
- Students walk through each other when two pass very close at a corner, and they can
  briefly overlap him while he follows her. They don't react to the squirrels.
- Squirrels can forage behind a building, where only the fading building shows them.
- The journey's plane turns smoothly to follow its course, so its pixels are rotated
  (not snapped to the pixel grid) while it flies.
- The trip to California takes about 6 seconds from leaving to the title card (fade,
  flight, a moment on arrival, then the title card) unless skipped.
- In development mode, a first visit in a fresh browser takes about 10 seconds to show
  the title card, while the dev server sends some 200 separate modules. The production
  build is bundled and isn't affected.

- **Chapter 7:** the layout is an interpretation, not a map. The coast is really a
  couple of miles from campus, and only some buildings are here. The trolley stop,
  Center Hall and the lecture hall are in approximate places, and the lecture hall is
  generic. The buildings are impressions drawn in code, not likenesses. Names, signs,
  the cafes and the north sign can be changed in the map and content.
- The waves fade in and out over the wet sand; they don't roll in or break.
- The light changes by region over the whole screen (as at the zoo): from the edge of
  the grove, the campus on screen turns to sunset as soon as she steps onto the coast.
- Painting a map's terrain takes 40–350 ms on a laptop (Disneyland and UCSD the most),
  down from up to 600 ms before Iteration 21. It happens behind the title card, the
  first time she visits a place (and again if it was let go, two places later).
- Sea lions don't slip into the water, and they don't notice her.

- **Chapter 8:** the parks are an interpretation, not a map. They stand side by side
  (in reality they face each other across the Esplanade), much smaller, with only the
  best-known lands and rides, in approximate places. The castle, buildings, mountains
  and rides are impressions drawn in code, not likenesses, and none of Disney's logos,
  characters or music are used. The drop tower is a generic industrial tower. Shop
  names, signs and the Newport Beach sign can be changed in the map and content.
- The journal's chapter list shortens "Disneyland & California Adventure" with "…", as
  it does other long names. The journal's page heading, the title card and the pause
  menu show it whole.
- She can't ride the rides; they turn on their own, with painted riders.
- The fireworks play once, when the chapter is completed. Coming back later, the park
  is at night but there is no show. A way to watch it again could be added later.
- The dialogue box covers the lower part of the castle during the show (the spires and
  the bursts are above it). This holds in landscape and portrait.
- Visitors don't queue at rides or carts, and they can pass through each other at a
  corner, like students. Their balloons sway gently but don't react to wind.

- **Chapter 9:** the beach is an interpretation: a short stretch of it, with the sun
  and Catalina placed for the view. The pier, the dory stall, the square and the
  cottages are impressions drawn in code, not likenesses. Signs and names can be
  changed in the map and content.
- Waves wash up the beach but don't break; the sea under the pier doesn't move with
  the waves.
- The sun sets only while they sit. Without sitting, it stays low over the sea the whole
  visit.
- She can't swim, surf or play volleyball, and the gulls don't fly off the beach.
- Since Iteration 21 all art goes onto its canvas in one copy (see the Iteration 21
  section); only the development sandbox's tileset is still drawn pixel by pixel.

- **Chapter 10** (since Iteration 25): the places are yours, but each memory's words,
  date and photo are placeholders. The fronts and rooms are impressions of each kind of
  food, drawn in code, not likenesses of the real restaurants. The meal's dishes are
  still the original examples (ramen, sushi, curry, boba…); change them in
  `kitchen-stove`.
- The meal isn't remembered: each time starts with an empty tray, and the picks aren't
  saved or shown later.
- She can't sit at the tables or eat, and visitors keep to the street (they don't go into
  the restaurants).
- In portrait on a phone the game is letterboxed, so the meal and gallery panels are
  small (dishes 50 px wide; the Stop button about 35 × 17 px). The game already suggests
  turning the phone sideways, which makes them comfortable.

- **Chapter 11:** the garden is imagined, not a real place; its region names and lines
  can be changed in the map and content. The keepsakes are generic symbols of each
  chapter; changing one's picture means a different prop kind.
- The ending's hug and hand-holding are small pixel poses (16 × 32 sprites), simple by
  nature: a lean and arms around each other, not an animated embrace.
- The montage shows each memory's first photo only; the card shows up to 4 photos (all
  of them in the viewer). Memories with no photo show the "photo coming soon" picture.
- In portrait on a phone the game is letterboxed, so the card is small; its text is
  readable but the letter needs more scrolling. Turning the phone sideways is better.

- **Iteration 19:** the handwritten letter takes **images only**, not a PDF (decision
  148). Converting is a one-time step (CONTENT_GUIDE explains it); pdf.js could be added
  later if wanted.
- The crumpled ball uses only the first page; the others appear when it opens. Scans over
  2048 px are scaled down for the ball only; the pages to read stay full size.
- The secret is **hidden, not private**: the stars' messages, the book and the letter are
  plain files on the published site, readable by anyone who looks (see Privacy).
- The stars are drawn on the ground: a tall prop or roof moved over one would hide it
  (the validator checks it's reachable, not that it's visible).
- The kitten follows on the garden map only and doesn't come along to other places; it
  can pass through things while catching up.
- The constellation and the telescope's heart are fixed shapes; changing them means code
  (`SecretEnding.ts`, `TelescopeView.ts`).

- **Iteration 20: I can't hear the audio.** The music was checked as written (every
  melody's strong beats sit on its chords) and every sound's level was measured, but
  none of it was listened to. Listen with the sound board (`/dev/audio.html`) and say
  what to change: a piece's tempo, instrument or mood, a sound too loud or too soft.
- The built-in music and sounds are synthesized: a music box, bells, soft keys and
  simple instruments, not recorded ones, and the crowds, wind and sea are shaped noise,
  impressions rather than recordings. Any of them can be replaced with a recording
  through `audio.json` (CONTENT_GUIDE, "Music and sounds").
- Each piece loops after 30 seconds to 3 minutes; on a long visit the loop is noticeable.
- Nothing sounds until the first key press or tap (a browser rule), so the title theme
  begins with her first press, not when the page appears.
- **On iPhone, the ring/silent switch silences the game** (Safari treats web audio like
  other sounds); with the switch on silent, there is no sound even at full volume.
- Music is scheduled a third of a second ahead on the main thread; if the page stalls
  longer (painting a big map on arrival), a note or two can be skipped rather than
  played late.
- Footsteps go by the ground tile: a rug or plank drawn as a decal or prop over grass
  still sounds like grass.
- The heart wipe plays only when walking out through a way out; travelling from the
  chapter map or returning to the title keeps the plain fade.
- Emotes show only for characters standing in the place (not narration, and not in the
  ending's montage), and only when the expression changes.

- **Iteration 21: timings come from a software-rendered browser**, not a real phone. The
  improvements are real (the same browser before and after), but how long a place takes
  to appear on her phone can only be known by trying it there. Phones with a real
  graphics chip should be quicker than these numbers.
- A place's big pictures are let go two places later, so going back further paints them
  again: 40–350 ms more behind the title card.
- Photos in the journal, galleries, card and montage appear a moment after their frame
  (the "coming soon" picture shows until the copy is made). After the screen is rotated
  or resized, copies already made keep their size until shown again, so they can look a
  little soft until then.
- The first download is about 550 KB compressed (Phaser 318 KB, the game 218 KB, the
  styles 13 KB, as the build reports them), plus the content files; photos load only
  when shown.
- Corner nudging can't help her around him or the other characters, and the joystick's
  diagonals aren't nudged (they already slide).

- **Iteration 22: the workflow's first real run happens on GitHub.** Its steps were run
  locally on a clean copy and its actions are GitHub's own, at their current major
  versions, but GitHub Actions itself can't be run here. If the first run fails, the
  failed step's log says why (docs/deployment.md, "When a run fails").
- **Publishing makes the content public**, and with a free GitHub account the
  repository (with its history) must be public for Pages. Anything private belongs in
  `private/` from the start: once committed and pushed, removing it means rewriting
  history.
- The private copy has to be served by a small web server (`npm run preview:private`,
  or `python3 -m http.server` in the folder); double-clicking `index.html` doesn't work,
  because browsers block reading the content files from the disk.
- GitHub Pages caches files for about 10 minutes, so an update can take that long to
  show in a browser that already had the game open.
- The fonts ship every language subset (as the font package provides them), about
  0.6 MB of the 2.9 MB build; browsers download only the one or two subsets the text
  needs.

- **Iteration 23: the hint points to a pet's starting place**, not where it has
  wandered (only the garden's kitten has an interaction, and it isn't a memory).
- On a crowded map (Disneyland, the zoo) the whole-place view shows about half the area
  names; the closer view shows the rest as she looks around.
- Opening the map paints the place's full-size picture first, so on a big map
  (Disneyland) and a slow device it can take a moment to appear (not measured).
- The direction is the straight line: a memory across a lake or behind a building can
  need a way round.
- A very long personal hint scrolls in its three lines under the map (the validator
  warns past 90 characters).
- **Iteration 24: the trail shows on every visit to a finished place** (its way forward
  stays open); Settings → Show the way turns it off.
- The trail doesn't avoid him or the animals (they move), so a mark can be under him.
- Where two ways are equally short (round either side of something), the trail picks one.
- A tall prop's art can still cover a mark where the way must pass under it (the Ohio
  State arch's banner, the food street's gate); the trail avoids the strip just behind
  solid props only where there's another way.
- On a phone held upright the settings show four or five rows at a time and scroll.
- **Iteration 25: fourteen memories in one chapter** (the others have four or five), all
  required; mark any as `"required": false` to make the chapter shorter.
- Chapter 11's keepsake for chapter 10 is still a cup of boba (`keepsake-boba` in
  `public/maps/anniversary.json`), though no boba place is left in chapter 10; a
  different keepsake (a bowl of ramen, say) would need new art.
- On the whole-place area map about half of the street's names show at once (they're
  seven tiles apart); the closer view shows the rest.
- The meal's dishes don't match the new places yet (see above).
- Visitors still keep to the street; nobody sits in the rooms.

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

- **Iteration 3**: `npm run check` (type check, lint, format, 188 tests) passes, and
  `npm run build` passes. Headless Chromium ran 28 scripted interaction checks, all
  passing:
  - **Targeting:** the sign is targeted only when faced from the front, and nothing is
    targeted when facing away.
  - **Dialogue:** E opens it, Space and Enter turn pages, the last press closes it
    without reopening it, and Escape closes from any page.
  - **Input lock:** she can't walk while dialogue is open, and can again afterwards.
  - **Him:** he turns to face her, then turns back. His three dialogue variants appear
    in order, and the multi-page one pages correctly.
  - **Bush:** it shakes with a changing line, and from the third visit it only shakes.
  - **Flower bed:** inside it, any facing works. It sparkles with a line the first
    time, then only sparkles.
  - **Stray presses:** an unused press doesn't fire later.
  - **Swap:** controlling him, she is talkable.

  Further checks:
  - **Rock and tree:** walking up to each and interacting works.
  - **Touch:** on an emulated phone, the interact button is dim when nothing is near,
    lights up near the sign, opens the dialogue, shows the next-page arrow and closes it.
    Tapping the box turns the page.
  - **Collision:** the Iteration 2 checks still pass.
  - **Production:** the build served from `/5YearsOfUs/` lets you walk to the sign by
    keyboard and read it.

  No console errors or failed requests occurred.

- **Iteration 4**: `npm run check` (type check, lint, format, 223 tests) passes, and
  `npm run build` passes. Headless Chromium covered several areas:
  - **Dialogue (keyboard):** it opens with his name and portrait, text types gradually,
    and E finishes the page then advances. The conversation switches between his and her
    portraits. The long message splits into pages that fill all three lines. It closes
    after the last page.
  - **Photos (keyboard):** title, date and five position dots appear, and the first photo
    loads at full resolution (1200×800). → / D and ← / A browse and stop at both ends. Z
    enlarges, and Escape leaves the enlarged view, then closes. E steps forward and, on
    the last photo, closes the viewer and continues to her line. The placeholder label
    and the missing file both show the "coming soon" card, the latter with its path.
  - **Touch (emulated phone, 844×390):** the interact button opens the board. Touch
    controls hide while the interface is open and return afterwards. Tapping the box
    finishes the page and advances. Swiping left and right browses, tapping ▶ advances,
    tapping the photo enlarges it and tapping again closes it. ✕ closes the viewer. All
    buttons are at least 44 CSS px.
  - **Edge cases (1280×720, fractional scale):** a temporary 6000×4000 photo (deleted
    afterwards) loads, scales down and fits when enlarged. A ~220-character caption keeps
    the frame between the title and the hints. A long title is cut with an ellipsis.
    Narration has no name plate or portrait. A non-character speaker shows a name only.
    Emoji sequences stay whole.
  - **Regressions:** the Iteration 3 interaction checks pass on the new dialogue box (28
    checks, typewriter set to instant), as do the rock and tree checks and the Iteration 2
    collision checks.
  - **Production:** the build served from `/5YearsOfUs/` loads the font and the sample
    photos from the subpath and hides the missing file's path. The only failed request
    is the intentionally missing example photo.

  No unexpected console errors occurred.

- **Iteration 5**: `npm run check` (type check, lint, format, 239 tests, content
  validation) passes, and `npm run build` passes. `npm run validate` reports the 11
  chapters, the sandbox and 93 placeholders, with no errors or warnings. Headless
  Chromium covered several areas:
  - **Editing JSON changes the game (dev server):** the scripts edited only JSON files
    and reloaded. The browser tab title, his name, his shirt color (redrawn sprite), the
    sign's text, his first line, the memory title, which photo comes first and its
    caption all changed. A photo pointing to a missing file showed the "coming soon" card
    with its path. The original files were restored byte for byte afterwards.
  - **Broken JSON never breaks the game:** with a syntax error in the sandbox content,
    the map still loads, she can walk, the dev overlay counts the problem and the console
    explains it (one error, without follow-on errors). With broken `characters.json` and
    an empty `game-config.json`, the default names and title are used.
  - **Regressions on the data-driven sandbox:** the Iteration 4 dialogue and photo
    checks, touch checks and edge cases (with a temporary 6000×4000 photo, deleted
    afterwards), the Iteration 3 interaction checks, the rock and tree checks and the
    Iteration 2 collision checks all pass. Collision positions are identical to before,
    confirming that the map snapshot matches the old generated layout.
  - **Production:** the build served from `/5YearsOfUs/` fetches
    `content/game-config.json`, `content/characters.json`, the sandbox content and
    `maps/sandbox.json` from the subpath, with no failed requests. Changing the title in
    the built copy's `game-config.json` and reloading changed the tab title, without a
    rebuild.

  No console errors or failed requests occurred, apart from the deliberately broken
  files.

- **Iteration 6**: `npm run check` (type check, lint, format, 286 tests in 23 files,
  content validation) passes, and `npm run build` passes. `npm run validate` reports
  every chapter's required count (one memory each, two for UCSD/San Diego, none for
  chapter 11) with no errors or warnings. Headless Chromium covered several areas:
  - **A full progression run (dev server, a fresh browser profile; 40 checks):**
    - The chapter 1 title card appears, then the intro, with the counter at 0/1.
    - The way forward is closed: the "not yet" hint appears, she stays in chapter 1 and
      is stepped back to the arrival tile.
    - The memory board is in reach. Using it shows **Memory collected** with the title,
      the counter turns 1/1 and gold, **Chapter complete!** follows, and the exit opens
      with its arrow.
    - The save records the memory, the completed chapter and the counts. Talking to him
      is counted but is not required.
    - Walking out shows the chapter 2 title card. She arrives at the way back, and the
      chapter 2 intro plays.
    - After a reload she continues in chapter 2 on the exact saved spot, without the
      intro.
    - Walking back to chapter 1 puts her beside its way forward: complete, no intro, exit
      open. That exit leads straight back to chapter 2.
    - No console errors or warnings appeared during the run.
  - **Damaged save:** an unreadable save restarts at chapter 1, keeps a backup and
    explains in the console. **Blocked storage** (`localStorage` throwing): the game
    plays normally, the overlay shows "NOT SAVING", and there is one console warning.
    **Sandbox** (`?location=sandbox`): no chapter label or counter, and nothing saved.
  - **Regressions:** the Iteration 2–5 scripts were run with `?location=sandbox`:
    dialogue (23 checks), touch interface (18), edge cases (9, with a temporary large
    photo deleted afterwards), interactions (29), rock and tree (4) and collision (6).
    All pass, as does the JSON-editing check, which restored the files byte for byte.
  - **Production** (`/5YearsOfUs/` subpath, played by keyboard only):
    - title card, intro and counter;
    - the closed exit;
    - walking to the board, collecting the memory, and the banner;
    - the save in `localStorage`;
    - walking into chapter 2, then reloading to continue there.

    No failed requests and no console errors or warnings occurred.

- **Iteration 7**: `npm run check` (type check, lint, format, 304 tests in 25 files,
  content validation) passes, and `npm run build` passes. `npm run validate` reports 96
  placeholders (up from 93: the three new credits lines). Headless Chromium covered
  several areas:
  - **Menus walkthrough (dev server; 132 checks, run twice):**
    - **Title:** the title text, no Continue without a save, the clouds drifting,
      nothing saved before starting, and Escape on the title doing nothing.
    - **Start and pause:** Start leads to chapter 1 with its intro. Escape first closes
      the dialogue, then pauses (world paused, place and memory count shown, position
      saved). She can't move while paused, Escape resumes, and she moves again. The
      menu button, the close button, hover and clicking all work.
    - **Main Menu and Continue:** Main Menu returns to a title with Continue
      ("Chapter 1") selected, and Continue puts her back on the exact spot without the
      intro.
    - **Journal** (with a seeded save):
      - chapter 1 complete (1/1), chapter 2 visited (0/1), later chapters "???" with
        locks;
      - no undiscovered place names anywhere in the page;
      - missing memories shown as "? ? ?";
      - the memory page shows the title, date and chapter, and the dialogue text;
      - its photo opens the menu's own viewer on top of the journal, and keys don't
        reach the journal meanwhile;
      - Escape steps back photo → memory → journal → pause menu, and the selection is
        remembered.
    - **Map:** complete, current and locked stops, the heart, and no undiscovered
      names. The arrows skip locked stops; "Travel here" goes to chapter 1, closes the
      menu and updates the save.
    - **Settings:** volumes stop at 0 and 10. Mute changes the game's sound mute. Text
      speed (instant / normal) reaches the dialogue, including in the paused scene.
      Reduced motion sets the class, stops the title's clouds and particles and stills
      the exit arrows, then restores them. Touch controls on/off show and hide them in
      the world. Everything survives a reload, and mute and reduced motion are re-applied
      on boot.
    - **Safety:** Start with a save asks first, explaining "1 memory and 1 finished
      chapter", with Keep selected. An immediate Enter keeps the progress. Enter and a
      click on the arming button are ignored, and Escape cancels. Once armed it starts
      over: chapter 1, nothing collected, settings kept, the intro plays. Reset from the
      pause menu's settings: Keep (mouse) cancels; confirming returns to a title without
      Continue, with progress cleared, settings kept, no position re-saved and no world
      scene left. Without progress the reset row is disabled and skipped.
    - **Credits:** the placeholders, the font license and Phaser are listed, and Escape
      closes them.
    - **Touch** (phone emulation, 844×390): tapping Continue, the 36 px+ menu button,
      ≥30 px menu items, a chapter, a memory and the book's close buttons, then Resume.
      The touch controls hide under the menu and return after.
    - No console errors or warnings in any part.
  - **Reduced motion "auto"** follows an emulated device preference, also when it
    changes while the game runs.
  - **The Iteration 6 progression walkthrough**, now passing through the title screen,
    passes in full (40 checks, save version 2).
  - **Regressions** (`?location=sandbox`): dialogue (23), touch interface (18), edge
    cases (9, temporary large photo deleted afterwards), interactions (29), rock and
    tree (4), collision (6) and the JSON-editing check (21; files restored byte for byte,
    confirmed by separate checksums).
  - **Production** (`/5YearsOfUs/` subpath, no debug handle):
    - title, Escape to pause, journal, map art, a setting saved and kept after a reload,
      credits, Continue and the menu button (13 checks);
    - the Iteration 6 keyboard run through the title.

    No failed requests and no console errors occurred.

  - Screenshots of each screen at 1440×810 and 844×390 were reviewed. They led to wider
    title plates, pixel hearts instead of the text glyph, an untangled map route, wider
    confirmation buttons, the credits fade and the removal of default button borders.
- **Iteration 8**: `npm run check` (type check, lint, format, 353 tests in 27 files,
  content validation) passes, and `npm run build` passes.
  - **Chapter 1 walkthrough (dev server, every check passing):**
    - intro, then walls that hold:
      - the back wall, both nets (from either side), the court divider and the glass;
      - the lobby wall, the bottom wall and the reception desk;
      - walking between the courts at both ends, through the court door and under the
        hanging props.
    - every interaction opens its placeholder text; the counter goes 0/2 → 1/2 → 2/2;
    - the front doors refuse ("2 more memories", then "one more memory") until both are
      found, then "Chapter complete!" and the open exit;
    - the progress is saved; the front doors lead to chapter 2, and coming back arrives
      inside the doors without the intro.
  - **Tennis rally walkthrough:**
    - the basket is in reach and the rally opens;
    - both take their spots with rackets;
    - in a five-ball rally the hits, an early swing and a miss are each judged right,
      and the result reads "You returned 4 of 5! Great rally!";
    - closing it puts everyone back, unlocks the controls and counts the basket;
    - Escape ends a rally without opening the pause menu;
    - a tap swings and the Stop button stops.
  - **Reduced motion:** the club's light tweens are paused and no dust is emitted.
  - **The Iteration 6 progression walkthrough**, ported to the new map, passes in full
    (42 checks): not-yet, both memories, the banner, the save, the companion, travel to
    chapter 2 and back, continue after reload, a damaged save, no storage, and the
    sandbox.
  - **Menus walkthrough** (132 checks, chapter 1 now 2 memories), and the sandbox
    regressions: dialogue (23), touch interface (18), edge cases (9, temporary large
    photo deleted afterwards), interactions (29), rock and tree (4) and collision.
  - **Production** (`/5YearsOfUs/` subpath, no debug handle, keyboard only):
    - the title card, the counter at 0/2 and the doors refusing;
    - walking to the wall photo, collecting it and the save;
    - onto the court, to the basket; the rally runs and Escape stops it.

    No failed requests and no console errors occurred.

  - **Screenshots** were reviewed: the lobby, both courts, the rally, the title screen
    and the dev character viewer at 1920×1080. They led to dimmer light pools and shafts,
    a hoodie that no longer reads as a face, the chest shading moved to the sides, a
    compact rally panel that doesn't cover him, and the Stop button moved off the HUD.
- **Iteration 9**: `npm run check` (type check, lint, format, 383 tests in 28 files,
  content validation) passes, and `npm run build` passes.
  - **Skating walkthrough (dev server, 39 checks, run twice):**
    - the rink loads with three skaters and five reflections; he starts on the ice and
      she starts in the lobby;
    - on the ice, speed builds up (34 px/s after 0.12 s, 89 after 1 s) with the
      pushing animation, then a glide (about 43 px) to rest in skate-idle; turning
      around is quick;
    - the east and far boards stop her and her momentum;
    - in the lobby she walks at 80 px/s and stops at once;
    - through the gate onto the ice and back;
    - the skaters move with skating animations and swerve around her (closest 20 px);
    - her reflection matches her frame on the ice, and there is none on wood;
    - skating together: he asks; the panel shows its title, four hearts and the hint;
      the pause button hides. Over a lap he stays close (average under 30 px, never
      over 60), the hearts fill, "A whole lap together!", then his line. Afterwards
      they face each other, and collisions and stillness are restored;
    - Escape ends it without opening the pause menu, and so does stepping off the ice;
    - reduced motion: the skaters stand still;
    - no console errors or warnings.
  - **Phone (844×390, touch):** the joystick skates and she glides after letting go.
    While skating together, the touch controls stay, the interact button does nothing,
    the panel and Stop fit side by side, "(Esc)" is hidden, the chapter counter steps
    aside, she steers and he follows, and a tap on Stop ends it.
  - **Progression walkthrough** (46 checks), ported to the chapter 2 map: arrival inside
    the rink's doors, the intro, continue after reload, a revisit of chapter 1 and back.
    New: both chapter 2 memories complete it (2/2), and the east door leads to
    chapter 3 with the save updated.
  - **Regressions:**
    - chapter 1 walkthrough and the tennis rally;
    - menus (132 checks, chapter 2 now 2 memories);
    - dialogue (23), touch interface (18), edge cases (9, temporary large photo deleted
      afterwards), interactions (29), rock and tree (4) and collision;
    - content editing (files restored, checksums matching).
  - **Production** (`/5YearsOfUs/` subpath, keyboard only):
    - the chapter 1 run, rally included;
    - continue into chapter 2: the title card, the intro and the counter at 0/2;
    - onto the ice through the gate and back;
    - both memories, "2/2" and the east door into chapter 3.

    No failed requests and no console errors occurred.

  - **Screenshots** of the rink, lobby, walls, skating together and the phone layout
    were reviewed. They led to:
    - fainter ice glare (it read as fog) and fainter reflections;
    - the resurfacer moved behind the far boards (it overlapped the shelves);
    - a clock instead of the tennis scoreboard;
    - skaters that pass on whichever side has room;
    - him dropping back a little on straight runs across the screen (he hid behind
      her);
    - the chapter counter stepping aside for Stop;
    - faceoff dots centered in their circles;
    - a photo spot whose snow stays inside its frame, and rounder bunting pennants.
- **Iteration 10**: `npm run check` (type check, lint, format, 419 tests in 29 files,
  content validation) passes, and `npm run build` passes. `npm run validate` reports
  chapter 3 as 6 interactions, 3 required, with its map and no warnings.
  - **Park walkthrough (dev server):**
    - she starts at the entrance; the intro; the counter at 0/3;
    - collisions: the lookout railing, the pond, the creek and the woods stop her, and
      she crosses the footbridge;
    - all five interactions; three memories take the counter to 3/3, leaving early is
      refused until then, and the completion notice and save follow;
    - birds flee when she comes near and land again later; ducks paddle and stay on
      open water; leaves fall;
    - reduced motion: no leaves, ducks and birds stay still; turning it back off
      restores them;
    - out east to chapter 4 and back (arriving on the east path, no intro, he is back
      at the bench and not following); from the rink into the park entrance; and down
      the entrance path back to the rink;
    - no console errors or warnings.
  - **Walking together (dev server):**
    - he joins with "Walking together"; he follows steadily, round corners and when
      she turns back, stops near her and turns to face her; she can't push him;
    - talking to him while he follows;
    - the walk: a fade, both at the route's start side by side (14–18 px apart all the
      way), walking animations, pages turning by themselves, interact turning one
      sooner, the last page waiting; at the end they face each other, then his last
      line; afterwards following, collisions and controls are back;
    - Escape ends a walk early without opening the pause menu.
  - **Phone (844×390, touch):** the joystick walks her; the talk button for him; he
    follows; during the walk the joystick, buttons and pause button hide and a tap
    turns the page; afterwards everything is back.
  - **Regressions:** progression (chapter 2 into chapter 3), menus, chapter 1
    walkthrough and tennis rally, skating and skating together (dev and phone),
    dialogue, touch interface, interactions, rock and tree, and collision.
  - **Production** (`/5YearsOfUs/` subpath, keyboard only): continue into chapter 3
    (the title card, the intro, the counter at 0/3), walking up the path and reading
    the trail sign; and the chapter 2 run into chapter 3. No failed requests and no
    console errors occurred.
  - **Screenshots** of the park, the walk, the light and the phone layout were
    reviewed. They led to:
    - the woods redrawn as treetops with trunks (the first version read as moss);
    - dappled light under trees removed (it read as fog), and the afternoon light made
      a little stronger;
    - a flower bed and a clump of reeds moved (one sat on the woods' edge, the other on
      land);
    - him dropping back a little more when they walk across the screen, so he isn't
      hidden behind her.
- **Iteration 11**: `npm run check` (type check, lint, format, 450 tests in 31 files,
  content validation) passes, and `npm run build` passes. `npm run validate` reports
  chapter 4 as 8 interactions, 3 required, with its map and no warnings.
  - **Chapter 4 walkthrough (dev server, 49 checks):**
    - the title card's skyline; the intro; she starts on the sidewalk at the way in;
      the counter at 0/3; "Beachwood" shows once she can move;
    - collisions: a house's front and side (its whole footprint), a parked car, a shop
      front and the woods between the towns stop her; walking behind a house fades it,
      and it is solid again from the front;
    - all eight interactions; him: his line, "Walking together", following her into
      Solon, and his second line; she walks straight on past him after he joins her from
      in front;
    - crossing the city line shows "Solon", and crossing back shows "Beachwood";
    - three memories take the counter to 3/3, and the way on stays closed until then;
    - 16 fireflies blinking on and off; the golden-hour layers; reduced motion hides the
      fireflies and turning it off brings them back;
    - out east to chapter 5 and back (arriving at the east end of the avenue, no
      intro, "Solon", him back by his car); west to the park's east path; and from the
      park back in at the way in;
    - no console errors or warnings.
  - **Phone (844×390 and 390×844, touch):** the title card art fits, and the town name,
    counter and menu button don't collide.
  - **Regressions:** chapter 1 walkthrough and rally, chapter 2 walkthrough and skating
    together, chapter 3 walkthrough and walking together, progression, menus and the
    phone interface, with chapter 2's new name. Two scripts waited a fixed time for the
    rink's title card, which now stays up a little longer for the longer name; they now
    wait for the intro instead. No game changes were needed for that.
  - **Production** (`/5YearsOfUs/` subpath, keyboard only): continuing into chapter 2
    shows "Thornton Park Ice Arena" with no picture; continuing into chapter 4 shows the
    title card with the skyline, the intro, 0/3 and "Beachwood"; walking along the
    sidewalk to him, his line, "Walking together", and walking on (past him) into
    Solon. No failed requests and no console errors occurred.
  - **Screenshots** of both towns, the green, the avenue, walking behind a house, the
    title card and the phone layouts were reviewed. They led to:
    - the cul-de-sac replaced by a plain dead end (it read as a square block);
    - a lamp post moved (he stood hidden behind it at the start);
    - the town sign's panel widened (long lines touched its frame), and the
      neighborhood sign given only the room its board has;
    - her slipping past him while he follows (he could block the sidewalk).
  - **Thornton Park Ice Arena:** screenshots of the far wall and the lobby were
    reviewed; the banners, scoreboard and lobby board were widened until every word
    fit.
- **Iteration 12**: `npm run check` (type check, lint, format, 479 tests in 32 files,
  content validation) passes, and `npm run build` passes. `npm run validate` reports
  chapter 5 as 27 interactions, 4 required, with its map and no warnings.
  - **Chapter 5 walkthrough (dev server, 81 checks, run three times):**
    - the title card and intro; she starts at the entrance; the counter at 0/4 and the
      paw at 0/9; "Welcome Plaza";
    - 33 animals of all ten kinds, wandering and always staying in their exhibits; the
      fences, exhibit ground and the lake stop her;
    - the giraffe board's facts; the spotting card ("Spotted: Giraffes", 1 of 9, nine
      pictures), and no second card on looking again; every animal, then "Every animal
      spotted!" and the gold paw;
    - the gift shop and ice cream; him joining her and following her through the gate;
    - through the gate, night fades in (partway, then fully) and 96 lantern glows light;
      back through it, day again;
    - the festival's interactions; all four memories take the chapter to complete
      (4/4, 9/9);
    - reduced motion: animals stand still and the glows stop breathing;
    - the save at version 3 with nine animals;
    - east to chapter 6 and back (arriving at the festival, at night); south to
      chapter 4 (no paw counter there) and back in at the entrance, by day;
    - no console errors or warnings.
  - **Area names and notices (9 checks):** the spotting card sends "African Savanna"
    away; "Welcome Plaza" waits while a card shows, then shows and leaves as usual.
  - **Phone (844×390 and 390×844, touch):** looking at the giraffes with the touch
    button; the card, its pictures and the counters are on screen and don't collide.
  - **Regressions:** chapter 4 (with the storefront memory now in Beachwood, and
    travel to the zoo), chapter 3 walkthrough and walking together, chapter 1
    walkthrough and rally, skating, progression, menus and the touch interface. Three
    scripts needed updating for intended changes (the light layers, save version 3, and
    an area name waiting for the "Chapter complete" notices); no game changes were
    needed for them.
  - **Production** (`/5YearsOfUs/` subpath, keyboard only): a version 2 save from chapter
    4 continues into chapter 5 (title card, intro, 0/4 and 0/9, "Welcome Plaza");
    walking along the savanna and looking at the giraffes shows the card and the memory
    (1/4, 1/9, the save upgraded to version 3); walking up the main path through the
    gate shows "Asian Lantern Festival" and the screen darkens to night (brightness
    153 → 56), and back outside it is day again (135). No failed requests and no
    console errors occurred.
  - **Screenshots** of every area by day, the festival at night, the spotting card and
    the phone layouts were reviewed. They led to:
    - autumn maples replaced with summer trees;
    - a `pool` tile, so ponds in exhibits don't show green corners;
    - the lantern tree's flowers redrawn as clusters (they read as stripes);
    - the savanna turned to face a path of its own (its signs couldn't be read);
    - area names making way for notices (the card covered the name).
- **Iteration 13**: `npm run check` (type check, lint, format, 510 tests in 33 files,
  content validation) passes, and `npm run build` passes.
  - **Chapter 6 walkthrough (dev server, 59 checks, run twice on the final layout):**
    - the intro; she starts on High Street at the gateway; 0/4; "High Street", then "The
      Oval" through the gateway (it doesn't stop her);
    - the library and the stadium stop her at their steps and gate, and Mirror Lake at
      its edge;
    - the four memories, the hall signs, the campus map, the blanket and the west sign
      each play their steps; him joining her; 4/4 and the chapter complete;
    - eight students walk about, keeping to the walkways (never more than their lane and
      a step aside), going in and out of buildings, and never stopping her on the Long
      Walk; six squirrels, and one dashes off as she comes close;
    - reduced motion: students and squirrels keep still, and move again after;
    - leaving west plays the plane journey (caption, a trail that grows, arriving over
      San Diego), then the title card and chapter 7, and the journey is put away;
      coming back plays it the other way, a key press skips it, and she arrives at the
      way west; with reduced motion the whole trip shows at once; leaving south to the
      zoo shows only the title card;
    - no console errors or warnings.
  - **Phone (844×390 and 390×844, touch):** the library memory by the touch button; the
    journey map and caption fit on screen; a tap skips on to California.
  - **Regressions:** chapter 5 walkthrough and area names with notices, chapter 4
    walkthrough, chapter 3 walkthrough and walking together, chapter 1 walkthrough and
    rally, skating, progression, menus and the touch interface all pass. One wait in the
    progression script (a fresh browser's first visit to the sandbox on the dev server)
    was raised from 8 to 15 seconds; the game itself didn't change for it.
  - **Production** (`/5YearsOfUs/` subpath, keyboard only): a save in chapter 6 with
    three memories found continues to the title card, the intro, 3/4 and "High
    Street"; walking up the Long Walk ("The Oval") to the library and reading its
    memory completes the chapter (4/4); walking west past the stadium plays the journey
    and arrives in chapter 7. No failed requests and no console errors occurred.
  - **Screenshots** of every area, the journey, and the phone layouts were reviewed.
    They led to:
    - walkways joining brick plazas without a curb line across them;
    - the Long Walk stopping at the gateway instead of on the sidewalk;
    - squirrels kept to the grass (one foraged on High Street);
    - flower beds redrawn with clear blooms (they read as specks);
    - him, a bench and several trees moved out from behind lamps, signs and halls;
    - the journey's trail drawn without a second canvas;
    - the layout rearranged to the real compass (see decision 105).
- **Iteration 14**: `npm run check` (type check, lint, format, 535 tests in 34 files,
  content validation) passes, and `npm run build` passes.
  - **Chapter 7 walkthrough (dev server, 68 checks):**
    - the intro; she starts at the trolley stop; 0/4; "Trolley Stop" in sunshine; up
      into "Price Center" and "Library Walk";
    - Geisel Library stops her at its doors, the railing keeps her on the bluff, the sea
      stops her at the cove beach, and the rocks stop her below the sea lions;
    - on the coast the light turns to sunset ("La Jolla Cove"), and back on campus it is
      sunny again; four sea lions stay on the rocks; three sets of waves rise and fall;
    - the four memories, the signs, Price Center, the club table, the trolley stop, the
      sea lions, the viewer, the three cafes and the north sign each play their steps;
      him joining her; 4/4 and the chapter complete;
    - eight students walk about, keeping to the walkways, going in and out of buildings
      and never stopping her; three squirrels, and one dashes off as she comes close;
    - reduced motion: students, squirrels and sea lions keep still and the sea is calm,
      and all move again after;
    - walking back onto the trolley platform plays the flight to Ohio; flying back
      lands her at the trolley stop; up Coast Boulevard leads to chapter 8 with only the
      title card, and coming back she arrives at the top of Coast Boulevard, at sunset;
    - no console errors or warnings.
  - **Phone (844×390 and 390×844, touch):** the intro closed by tapping; "Geisel
    Library" and the dialogue fit on screen; the Geisel and viewpoint memories by the
    touch button; sunset at the cove; the HUD fits.
  - **Regressions:** the walkthroughs of chapters 6, 5, 4, 3, 2 and 1 pass.
    Tests changed only for intended changes: two expected error messages now list the
    new lights, and the walkways in the campus tests gained `paving`. The date palm
    was narrowed to fit the one-tile tree limit that an existing test checks. The
    chapter 6 and chapter 1 scripts now wait for the next chapter's intro after
    travel; it can open after the title card on the dev server. The game itself
    didn't change for them.
  - **Production** (`/5YearsOfUs/` subpath, keyboard only): a save in chapter 7 with
    three memories found continues to the title card, the intro, 3/4 and "Trolley
    Stop"; walking along the platform and up Library Walk to Geisel and reading its
    memory completes the chapter (4/4); walking down to the west walkway and along the
    trail shows "Eucalyptus Grove", then "La Jolla Cove", where the screen warms to
    sunset (red minus blue 38 → 80). No failed requests and no console errors occurred.
  - **Screenshots** of every area, the coast at sunset and the phone layouts were
    reviewed. They led to:
    - the palms redrawn (the fan palm's crown read as a loop, the date palm's trunk as
      bricks);
    - the rocks painted as boulders (the tile pattern read as a brick wall);
    - the sea brightened and its swell lines shortened to dashes (they read as streaks
      under the sunset);
    - the sunset softened, and the concrete warmed a little (too bright in the sun);
    - the plaza broken up with planters, palms and terracotta bands, and the lamps on
      Library Walk moved off the club tables;
    - the dunes given an uneven edge, the grove an uneven edge, and the trolley platform
      paved like the plaza;
    - the east walkway extended to the trees (students vanished on open grass).
- **Iteration 15**: `npm run check` (type check, lint, format, 579 tests in 35 files,
  content validation) passes, and `npm run build` passes. (This replaces the first
  report, made before the chapter was reworked into both parks.)
  - **Chapter 8 walkthrough (dev server, all checks pass):**
    - the intro; she starts on the Esplanade; 0/5; "Esplanade" in the afternoon; four
      rides and sixteen visitors, seven with balloons;
    - him joining her and following; every line and memory in both parks plays its
      steps, reached from where a player would stand (32 interactions);
    - collisions: the tunnels, the embankment, the moat and the castle's walls stop
      her; the drawbridge, the castle's gate and California Adventure's gate let her
      through; the castle fades behind her;
    - every land's name shows as she enters: Town Square, Main Street, U.S.A., Central
      Plaza, Fantasyland, Frontierland, New Orleans Square, Adventureland,
      Tomorrowland, Buena Vista Street, Carthay Circle, Grizzly Peak, Cars Land,
      Paradise Bay, Pixar Pier and Avengers Campus;
    - the rides turn, riders passing in front and behind; the twelve gondolas go round
      the wheel's rim; visitors keep to the walkways, and their balloons follow them;
    - the finale: the fireworks begin as the last memory closes; she and he stand at
      their spots facing the castle; the camera rises to the sky; night falls; no place
      name shows; the lanterns behind the sky are hidden; his words, then hers, turning
      by themselves; bursts in the sky; the show ends, the camera returns, the sky is
      gone and the lanterns shine again; it stays night, he follows, she can move, and
      5/5;
    - reduced motion: rides and visitors keep still; the fireworks play as still bursts,
      and Escape ends them;
    - the ways out to Newport Beach and back (still night), and to UC San Diego;
    - no console errors or warnings.
  - **Geisel Library (chapter 7, dev server):** walking up to its doors, she reaches
    the memory and its heart shows on the library's front, on screen above her.
  - **Phone (844×390 and 390×844, touch):**
    - the photo-spot memory by the touch button; the fireworks begin; the words fit; no
      place name; the castle's spires are above the dialogue box; the show ends, she
      can move, and the HUD fits at 5/5;
    - the chapter's long name fits on the title card (on two lines), the pause menu
      and the journal's page heading.
  - **Regressions:** the walkthroughs of chapters 7 and 6 pass after the indicator
    change, and the earlier ones (5, 4, 3, 2, 1) passed with the first version of this
    iteration. One test changed for an intended change: an expected error message now
    lists the `fireworks` step.
  - **Production** (`/5YearsOfUs/` subpath, keyboard only):
    - a save in chapter 8 with four memories found continues to the title card
      ("Disneyland & California Adventure", fitting), the intro, 4/5 and "Esplanade";
    - walking along the Esplanade, through the west tunnel and up Main Street shows each
      place name, then "Central Plaza";
    - the photo-spot memory starts the fireworks: his words, no place name, a night sky
      over the castle (blue over red and green −69 → 34), then hers by themselves;
    - the banner waits for the show, then the chapter completes (5/5) and she walks on
      at night;
    - no failed requests and no console errors occurred.
  - **Screenshots** of every land in both parks, the rides, the night parks, the
    fireworks and the phone layouts were reviewed. They led to:
    - the balloon strings and the mountain's shading redrawn;
    - the flagpole narrowed and the teacups lowered onto their base (footprint tests);
    - the fireworks moved to just above the castle and given a night sky behind them
      (the camera looked at Fantasyland, and the bursts were faint on green ground);
    - fuller, brighter bursts (more sparks, bigger and longer-lived, longer trails);
    - place names held during the show (one appeared at its start);
    - cobbles beside a shop door turned to brick under a walkway's soft edge;
    - the red spires redrawn as tapering hoodoos, Grizzly Peak given a bear's snout,
      brow and round ear, and the red rocks' fins rounded and leaning back;
    - desert ground under and between the red rocks (gray footing showed between the
      fins);
    - a lamp moved off the front of the Grizzly River Run sign.
- **Iteration 16**: `npm run check` (type check, lint, format, 604 tests in 36 files,
  content validation) passes, and `npm run build` passes.
  - **Chapter 9 walkthrough (dev server, all 69 checks pass):**
    - the intro; she starts on Balboa Boulevard; 0/4; "Balboa Boulevard" at sundown;
      the sky with the sun; six gulls on the sand; no visitors;
    - him joining her and following; every line and memory plays its steps, reached
      from where a player would stand (14 interactions); each region (McFadden Square,
      The Boardwalk, Newport Beach, Newport Pier);
    - collisions: the sea stops her at the water's edge and at the pier's rail; she
      walks out along the pier over the water; 4/4;
    - the walk by the water: his line, three lines on the way and his last, from the
      pier (x 30) toward the far end (x 65), keeping to the route;
    - sitting: they sit side by side on the towel facing the sea (her a little in
      front); she leans on his shoulder; the camera shows the whole sun and the two of
      them above the dialogue box; their words turn by themselves; the sun sets; his
      line; they get up, he follows, it's dusk with the lamps lit, and she can move;
    - sitting again, and Escape getting them up, still dusk;
    - a fresh visit is sundown again; with reduced motion the glints keep still;
    - the ways out to Disneyland and toward the food chapter; no console errors or
      warnings.
  - **Phone (844×390 and 390×844, touch):** tapping the button at the towel sits them
    down; the words fit; the two of them sit above the dialogue box with the whole sun
    above them; tapping through, the sun sets, it's dusk and she can move; the HUD
    fits.
  - **Regressions:** the walkthroughs of chapters 7 and 8 pass after the changes to
    lights, birds, the camera and turning back after a talk.
  - **Production** (`/5YearsOfUs/` subpath, keyboard only, touch controls on to see
    when something is in reach):
    - a save at chapter 9 continues to the title card ("Chapter 9", "Newport Beach"),
      the intro, 0/4 and "Balboa Boulevard";
    - walking up to the boardwalk and along it shows "The Boardwalk" and "McFadden
      Square", then up the sand, "Newport Beach";
    - at the towel she sits with him; their words turn by themselves while the sun goes
      down, then his line; they get up at dusk (the screen's brightness 166 → 118) and
      she walks on;
    - no failed requests and no console errors occurred.
  - **Arrival time:** she can move 0.8 s after the title card fades (it was 9.2 s in
    the test browser before the sky was drawn in one go; chapters 5 and 7 take 1.4 s and
    1.8 s).
  - **Screenshots** of the street, the square, the pier, the beach, the walk, every
    stage of the sunset, dusk on the pier and in town, and the phone layouts were
    reviewed. They led to:
    - the sea made deeper, so the pier reaches well out over the water;
    - the sandcastle and seashell moved off the walk by the water;
    - the sky one row lower and a little point of sand under the sun for their towel:
      at first the dialogue box covered the two of them while they watched;
    - the framing corrected for the camera's usual offset (the view sat 12 pixels high);
    - two palms in the square removed (one stood in front of another);
    - the beach cruisers redrawn from the side (from the front they looked like heads
      in hats).
- **Iteration 17**: `npm run check` (type check, lint, format, 636 tests in 37 files,
  content validation) passes, and `npm run build` passes.
  - **Chapter 10 walkthrough (dev server, all checks pass):**
    - the intro; she starts under the arch; 0/4; "The Night Market" at night; 19 steam
      vents; 11 lights along the way, none lit; the sushi belt turning; 12 visitors,
      none with balloons;
    - him joining her and following;
    - through each restaurant's door: "Ramen Shop", "Sushi Bar" and "Korean BBQ" in
      lamplight; steam rising near the pots and bowls; the plates moving round the belt;
      back out on the street, night again;
    - every memory and line plays its steps, reached from where a player would stand;
    - the meal: his line, the first course with four dishes and four places on the tray,
      a pick filling a place with his answer, four picks making the meal ("Your meal is
      ready!"), the picks kept in order, E ending it and his line after. It isn't counted
      as a memory, and Escape leaves it partway;
    - the photo wall: eight photos and the title; arrows move the choice; E and a tap open
      a photo, closing returns to the grid; Escape closes it;
    - the garden gate shut before the last memory ("Not yet…");
    - the finale: the fourth memory (4/4), his line, the camera gliding east, the
      lanterns lighting one by one with his hint showing, all 11 lit, the camera back with
      her; the lit garden; through the gate, the lantern journey ("Food Adventure" →
      "Somewhere Just for Us", heart at the end, moving) and chapter 11's title card;
    - a later visit: the way still lit; reduced motion stops the steam and it rises again
      after; no console errors or warnings.
  - **Phone (844×390 and 390×844, touch) and desktop (1280×720):** the meal panel, its
    four dish buttons and Stop fit the screen; four taps make the meal and a tap ends
    it; the gallery, its eight photos and ✕ fit; tapping a photo opens it; ✕ closes the
    gallery; no place name shows over the gallery (33 checks).
  - **Regressions:** the walkthroughs of chapters 7, 8 and 9 pass.
  - **Production** (`/5YearsOfUs/` subpath, keyboard only, touch controls on to see
    when something is in reach):
    - a save at chapter 10 with three memories found continues to the title card
      ("Chapter 10", "Food Adventure"), the intro, 3/4 and "The Night Market";
    - walking to the sweets stall: the last memory and its photo, 4/4, his line; the
      view glides to the garden with his hint; the chapter completes;
    - from the street, walking east into "The Garden Path" (lit), then up through the
      gate: the lantern journey, then "Chapter 11", "Somewhere Just for Us", and the save
      moves on to chapter 11;
    - no failed requests and no console errors occurred.
  - **Screenshots** of every room, the street and stalls, the photo wall, the dark and
    lit garden, each stage of the lighting, the meal and gallery panels (desktop and
    phones) and the journey were reviewed. They led to:
    - the onigiri and dumplings redrawn (one looked like a cat's face, the other like
      rice), and bowls and plates narrowed to fit their tile;
    - the arch's lanterns moved off its name board, and two lamp posts behind the arch
      removed (they seemed to stand on its roof);
    - him moved out from behind the arch at the start;
    - the brick wall tile (only half drawn), and the boba stall's cups and the dumpling
      stall's steamers overlapping;
    - place names held under the meal and gallery panels (one covered the meal's title).
  - The new tests also caught smoke wisps restarting while still visible (each vent now
    keeps enough wisps for one wisp's life).
- **Iteration 18**: `npm run check` (type check, lint, format, 712 tests in 38 files,
  content validation: valid, no warnings) passes, and `npm run build` passes (only the
  Latin files of the Caveat font are downloaded).
  - **Chapter 11 walkthrough (dev server, all checks pass):**
    - the first arrival: dark, then the stars, the light and all 82 lights coming on
      nearest first, the camera visiting him and returning, then the intro; Escape
      during it lights everything at once;
    - the region names; the keepsakes (keepsake 3 shows "Beachwood Park" with the three
      memories found; a chapter with none says so); the memory line's gallery; the
      other lines;
    - the ending in order: the walk to meet, all five lines, the close-up (zoom 2) for
      the hug and the hand-holding, the enchanted light, the sky lanterns in the sky
      view, the montage, the title, the card (its photo opens in the viewer with the card
      hidden, and returns to it), closing it, his words afterwards; the ending saved and
      chapter 11 complete; he follows her afterwards;
    - talking to him afterwards: his line, then the choice; "Read the card" opens the card
      alone; "Watch it again" replays it; no console errors.
  - **Phone and desktop** (844×390 touch with reduced motion, 390×844 touch, 1280×720):
    the card, its ✕ (44 px) and photos fit; a long letter scrolls by touch and keys;
    the handwriting font is loaded; Skip works; tapping a photo opens it; the save and
    the enchanted light afterwards (63 checks).
  - **Production** (`/5YearsOfUs/` subpath, keyboard only): a save at chapter 10 travels
    through the gate to chapter 11's title card; the garden lights up (measured brighter
    after); the intro, no heart counter, "The Rose Walk"; walking up to him plays the
    whole ending with the card's text from `letter.json`; the save records the ending
    and the chapter; the choice and "Read the card"; a later visit is lit at once; no
    failed requests or console errors.
  - **Regressions:** the walkthroughs of chapters 1, 7, 8, 9 and 10 pass. The chapter 8
    script first failed meeting him: its six quick presses to close the intro could fall
    into one slow frame on this machine (presses within one frame count once), so the
    intro was still open. The same script fails a step at the last commit too. With the
    script waiting until the intro closes, chapter 8 passes from start to finish. A
    side-by-side timing of both versions found no slower startup or frames from this
    iteration (the garden's art paints in 3 ms; a character sheet in 11 ms).
  - **Screenshots** of the dark and lit garden, each stage of the ending, the montage,
    the title and the card (desktop and phones) were reviewed. They led to:
    - the terrace's paving redrawn (it looked like a brick wall): two layouts of softer,
      warmer flagstones mixed on the map;
    - a darker glow behind the title, and a shadow under the date (hard to read);
    - the card hidden while one of its photos is open (the viewer opened behind it);
    - the montage's collage spread wider (a sunflower spiral), with smaller settled
      cards whose captions fold away (it was crowded);
    - a bigger Skip button on a portrait phone.
- **Iteration 19**: `npm run check` (type check, lint, format, 754 tests in 39 files,
  content validation: valid, no warnings) passes, and `npm run build` passes.
  - **The handwritten letter (dev server):** after the card closes the envelope appears;
    opening it plays the seal, the flap, the ball rising, floating and unfolding, then
    the pages (placeholders, two pages); Escape closes; the ending carries on; his choice
    afterwards offers **Read the letter**. With reduced motion it goes straight to the
    pages. On phones (844×390 and 390×844, touch) a tap on the seal opens it, the pages
    fit and scroll, and ✕ closes it.
  - **The secret walkthrough (dev server, 19 checks plus the ending's 9, all pass):**
    - with all stars but not the ending, the gate stays shut with five hollows lit;
      seeing the ending then reveals the path at once (also with reduced motion);
    - finding the last star (5 of 5, its message, "begun to glow"); arriving in the
      garden plays the reveal; the line about the stair; the path saved; the exit open;
    - up the stair to The Next Chapter with him following; it's saved as visited while
      the save's place stays the garden; the telescope opens and closes (E, Escape, a
      tap); the book plays the whole secret ending (sitting, the five stars lit and
      joined, the book, "This is not the end." / "Our adventure continues...") and is
      saved; down the stair she arrives at its top, the gate still open.
  - **Stars and easter eggs:** each of the five stars from two tiles away is visible and
    glimmering (screenshots reviewed); stepping on Newport's finds "1 of 5" with no
    word about the garden yet; the carved tree says something new the second time; the
    kitten is met, then follows her (and still does on the next visit); the tucked
    photo opens in the viewer.
  - **Production** (`/5YearsOfUs/` subpath, keyboard only): a version 3 save with all
    five stars and the ending seen continues into the garden, where the reveal plays and
    the save upgrades to version 4 with the path open; up the stair to the "★ ★ ★ ★ ★ ·
    The Next Chapter" title card and its intro; the save stays in the garden; back down
    to Chapter 11; no failed requests and no console errors.
  - **Regressions:** the main game still finishes without any of it (unit test), and the
    Iteration 18 ending walkthrough passes with the letter added.
  - **Screenshots** of the reveal, the stair, the secret place, the constellation, the
    telescope, the book, the closing words, the letter's stages, the stars, the kitten
    and the photo were reviewed. They led to:
    - the paper turning to face the front as it unfolds (it could land with the writing
      backwards);
    - stars noticed from farther away (64 px, not 52: from three tiles a star was barely
      visible) and Newport's star moved out from under a lamp post;
    - the telescope's caption set in the handwriting font, and the placeholder page's
      heading waiting for the bold handwriting font (it was drawn in a plain one, too
      wide for the page).
- **Iteration 20**: `npm run check` (type check, lint, format, 773 tests in 40 files,
  content validation: valid, no warnings) passes, and `npm run build` passes (the dev
  sound board is not in the build).
  - **Levels (dev sound board, offline renders):** every piece, ambience (day and night)
    and sound was rendered and measured. The first pass found the ambience at about
    −45 dB and some footsteps and paper sounds near −30 dB (too quiet to hear on a
    phone), so per-sound trims, higher music and ambience levels and a limiter were
    added. After: music −22 to −20 dB RMS (peaks −10 to −2 dB), ambience −43 to −30 dB
    RMS, sounds peaking −22 to −6 dB; none clip, none silent.
  - **In the game (dev server, 18 checks, all pass):** on the title screen the audio is
    locked until a key press, then running with the theme playing and notes scheduling;
    the menu moved with a sound. The zoo plays its music and day ambience; walking the
    gravel path plays gravel footsteps and leaves dust; at the lantern festival the
    ambience turns to night. The pause menu opens, moves and closes with sounds. The rink
    plays its own music and ambience; the secret place too. No errors or audio warnings.
  - **Visual polish (dev server, all pass):** glints on the park's pond; a note over him
    on a happy line and a "?" on a thinking one; the heart counter hops; walking out
    plays the heart wipe, which is gone once the screen is covered, and travel carries
    on. **With reduced motion:** no glints and no wipe (the plain fade), travel works.
  - **Production** (`/5YearsOfUs/` subpath): audio.json loads from the subpath, a new
    game starts at the club, no console errors.
  - **Screenshots** of all eleven chapters, the secret place, the emote, the wipe, the
    glints and the sound board were reviewed for consistency.
- **Iteration 21**: `npm run check` (type check, lint, format, 799 tests in 45 files,
  content validation: valid, no warnings) passes, and `npm run build` passes.
  - **Profiling (dev server, software-rendered Chromium):** arriving at Disneyland took
    16–22 s and Ohio State 14 s; a profile showed 8.9 s in `toDataURL` (the letter's
    envelope, in every place) and the rest waiting on the graphics process (canvases
    drawn a pixel at a time). After the fixes, first visits take 2.6–3.3 s, the title
    card's 1.5 s included, the same as second visits. Logic per frame: 0.2–0.5 ms
    median in every chapter.
  - **Memory:** textures grew 6 → 61 MB over the eleven chapters before; after, they
    peak at 33 MB and settle around 14–20 MB. In production, after six trips between
    Disneyland and the food street the heap read 56.1, 56.2, 56.2 MB and the page kept
    166 elements.
  - **Terrain:** every map's terrain and waves hash the same before and after the speed-up.
  - **Production** (`/5YearsOfUs/`, 6 checks, all pass): cold boot to the title in about
    1.1 s (10 files); Continue, then all ten other chapters through the chapter map with
    the arrow keys; back and forth six times; no missing files, no errors or warnings.
    The first run of this found the garden bug (stuck leaving the garden before the
    secret path opened); fixed and checked again from every way out of the garden.
  - **Controls (dev server, 35 checks, all pass):** keyboard only (walking, talking,
    paging, menu, settings, music volume reaching the music bus, Mute silencing the
    master bus, backing out, reload and Continue to the same spot with the settings
    kept); touch only at 844×390 and 390×844 (joystick, action button, tapping through
    dialogue, pause button, Settings, volume arrows, Mute, and the 12 px ✕ taking a tap
    outside its drawn box).
  - **Touch buttons on a portrait phone** (8 checks, all pass): the meal's Stop, the
    photo wall's ✕ and the rally's Stop each take a tap just outside their drawn box and
    do their job; a Stop tapped while the court fades in ends the rally once ready.
  - **Leaving in unusual states** (10 checks, all pass): with the kitten following,
    walking together, mid-rally and with a dialogue open; no errors, nothing left behind.
  - **Earlier scripts rerun, all pass:** the ending with the card and the letter (9), the
    secret ending (21), the stars, kitten and hidden photo (13), and audio (18).
  - **Corner nudging:** from 2 px over either corner of a lamp post, walking up slips her
    past (left and right), facing up; dead center she stops.
  - **Thumbnails:** a 1200 × 800 photo is copied at 200 × 133 and reused; a small photo is
    used as is; a missing photo's frame shows the placeholder.
  - **Touch targets** audited at 844×390, 390×844 and 667×375; screenshots of the rally
    ring (far and in the window), portrait screens, Newport after its pictures were let
    go, and the envelope were reviewed.
- **Iteration 22**: `npm run check` (type check, lint, format, 800 tests in 45 files,
  content validation: valid) passes, and `npm run build` passes.
  - **Clean copy, as GitHub would build it** (a fresh checkout of what git tracks, then
    `npm ci`): `npm run validate` and `npm run build` pass; `dist/` is 75 files, 2.9 MB,
    with no absolute URLs, no sandbox, no keys or tokens, no personal details, and
    `noindex` in the page.
  - **Production from `/5YearsOfUs/`** (on that copy and on the project's own build):
    all checks pass: boot in about 1.1 s (10 files), every chapter through the chapter
    map, six trips back and forth with the heap level (56.1, 56.2, 56.2 MB), no missing
    files, errors or warnings.
  - **A real photo**: a 1200 × 800 photo added to the club's memory shows in the viewer
    from the subpath; the memory is saved, survives a reload, and its journal thumbnail
    is made.
  - **Personalized copy**: with all 298 text placeholders and every photo filled in, the
    validator reports 0 placeholders, all 800 tests pass and the format check passes
    (5 tests failed before the fix).
  - **Private copy**: `build:private` puts the private files over the build in
    `dist-private/` (not its README or hidden files; the sandbox left out);
    `validate:private` names private files in its messages; `dev:private` serves the
    private letter and refuses `../` paths; `preview:private` serves the copy.
  - **"Adding a memory" followed step by step** on a copy: the validator flagged only the
    missing photo, then reported valid.
  - **Links**: every link in README, CONTENT_GUIDE, docs/ and private/README resolves.
- **Iteration 23**: `npm run check` (type check, lint, format, 819 tests in 46 files,
  content validation: valid) passes, and `npm run build` passes.
  - **New tests** (`tests/areaMap.test.ts`, 19): every memory in every place has a spot
    on its map; spots for areas, people and buildings; one name per region, inside the
    map; region lookup; fitting and the closer scale; panning kept inside the picture;
    names kept apart and off her; markers kept whole; compass directions and distance
    words; nearest required memory before extras; the region named only when it isn't
    hers; "very close"; a personal hint first; the circle near but not on the memory;
    everything found, no memories, and him at the garden; the `hint` field read for
    memories, dropped when empty, warned about elsewhere and when long. Menu keys: Z
    and H.
  - **In the game (dev server, about 70 checks, all pass):** at Ohio State with two of
    four memories found, the pause menu reads Resume, Area Map, Hint, Memory Journal,
    Chapter Map, Settings, Main Menu; the map is drawn (259 colors sampled), fits whole
    (206 × 168), shows her head in sight, exactly two gold hearts, the way back and a
    locked way forward, nine area names apart and inside, "2/4 found", and no hint until
    asked; H adds the line and the circle; Z looks closer (608 × 496) and the arrows
    pan; Z returns; Esc goes back to the menu, and Hint opens the map with the hint
    showing; after closing, she walks. The club, Disneyland, the zoo, Newport, the food
    street and the garden each open with a hint, exits, names apart and inside (also
    closer, and after panning), and fit on screen. The rink with both memories found
    says so with no circle and an open way forward; the garden with the path open shows
    the stair's arrow. No errors anywhere.
  - **Touch** at 844×390 and 390×844 (all pass): the map opens from a tap, the key line
    hides and the two buttons show, Hint and Closer work, each button takes its own taps
    (on a portrait phone the stacked buttons' tap areas overlapped: now side by side), a
    drag pans, ✕ closes. The pause menu on a portrait phone now shows all seven items
    (it cut off Settings and Main Menu before the two columns).
  - **Production** (`/5YearsOfUs/`): the earlier production checks all pass (boot, every
    chapter, six trips with the heap level at 56.7–56.9 MB, no missing files, errors or
    warnings); Area Map and Hint open from Continue at Disneyland, and opening the map
    six times keeps the heap level (16.6–17.1 MB), so its big picture is let go.
  - **Earlier scripts**: the keyboard and touch controls (35 checks) pass, with the menu
    walked by label now that it has two more items.
  - **Screenshots** of Ohio State (whole, hint, closer), Disneyland (whole and closer),
    the zoo, the rink with everything found, the garden, and phones in both orientations
    were reviewed.
- **Iteration 24**: `npm run check` (type check, lint, format, 833 tests in 47 files,
  content validation: valid) passes, and `npm run build` passes.
  - **New tests** (`tests/route.test.ts`, 14): distances round a wall; the way never
    cuts a corner and ends at the exit; a start on a solid tile finds the nearest open
    one; five marks, 24 pixels apart, the first pointing the right way; marks stay put
    as she walks along and when she steps beside the way; straying two tiles works it
    out again; the way straightened into a few clear runs; the strip behind a prop kept
    out of straight runs; no marks at the exit; every chapter has a way from every tile
    she can reach, with five marks from the farthest one; the art's eight directions and
    its sheet; `wayTrail` on by default and checked when loaded.
  - **In the game (dev server, 32 checks, all pass):** at Ohio State, no trail before the
    chapter is done; once the way opens, five marks fade in, faint (alpha 0.45–0.8 with
    the glow), the glow moves along them, none under her own sprite; walking along and
    stepping aside keeps the marks ahead where they were; at the exit none are left;
    back on the way they return; locked input fades them, free again brings them back.
    Settings shows "Show the way", On, with its hint, and the panel fits; ← turns it off
    (saved), the trail fades, and it's still off after a reload. Finished Disneyland,
    food street, zoo, rink, Newport and UCSD each show five marks (Disneyland's and the
    food street's nights with the gold copy); the garden shows none; with reduced motion
    the glow stands still. No errors anywhere. Close-up screenshots in six places were
    checked by eye; that is how the steps along the grid, the marks behind a map board
    and the first mark under her head were found and fixed.
  - **Touch** at 844×390 and 390×844 (all pass): the earlier touch checks, plus the
    settings list (all rows fit at 844×390; at 390×844 a finger swipe scrolls the list
    and the panel stays put); "Show the way" in view, taking its own taps, off and on.
    Measured: at 390×844, 5 of 9 rows show; at 360×640, 4; at 844×390, all 9 with no
    scrolling. Arrow keys keep the chosen row wholly in view on all three.
  - **Production** (`/5YearsOfUs/`): the earlier production checks and the area map's
    production checks all pass on a fresh build.
- **Iteration 25**: `npm run check` (type check, lint, format, 835 tests in 47 files,
  content validation: valid, 14 required memories in chapter 10) passes, and
  `npm run build` passes.
  - **Tests** (`tests/food.test.ts`, rewritten for the new map): the new prop kinds are
    registered with art; letter room equals what the art can hold; the six fronts are
    one size with the vent where the steam starts, and all look different; signs grow
    with a second line; the new walls are solid and floors walkable; five lamplit rooms
    named as listed, each with a doorway; the rooms' fittings in the right rooms; the
    nine street places with their names on their signs and regions; the Korean stall
    under Korean BBQ; 14 required memories, titled; the meal at the kitchen's stove.
    `tests/areaMap.test.ts`: names step below a marker, above if below is taken, are
    left out if neither fits or would leave the picture, and never land on another name.
    `tests/audio.test.ts` and `tests/zoo.test.ts` cover the new floors' footsteps and the
    new glows.
  - **In the game (dev server, all checks pass):** the intro; 0/14 on the HUD; 110×30;
    27 steam and smoke vents; 11 lights on the way; 14 visitors. Him joins her. Each
    room entered by its door, in lamplight, its name shown. All 14 memories reached from
    where she'd stand and played (words, then photo), the HUD counting 1–14; the three
    first street places also from either end of their fronts; the looks' lines. The meal
    opens at the stove, four picks finish it, and it isn't counted. The area map with
    one memory left: 13 hearts, "13/14", the hint "A memory is waiting a long way to the
    east, around Mango Mango" with its ring, names apart and inside. The photo wall's
    eight photos; the gate shut and saying so; no trail yet. The last memory brings his
    line and the lanterns lighting one by one as the camera glides to the garden and
    back; then the trail leads to the gate; through it the lantern journey reaches the
    last chapter. No errors or warnings.
  - **Area maps everywhere** (the Iteration 23 checks, rerun after the names change):
    all pass; screenshots of Disneyland and the food street checked by eye.
  - **Production** (`/5YearsOfUs/`): Continue into chapter 10 (HUD 0/14, walking, the
    area map with its names and a hint, every file found, no errors), plus the earlier
    production and area map production checks: all pass on a fresh build.
  - **Screenshots** of each room, the street (three stretches, at night), the plaza, the
    photo wall, the garden, the meal, the area map (whole and closer), the finale and
    the trail were checked by eye.
