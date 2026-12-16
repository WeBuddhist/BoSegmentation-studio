import type { KeyboardEvent } from 'react'
import type { Studio } from '../studio'

/** Merge buttons in the side column of the lower card; `index` is the Segment above it. */
export function MergeControl({ studio, index, onChange }: { studio: Studio; index: number; onChange: (next: Studio) => void }) {
  return (
    <div className="merge-control" role="group" aria-label={`Merge Segments ${index + 1} and ${index + 2}`}>
      <button type="button" aria-label={`Merge inline, Segments ${index + 1} and ${index + 2}`} onClick={() => onChange(studio.mergeInline(index))}>Merge inline</button>
      <button type="button" aria-label={`Merge as new Line, Segments ${index + 1} and ${index + 2}`} onClick={() => onChange(studio.mergeAsNewLine(index))}>Merge as new Line</button>
    </div>
  )
}

/**
 * Backspace / Shift+Backspace at the very start of card `index` merges it
 * into the card above. `caretOffset` is the cursor offset within the card's
 * text (ticket 02's card cursor supplies it; 0 is the start). Returns the new
 * Studio, or null when the key is not handled (first card, caret not at 0).
 */
export function mergeOnBackspace(
  studio: Studio,
  index: number,
  caretOffset: number,
  e: Pick<KeyboardEvent, 'key' | 'shiftKey' | 'preventDefault'>,
): Studio | null {
  if (e.key !== 'Backspace') return null
  e.preventDefault()
  if (caretOffset !== 0 || index === 0) return null
  return e.shiftKey ? studio.mergeAsNewLine(index - 1) : studio.mergeInline(index - 1)
}

/** True when the selection is a collapsed caret at offset 0 of the card's first text node. */
export function caretAtCardStart(card: HTMLElement): boolean {
  const sel = window.getSelection()
  if (!sel || !sel.isCollapsed || sel.anchorOffset !== 0 || !sel.anchorNode) return false
  const first = document.createTreeWalker(card, NodeFilter.SHOW_TEXT).nextNode()
  return sel.anchorNode === first || sel.anchorNode === card
}
