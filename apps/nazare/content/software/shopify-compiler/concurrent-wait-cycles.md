---
summary: Detecting computations that wait on each other
date: 2026-08-06
status: Historical. This engine was removed from the repository in September 2026
source: "[Commit](https://github.com/fedorivanenko/nazare/commit/cc3764e)"
---

# Concurrent wait cycles

The compiler once ran on a computation graph. Each product was computed on demand, and two requests for the same product shared one pending promise.

Sharing creates a deadlock that a single call stack cannot see. Suppose A needs B, B needs C and C needs A. If two requests enter that loop at different points, each can end up waiting on a promise the other is responsible for. Nothing throws. Both hang.

The first version recorded a wait only when a computation joined one that was already pending. Waits on dependencies it had just started were missing, so a cycle running through both kinds went undetected.

The fix records every wait between products. Before adding a wait from one product to another, it searches the recorded waits for a path back. If there is one, the new wait would close a cycle, and the computation is rejected with that path.

Waits are counted, not just stored in a set. Two requests can create the same wait at once, and the first to finish must not erase the record the second still relies on.

A regression test covers three products entered from two roots.
