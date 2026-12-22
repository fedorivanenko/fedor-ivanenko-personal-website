// Shows search results in place, one at a time and best first: folders open just
// far enough to reveal the current result, and everything else is dimmed.
import { rank, find } from "/rank.js";

const listing = document.querySelector(".listing");
const status = document.querySelector(".search output");
const buttons = document.querySelectorAll(".search button[value]");
const highlights = typeof Highlight === "undefined" ? null : CSS.highlights;

const items = [...listing.querySelectorAll(".row")].map((row, id) => {
  const li = row.closest("li");
  const entry = row.closest("summary")?.parentElement;
  const labels = [...row.querySelectorAll(".name, .summary")];
  const blocks = entry
    ? [
        ...entry.querySelectorAll(
          ":scope > div > .content > :not(ul, ol), :scope > div > .content > * > li, :scope > div > .metadata > div",
        ),
      ].filter((block) => block.textContent.trim())
    : [];
  return {
    id,
    li,
    entry,
    row,
    labels,
    blocks,
    title: labels.map((label) => label.textContent).join(" "),
    passages: blocks.map((block) => block.textContent),
  };
});

let results = [];
let current = 0;

/** Ranges for every place where one of the words starts a word in an element. */
function rangesOf(element, words) {
  const ranges = [];
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    for (const word of words) {
      for (let from = 0; from < node.length; ) {
        const at = find(node.data.slice(from), word);
        if (at === -1) break;
        const range = new Range();
        range.setStart(node, from + at);
        range.setEnd(node, from + at + word.length);
        ranges.push(range);
        from += at + word.length;
      }
    }
  }
  return ranges;
}

/** One line of the passage that matched, starting shortly before the match. */
function excerpt({ passages }, { passage, words }) {
  const text = passages[passage].replace(/\s+/g, " ").trim();
  const at = Math.min(...words.map((word) => find(text, word)).filter((index) => index !== -1));
  if (!Number.isFinite(at) || at < 40) return text;
  return `… ${text.slice(text.indexOf(" ", at - 25) + 1)}`;
}

function clear() {
  for (const { li, entry, row } of [...items].reverse()) {
    li.removeAttribute("data-current");
    row.querySelector(".match")?.remove();
    if (entry?.hasAttribute("data-revealed")) {
      entry.removeAttribute("data-revealed");
      // A result that was opened keeps the folders around it open.
      entry.open = entry.querySelector("details[open]:not([data-revealed])") !== null;
    }
  }
  highlights?.delete("word");
  highlights?.delete("passage");
}

function show(index) {
  clear();
  current = index;
  const unit = document.createElement("span");
  unit.textContent = results.length === 1 ? " result" : " results";
  status.replaceChildren(`${index + 1}/${results.length}`, unit);
  const result = results[index];
  const { li, row, blocks } = items[result.id];
  li.setAttribute("data-current", "");
  if (result.passage !== -1) {
    const line = document.createElement("span");
    line.className = "match";
    line.textContent = excerpt(items[result.id], result);
    row.append(line);
    if (!result.exact) {
      const passages = [line, blocks[result.passage]].map((element) => {
        const range = new Range();
        range.selectNodeContents(element);
        return range;
      });
      highlights?.set("passage", new Highlight(...passages));
    }
  }
  const found = [row, ...blocks].flatMap((element) => rangesOf(element, result.words));
  highlights?.set("word", new Highlight(...found));
  for (let up = li.parentElement.closest("details"); up; up = up.parentElement.closest("details")) {
    if (up.open) continue;
    up.open = true;
    up.setAttribute("data-revealed", "");
  }
}

export function search(query, index = 0) {
  results = rank(items, query);
  const searching = query.trim().length >= 2;
  listing.toggleAttribute("data-searching", searching);
  for (const button of buttons) button.hidden = results.length < 2;
  if (results.length) {
    show(results[index] ? index : 0);
  } else {
    clear();
    current = 0;
    status.textContent = searching ? "no results" : "";
  }
}

/** Moves to the next or previous result, going round at the ends. */
export function step(direction) {
  if (!results.length) return;
  show((current + direction + results.length) % results.length);
  currentRow().scrollIntoView({ block: "nearest" });
}

export const currentIndex = () => current;
export const currentRow = () =>
  results.length ? items[results[current].id].row : undefined;
