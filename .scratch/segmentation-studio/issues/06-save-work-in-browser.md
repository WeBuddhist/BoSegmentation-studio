# 06: Save work in the browser

**What to build:** A reviewer's work is saved in the browser after every edit. Reopening or refreshing the page picks up where they left off, including undo history, without asking. Uploading a new file while one is in progress asks them to confirm first and reminds them to Export.

**Blocked by:** 04

**Status:** ready-for-agent

- [ ] Studio provides a snapshot (original Document with any Notes, file name, format, command list and redo list, as a plain serialisable value) and restore
- [ ] Restoring a snapshot gives a Studio with the same Segments, Changes, undo and redo
- [ ] The current Document's snapshot is saved to browser storage after every command; one Document at a time
- [ ] On page open, a saved Document is restored automatically
- [ ] The name of the current Document is shown
- [ ] Uploading a new file while a Document is loaded asks for confirmation and reminds the reviewer to Export first; cancelling keeps the current work
- [ ] Studio tests cover snapshot then restore, including after undos
