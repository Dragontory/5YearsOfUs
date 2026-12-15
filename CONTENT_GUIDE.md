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
- [Characters](#characters)
- [Chapters, dialogue and memories](#chapters-dialogue-and-memories)
- [Photos](#photos)
- [The anniversary card](#the-anniversary-card)
- [Hidden stars and the secret ending](#hidden-stars-and-the-secret-ending)
- [Checking your content](#checking-your-content)
- [Privacy](#privacy)
- [Troubleshooting](#troubleshooting)

## Where everything lives

```text
public/content/
├── game-config.json             Game title and anniversary date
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
│       ├── letter.json          The anniversary card
│       └── photos/
├── secrets/
│   ├── secrets.json             Hidden star messages and the secret ending
│   └── photos/
└── sandbox/                     The development test area (not part of the story)
```

**Don't rename the chapter folders.** The game finds each chapter by its folder name, and
the validator warns if a folder doesn't match.

## Seeing your changes

- **While developing** (`npm run dev`): save the file and reload the page.
- **On the published site:** once automatic deployment is set up (Iteration 22), commit
  and push, and the change goes live a minute or two later. Content files are read when
  the game starts, so editing them in an already built `dist/` folder works too, without
  rebuilding.

Right now only the sandbox is playable. Each chapter's content becomes playable when that
chapter is built (Iterations 8–18). Until then, `npm run validate` checks it, and you can
try out text and photos in `public/content/sandbox/content.json`.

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
  "anniversaryDate": "[INSERT ANNIVERSARY DATE]"
}
```

- `title` appears in the browser tab now, and on the title screen from Iteration 7.
- `anniversaryDate` is written however you like ("June 1, 2021", "1.6.2021", "five years
  ago today") and appears on the anniversary card.

## Characters

`public/content/characters.json` has one entry per character. `her` (the player) and `him`
(the companion) are required. You can add others, such as a friend or a pet's owner, with
any lowercase id.

```json
"her": {
  "name": "[HER NAME]",
  "appearance": {
    "body": "female",
    "skin": "#f3cfae",
    "eyes": "#2b1d2a",
    "hair": { "style": "long", "color": "#3b2c3e" },
    "top": { "style": "sweater", "color": "#ee9fb3" },
    "bottom": { "style": "skirt", "color": "#6f7fbf" },
    "shoes": "#6b4a48"
  }
}
```

| Field          | Options                                                         |
| -------------- | --------------------------------------------------------------- |
| `name`         | Shown in dialogue. Any text.                                    |
| `body`         | `female` (26 px tall) or `male` (28 px tall)                    |
| `hair.style`   | `long`, `bob`, `short`, `fluffy`                                |
| `top.style`    | `sweater` (long sleeves) or `tee`                               |
| `bottom.style` | `pants`, `skirt`, `shorts`                                      |
| colors         | Hex colors like `"#e98ea4"`. Shading is generated automatically |

**Preview:** run `npm run dev` and open <http://localhost:5173/dev/characters.html>. It
shows both characters walking in every direction, a height comparison, every hairstyle
and every portrait expression. Reload it after saving.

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
- **`intro`**: narration when the chapter begins (from Iteration 6).
- **`interactions`**: everything the player can examine or talk to in this place.

### Interactions

| Field   | Meaning                                                                         |
| ------- | ------------------------------------------------------------------------------- |
| `id`    | Name used by the chapter's map. Lowercase letters, digits and dashes            |
| `type`  | `"memory"` (goes in the memory journal) or `"object"` (default)                 |
| `title` | Memory title (memories only)                                                    |
| `date`  | Memory date label, written any way you like (memories only, optional)           |
| `icon`  | Bubble shown above it: `talk`, `read`, `inspect` or `memory` (usually leave it) |
| `steps` | What happens, in order                                                          |

**Keep the existing ids.** When a chapter's map is built, every interaction gets a place
on it by id. You can add new interactions at any time; the validator warns about any
that do not have a place on the map yet.

Memories become journal entries (Iteration 7): their title, date, photos and dialogue
text are collected automatically.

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
  on phones. The validator warns about files over 3 MB.
- **Any shape works**: portrait, landscape and panoramas are all fitted into the frame.
  Photos are shown at full quality and never pixelated.
- **`caption`** is shown under the photo; keep it to a sentence or two. **`alt`** is an
  optional description for screen readers.
- **Not ready yet?** Keep a placeholder label like `"[INSERT PHOTO FROM THE BEACH]"`:
  the game shows a friendly "photo coming soon" card. A wrong path shows the same card,
  plus the path in development builds.
- **A photo used in several places** can live in one spot and be referenced from the
  `public/` folder with a leading slash: `"/content/shared/us.jpg"`.

## The anniversary card

`public/content/locations/11-anniversary/letter.json`. The card itself is built in
Iteration 18; its content can be written now.

```json
{
  "title": "Happy 5 Years!",
  "headline": "[INSERT CARD HEADLINE]",
  "letter": ["First paragraph.", "Second paragraph.", "As many as you like."],
  "photos": [{ "src": "photos/us.jpg", "caption": "[INSERT CAPTION]" }],
  "signature": "[INSERT SIGNATURE]"
}
```

Each entry in `letter` is one paragraph; the card will scroll for long letters. Photos go in the
`11-anniversary/photos/` folder. The date on the card is `anniversaryDate` from
`game-config.json`.

## Hidden stars and the secret ending

`public/content/secrets/secrets.json`. Used from Iteration 19.

```json
{
  "stars": [
    { "id": "star-1", "message": "[INSERT MESSAGE FOR STAR 1]" },
    { "id": "star-2", "message": "…" }
  ],
  "nextChapter": {
    "title": "The Next Chapter",
    "pages": ["[INSERT SECRET MESSAGE ABOUT OUR FUTURE]", "Another page."],
    "photos": [{ "src": "photos/hidden.jpg" }],
    "closing": ["This is not the end.", "Our adventure continues..."]
  }
}
```

- There are five stars, one per year. Change their `message`s, but keep the ids: each
  star is placed in a chapter by id.
- `pages` is the secret message in the open book; `closing` is shown after it.
- Hidden photos go in `secrets/photos/`.

> **"Secret" means hidden in the game, not private.** Anyone who has the site's address
> can open this file directly. See [Privacy](#privacy).

## Checking your content

```bash
npm run validate
```

The validator reads every content file, without starting the game, and reports:

- JSON mistakes (with the line and column), missing or misspelled fields, and unknown
  options, with "did you mean …?" suggestions;
- duplicate ids, and links between maps and content that don't match;
- photos that are missing, wrongly capitalized, in an unsupported format, very large, or
  sitting in a `photos/` folder without being used;
- a per-chapter summary, and how many `[INSERT …]` placeholders are left in each file.

**Errors** mean something will be skipped in the game; fix them. **Warnings** are worth a
look but harmless. `npm run check` runs the validator too.

While the game runs in development, the dev overlay (top left) shows `content: OK` or the
number of problems, and the browser console (F12) lists them.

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

Deployment options, including keeping things more private, are covered in Iteration 22.

## Troubleshooting

| What you see                                   | What to do                                                                      |
| ---------------------------------------------- | ------------------------------------------------------------------------------- |
| `This file is not valid JSON (… line 12 …)`    | Look near that line for a missing or extra comma, quote or bracket.             |
| `Photo not found`                              | Check the file name and folder; `src` is relative to the content.json's folder. |
| `capitalization must match exactly`            | Rename the file or fix `src` so the letters match exactly.                      |
| `Unknown field "captoin" is ignored`           | A typo in a field name; use the suggested spelling.                             |
| `"hm" is not a character id`                   | A typo in `speaker`; use `her`, `him` or another id from characters.json.       |
| `is not placed on the map`                     | The interaction has no place on the chapter's map yet, so it can't be found.    |
| A "photo coming soon" card instead of my photo | The `src` is still a placeholder or the path is wrong. Run `npm run validate`.  |
| A name shows as `[HER NAME]`                   | Set `name` in `characters.json`.                                                |
