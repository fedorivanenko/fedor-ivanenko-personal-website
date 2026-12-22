// The address holds everything that is open, folders and files alike:
//   /software/kbs/                      that entry and the folders around it
//   /?open=collabs,collabs/alkamind,CONTACT        any other combination
// A search is added as `q`, and `result` when it is not at the first one.
// Folders that are only open to reveal a result are not part of the address;
// they follow from the search.
import { isOpen, settle, toggle } from "/motion.js";
import { currentIndex, currentRow, search, step } from "/search.js";

const main = document.querySelector("main");
const input = document.querySelector(".search input");
const entries = new Map(
  [...document.querySelectorAll("details[data-url]")].map((entry) => [entry.dataset.url, entry]),
);

const openEntries = () =>
  [...entries.keys()].filter((url) => {
    const entry = entries.get(url);
    return isOpen(entry) && !entry.hasAttribute("data-revealed");
  });
/** The entry at a URL and the folders around it. */
const pathTo = (url) => [...entries.keys()].filter((entry) => url.startsWith(entry));

function setOpen(urls) {
  settle();
  for (const [url, entry] of entries) entry.open = urls.includes(url);
}

function readAddress() {
  const params = new URLSearchParams(location.search);
  const open = params.get("open");
  const query = params.get("q") ?? "";
  search("");
  setOpen(open === null ? pathTo(location.pathname) : open.split(",").map((name) => `/${name}/`));
  input.value = query;
  search(query, Number(params.get("result") ?? 1) - 1);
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

function writeAddress(method = "pushState") {
  const names = openEntries().map((url) =>
    url.slice(1, -1).split("/").map(encodeURIComponent).join("/"),
  );
  const path = single();
  const query = input.value.trim();
  const params = [
    !path && names.length ? `open=${names.join(",")}` : "",
    query ? `q=${encodeURIComponent(query)}` : "",
    query && currentIndex() ? `result=${currentIndex() + 1}` : "",
  ].filter(Boolean);
  const address = (path ?? "/") + (params.length ? `?${params.join("&")}` : "");
  if (address !== location.pathname + location.search) history[method](null, "", address);
  updateTitle();
}

document.addEventListener("click", (event) => {
  if (event.defaultPrevented || event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

  const row = event.target.closest("summary");
  if (row) {
    event.preventDefault();
    row.parentElement.removeAttribute("data-revealed");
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

function move(direction) {
  settle();
  step(direction);
  writeAddress("replaceState");
}

for (const button of document.querySelectorAll(".search button[value]")) {
  button.addEventListener("click", () => move(Number(button.value)));
}

function clearSearch() {
  settle();
  input.value = "";
  search("");
  writeAddress("replaceState");
}

document.querySelector(".search .clear").addEventListener("click", () => {
  clearSearch();
  input.focus();
});

input.addEventListener("input", () => {
  settle();
  search(input.value);
  writeAddress("replaceState");
});

document.addEventListener("keydown", (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey || event.isComposing) return;
  if (event.target !== input) {
    if (event.key !== "/") return;
    event.preventDefault();
    input.select();
    return;
  }
  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    move(event.key === "ArrowDown" ? 1 : -1);
  } else if (event.key === "Enter") {
    event.preventDefault();
    const row = currentRow();
    (row?.querySelector("a") ?? row)?.click();
  } else if (event.key === "Escape") {
    event.preventDefault();
    if (!input.value) input.blur();
    clearSearch();
  }
});

addEventListener("popstate", () => {
  readAddress();
  updateTitle();
});

readAddress();
updateTitle();
entries.get(location.pathname)?.scrollIntoView({ block: "nearest" });
