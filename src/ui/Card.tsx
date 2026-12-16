import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import type { Segment } from '../studio'
import { NoteEditor } from './NoteEditor'

interface CardProps {
  index: number
  /** Marked with a coloured edge when it differs from the Original Segmentation. */
  changed?: boolean
  segment: Segment
  /** Snapped cursor offset in this card, or null when the cursor is elsewhere. */
  cursor: number | null
  /** Called with the raw clicked character offset; the App asks Studio to snap it. */
  onPlaceCursor: (rawOffset: number) => void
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
  if (!node || !root.contains(node)) return null
  const range = document.createRange()
  range.selectNodeContents(root)
  range.setEnd(node, off)
  return range.toString().length // the cursor marker has no text, so this is the text offset
}

/** Put the browser's own caret at character `offset` of `root`'s text. */
function placeCaret(root: HTMLElement, offset: number) {
  const node = root.firstChild
  const sel = window.getSelection()
  if (!node || !sel) return
  const range = document.createRange()
  range.setStart(node, Math.min(offset, node.textContent?.length ?? 0))
  range.collapse(true)
  sel.removeAllRanges()
  sel.addRange(range)
}

export function Card({ index, changed, segment, cursor, onPlaceCursor, onSplit, onNavigate, onSetNote, onBackspace, merge }: CardProps) {
  const textRef = useRef<HTMLDivElement>(null)
  const hasCursor = cursor !== null

  const cursorRef = useRef(cursor)
  cursorRef.current = cursor

  // The caret is the browser's own, so it looks and blinks like in any text box;
  // Studio snaps it to a Syllable edge and we move it there.
  useLayoutEffect(() => {
    const el = textRef.current
    if (cursor === null || !el) return
    if (document.activeElement !== el) el.focus()
    placeCaret(el, cursor)
  }, [cursor])

  function syncCaret(raw: number | null) {
    if (raw === null) return
    onPlaceCursor(raw)
    // Studio's snapped offset arrives with the next render; put the caret there.
    setTimeout(() => {
      const el = textRef.current
      if (el && cursorRef.current !== null) placeCaret(el, cursorRef.current)
    }, 0)
  }

  const text = segment.text
  const blocked = (e: { preventDefault(): void }) => e.preventDefault()

  return (
    <li id={`segment-${index}`} data-segment={index} className="card-row">
      <div className={changed ? 'card changed' : 'card'}>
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
        aria-keyshortcuts="Enter ArrowUp ArrowDown Backspace Shift+Backspace"
        lang="bo"
        aria-label={`Segment ${index + 1}`}
        onMouseUp={(e) => {
          const raw = textRef.current && offsetAtPoint(textRef.current, e.clientX, e.clientY)
          syncCaret(raw ?? null)
        }}
        onKeyUp={(e) => {
          if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key) && textRef.current) {
            const sel = window.getSelection()
            if (!sel || sel.rangeCount === 0) return
            const range = document.createRange()
            range.selectNodeContents(textRef.current)
            range.setEnd(sel.focusNode!, sel.focusOffset)
            syncCaret(range.toString().length)
          }
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey) {
            e.preventDefault()
            if (hasCursor) onSplit()
          } else if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && !e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey && onNavigate) {
            e.preventDefault()
            onNavigate(e.key === 'ArrowUp' ? -1 : 1)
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
      {changed && <span className="changed-tag">Changed</span>}
      {hasCursor && (
        <button type="button" className="split" aria-label="Split here" title="Split here (Enter)" onClick={onSplit}>
          ✂ Split here
        </button>
      )}
      </div>
      <div className="side">
        {merge}
        <NoteEditor index={index} note={segment.note} onSetNote={onSetNote} />
      </div>
    </li>
  )
}
