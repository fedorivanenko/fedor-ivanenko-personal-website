This repository now uses a lightweight [Turborepo](https://turbo.build/repo) setup so multiple apps/packages can live side-by-side. The existing Next.js site lives in `apps/web`.

## Getting Started

Install dependencies (pnpm is recommended for workspaces):

```bash
pnpm install
```

Run any pipeline target through Turbo:

```bash
pnpm dev    # turbo run dev --filter=web
pnpm build  # turbo run build
pnpm lint   # turbo run lint
pnpm start  # turbo run start --filter=web
```

Open [http://localhost:3000](http://localhost:3000) after running `pnpm dev` to see the site.

## Where to make changes

- `apps/web/app/`: Next.js routes and layouts. App styles live in `globals.css`, grouped by feature. Keep runtime coordinates and transforms in the components that calculate them.
- `apps/web/components/canvas/`: interactive homepage. `useCanvasTree` owns selection and folder expansion; `useCanvasViewport` owns pan, zoom, and fit. The tree, toolbar, and document windows render separately.
- `apps/web/content/fedor/`: public canvas content. Add directories for folders and `.md` files for document cards; no registration needed. To sort siblings manually, add a `.order` file in their folder: one exact filename or directory name per line, top to bottom. Unlisted items follow alphabetically. Set card `title` and `subtitle` in YAML frontmatter at the top of a document (see `about.md`), or in a `.folder.yaml` inside a folder. Both fields are optional. Without metadata the title comes from the filename; the legacy opening `> summary` is still supported. The window renders CommonMark and GitHub-flavored Markdown (tables, task lists, strikethrough and autolinks). Raw HTML is disabled. Refresh in development; rebuild to publish.
- `apps/web/components/layout/` and `apps/web/components/ui/`: shared site components.
- `apps/nazare/`: draft of nazare.engineering, a static file browser. See its own README.
- `packages/`: standalone libraries; keep their styling independent of the web app.

## Contact form

Configure these encrypted environment variables in Vercel and local development:

```text
RESEND_API_KEY
CONTACT_FROM_EMAIL
CONTACT_TO_EMAIL
```

`CONTACT_FROM_EMAIL` must use a Resend-verified sending domain. Recipient and sender addresses remain server-only. BotID Basic protects `POST /api/contact`; for another abuse-control layer, add a Vercel Firewall rate-limit rule for that route.
