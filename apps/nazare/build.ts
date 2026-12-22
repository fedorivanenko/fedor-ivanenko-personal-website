// Turns content/ into a static file browser in dist/.
// `node build.ts` builds once; `--serve` rebuilds on every page request.
import { readFileSync } from "node:fs";
import { cp, mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import path from "node:path";
import { imageSize } from "image-size";
import { Marked } from "marked";
import { parse } from "yaml";
import { icons } from "./icons.ts";

const ROOT = import.meta.dirname;
const CONTENT = path.join(ROOT, "content");
const PUBLIC = path.join(ROOT, "public");
const DIST = path.join(ROOT, "dist");
const SITE = "https://nazare.engineering";
const NAME = "Nazare Engineering";

/** Describes the folder it is in: metadata, a title and free-form Markdown. */
const DESCRIPTION = ".folder.md";

/** `summary` and `date` are used by listings; any other key is shown as written. */
type Meta = { summary?: string; date?: string; [key: string]: string | undefined };

type Entry = {
  /** Documents and images open inside the tree; other files open directly. */
  kind: "directory" | "document" | "image" | "file";
  name: string;
  /** Where the entry opens. */
  url: string;
  /** The original file, for documents and files. */
  raw?: string;
  size?: number;
  title: string;
  meta: Meta;
  published: boolean;
  body?: string;
  children: Entry[];
};

const IMAGE = /\.(png|jpe?g|webp|gif|svg|avif)$/i;
const VIDEO = /\.(mp4|webm|mov)$/i;
const DATA = /\.(json|csv|xml|ya?ml)$/i;
const DOCUMENT = /\.(md|txt)$/i;

const escape = (text: string) =>
  text.replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] as string,
  );

function readMeta(
  source: string,
  file: string,
): { meta: Meta; published: boolean; body: string } {
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(source);
  if (!match) return { meta: {}, published: true, body: source };
  const { published = true, ...meta } = (parse(match[1]) ?? {}) as Record<string, unknown>;
  if (typeof published !== "boolean") {
    throw new Error(`${file}: published must be true or false`);
  }
  for (const [key, value] of Object.entries(meta)) {
    if (typeof value !== "string") {
      throw new Error(`${file}: metadata "${key}" must be text; quote it if needed`);
    }
  }
  if (typeof meta.date === "string" && !/^\d{4}(-\d{2}(-\d{2})?)?$/.test(meta.date)) {
    throw new Error(`${file}: date must be quoted YYYY, or YYYY-MM, or YYYY-MM-DD`);
  }
  return { meta: meta as Meta, published, body: source.slice(match[0].length) };
}

async function readEntry(file: string, url: string): Promise<Entry> {
  const name = path.basename(file);
  const raw = url + name;
  const { size } = await stat(file);
  if (IMAGE.test(name)) {
    const page = `${url}${name.replace(IMAGE, "")}/`;
    return { kind: "image", name, url: page, raw, size, title: name, meta: {}, published: true, children: [] };
  }
  if (!DOCUMENT.test(name)) {
    return { kind: "file", name, url: raw, raw, size, title: name, meta: {}, published: true, children: [] };
  }
  const source = await readFile(file, "utf8");
  const { meta, published, body } = name.endsWith(".md")
    ? readMeta(source, file)
    : { meta: {}, published: true, body: source };
  return {
    kind: "document",
    name,
    url: `${url}${name.replace(DOCUMENT, "")}/`,
    raw,
    size,
    title: /^# (.+)$/m.exec(body)?.[1] ?? name,
    meta,
    published,
    body,
    children: [],
  };
}

