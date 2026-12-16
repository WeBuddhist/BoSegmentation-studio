import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useWindowVirtualizer } from '@tanstack/react-virtual'

import { registerScroll, type Align } from './scroll'

/** Height of the sticky toolbar, so a revealed card is not hidden behind it. */
const TOOLBAR_PAD = 56

interface CardListProps {
  count: number
  /** Renders row `index`: its Merge control (if any) and its card. */
  renderRow: (index: number) => ReactNode
  /** Bring this Segment into view whenever `revealToken` changes. */
  reveal?: { index: number; token: unknown } | null
}

/** Renders only the cards near the viewport; heights are measured, not assumed. */
export function CardList({ count, renderRow, reveal }: CardListProps) {
  const listRef = useRef<HTMLOListElement>(null)
  const [scrollMargin, setScrollMargin] = useState(0)
  useLayoutEffect(() => {
    setScrollMargin(listRef.current?.offsetTop ?? 0)
  }, [])
  const virtualizer = useWindowVirtualizer({
    count,
    estimateSize: () => 120,
    overscan: 6,
    scrollMargin,
    scrollPaddingStart: TOOLBAR_PAD,
    scrollPaddingEnd: 16,
  })

  const scroll = (index: number, align: Align = 'auto') => {
    if (index < 0 || index >= count) return
    virtualizer.scrollToIndex(index, { align })
  }
  const scrollRef = useRef(scroll)
  scrollRef.current = scroll

  useLayoutEffect(() => {
    return registerScroll((i, a) => scrollRef.current(i, a))
  }, [])

  const token = reveal?.token
  const revealIndex = reveal?.index
  useLayoutEffect(() => {
    if (revealIndex !== undefined) scrollRef.current(revealIndex, 'auto')
  }, [token, revealIndex])

  return (
    <ol ref={listRef} className="cards" style={{ height: virtualizer.getTotalSize(), position: 'relative' }}>
      {virtualizer.getVirtualItems().map((v) => (
        <li
          key={v.key}
          ref={virtualizer.measureElement}
          data-index={v.index}
          className="vrow"
          style={{ transform: `translateY(${v.start - scrollMargin}px)` }}
        >
          <ol className="row">{renderRow(v.index)}</ol>
        </li>
      ))}
    </ol>
  )
}
