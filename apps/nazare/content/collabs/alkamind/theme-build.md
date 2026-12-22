---
summary: A build step that reads Liquid to decide what JavaScript to load
date: "2026-07-06"
---

# A build step for a Shopify theme

Shopify themes have no module system. A section can render a snippet, which renders another, and nothing records which scripts that chain needs. The usual answer is one large script on every page.

This theme has a small compiler that works it out from the Liquid files.

## Markup names its module

An element that needs JavaScript says so with one attribute:

```html
<div data-nazare-use="snippets/mini-cart">
```

The build follows every `render` tag from each section into its snippets and collects these names. It stops if a named module or snippet does not exist, or if snippets render each other in a loop. A render whose target is only known at runtime cannot be followed, so it is reported as a warning.

## Modules load when they are needed

Each module becomes a separate chunk. A small generated runtime finds the marked elements on the page and imports only their modules. It also mounts and unmounts them when a section is reloaded in Shopify's theme editor.

Splitting has a cost: the browser learns about a chunk only after the runtime has loaded. The build therefore also generates a Liquid snippet that maps module names to chunk files, so a template can preload the ones it knows it will need.

## What stayed simple

CSS is not split. The same scan tells Tailwind which files to read, but the result is one stylesheet for the whole theme.
