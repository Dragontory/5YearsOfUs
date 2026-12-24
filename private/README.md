# Private content

Files you put in this folder are **never committed to git, pushed to GitHub or
published**. They are only in the private copy of the game that you build and open on
your own computer. (Git ignores everything here except this README.)

Put a file here at the **same path it has under `public/`**, and in the private copy it
replaces that file. New files are added. For example:

```text
private/
└── content/
    └── locations/
        └── 11-anniversary/
            ├── letter.json        replaces public/content/locations/11-anniversary/letter.json
            └── photos/
                ├── letter-1.jpg   the real scanned pages, listed in that letter.json
                └── letter-2.jpg
```

Meanwhile the public files can keep their placeholders, or a gentler version.

| Command                    | What it does                                                      |
| -------------------------- | ----------------------------------------------------------------- |
| `npm run dev:private`      | The dev server with these files in (<http://localhost:5173>).     |
| `npm run validate:private` | Checks the content with these files in.                           |
| `npm run build:private`    | Builds the private copy into `dist-private/` (also never pushed). |
| `npm run preview:private`  | Plays that build (<http://localhost:4173>).                       |

Everything about it, including how to open the private copy on another computer, is in
[docs/deployment.md](../docs/deployment.md#a-private-copy).

**Keep a backup** of this folder somewhere safe (a USB stick, your own cloud storage):
since it's not on GitHub, deleting the project folder deletes it too.
