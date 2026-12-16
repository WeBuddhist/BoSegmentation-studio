# 09: Edit Notes

**What to build:** A reviewer clicks a card's Note, or "Add note" on a card without one, and edits it in a small multi-line text box. The edit is finished when they click away or press Esc. Clearing a Note removes it. Each finished edit is one undo step, and Note edits are saved with everything else. They are not counted as changes.

**Blocked by:** 04, 08

**Status:** ready-for-agent

- [ ] Set Note is a Studio command that takes a string; an empty string removes the Note; setting a Note to its current value does nothing and adds no command
- [ ] Every card shows its Note, or an "Add note" link, which opens a multi-line text box when clicked; this works for `.txt` and `.md` Documents too
- [ ] Enter, Backspace and other keys in the Note box edit the Note and never trigger Split, Merge or card navigation
- [ ] Leaving the box (clicking away or Esc) sends a single Set Note; one finished edit is one undo step
- [ ] Undo and redo restore Notes exactly
- [ ] Note edits don't change the change markers or the change count
- [ ] A cleared Note exports as an entry with no `note` field
- [ ] Studio tests cover setting, changing and clearing Notes, undo and redo of Note edits, and Changes ignoring Notes
