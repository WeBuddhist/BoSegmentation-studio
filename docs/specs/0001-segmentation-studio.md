# Spec: BoSegmentation Studio

Status: ready-for-agent

## Problem Statement

Reviewers have Tibetan texts that have already been divided into Segments, either by a person or by our segmentation pipeline, and some of the Boundaries are wrong. A Segment may hold two meaningful units that should be apart, or one unit may be broken across two Segments. Today the only way to fix this is to edit the raw `.txt`, `.md` or `segments.json` file by hand. That is slow, it is easy to change the Tibetan text by accident while moving Boundaries, and the reviewer can't see which Boundaries they have already changed. Some Segments are verse whose Lines must stay on separate rows, so a plain "one Segment per line" file cannot represent them. The pipeline's JSON also has two requirements:
- its Segment texts must join back into the exact source text, spaces included;
- it carries Notes that need to stay with the right Segment and be kept up to date.

## Solution

BoSegmentation Studio is a static web page hosted on GitHub Pages. The reviewer uploads a Document, either a `.txt` or `.md` file in the blank-line format (ADR 0001) or a `.json` list of `{ text, note? }` entries. The page shows its Segments as a list of cards, with each card's Note underneath.

On a card, the reviewer can Split a Segment at any Syllable edge. Between cards, they can Merge two neighbouring Segments, either inline or as a new Line.

The Tibetan text itself is locked. Split and Merge are the only changes to it, and nothing is ever trimmed: whitespace stays with the Segment before it (ADR 0002). Notes can be added, edited and cleared, and they follow their Segments through Splits and Merges.

Every change can be undone. Cards whose Boundaries differ from the Original Segmentation are marked, and the reviewer can jump from one change to the next. Work is saved in the browser automatically. When finished, the reviewer Exports the corrected Document as `.txt`, `.md` or `.json`.

## User Stories

### Loading a Document

1. As a reviewer, I want to upload a `.txt` file, so that I can correct its Segmentation.
2. As a reviewer, I want to upload a `.md` file, so that I can correct Documents kept as Markdown.
3. As a reviewer, I want `.md` files read exactly like `.txt` files, so that Markdown syntax in the text is never interpreted or changed.
4. As a reviewer, I want to upload a `.json` file in the pipeline's `[{ "text", "note"? }]` shape, so that I can correct pipeline output directly without converting it.
5. As a reviewer, I want each JSON entry to load as one Segment with its Note, so that the cards match the pipeline's Segments one to one.
6. As a reviewer, I want each block of text separated by a blank line in `.txt` and `.md` to load as one Segment, so that the cards match how the file is divided.
7. As a reviewer, I want single line breaks inside a block kept as Lines of that Segment, so that verse keeps its formatting.
8. As a reviewer, I want two or more blank lines in a row treated as one Boundary, so that inconsistent spacing in the source doesn't create empty Segments.
9. As a reviewer, I want lines that contain only spaces treated as blank, so that invisible whitespace doesn't change the Segmentation.
10. As a reviewer, I want Windows (CRLF) and old Mac (CR) line endings accepted, so that files from any editor load correctly.
11. As a reviewer, I want a BOM at the start of the file ignored, so that it doesn't appear as a stray character in the first Segment.
12. As a reviewer, I want spaces inside and at the edges of Segments kept exactly as they are, so that the Segment texts still join back into the source text.
13. As a reviewer, I want a file that isn't valid UTF-8 rejected with a clear message, so that I never correct a Document that was decoded wrongly.
14. As a reviewer, I want the Tibetan Unicode kept exactly as it was in the file, with no normalisation, so that the exported text matches the original character for character.
15. As a reviewer, I want a JSON file rejected with a message that names the entry at fault if it is not a list, if an entry lacks a string `text` or has an empty one, or if `note` is not a string, so that I know exactly what to fix.
16. As a reviewer, I want a JSON file rejected if any entry has a field other than `text` and `note` (such as `id`, `flags` or `labels`), so that the studio never silently drops data it can't keep correct across Splits and Merges.
17. As a reviewer, I want a `.txt` or `.md` file with no blank lines to load as a single Segment, so that the tool's behaviour stays predictable (old one-per-line files are not converted).
18. As a reviewer, I want an empty file or an empty JSON list to show a clear message rather than an empty list, so that I know nothing was loaded.
19. As a reviewer, I want to see how many Segments were loaded, so that I can check the file was read as I expected.

