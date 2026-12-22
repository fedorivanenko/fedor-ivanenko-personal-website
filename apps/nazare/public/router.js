// The address holds everything that is open, folders and files alike:
//   /software/kbs/                      that entry and the folders around it
//   /?open=collabs,collabs/alkamind,CONTACT        any other combination
import { isOpen, settle, toggle } from "/motion.js";

const main = document.querySelector("main");
const entries = new Map(
  [...document.querySelectorAll("details[data-url]")].map((entry) => [entry.dataset.url, entry]),
);

const openEntries = () => [...entries.keys()].filter((url) => isOpen(entries.get(url)));
/** The entry at a URL and the folders around it. */
const pathTo = (url) => [...entries.keys()].filter((entry) => url.startsWith(entry));

function setOpen(urls) {
  settle();
  for (const [url, entry] of entries) entry.open = urls.includes(url);
}

function readAddress() {
  const open = new URLSearchParams(location.search).get("open");
  setOpen(open === null ? pathTo(location.pathname) : open.split(",").map((name) => `/${name}/`));
}

/** The entry whose own path describes everything that is open, if there is one. */
function single() {
  const open = openEntries();
  const last = open.at(-1);
  return last && open.join() === pathTo(last).join() ? last : undefined;
}

function updateTitle() {
  document.title = (entries.get(single()) ?? main).dataset.title;
}

function writeAddress() {
  const names = openEntries().map((url) =>
    url.slice(1, -1).split("/").map(encodeURIComponent).join("/"),
  );
  const address = single() ?? (names.length ? `/?open=${names.join(",")}` : "/");
  if (address !== location.pathname + location.search) history.pushState(null, "", address);
  updateTitle();
}

document.addEventListener("click", (event) => {
  if (event.defaultPrevented || event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

  const row = event.target.closest("summary");
  if (row) {
    event.preventDefault();
    toggle(row.parentElement);
    writeAddress();
    return;
  }

  const link = event.target.closest("a[href]");
  if (!link || link.origin !== location.origin || link.hash) return;
  const url = link.pathname;
  if (url !== "/" && !entries.has(url)) return;
  event.preventDefault();
  setOpen(url === "/" ? [] : [...openEntries(), ...pathTo(url)]);
  writeAddress();
  entries.get(url)?.scrollIntoView({ block: "nearest" });
});

addEventListener("popstate", () => {
  readAddress();
  updateTitle();
});

readAddress();
updateTitle();
entries.get(location.pathname)?.scrollIntoView({ block: "nearest" });
