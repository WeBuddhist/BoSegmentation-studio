# 02: Split a Segment at a Syllable edge

**What to build:** A reviewer clicks inside a card to place a cursor, which jumps to the nearest Syllable edge, and presses Enter or the ✂ button to Split the Segment into two cards. The Tibetan text on cards can't be changed.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] Studio reports a Segment's Syllable edges: after ་, after any of ། ༎ ༏ ༐ ༑ ༔ ༄ ༅ (a run of marks is one edge, after the last mark), with the edge moved to the end of any spaces that follow; text outside the Tibetan block has edges only after runs of whitespace. A Split never lands inside a run of spaces
- [ ] Studio snaps any position to the nearest Syllable edge (ties go to the later edge); Split always snaps, never trusting the caller's position
- [ ] Split is a Studio command added to the command list
- [ ] Nothing is trimmed: spaces before the split point stay with the first Segment (for example after "།  "), and line breaks in the whitespace just before the split point are removed because they become the Boundary (ADR 0002)
- [ ] Splitting at the start or end of a Segment does nothing and adds no command
- [ ] Clicking a card places a visible cursor at the snapped edge; Enter and ✂ Split there
- [ ] After a Split, the cursor sits at the start of the new second card
- [ ] Typing, paste, cut, drop and delete are blocked on every card
- [ ] Studio tests cover snapping (including ties, runs of spaces and non-Tibetan text), Split at a line break, spaces staying with the first Segment and Splits that do nothing
