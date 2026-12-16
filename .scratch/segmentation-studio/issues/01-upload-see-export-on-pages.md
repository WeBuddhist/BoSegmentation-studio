# 01: Upload a Document, see its Segments, Export it, live on GitHub Pages

**What to build:** A reviewer opens the page on GitHub Pages, uploads a `.txt` or `.md` Document, and sees one numbered card per Segment, with Lines on separate rows, in Noto Serif Tibetan. A count of Segments is shown. They can Export the Document as `.txt` or `.md`, and exporting then reloading gives the same Segments. This ticket also sets up the project (Vite, React, TypeScript, Vitest) and the Studio module. From the start, Studio stores its state as the original text plus a list of applied commands (empty for now), so later tickets add commands rather than reshaping state. JSON Documents come in ticket 08. See docs/specs/0001-segmentation-studio.md, docs/adr/0001-blank-line-segment-format.md and docs/adr/0002-whitespace-stays-with-preceding-segment.md.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Studio loads from file bytes: strict UTF-8 (invalid bytes give a clear load error), BOM removed, CRLF and CR changed to LF, and no Unicode normalisation
- [ ] One or more blank or whitespace-only lines make one Boundary; single line breaks stay inside the Segment as Lines; nothing else is trimmed, so spaces at block edges are kept (ADR 0002)
- [ ] An empty file shows a clear message; a file with no blank lines loads as one Segment
- [ ] Studio's state is the original text plus a command list (empty), and the current Segments are the result of replaying it
- [ ] Export writes Segments joined by one blank line, LF endings and a final newline
- [ ] Export offers `.txt` or `.md`, defaults to the uploaded format, and names the file `<original name>_corrected.<ext>`
- [ ] Cards are numbered, show Lines on separate rows and use Noto Serif Tibetan served by the site itself
- [ ] Vitest tests drive Studio only, from file bytes to Segments to Export text, using real Tibetan prose and verse fixtures (BOM, CRLF, double spaces after shad, extra blank lines, whitespace-only lines, invalid UTF-8, empty file)
- [ ] Export round trip test: export then reload gives the same Segments
- [ ] A GitHub Actions workflow publishes the site to GitHub Pages on push to `main`, with the base path set for the project URL
