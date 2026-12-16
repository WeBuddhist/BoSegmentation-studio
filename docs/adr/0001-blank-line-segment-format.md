# Segments are separated by a blank line, not a line break

Documents (`.txt` and `.md` alike) hold one Segment per block of text, with a single blank line between Segments. A single line break inside a block belongs to the Segment's text. We chose this over the more common "one Segment per line" format because some Segments are verse, and their line breaks are part of how the text should look: with one Segment per line, a verse line break would be read as a Boundary.

## Consequences

- When reading a file, two or more blank lines in a row (including lines that contain only spaces) count as one Boundary. When writing, every Boundary becomes exactly one blank line, with LF line endings and a final newline.
- Files in the old one-Segment-per-line format are not detected or converted: one without blank lines loads as a single Segment.
- Merging two Segments has to decide what fills the gap, so there are two Merges: as a new Line or inline.
