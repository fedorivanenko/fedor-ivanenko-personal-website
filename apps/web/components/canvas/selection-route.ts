// A fragment keeps canvas links shareable without a server route per content file.
export function writeSelection(id: string) {
  const hash = `#/${id.split("/").map(encodeURIComponent).join("/")}`;
  if (window.location.hash !== hash) window.history.pushState(null, "", hash);
}

export function readSelection(): string | null {
  if (!window.location.hash.startsWith("#/")) return null;
  try {
    return window.location.hash
      .slice(2)
      .split("/")
      .map(decodeURIComponent)
      .join("/");
  } catch {
    return null;
  }
}
