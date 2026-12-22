// PROTOTYPE. Stands in for vector search so the interface can be designed.
// Exact words are matched for real; RELATED imitates matches by meaning.
// The replacement only has to keep the shape of what rank() returns.
const RELATED = {
  music: ["spotify"],
  audio: ["spotify"],
  study: ["quizlet"],
  ecommerce: ["shopify", "storefront", "cart"],
  shop: ["shopify", "storefront"],
  payment: ["subscription", "purchase"],
  hire: ["email", "linkedin"],
  contact: ["email", "linkedin"],
  magazine: ["editorial", "articles"],
  performance: ["preload", "chunk"],
  speed: ["preload", "chunk"],
  cache: ["runs again", "same fact"],
  crash: ["dead worker"],
};

const words = (text) => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

/** Where a word starts in a text, matching from the start of words only. */
export function find(text, word) {
  const lower = text.toLowerCase();
  for (let at = lower.indexOf(word); at !== -1; at = lower.indexOf(word, at + 1)) {
    if (at === 0 || !/[\p{L}\p{N}]/u.test(lower[at - 1])) return at;
  }
  return -1;
}

/**
 * `items` are `{ id, title, passages }`, where title and passages are strings.
 * Returns the matching ones, best first, as
 * `{ id, score, exact, passage, words }`: the index of the passage that matched
 * best, or -1 for the title, and the words that literally appear.
 */
export function rank(items, query) {
  const terms = words(query);
  if (!terms.length || query.trim().length < 2) return [];
  const results = [];
  for (const { id, title, passages } of items) {
    const texts = [title, ...passages];
    const found = new Set();
    const scores = texts.map(() => 0);
    let exact = true;
    const matched = terms.every((term) => {
      const literal = texts.map((text) => find(text, term) !== -1);
      if (literal.includes(true)) {
        found.add(term);
        literal.forEach((hit, index) => {
          if (hit) scores[index] += index === 0 ? 3 : 1;
        });
        return true;
      }
      const near = texts.map((text) =>
        (RELATED[term] ?? []).some((word) => find(text, word) !== -1),
      );
      exact = false;
      near.forEach((hit, index) => {
        if (hit) scores[index] += 0.5;
      });
      return near.includes(true);
    });
    if (!matched) continue;
    const best = scores.indexOf(Math.max(...scores));
    const score = scores.reduce((sum, value) => sum + value, 0);
    results.push({ id, score, exact, passage: best - 1, words: [...found] });
  }
  return results.sort((a, b) => b.score - a.score);
}
