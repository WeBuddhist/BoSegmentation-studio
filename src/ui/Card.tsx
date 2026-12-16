import { useEffect, useRef } from 'react'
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

export function Card({ index, changed, segment, cursor, onPlaceCursor, onSplit, onNavigate, onSetNote, onBackspace }: CardProps) {
  const textRef = useRef<HTMLDivElement>(null)
  const hasCursor = cursor !== null

  useEffect(() => {
    if (hasCursor && document.activeElement !== textRef.current) textRef.current?.focus()
  }, [hasCursor])

  const text = segment.text
  const blocked = (e: { preventDefault(): void }) => e.preventDefault()

  return (
    <li id={`segment-${index}`} data-segment={index} className={changed ? 'card changed' : 'card'}>
      <span className="num">{index + 1}</span>
      <div
        ref={textRef}
        className="text"
        tabIndex={0}
        role="textbox"
        aria-readonly="true"
        aria-multiline="true"
        aria-keyshortcuts="Enter ArrowUp ArrowDown Backspace Shift+Backspace"
        lang="bo"
        aria-label={`Segment ${index + 1}`}
        onMouseUp={(e) => {
          const raw = textRef.current && offsetAtPoint(textRef.current, e.clientX, e.clientY)
          if (raw !== null && raw !== undefined) onPlaceCursor(raw)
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
        {hasCursor ? (
          <>
            {text.slice(0, cursor)}
            <span className="cursor" aria-hidden="true" data-testid="cursor" />
            {text.slice(cursor)}
          </>
        ) : (
          text
        )}
      </div>
      {changed && <span className="changed-tag">Changed</span>}
      <NoteEditor index={index} note={segment.note} onSetNote={onSetNote} />
      {hasCursor && (
        <button type="button" className="split" aria-label="Split here" title="Split here (Enter)" onClick={onSplit}>
          ✂
        </button>
      )}
    </li>
  )
}
