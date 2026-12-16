import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { useWindowVirtualizer } from '@tanstack/react-virtual'

type Align = 'auto' | 'start' | 'center' | 'end'

let activeScroll: ((index: number, align?: Align) => void) | null = null

/**
 * Scroll the card list so Segment `index` (0-based) is on screen. Works even
 * when the card is not rendered (the list is virtualised). `align` defaults to
 * 'auto': do nothing if the card is already visible, otherwise bring it in
 * with the least movement. No-op when no Document is loaded.
 */
export function scrollToSegment(index: number, align: Align = 'auto'): void {
  activeScroll?.(index, align)
}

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
  const virtualizer = useWindowVirtualizer({
    count,
    estimateSize: () => 120,
    overscan: 6,
    scrollMargin: listRef.current?.offsetTop ?? 0,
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
    activeScroll = (i, a) => scrollRef.current(i, a)
    return () => {
      activeScroll = null
    }
  }, [])

  const token = reveal?.token
  const revealIndex = reveal?.index
  useLayoutEffect(() => {
    if (revealIndex !== undefined) scrollRef.current(revealIndex, 'auto')
  }, [token, revealIndex])

  const margin = virtualizer.options.scrollMargin
  return (
    <ol ref={listRef} className="cards" style={{ height: virtualizer.getTotalSize(), position: 'relative' }}>
      {virtualizer.getVirtualItems().map((v) => (
        <li
          key={v.key}
          ref={virtualizer.measureElement}
          data-index={v.index}
          className="vrow"
          style={{ transform: `translateY(${v.start - margin}px)` }}
        >
          <ol className="row">{renderRow(v.index)}</ol>
        </li>
      ))}
    </ol>
  )
}
