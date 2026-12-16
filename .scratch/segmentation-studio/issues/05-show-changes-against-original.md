# 05: Show changes against the Original Segmentation

**What to build:** Cards touched by an added or removed Boundary are marked with a coloured edge. A running count shows how many Splits and Merges differ from the Original Segmentation, and the reviewer can jump to the next and previous change.

**Blocked by:** 02, 03

**Status:** ready-for-agent

- [ ] Studio reports Changes: added Boundaries, removed Boundaries and the set of changed Segments
- [ ] Each Boundary is identified by how many non-whitespace characters come before it; Changes are the set difference between the current and original Boundaries
- [ ] A Segment is changed if either of its edges is an added Boundary, or a removed Boundary falls inside it
- [ ] Merging a Boundary and then Splitting at the same place again counts as unchanged
- [ ] Changed cards have a coloured edge
- [ ] The toolbar shows the count of added Boundaries (Splits) and removed Boundaries (Merges)
- [ ] Next and previous change buttons scroll to the changed cards in order
- [ ] Studio tests cover added, removed and restored Boundaries and which Segments count as changed
