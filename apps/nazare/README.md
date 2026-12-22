# nazare.engineering (draft)

A static file browser. `build.ts` turns `content/` into HTML in `dist/`, `public/router.js` keeps the address and the tree in step, and `public/motion.js` animates opening and closing.

```bash
pnpm --filter nazare dev    # http://localhost:3001, rebuilds on page load
pnpm --filter nazare build  # writes dist/
```

Needs Node 22.18 or later, which runs `build.ts` directly.

## Routes

Folders and files expand inside one tree, and the address holds everything that is open:

- `/software/kbs/` opens that entry and the folders around it.
- `/?open=collabs,collabs/alkamind,CONTACT` lists any other combination.

Opening and closing things updates the address and adds a history entry, so a copied link or a reload restores the same view. Each path is built as a static page that contains the whole tree, so paths work without the script; `open` needs it.

## Content

- Directories in `content/` are directories on the site.
- `.md`, `.txt` and image files get a page at their name without the extension. All originals are published too.
- Markdown files may start with YAML metadata. `summary` and `date` (`YYYY`, `YYYY-MM` or `YYYY-MM-DD`) appear in listings. Any other key, such as `stack` or `with`, is shown as written; values are text and may contain Markdown links with full URLs.
- `.folder.md` describes the folder it is in: metadata, a `# Title`, then free-form Markdown. It is shown when the folder is opened and is not listed or published as a file. The one in `content/` introduces the homepage.
- `published: false` hides a Markdown file, or a folder and everything in it, from the site and the local preview. It remains readable in the Git repository.
- Documents with a full date appear in `feed.xml`.
- Write links relative to the file. Broken internal links fail the build.
- Directories with neither files nor a `.folder.md` fail the build. Add a category when there is work to put in it.
