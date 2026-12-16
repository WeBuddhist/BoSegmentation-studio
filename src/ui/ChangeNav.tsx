import { useMemo } from 'react'
import type { Studio } from '../studio'
import { scrollToSegment } from './scroll'
import { count } from './plural'

/** Toolbar part: counts of Splits and Merges against the Original Segmentation, plus previous/next change. */
export function ChangeNav({ studio, selected, onSelect }: { studio: Studio; selected: number | null; onSelect: (segment: number) => void }) {
  const changes = useMemo(() => studio.changes(), [studio])
  const list = changes.segments

  function go(dir: 1 | -1) {
    if (list.length === 0) return
    // Next change after the selected card (or the first), wrapping around.
    const current = selected ?? (dir === 1 ? -1 : list[0] + 1)
    const target =
      dir === 1
        ? (list.find((s) => s > current) ?? list[0])
        : ([...list].reverse().find((s) => s < current) ?? list[list.length - 1])
    scrollToSegment(target)
    onSelect(target)
  }

  return (
    <span className="changes">
      <span title="Boundaries added since upload">{count(changes.added.length, 'Split', 'Splits')}</span>
      <span title="Boundaries removed since upload">{count(changes.removed.length, 'Merge', 'Merges')}</span>
      <button type="button" disabled={list.length === 0} onClick={() => go(-1)}>
        Previous change
      </button>
      <button type="button" disabled={list.length === 0} onClick={() => go(1)}>
        Next change
      </button>
    </span>
  )
}
