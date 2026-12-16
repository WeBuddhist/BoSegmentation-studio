import { useEffect, useState } from 'react'

const KEY = 'bosegmentation.textSize'
const MIN = 1
const MAX = 3.5
const STEP = 0.25
const DEFAULT = 1.5

function load(): number {
  try {
    const n = Number(localStorage.getItem(KEY))
    if (n >= MIN && n <= MAX) return n
  } catch {
    // storage unavailable: use the default
  }
  return DEFAULT
}

/** Tibetan text size in rem, remembered in localStorage and applied as --text-size. */
export function useTextSize(): [number, (n: number) => void] {
  const [size, setSize] = useState(load)
  useEffect(() => {
    document.documentElement.style.setProperty('--text-size', `${size}rem`)
    try {
      localStorage.setItem(KEY, String(size))
    } catch {
      // ignore
    }
  }, [size])
  return [size, (n) => setSize(Math.min(MAX, Math.max(MIN, n)))]
}

export function TextSize() {
  const [size, setSize] = useTextSize()
  return (
    <span className="text-size">
      <span>Text size</span>
      <button type="button" aria-label="Smaller text" disabled={size <= MIN} onClick={() => setSize(size - STEP)}>A-</button>
      <button type="button" aria-label="Larger text" disabled={size >= MAX} onClick={() => setSize(size + STEP)}>A+</button>
    </span>
  )
}
