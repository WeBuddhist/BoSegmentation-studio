import { useLayoutEffect, useRef, type ReactNode } from 'react'
import type { Segment } from '../studio'
import { NoteEditor } from './NoteEditor'
import { count } from './plural'

/** Cards with more Syllables than this are flagged. */
const MAX_SYLLABLES = 70

interface CardProps {
  index: number
  /** Marked with a coloured edge when it differs from the Original Segmentation. */
  changed?: boolean
  segment: Segment
  /** Snapped cursor offset in this card, or null when the cursor is elsewhere. */
  cursor: number | null
  /** How many Syllables the Segment has. */
  syllables: number
  /** Called with a raw character offset; places the cursor at the nearest Syllable edge and returns it. */
  onPlaceCursor: (rawOffset: number) => number
  /** Left (-1) / Right (+1) arrow: moves the cursor one Syllable edge from `from` and returns the new offset. */
  onStep: (from: number, direction: -1 | 1) => number
  onSplit: () => void
  /** Up (-1) / Down (+1) arrow: move the cursor to the previous / next card. */
  onNavigate?: (delta: -1 | 1) => void
  onSetNote: (note: string) => void
  /** Backspace pressed (blocked as an edit); the App may turn it into a Merge. */
  /** Merge buttons for joining this card to the one above; absent on the first card. */
  merge?: ReactNode
  onBackspace: (e: { key: string; shiftKey: boolean; preventDefault(): void }) => void
}

/** Character offset in `root`'s text for a viewport point, or null. */
function offsetAtPoint(root: HTMLElement, x: number, y: number): number | null {
  let node: Node | null = null
  let off = 0
  const doc = document as Document & {
    caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null
    caretRangeFromPoint?: (x: number, y: number) => Range | null
  }
  if (doc.caretPositionFromPoint) {
    const p = doc.caretPositionFromPoint(x, y)
    if (p) (node = p.offsetNode), (off = p.offset)
  } else if (doc.caretRangeFromPoint) {
    const r = doc.caretRangeFromPoint(x, y)
    if (r) (node = r.startContainer), (off = r.startOffset)
  }
  return node && textOffset(root, node, off)
}

/** Character offset in `root`'s text of a DOM position, or null when it is outside `root`. */
function textOffset(root: HTMLElement, node: Node, off: number): number | null {
  if (!root.contains(node)) return null
  const range = document.createRange()
  range.selectNodeContents(root)
  range.setEnd(node, off)
  return range.toString().length
}

/** Put the browser's own caret at character `offset` of `root`'s text. */
function placeCaret(root: HTMLElement, offset: number) {
  const node = root.firstChild
  const sel = window.getSelection()
  if (!node || !sel) return
  const at = Math.min(offset, node.textContent?.length ?? 0)
  // Already there: resetting it would restart the blink and, at a wrapped line's end, move it down a line.
  if (sel.isCollapsed && sel.focusNode === node && sel.focusOffset === at) return
  const range = document.createRange()
  range.setStart(node, at)
  range.collapse(true)
  sel.removeAllRanges()
  sel.addRange(range)
}

/** Scroll just enough to show the caret, clear of the sticky toolbar. */
function revealCaret() {
  const sel = window.getSelection()
  if (!sel || sel.rangeCount === 0) return
  const rect = sel.getRangeAt(0).getBoundingClientRect()
  if (rect.height === 0) return
  const top = (document.querySelector('.toolbar')?.getBoundingClientRect().bottom ?? 0) + 8
  const bottom = window.innerHeight - 8
  if (rect.top < top) window.scrollBy(0, rect.top - top)
  else if (rect.bottom > bottom) window.scrollBy(0, rect.bottom - bottom)
}

