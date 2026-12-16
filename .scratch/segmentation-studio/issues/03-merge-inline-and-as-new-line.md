# 03: Merge inline and Merge as new Line

**What to build:** Between every two neighbouring cards there is a Merge control offering Merge inline and Merge as new Line. From the keyboard, Backspace at the very start of a card does Merge inline with the card above, and Shift+Backspace does Merge as new Line.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] Merge inline and Merge as new Line are Studio commands at a Boundary, identified by the index of the Segment it follows
- [ ] Merge inline joins the two texts directly with nothing added (any spaces are already at the end of the first Segment, per ADR 0002)
- [ ] Merge as new Line joins with one line break, so the second Segment becomes a new Line
- [ ] A Merge that doesn't exist (for example before the first Segment) does nothing and adds no command
- [ ] A control between every two cards offers both Merges
- [ ] Backspace / Shift+Backspace at the very start of a card does Merge inline / Merge as new Line with the card above; on the first card nothing happens
- [ ] Studio tests cover both Merges, verse joins and Merges that do nothing
