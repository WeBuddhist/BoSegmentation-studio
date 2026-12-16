import { useState } from 'react'
import type { Studio } from '../studio'
import { scrollToSegment } from './scroll'

/** Toolbar part: counts of Splits and Merges against the Original Segmentation, plus previous/next change. */
export function ChangeNav({ studio }: { studio: Studio }) {
  const changes = studio.changes()
  const [at, setAt] = useState<number | null>(null)
  const list = changes.segments

  function go(dir: 1 | -1) {
    if (list.length === 0) return
    // Next change after the last one visited (or the first), wrapping around.
    const current = at ?? (dir === 1 ? -1 : list[0] + 1)
    const target =
      dir === 1
        ? (list.find((s) => s > current) ?? list[0])
        : ([...list].reverse().find((s) => s < current) ?? list[list.length - 1])
    setAt(target)
    scrollToSegment(target)
  }

  return (
    <span className="changes">
      <span title="Boundaries added since upload">{changes.added.length} Splits</span>
      <span title="Boundaries removed since upload">{changes.removed.length} Merges</span>
      <button type="button" disabled={list.length === 0} onClick={() => go(-1)}>
        Previous change
      </button>
      <button type="button" disabled={list.length === 0} onClick={() => go(1)}>
        Next change
      </button>
    </span>
  )
}
