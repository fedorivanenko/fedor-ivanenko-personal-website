---
summary: Limiting an agent's patch to the functions it may change
date: 2026-09-10
status: Abandoned. Removed the next day when the rig was simplified
source: "[Commit](https://github.com/fedorivanenko/nazare-wind-tunnel/commit/fba3acc8)"
---

# Symbol boundaries

An agent asked to change one function will often edit its neighbours. A list of allowed files does not prevent that, because the neighbours are in the same file.

This experiment made the boundary smaller than a file. The repository under test declared its capabilities and the source each one may change. Those declarations became line ranges, and the agent's patch was checked against them.

The check needs no model and no parser. A diff with zero lines of context lists exactly the lines that changed:

```ts
function hunkInsideRange(hunk: DiffHunk, range: MutationRange) {
  if (hunk.file !== range.file) return false;
  if (hunk.oldCount === 0) {
    const insertionAfterLine = Math.max(1, hunk.oldStart);
    return (
      insertionAfterLine >= range.startLine - 1 &&
      insertionAfterLine <= range.endLine
    );
  }
  const oldEnd = hunk.oldStart + hunk.oldCount - 1;
  return hunk.oldStart >= range.startLine && oldEnd <= range.endLine;
}
```

A change outside every range rejects the whole patch. Pure insertions need their own case, because they replace no lines and so have no old range to compare.

The check limits where an agent writes. It says nothing about whether the change is correct.