export function Card({ index, changed, segment, cursor, syllables, onPlaceCursor, onStep, onSplit, onNavigate, onSetNote, onBackspace, merge }: CardProps) {
  const textRef = useRef<HTMLDivElement>(null)
  const hasCursor = cursor !== null

  // The caret is the browser's own, so it looks and blinks like in any text box;
  // Studio snaps it to a Syllable edge and we move it there.
  useLayoutEffect(() => {
    const el = textRef.current
    if (cursor === null || !el) return
    if (document.activeElement !== el) el.focus()
    placeCaret(el, cursor)
  }, [cursor])

  // Every cursor move goes through here instead of the browser's own caret movement,
  // which would step letter by letter and only be corrected afterwards.
  function moveByKey(key: string, toLineEdge: boolean) {
    const el = textRef.current
    const sel = window.getSelection()
    if (!el || !sel) return
    const direction = key === 'ArrowLeft' || key === 'Home' ? -1 : 1
    // Read from the page, not from `cursor`: a held key can repeat before the next render.
    const caret = () => (sel.focusNode && textOffset(el, sel.focusNode, sel.focusOffset)) ?? cursor ?? 0
    if (toLineEdge) {
      sel.modify('move', direction === -1 ? 'backward' : 'forward', 'lineboundary')
      placeCaret(el, onPlaceCursor(caret()))
    } else {
      placeCaret(el, onStep(caret(), direction))
    }
    revealCaret()
  }

  const text = segment.text
  const tooLong = syllables > MAX_SYLLABLES
  const blocked = (e: { preventDefault(): void }) => e.preventDefault()

  return (
    <li id={`segment-${index}`} data-segment={index} className="card-row">
      <div className={`card${tooLong ? ' too-long' : ''}${changed ? ' changed' : ''}`}>
      <div
        ref={textRef}
        className="text"
        tabIndex={0}
        role="textbox"
        contentEditable
        suppressContentEditableWarning
        spellCheck={false}
        aria-readonly="true"
        aria-multiline="true"
        aria-keyshortcuts="Enter ArrowLeft ArrowRight ArrowUp ArrowDown Backspace Shift+Backspace"
        lang="bo"
        aria-label={`Segment ${index + 1}`}
        onMouseDown={(e) => {
          const el = textRef.current
          const raw = el && offsetAtPoint(el, e.clientX, e.clientY)
          if (!el || raw === null) return
          e.preventDefault()
          el.focus({ preventScroll: true })
          placeCaret(el, onPlaceCursor(raw))
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey) {
            e.preventDefault()
            if (hasCursor) onSplit()
          } else if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && !e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey && onNavigate) {
            e.preventDefault()
            onNavigate(e.key === 'ArrowUp' ? -1 : 1)
          } else if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key) && !e.shiftKey) {
            e.preventDefault()
            moveByKey(e.key, e.metaKey || e.key === 'Home' || e.key === 'End')
          } else if (e.key === 'Backspace') {
            onBackspace(e)
          } else if (e.key === 'Delete' || (e.key.length === 1 && !e.metaKey && !e.ctrlKey)) {
            e.preventDefault()
          }
        }}
        onBeforeInput={blocked}
        onPaste={blocked}
        onCut={blocked}
        onDrop={blocked}
        onDragOver={blocked}
        onDragStart={blocked}
      >
        {text}
      </div>
      <div className="card-end">
        {/* Always laid out, so the text does not re-wrap under the pointer when the cursor arrives. */}
        <button type="button" className="split" style={{ visibility: hasCursor ? 'visible' : 'hidden' }} aria-label="Split here" title="Split here (Enter)" onClick={onSplit}>
          ✂ Split here
        </button>
        {changed && <span className="changed-tag">Changed</span>}
        <span className="syllable-count" title={tooLong ? `More than ${MAX_SYLLABLES} syllables` : undefined}>
          {count(syllables, 'syllable', 'syllables')}
        </span>
      </div>
      </div>
      <div className="side">
        {merge}
        <NoteEditor index={index} note={segment.note} onSetNote={onSetNote} />
      </div>
    </li>
  )
}