### Viewing Segments

20. As a reviewer, I want each Segment shown as its own card, so that I can judge each unit of meaning on its own.
21. As a reviewer, I want each card to show its Lines on separate rows, so that verse reads as verse.
22. As a reviewer, I want each card numbered, so that I can refer to a Segment and keep my place.
23. As a reviewer, I want Tibetan shown in Noto Serif Tibetan supplied with the page, so that the text looks the same on every machine whatever fonts are installed.
24. As a reviewer, I want to adjust the text size, so that I can read stacked letters comfortably.
25. As a reviewer, I want to scroll smoothly through Documents with thousands of Segments, so that long texts are as easy to work on as short ones.
26. As a reviewer, I want to move between cards with the up and down arrow keys, so that I can review without the mouse.

### Splitting

27. As a reviewer, I want to click inside a card to place a cursor there, so that I can choose where to Split.
28. As a reviewer, I want the cursor to jump to the nearest Syllable edge, so that I can never Split inside a Syllable or a stacked letter.
29. As a reviewer, I want Syllable edges to be after a tsheg (་), after any shad-type mark (། ༎ ༏ ༐ ༑ ༔), after ༄ and ༅, and at the end of any run of spaces, so that every meaningful split point is reachable.
30. As a reviewer, I want a Split never to land inside a run of spaces, so that the spaces after "། " stay with the Segment before them.
31. As a reviewer, I want non-Tibetan text, such as Latin letters or numbers, to be splittable only after spaces, so that words in other scripts are never cut in half.
32. As a reviewer, I want to press Enter to Split at the cursor, so that splitting is fast from the keyboard.
33. As a reviewer, I want a ✂ button on the card that Splits at the cursor, so that I can Split with the mouse.
34. As a reviewer, I want a line break at the split point to become the Boundary, so that the first new Segment doesn't end with an empty Line.
35. As a reviewer, I want a Split at the very start or end of a Segment to do nothing, so that empty Segments can never be created.
36. As a reviewer, I want the cursor placed at the start of the new second card after a Split, so that I can keep reading on from where I split.
37. As a reviewer, I want a Segment's Note to stay with the first of the two new Segments, with none on the second, so that Notes are never duplicated.

### Merging

38. As a reviewer, I want a Merge control between every two neighbouring cards, so that I can remove a Boundary with the mouse.
39. As a reviewer, I want that control to offer Merge inline and Merge as new Line, so that I choose how the two Segments are joined.
40. As a reviewer, I want Merge inline to join the two Segments directly with nothing added, so that the merged text is exactly the two texts in order.
41. As a reviewer, I want Merge as new Line to start the second Segment on a new Line of the first, so that two halves of a verse stay on separate rows.
42. As a reviewer, I want Backspace at the very start of a card to Merge inline with the card above, so that the commonest correction is one key.
43. As a reviewer, I want Shift+Backspace at the very start of a card to Merge as new Line with the card above, so that verse Merges are one key too.
44. As a reviewer, I want Backspace and Shift+Backspace on the first card to do nothing, so that I can't Merge into a Segment that doesn't exist.
45. As a reviewer, I want a Merge to keep a Note if only one of the two Segments has one, and to join two Notes in order with a line break between them, so that no Note is lost.

### Locked text

46. As a reviewer, I want typing, pasting, cutting and deleting characters blocked in every card's text, so that I can't change the Tibetan text by accident.
47. As a reviewer, I want line breaks inside a Segment locked, so that verse formatting can't be changed by mistake.
48. As a reviewer, I want the page to guarantee that only line breaks at Boundaries can change, so that I can trust that the exported text matches the uploaded text exactly apart from those.

### Notes

49. As a reviewer, I want each card's Note shown in small text under it, so that I can read the pipeline's remarks while I review.
50. As a reviewer, I want to click a Note, or "Add note" on a card without one, to edit it in a small text box, so that I can record or correct remarks as I review.
51. As a reviewer, I want to add Notes to Segments of a `.txt` or `.md` Document, so that I can annotate any text, not just pipeline output.
52. As a reviewer, I want Notes to be plain text that can span several lines, so that I can write longer remarks.
53. As a reviewer, I want Enter, Backspace and other keys inside the Note box to edit the Note and never Split or Merge, so that writing a Note can't change the Segmentation.
54. As a reviewer, I want the Note edit finished when I click away or press Esc, so that I don't need a save button.
55. As a reviewer, I want clearing a Note completely to remove it, so that the Segment exports with no `note` at all.
56. As a reviewer, I want Note edits not to count as changes, so that the change markers and count stay about Boundaries.

