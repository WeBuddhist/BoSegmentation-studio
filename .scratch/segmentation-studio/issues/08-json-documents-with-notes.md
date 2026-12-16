# 08: Load and Export JSON Documents with Notes

**What to build:** A reviewer uploads a pipeline `segments.json` (a list of `{ "text", "note"? }` entries) and sees one card per entry, each with its Note in small read-only text underneath. Splits and Merges carry Notes along. The reviewer can Export as `.json` in the same shape, and its `text` values still join back into the uploaded text. Exporting a Document with Notes as `.txt` or `.md` warns how many Notes will be left out. Editing Notes comes in ticket 09.

**Blocked by:** 02, 03

**Status:** ready-for-agent

- [ ] Studio loads `.json` by file extension: a list of objects, each with a non-empty string `text` and an optional string `note`; an empty `note` means no Note
- [ ] A JSON file is rejected with a message naming the first entry at fault when it is not a list, an entry lacks a string `text` or has an empty one, `note` is not a string, or an entry has any other field (such as `id`, `flags` or `labels`)
- [ ] An empty JSON list shows the same clear message as an empty file
- [ ] Line breaks inside a JSON `text` are kept as Lines
- [ ] Segments carry an optional Note; on Split the Note stays with the first Segment; on Merge a single Note is kept and two Notes are joined in order with one line break
- [ ] Each card shows its Note in small text under it
- [ ] Export offers `.json`: one `{ "text" }` object per Segment, plus `"note"` only when present, 2-space indented, non-ASCII written as-is, final newline, named `<original name>_corrected.json`; the default format is the uploaded one
- [ ] Exporting a Document with Notes as `.txt` or `.md` warns "N Notes will not be included" before saving
- [ ] Studio tests use a fixture shaped like the pipeline's `segments.json` (with and without Notes) and each invalid variant
- [ ] Studio tests check that exporting and reloading JSON gives the same Segments and Notes, and that the joined `text` equals the uploaded text when no Boundary changed
