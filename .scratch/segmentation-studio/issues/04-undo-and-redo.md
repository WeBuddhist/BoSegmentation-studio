# 04: Undo and redo

**What to build:** A reviewer can undo and redo any Split or Merge using buttons or Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z. Undo gives back exactly the text that was there before, and the view scrolls to where the change happened.

**Blocked by:** 02, 03

**Status:** ready-for-agent

- [ ] Studio provides undo, redo, can undo and can redo; undo and redo report where the change happened
- [ ] Undoing a Split or a Merge gives back exactly the Segments that were there before, whitespace included
- [ ] Making a new edit after undoing clears redo
- [ ] Undo and redo buttons in the toolbar are disabled when there is nothing to undo or redo
- [ ] Ctrl/Cmd+Z undoes and Ctrl/Cmd+Shift+Z redoes
- [ ] After undo or redo the affected card is scrolled into view and selected
- [ ] Studio tests cover exact undo and redo of each command and a new edit clearing redo
- [ ] Property-style test: after any random sequence of Splits, Merges, undos and redos, the non-whitespace characters of the Export equal those of the upload
