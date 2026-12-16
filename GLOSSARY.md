# BoSegmentation Studio

A tool for correcting how a Tibetan text has been divided into meaningful segments. The words of the text never change: only the places where it is divided do.

## Language

### The text

**Document**:
One uploaded Tibetan text (a `.txt`, `.md` or `.json` file), treated as a sequence of Segments.
_Avoid_: File (when you mean its content), corpus

**Segment**:
One meaningful unit of Tibetan text: a block between blank lines in a `.txt` or `.md` Document, or one entry in a `.json` Document. A Segment may span several Lines.
_Avoid_: Segmentation (for a single unit), chunk, sentence, paragraph

**Line**:
A row of text inside a Segment, ended by a single line break; used for verse, where line breaks are part of the text's formatting.
_Avoid_: Segment (a Line is not a unit of meaning on its own), row

**Note**:
A reviewer's remark about a Segment, which travels with it through Splits and Merges; it is not part of the text. A Segment has at most one Note.
_Avoid_: Comment, annotation

**Syllable**:
A run of Tibetan letters ended by a tsheg (་) or shad (།); the smallest piece a Split may separate.
_Avoid_: Character, letter (a Syllable usually contains several)

### Correcting the division

**Segmentation**:
The way a whole Document is divided into Segments: the set of its Boundaries.
_Avoid_: Segment (for one unit)

**Boundary**:
The division between two neighbouring Segments; in the file, a blank line.
_Avoid_: Break, separator, line break (a line break inside a Segment is not a Boundary)

**Split**:
Adding a Boundary at a Syllable edge, so one Segment becomes two.
_Avoid_: New segmentation, cut, break

**Merge**:
Removing a Boundary, so two neighbouring Segments become one. It is always one of two kinds: Merge as new Line, or Merge inline.
_Avoid_: Join, combine

**Merge as new Line**:
A Merge where the second Segment starts a new Line of the first, as in verse.

**Merge inline**:
A Merge where the second Segment continues the last Line of the first, joined directly with nothing added.

**Export**:
Saving the corrected Document as a `.txt`, `.md` or `.json` file of the reviewer's choosing.
_Avoid_: Download, save

**Original Segmentation**:
The Segmentation of a Document as it was uploaded, against which added and removed Boundaries are shown.
_Avoid_: Baseline, source
