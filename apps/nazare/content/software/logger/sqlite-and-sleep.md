---
summary: Three attempts at a database that corrupted when the laptop slept
date: 2026-03-25
---

# SQLite and a sleeping laptop

Logger's database kept becoming corrupt around laptop sleep. It took three fixes in eight days, and the last one removed most of the first.

## 17 March: checkpoint before sleep

The database runs in write-ahead log mode. The first theory was that macOS froze the daemon and left a damaged log behind. The fix was to checkpoint the log into the main database on every sleep notification, then take a backup.

## 23 March: two processes, one file

Corruption continued. The daemon's logs showed problems in how the dashboard shared the file:

- The dashboard opened the database for writing, so it ran checkpoints of its own.
- Its recovery code could delete the database file while the daemon still had it open.
- When the daemon's own recovery failed, it retried on the same damaged file.

The dashboard became read-only. It stopped replacing files while the daemon was alive, and the daemon learned to exit and restart cleanly after a failed recovery.

## 25 March: stop checkpointing

The remaining suspect was the first fix. A checkpoint on the sleep notification starts rewriting the main database at the moment macOS is about to suspend the process.

The checkpoint was unnecessary. SQLite's backup API already reads a consistent copy that includes the write-ahead log. The sleep handlers now only take a backup, and each backup must pass an integrity check before it is kept.

## What stayed

One process owns the file. Backups go through SQLite's backup API. Doing less at sleep was better than doing more.