async function readDirectory(directory: string, url: string): Promise<Entry> {
  const files = await readdir(directory, { withFileTypes: true });
  const children = await Promise.all(
    files
      .filter((file) => !file.name.startsWith("."))
      .map((file) => {
        const child = path.join(directory, file.name);
        return file.isDirectory()
          ? readDirectory(child, `${url}${file.name}/`)
          : readEntry(child, url);
      }),
  );
  const source = path.join(directory, DESCRIPTION);
  const hasDescription = files.some((file) => file.name === DESCRIPTION);
  if (children.length === 0 && !hasDescription) throw new Error(`${directory} is empty`);
  const { meta, published, body } = hasDescription
    ? readMeta(await readFile(source, "utf8"), source)
    : { meta: {}, published: true, body: "" };
  const heading = /^\s*# (.+)(?:\r?\n|$)/.exec(body);
  return {
    kind: "directory",
    name: url === "/" ? "/" : `${path.basename(directory)}/`,
    url,
    title: heading?.[1] ?? (url === "/" ? NAME : path.basename(directory)),
    meta,
    published,
    body: body.slice(heading?.[0].length ?? 0).trim(),
    children: sortEntries(children.filter(isVisible)),
  };
}

function isVisible(entry: Entry) {
  // A folder whose contents are all unpublished has nothing left to show.
  const isEmpty = entry.kind === "directory" && !entry.children.length && !entry.body;
  return entry.published && !isEmpty;
}

function sortEntries(entries: Entry[]) {
  // Dated names (log entries) read newest first; everything else is alphabetical.
  const dated = (entry: Entry) => /^\d{4}-/.test(entry.name);
  return entries.sort(
    (a, b) =>
      Number(b.kind === "directory") - Number(a.kind === "directory") ||
      Number(dated(b)) - Number(dated(a)) ||
      (dated(a) ? b.name.localeCompare(a.name, "en") : a.name.localeCompare(b.name, "en")),
  );
}

const flatten = (entry: Entry): Entry[] => [entry, ...entry.children.flatMap(flatten)];

const icon = (name: keyof typeof icons) =>
  `<svg class="icon" width="20" height="20" viewBox="0 -960 960 960" aria-hidden="true"><path d="${icons[name]}"/></svg>`;

function entryIcon(entry: Entry) {
  if (entry.kind === "directory") return icon("folder");
  if (entry.kind === "image") return icon("image");
  if (VIDEO.test(entry.name)) return icon("movie");
  if (DATA.test(entry.name)) return icon("data");
  return icon(entry.kind === "document" ? "document" : "code");
}

function formatSize(bytes: number) {
  return bytes < 1000 ? `${bytes} B` : `${(bytes / 1000).toFixed(bytes < 10_000 ? 1 : 0)} kB`;
}

/** The dimensions let the browser reserve space before the image loads. */
function renderImage(raw: string, alt: string) {
  const { width, height } = imageSize(readFileSync(path.join(CONTENT, decodeURI(raw))));
  return `<img src="${escape(raw)}" alt="${escape(alt)}" width="${width}" height="${height}" loading="lazy">`;
}

