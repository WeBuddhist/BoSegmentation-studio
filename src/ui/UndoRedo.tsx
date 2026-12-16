import { useEffect, useRef } from 'react'
import type { Studio } from '../studio'

type Step = { studio: Studio; at: number | null }

/** Toolbar buttons; disabled when there is nothing to undo or redo. */
export function UndoRedoButtons({ studio, onStep }: { studio: Studio; onStep: (step: Step) => void }) {
  return (
    <>
      <button type="button" disabled={!studio.canUndo} onClick={() => onStep(studio.undo())} title="Undo (Ctrl/Cmd+Z)">
        Undo
      </button>
      <button
        type="button"
        disabled={!studio.canRedo}
        onClick={() => onStep(studio.redo())}
        title="Redo (Ctrl/Cmd+Shift+Z)"
      >
        Redo
      </button>
    </>
  )
}

/** Ctrl/Cmd+Z undoes, Ctrl/Cmd+Shift+Z redoes. */
export function useUndoRedoShortcuts(studio: Studio | null, onStep: (step: Step) => void) {
  const latest = useRef({ studio, onStep })
  latest.current = { studio, onStep }
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.key.toLowerCase() !== 'z') return
      // Inside a Note box, Ctrl+Z is the browser's own text undo.
      if (e.target instanceof HTMLElement && e.target.closest('textarea, input')) return
      const { studio, onStep } = latest.current
      if (!studio) return
      e.preventDefault()
      onStep(e.shiftKey ? studio.redo() : studio.undo())
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])
}

/** Scroll the card for Segment `index` into view (after React has rendered it). */
export function scrollToSegment(index: number) {
  requestAnimationFrame(() => {
    document.querySelector(`[data-segment="${index}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  })
}
