# Publishing the game

The game is a static website: a folder of files, with no server, database, accounts or
API keys. GitHub Pages hosts it for free at an address like
`https://<your-username>.github.io/5YearsOfUs/`, and a GitHub Actions workflow publishes
it every time you push.

**Read [Privacy](#privacy) before publishing anything personal.** Everything published
is public. If some of it should stay private, see [A private copy](#a-private-copy).

- [How publishing works](#how-publishing-works)
- [First-time setup](#first-time-setup)
- [Updating the game](#updating-the-game)
- [When a run fails](#when-a-run-fails)
- [Checking the published game](#checking-the-published-game)
- [Privacy](#privacy)
- [A private copy](#a-private-copy)
- [Good to know](#good-to-know)

## How publishing works

`.github/workflows/deploy.yml` runs on every push to `main` (and whenever you start it
from the Actions tab). It:

1. checks that GitHub Pages is set up for the repository;
2. installs the exact versions in `package-lock.json` (`npm ci`);
3. **checks the content** (`npm run validate`): if anything has an error, such as a
   missing photo or broken JSON, the run stops here and **the live site stays as it
   was**;
4. builds the game (`npm run build`, the same as on your computer);
5. uploads `dist/` and publishes it.

It takes a minute or two. The game uses relative paths throughout, so the same build
works at the project address (`/5YearsOfUs/`), at a custom domain, or locally.

## First-time setup

1. **Put the project on GitHub**, in a repository named `5YearsOfUs` (any name works;
   it becomes the last part of the address). With a free GitHub account, Pages needs a
   **public** repository; with GitHub Pro the repository can be private, but the
   published site is still public. See [Privacy](#privacy).

   ```bash
   git remote add origin git@github.com:<your-username>/5YearsOfUs.git   # once
   git push -u origin main
   ```

2. **Turn on Pages:** on GitHub, open the repository's **Settings → Pages**, and under
   **Build and deployment → Source** choose **GitHub Actions**. (Nothing else on that
   page needs changing.)
3. **Publish:** open the **Actions** tab. If a "Deploy to GitHub Pages" run already
   failed because Pages wasn't on yet, open it and choose **Re-run all jobs**; otherwise
   choose **Deploy to GitHub Pages → Run workflow**, or simply push again.
4. When the run shows a green ✓, the address is on the run's summary page (under
   **deploy**) and in **Settings → Pages**. Open it on a laptop and a phone.

## Updating the game

Edit, commit and push to `main`: the change is live a couple of minutes later. Browsers
may keep the previous version for up to about 10 minutes (GitHub Pages caching); reload
to see it sooner.

Her saved progress is kept across updates: it lives in her browser, not on the site.
New memories you add simply appear as not found yet.

Before pushing, it's worth running `npm run validate` (and `npm run build && npm run
preview` to play the built game) on your computer: it's the same check the workflow
makes.

## When a run fails

GitHub shows a red ✗ in the Actions tab (and emails you). Open the run and the failed
step:

| Failed step                  | What it means and what to do                                                                                                                  |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Check GitHub Pages is set up | Pages isn't set to GitHub Actions yet: see step 2 above, then re-run.                                                                         |
| Install dependencies         | Usually temporary (a network problem): re-run. If `package-lock.json` was deleted or edited by hand, run `npm install` locally and commit it. |
| Check the content            | The log lists each error with its file and field, exactly like `npm run validate`. Fix them (CONTENT_GUIDE, Troubleshooting) and push again.  |
| Build the game               | A code error: only after changing TypeScript. Run `npm run check` locally.                                                                    |
| Publish                      | Usually temporary: re-run. If it says the branch isn't allowed, check **Settings → Environments → github-pages** allows `main`.               |

Nothing is published by a failed run, so the game she sees is never half-updated.

## Checking the published game

- Start a new game, play a little, reload and choose **Continue Adventure**: it should
  pick up where you left off.
- Open a memory with a photo, and the journal.
- On a phone: turn it sideways, try the joystick and the action button.
- If something is missing, open the browser's developer console (on a laptop): a file
  that can't be found shows as a 404 with its address. Remember that capitalization
  matters on the published site (`Photo.JPG` is not `photo.jpg`); `npm run validate`
  catches this.

## Privacy

**Everything published with GitHub Pages is public.** Anyone who has the address can
play the game, and can also download every file directly: the photos, the scans of a
handwritten letter, the anniversary card, the "secret" ending's words in
`secrets.json`, and any recordings. Hidden in the game is not the same as private.

- **The repository is public too** (with a free account): every file, and **its whole
  history**, can be read on GitHub. Deleting a photo later removes it from the site, but
  not from the repository's history or from anyone who already downloaded it. Removing
  something from history means rewriting it (for example with `git filter-repo`) and
  force-pushing, which is awkward; it's far easier never to commit it.
- **Search engines are asked not to list the game** (a `noindex` tag in `index.html`),
  but that's a request, not a lock: anyone with the link can open it and share it.
- **Phone photos contain hidden GPS location data.** Remove it before adding a photo
  (CONTENT_GUIDE, Privacy, explains how).
- Leave out addresses, phone numbers and other identifying details in text and captions.

Decide for each thing whether you're comfortable with it being public. For anything
that isn't, use the private copy below: a version of the game with your private files
in it, which is never pushed or published.

## A private copy

The folder `private/` is ignored by git: nothing in it is ever committed, pushed or
published. Put a file there at the **same path it has under `public/`**, and in the
private copy it replaces the public one (new files are added). For example, to keep your
real handwritten letter private:

```text
private/content/locations/11-anniversary/letter.json        your real letter.json
private/content/locations/11-anniversary/photos/letter-1.jpg
private/content/locations/11-anniversary/photos/letter-2.jpg
```

The public `letter.json` can keep its placeholders (the published game then shows the
"photo coming soon" pages), or have the `handwritten` block removed, so the published
game simply has no handwritten letter.

| Command                    | What it does                                                 |
| -------------------------- | ------------------------------------------------------------ |
| `npm run dev:private`      | Develop with the private files in (<http://localhost:5173>). |
| `npm run validate:private` | Check the content with the private files in.                 |
| `npm run build:private`    | Build the private copy into `dist-private/` (never pushed).  |
| `npm run preview:private`  | Play that build on this computer (<http://localhost:4173>).  |

**Playing the private copy:**

- **On your computer:** `npm run build:private`, then `npm run preview:private`, and
  open <http://localhost:4173>.
- **On a phone on the same Wi-Fi:** `npm run preview:private -- --host` also prints a
  **Network** address (like `http://192.168.1.20:4173`); open it on the phone while
  your computer keeps running the command. Anyone on that Wi-Fi network could open it
  too, so do this at home.
- **On another computer**, without the project: copy the `dist-private/` folder (a USB
  stick works) and serve it with any simple web server from inside the folder, for
  example `python3 -m http.server 8000`, then open <http://localhost:8000>. Opening
  `index.html` by double-clicking doesn't work: browsers don't let a page read the
  game's content files from the disk directly.

Progress in the private copy is separate from the published game's (browsers keep saves
per address).

**Keep a backup of `private/`** (a USB stick, your own cloud storage): it isn't on
GitHub, so deleting the project folder deletes it too.

If you'd rather publish nothing at all, skip GitHub Pages entirely: keep the repository
private (or don't push it), and play the game with `npm run build` and
`npm run preview`, or with the private copy as above.

## Good to know

- **Saves live in the browser**, per browser and per device: progress on her phone
  doesn't carry over to a laptop, and a private/incognito window forgets it when
  closed. All of your `github.io` project sites share one browser storage; this game's
  save has its own name (`5yearsofus:save`), so it never mixes with another site's.
- **A custom domain** (Settings → Pages → Custom domain) works without changes, since
  every path is relative.
- **What's published:** only `dist/`, built from the repository: the game, the content
  and the maps. Development pages, the dev overlay, the test sandbox and `private/` are
  not in it.
- **Size:** the first visit downloads about 550 KB compressed (Phaser and the game) plus
  the content files; photos load only when shown. Keep photos around 2000 px on the long
  side (`npm run validate` warns above 3 MB).