### Undo and redo

57. As a reviewer, I want to undo my last Split, Merge or Note edit with Ctrl/Cmd+Z, so that mistakes are cheap.
58. As a reviewer, I want to redo with Ctrl/Cmd+Shift+Z, so that I can step forward again after undoing.
59. As a reviewer, I want undo and redo buttons as well, so that I can use them without shortcuts.
60. As a reviewer, I want each Note edit, from opening the box to leaving it, to be one undo step, so that undo doesn't go back one keystroke at a time.
61. As a reviewer, I want undoing a Split to give back exactly the text and Note that were there before, so that undo never changes whitespace or loses a Note.
62. As a reviewer, I want undoing a Merge to give back exactly the two Segments and their Notes, so that undo is a true reversal.
63. As a reviewer, I want making a new edit after undoing to clear redo, so that history stays a single straight line.
64. As a reviewer, I want undo and redo to scroll to the change and select it, so that I can see what was reversed.

### Reviewing changes

65. As a reviewer, I want cards touched by an added or removed Boundary marked with a coloured edge, so that I can see at a glance what I have changed.
66. As a reviewer, I want changes worked out by comparing with the Original Segmentation, not from my edit history, so that a Boundary I removed and put back counts as unchanged.
67. As a reviewer, I want a running count of added Boundaries (Splits) and removed Boundaries (Merges), so that I know how much I have corrected.
68. As a reviewer, I want to jump to the next and previous change, so that I can check my corrections before Exporting.

### Saving work

69. As a reviewer, I want my work saved in the browser after every edit, Notes included, so that closing or refreshing the page loses nothing.
70. As a reviewer, I want the page to reopen exactly where I left off, including undo history, without asking, so that I can carry on straight away.
71. As a reviewer, I want uploading a new file while one is in progress to ask me to confirm first, so that I don't throw away work by accident.
72. As a reviewer, I want that confirmation to remind me to Export my current work, so that I keep my corrections.
73. As a reviewer, I want to see the name of the Document I'm working on, so that I know which file I'm correcting.

### Exporting

74. As a reviewer, I want to Export the corrected Document as `.txt`, so that I can use it with plain-text tools.
75. As a reviewer, I want to Export the corrected Document as `.md`, so that I can keep it with Markdown files.
76. As a reviewer, I want to Export the corrected Document as `.json` in the pipeline's shape, so that the pipeline can take my corrections straight back.
77. As a reviewer, I want the format I uploaded selected by default, so that one click gives me what I usually want.
78. As a reviewer, I want the exported file named after the original with `_corrected` added, so that it doesn't overwrite or get confused with the source.
79. As a reviewer, I want every Boundary in a `.txt` or `.md` export written as exactly one blank line, so that the output is consistent whatever spacing the input had.
80. As a reviewer, I want `.txt` and `.md` exports to use LF line endings and end with a newline, so that they diff cleanly in git.
81. As a reviewer, I want JSON exports to hold one `{ "text" }` entry per Segment, plus `"note"` only when the Segment has one, with Tibetan written as-is and 2-space indentation, so that the file matches the pipeline's format and reads well in a diff.
82. As a reviewer, I want the `text` values of a JSON export to join back into the uploaded text, apart from line breaks at changed Boundaries, so that the pipeline can still check it against its source.
83. As a reviewer, I want a warning that "N Notes will not be included" when I Export a Document with Notes as `.txt` or `.md`, so that I don't lose Notes without knowing.
84. As a reviewer, I want a file I export and upload again to load with the same Segments (and Notes, for JSON), so that I can continue a review later from an exported file.

### Hosting

85. As a project maintainer, I want the page published to GitHub Pages on every push to `main`, so that reviewers always use the latest version.
86. As a reviewer, I want the page to work with no account and no server, so that my texts never leave my machine.

## Implementation Decisions

### Modules

