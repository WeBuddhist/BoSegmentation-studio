# Whitespace stays with the Segment before it; Segments are never trimmed

Our segmentation pipeline relies on its JSON segments (`[{ "text", "note"? }]`) joining back into the exact source text, spaces included. For example, the double space after a shad (`།  `) ends the Segment before the Boundary. So the studio never trims Segments: Splits snap past any run of spaces, so the spaces stay with the first Segment, and Merge inline joins directly with nothing added. We first decided to trim Segment edges for tidier cards and files, then reversed that so that a corrected JSON export still joins back into its source.

## Consequences

- `.txt` and `.md` exports may have invisible trailing spaces at the end of a Segment's last Line.
- The only whitespace the studio itself adds or removes is line breaks: Merge as new Line adds one, and a Split at a line break turns it into the Boundary. Everything else in the text round-trips exactly.
