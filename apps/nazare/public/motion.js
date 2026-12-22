// Opens and closes an entry one row at a time: rows fade in from the top and
// fade out from the bottom, while the space for them grows or shrinks in step.
const ROW = 45;
const FADE = 184;
const LONGEST = 360;
const EASING = "cubic-bezier(0.2, 0, 0.2, 1)";

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const running = new Set();

/** An entry that is closing stays `open` in the DOM until its rows are gone. */
export const isOpen = (entry) => entry.open && !entry.hasAttribute("data-closing");

/** Jumps to the end of anything still moving. */
export function settle() {
  for (const finish of [...running]) finish();
}

export function toggle(entry) {
  settle();
  const opening = !entry.open;
  if (reducedMotion.matches) {
    entry.open = opening;
    return;
  }
  if (opening) entry.open = true;
  else entry.setAttribute("data-closing", "");

  const body = entry.querySelector(":scope > div");
  const top = body.getBoundingClientRect().top;
  const rows = [...body.querySelectorAll(".row, .content, .metadata, .original")].filter((row) =>
    row.checkVisibility(),
  );
  const heights = rows.map((row) => row.getBoundingClientRect().bottom - top);
  heights[heights.length - 1] = body.offsetHeight;
  heights.unshift(0);

  const duration = Math.min(LONGEST, Math.max(FADE, rows.length * ROW));
  const step = duration / rows.length;
  const direction = opening ? "normal" : "reverse";
  const space = body.animate(
    heights.map((height) => ({ height: `${height}px`, overflow: "clip" })),
    { duration, direction, delay: opening ? 0 : FADE - ROW, fill: "both" },
  );
  const fades = rows.map((row, index) =>
    row.animate(
      { opacity: [0, 1] },
      {
        duration: FADE,
        direction,
        delay: opening ? index * step : (rows.length - 1 - index) * step,
        easing: EASING,
        fill: "both",
      },
    ),
  );

  const animations = [space, ...fades];
  const finish = () => {
    if (!running.delete(finish)) return;
    if (!opening) {
      entry.open = false;
      entry.removeAttribute("data-closing");
    }
    for (const animation of animations) animation.cancel();
  };
  running.add(finish);
  Promise.all(animations.map((animation) => animation.finished)).then(finish, () => {});
}