function renderMarkdown(entry: Entry, base: string, urls: Map<string, string>) {
  // Links are written relative to the source file, as they would be on disk.
  const resolve = (href: string) => {
    if (/^([a-z][a-z\d+.-]*:|#)/i.test(href)) return { raw: href, page: href };
    const target = new URL(href, SITE + base);
    const url = urls.get(decodeURI(target.pathname));
    if (!url) throw new Error(`${entry.raw ?? base}: link to ${href}, which is missing or unpublished`);
    return { raw: target.pathname, page: url + target.hash };
  };
  const marked = new Marked({
    walkTokens(token) {
      if (token.type === "link") token.href = resolve(token.href).page;
    },
    renderer: {
      image: ({ href, text }) => {
        const { raw, page } = resolve(href);
        return `<a href="${escape(page)}">${renderImage(raw, text)}</a>`;
      },
    },
  });
  return marked.parse(entry.body ?? "", { async: false });
}

function renderText(entry: Entry) {
  const html = escape(entry.body ?? "").replace(
    /https?:\/\/[^\s<]+|[\w.+-]+@[\w-]+\.[\w.-]+\w/g,
    (match) => `<a href="${match.startsWith("http") ? match : `mailto:${match}`}">${match}</a>`,
  );
  return `<pre class="text">${html}</pre>`;
}

const inline = new Marked();

function renderMetadata({ summary: _, ...fields }: Meta) {
  const rows = Object.entries(fields).map(([key, value]) => {
    const label = key[0].toUpperCase() + key.slice(1).replaceAll("-", " ");
    return `<div><dt>${escape(label)}</dt><dd>${inline.parseInline(value ?? "", { async: false })}</dd></div>`;
  });
  return rows.length ? `<dl class="metadata">${rows.join("")}</dl>` : "";
}

/** The folder an entry is in. */
const parentOf = (url: string) => url.replace(/[^/]+\/$/, "");

const pageTitle = (entry: Entry) => (entry.url === "/" ? NAME : `${entry.title} — ${NAME}`);

function renderContent(entry: Entry, urls: Map<string, string>) {
  if (entry.kind === "image") return renderImage(entry.raw ?? "", "");
  if (entry.name.endsWith(".txt")) return renderText(entry);
  const base = entry.kind === "directory" ? entry.url : parentOf(entry.url);
  return entry.body ? renderMarkdown(entry, base, urls) : "";
}

/** `current` is the page's own address: every entry on the way to it is open. */
function renderRow(entry: Entry, depth: number, current: string, urls: Map<string, string>): string {
  const detail = entry.meta.date ?? (entry.size === undefined ? "" : formatSize(entry.size));
  const name = `<span class="name">${escape(entry.name)}</span>`;
  const cells = `<span class="summary">${escape(entry.meta.summary ?? "")}</span><span class="detail">${escape(detail)}</span>`;
  if (entry.kind === "file") {
    return `<li><div class="row"><a class="entry" href="${escape(entry.url)}">${entryIcon(entry)}${name}</a>${cells}</div></li>`;
  }

  const isDirectory = entry.kind === "directory";
  const symbol = isDirectory
    ? `<span class="closed">${icon("folder")}</span><span class="opened">${icon("folderOpen")}</span>`
    : entryIcon(entry);
  const content = renderContent(entry, urls);
  const prose = content && `<div class="content prose${isDirectory ? " description" : ""}">${content}</div>`;
  const metadata = renderMetadata(entry.meta);
  const original = `<p class="original"><a href="${escape(entry.raw ?? "")}">Original</a></p>`;
  const children = entry.children.map((child) => renderRow(child, depth + 1, current, urls));
  const contents = children.length
    ? `<ul aria-label="Contents of ${escape(entry.url)}">${children.join("\n")}</ul>`
    : "";
  return `<li><details data-url="${escape(entry.url)}" data-title="${escape(pageTitle(entry))}"${current.startsWith(entry.url) ? " open" : ""}><summary class="row"><span class="entry">${symbol}${name}</span>${cells}</summary>
<div style="--depth: ${depth + 1}">${isDirectory ? prose + metadata + contents : metadata + prose + original}</div></details></li>`;
}

/** Every address shows the whole tree, with the entry it names open. */
function renderPage(root: Entry, entry: Entry, urls: Map<string, string>) {
  const rows = root.children.map((child) => renderRow(child, 0, entry.url, urls));
  return page({
    title: pageTitle(entry),
    summary: entry.meta.summary,
    url: entry.url,
    main: `<main data-title="${escape(NAME)}">
<div class="prose intro"><h1>${escape(root.title)}</h1>${renderMarkdown(root, "/", urls)}</div>
<search class="search"><label><span aria-hidden="true">/</span><input type="text" placeholder="search" aria-label="Search" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go"></label><button type="button" value="-1" aria-label="Previous result" hidden>‹</button><output></output><button type="button" value="1" aria-label="Next result" hidden>›</button><button class="clear" type="button" aria-label="Clear search">[x]</button></search>
<ul class="listing" aria-label="Contents of /">${rows.join("\n")}</ul>
</main>
<script type="module" src="/router.js"></script>`,
  });
}

function page(options: { title: string; summary?: string; url?: string; main: string }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(options.title)}</title>
${options.summary ? `<meta name="description" content="${escape(options.summary)}">` : ""}
${options.url ? `<link rel="canonical" href="${SITE}${escape(options.url)}">` : ""}
<link rel="alternate" type="application/rss+xml" title="${NAME}" href="/feed.xml">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/style.css">
<noscript><style>.search { display: none; }</style></noscript>
</head>
<body>
${options.main}
</body>
</html>
`;
}

function renderFeed(entries: Entry[]) {
  const items = entries
    .filter((entry) => entry.kind !== "file" && entry.meta.date?.length === 10)
    .sort((a, b) => (b.meta.date as string).localeCompare(a.meta.date as string))
    .map((entry) => {
      const link = SITE + entry.url;
      return `<item><title>${escape(entry.title)}</title><link>${escape(link)}</link><guid>${escape(link)}</guid><pubDate>${new Date(`${entry.meta.date}T00:00:00Z`).toUTCString()}</pubDate><description>${escape(entry.meta.summary ?? "")}</description></item>`;
    });
  return `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0"><channel><title>${NAME}</title><link>${SITE}/</link><description>Software, agents, experiments and contributions.</description>
${items.join("\n")}
</channel></rss>
`;
}

async function build() {
  const root = await readDirectory(CONTENT, "/");
  const feed = renderFeed(flatten(root));
  root.children.push({
    kind: "file",
    name: "feed.xml",
    url: "/feed.xml",
    raw: "/feed.xml",
    size: Buffer.byteLength(feed),
    title: "feed.xml",
    meta: { summary: "RSS feed of dated work" },
    published: true,
    children: [],
  });

  const entries = flatten(root);
  const urls = new Map<string, string>();
  const pages = new Set<string>();
  for (const entry of entries) {
    urls.set(entry.url, entry.url);
    if (entry.raw) urls.set(entry.raw, entry.url);
    if (entry.kind === "file") continue;
    if (pages.has(entry.url)) throw new Error(`Two entries publish to ${entry.url}`);
    pages.add(entry.url);
  }

  const output = new Map<string, string>([["/feed.xml", feed]]);
  for (const entry of entries) {
    if (entry.kind !== "file") output.set(`${entry.url}index.html`, renderPage(root, entry, urls));
  }
  output.set(
    "/404.html",
    page({
      title: `Not found — ${NAME}`,
      main: `<main class="prose"><h1>No such file or directory</h1><p><a href="/">Back to the root directory</a></p></main>`,
    }),
  );

  // Render everything first, so a content error leaves the last good build in place.
  await rm(DIST, { recursive: true, force: true });
  await cp(PUBLIC, DIST, { recursive: true });
  for (const { raw } of entries) {
    if (!raw || output.has(raw)) continue;
    await mkdir(path.dirname(path.join(DIST, raw)), { recursive: true });
    await cp(path.join(CONTENT, raw), path.join(DIST, raw));
  }
  for (const [url, html] of output) {
    const file = path.join(DIST, url);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, html);
  }
  return pages.size;
}

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".md": "text/plain; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
};

function serve(port: number) {
  const handle = async (request: IncomingMessage, response: ServerResponse) => {
    try {
      const { pathname } = new URL(request.url ?? "/", "http://localhost");
      if (pathname.endsWith("/")) await build();
      let file = path.join(DIST, path.normalize(decodeURIComponent(pathname)));
      if (pathname.endsWith("/")) file = path.join(file, "index.html");
      let status = 200;
      let body = await readFile(file).catch(() => undefined);
      if (!body) {
        const isDirectory = await stat(file).then((info) => info.isDirectory(), () => false);
        if (isDirectory) {
          response.writeHead(308, { location: `${pathname}/` }).end();
          return;
        }
        status = 404;
        file = path.join(DIST, "404.html");
        body = await readFile(file);
      }
      response.writeHead(status, {
        "cache-control": "no-cache",
        "content-type": TYPES[path.extname(file)] ?? "application/octet-stream",
      });
      response.end(body);
    } catch (error) {
      console.error(error);
      response.writeHead(500, { "content-type": "text/plain" }).end(String(error));
    }
  };
  // One request at a time, so none reads dist/ while another rebuilds it.
  let queue = Promise.resolve();
  createServer((request, response) => {
    queue = queue.then(() => handle(request, response));
  }).listen(port, "localhost", () => console.log(`http://localhost:${port}`));
}

console.log(`Built ${await build()} pages`);
if (process.argv.includes("--serve")) serve(Number(process.env.PORT ?? 3001));
