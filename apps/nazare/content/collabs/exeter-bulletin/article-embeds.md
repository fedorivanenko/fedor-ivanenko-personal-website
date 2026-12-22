---
summary: One embed block for every service, tested by adding a second one
date: "2026-09-24"
---

# One embed block

Articles needed to include Spotify players. The direct solution is a Spotify block. The next service would then need another content type, and another case wherever articles are rendered.

The magazine has one Embed block instead. An editor pastes a link, and a registry decides which service it belongs to.

## What a service provides

Each entry in the registry answers a few questions:

- Does this link belong to me?
- What address does the frame load?
- How tall is it?
- What is the frame allowed to do?

The CMS checks links with the same matching rules, so an unsupported link is rejected while editing. If one gets through, the article renders nothing in its place.

## The second service

Quizlet was added a month later. It needed a registry entry, a matching rule in the CMS and a small change to the renderer. The content type did not change, and existing articles did not need to be migrated.

The harder part was height. Quizlet's player changes its layout with width, and a fixed height took several attempts before it was replaced with a responsive one.

## The compromise

The matching rules exist twice, because the CMS and the website are separate applications. With two services that is cheaper than a shared package. With more, it would not be.