- **Studio** (the domain core; pure TypeScript with no browser or React dependencies). It owns every rule in this spec: reading and validating file bytes in all three formats, Syllable edges, Split, both Merges, Note edits, undo/redo, changes against the Original Segmentation, Export in all three formats and snapshots for saving. It is the only test seam (see Testing Decisions). Its interface, in prose:
  - *Load* from file bytes and a file name. The extension picks the format: `.json` is JSON, anything else is the blank-line text format. Returns either a Studio or a load error that says what is wrong and, for JSON, which entry.
  - *Segments*: the current Segments in order, each with its text (Lines separated by line breaks) and optional Note.
  - *Syllable edges* of a Segment: the allowed split positions. Also *snap*, which takes any position in a Segment and returns the nearest allowed edge (ties go to the later edge).
  - *Split* at a Segment and position, snapped by Studio and never trusted from the caller.
  - *Merge inline* and *Merge as new Line* at a Boundary, identified by the index of the Segment it follows.
  - *Set Note* for a Segment, taking a string. An empty string means no Note. The UI calls this once per finished Note edit, never per keystroke.
  - A command that would do nothing (a Split at an edge of a Segment, a Merge that doesn't exist, setting a Note to its current value) returns the Studio unchanged and adds no history entry.
  - *Undo* and *redo*, with *can undo* and *can redo*. Each returns where the change happened, so the UI can scroll to it.
  - *Changes*: added Boundaries, removed Boundaries and the set of changed Segments. Notes are not considered.
  - *Export* in a chosen format (`.txt`, `.md` or `.json`, defaulting to the uploaded one). Returns the file text, the suggested file name and, for `.txt` and `.md`, how many Notes will be left out.
  - *Snapshot* and *restore*: a plain serialisable value and its inverse.
- **Saved session** (a thin wrapper around browser storage). Saves the Studio snapshot after each command and restores it when the page opens. It holds one Document at a time.
- **UI** (React). It has no segmentation rules: it turns events into Studio commands and draws what Studio returns. It covers:
  - the upload screen and the replace confirmation;
  - the toolbar: Document name, Segment count, undo/redo, change count, next/previous change, text size, and Export with a format choice and the Notes warning;
  - a virtualised card list;
  - a card component: its Lines, a cursor snapped by Studio, the ✂ button, keyboard handling and the Note area (read view, plus an editing text box).
- **Hosting**: a Vite build with the base path set for the project Pages URL, published by a GitHub Actions workflow on push to `main`. Noto Serif Tibetan is served by the site itself, never from a third-party font host.

### Key decisions

- **History is a log of commands applied to the original.** Studio state is the original Document (Segment texts and Notes), the list of commands applied and the redo list. The current Segmentation is the result of replaying the log. This makes undo exact by construction (stories 61 and 62), and the snapshot is just the original Document, file name, format and the two lists. A cache of the replayed result is an internal optimisation, invisible at the seam.
- **Boundaries are identified by how many non-whitespace characters come before them.** The text is locked apart from line breaks at Boundaries, so this count stays fixed across Splits and Merges. Changes are the set difference between the current and original Boundary counts. A Segment is changed if either of its edges is an added Boundary or a removed Boundary falls inside it.
- **Nothing is ever trimmed (ADR 0002).** Whitespace belongs to the Segment before it.
  - Syllable edges in whitespace exist only at the *end* of a run of spaces.
  - Split: if the whitespace just before the split point contains line breaks, those line breaks are removed, because they become the Boundary. Its spaces stay with the first Segment.
  - Merge inline joins the two texts directly. Merge as new Line puts one LF between them.
- **Reading files**, common to all formats: strict UTF-8 decoding (invalid bytes give a load error, not replacement characters), BOM removed and no Unicode normalisation.
  - `.txt` and `.md`: CRLF and CR are changed to LF. Segments are split on one or more blank or whitespace-only lines, with the blank lines themselves removed. All other text, including spaces at block edges, is kept.
  - `.json`: the file must be a list of objects. Each object must have `text`, a non-empty string, and may have `note`, a string. Any other field, wrong type or empty `text` rejects the whole file, naming the first entry at fault. Line breaks inside `text` are kept as Lines. An empty `note` is read as no Note.
- **Writing files**:
  - `.txt` and `.md`: Segments joined by one blank line (two LFs), followed by a final LF. Notes are not written.
  - `.json`: a list of `{ "text": … }` objects, with `"note"` included only when the Segment has one. Pretty-printed with 2-space indentation, non-ASCII characters written as-is (not `\u` escaped), followed by a final LF.
  - File name: the original name without its extension, plus `_corrected`, plus the chosen extension.
- **Notes on Split and Merge**: on Split, the Note stays with the first Segment. On Merge, a single Note is kept, and two Notes are joined in order with one LF between them.
- **Syllable edges**: after ་ and after any of ། ༎ ༏ ༐ ༑ ༔ ༄ ༅. A run of marks counts as one edge, after the last mark, and if spaces follow, the edge moves to the end of those spaces. Text outside the Tibetan block has edges only after runs of whitespace.
- **Editing cards**: the card's text is read-only with a visible cursor. The UI works out the clicked character position and asks Studio to snap it. Typing, paste, cut, drop and delete are blocked at the event level. The Note box is an ordinary text box. Its key events never reach the Split and Merge shortcuts, and it sends one Set Note when it loses focus or on Esc.
- **List rendering** draws only the cards on screen and keeps scroll position steady when cards are split or merged.

## Testing Decisions

- **One seam: Studio.** Every rule is tested through Studio's public interface, nothing else. Tests start from file bytes, apply commands, then check Segments, Changes and Export text. They never inspect the command log, cached state or helper functions, so the internals can change freely.
- **What makes a good test here**: it reads like a reviewer's action. "Given this file, Split Segment 3 after the second tsheg, then Export as JSON, and expect this text."
- **Fixtures** are real Tibetan prose and verse. They include stacked letters, runs of shad marks, ༄༅ openings, double spaces after shad, mixed Latin text, CRLF input, a BOM, invalid UTF-8, extra blank lines and whitespace-only lines. They also include a JSON Document shaped like the pipeline's `segments.json`, with and without Notes, plus invalid JSON variants (not a list, missing `text`, empty `text`, a non-string `note`, an extra field).
- **Cases the tests must cover**:
  - Loading and Export round trips in all three formats, including that exporting and reloading gives the same Segments and Notes.
  - That the joined `text` of a JSON export equals the uploaded text when no Boundary was changed, and otherwise differs only by line breaks at changed Boundaries.
  - Syllable-edge snapping, including ties, runs of spaces and non-Tibetan text.
  - Split at a line break, and Splits at Segment edges doing nothing.
  - Both Merges.
  - Notes on Split and Merge, Set Note (including clearing a Note), and the count of left-out Notes on `.txt` and `.md` Export.
  - Undo and redo being exact for every command, and a new edit clearing redo.
  - Changes, including removing a Boundary and Splitting at the same place again counting as unchanged, and Note edits not counting.
  - Snapshot then restore giving the same Studio.
  - A property-style check that, after any sequence of commands, the non-whitespace characters of the export equal those of the upload.
- **Tooling**: Vitest.
- **Prior art**: none. The repo has no code yet, so these tests set the pattern.
- **Not tested automatically**: the React UI, the Saved session wrapper and the Pages workflow. These are thin layers checked by hand in a browser against the user stories. Browser end-to-end tests were considered and left out.

## Out of Scope

- Editing the Tibetan text: fixing typos, adding or removing characters, changing line breaks inside a Segment.
- Detecting or converting old one-Segment-per-line files.
- Reading or rendering Markdown syntax in `.md` files.
- JSON fields other than `text` and `note` (such as `id`, `flags`, `labels`, `rule` or `syllables`): files containing them are rejected, not converted.
- Tracking Note edits as changes, or comparing Notes with the original.
- More than one Document at a time, comparing Documents, or batch processing.
- Accounts, a backend, sharing, or several reviewers working on one Document.
- Suggesting Boundaries automatically.
- Unicode normalisation or other text cleanup.
- Automated UI and end-to-end tests.

## Further Notes

- Vocabulary follows GLOSSARY.md.
- ADR 0001 (blank-line format) explains the `.txt` and `.md` format. ADR 0002 explains why whitespace stays with the Segment before it, which is what lets JSON exports join back into their source.
- Two details were decided while writing this spec, not during the design interview. Undo history survives a page reload, which falls out of saving the command log. After a Split, the cursor goes to the start of the new second card.
- The repo is public, so it is published at the default project Pages URL for WeBuddhist/BoSegmentation-studio.
- This spec is kept in the repo because no issue tracker is set up for these skills. Running `/setup-matt-pocock-skills` would let later specs go to GitHub Issues with the `ready-for-agent` label.
