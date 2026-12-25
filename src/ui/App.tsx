import { Card } from './Card'
import { ChangeNav } from './ChangeNav'
import { useEffect, useMemo, useRef, useState } from 'react'
import { CardList } from './CardList'
import { TextSize } from './TextSize'
import { loadPlace, loadSession, savePlace, saveSession } from './savedSession'
import { UndoRedoButtons, useUndoRedoShortcuts } from './UndoRedo'
import { scrollToSegment, topSegment } from './scroll'
import { count } from './plural'
import { MergeControl, mergeOnBackspace } from './MergeControl'
import { loadDocument, type ExportFormat, type LoadError, type Studio } from '../studio'

function download(text: string, fileName: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  a.click()
  URL.revokeObjectURL(url)
}

export function App() {
  const [studio, setStudio] = useState<Studio | null>(() => loadSession())
  const [initialPlace] = useState(() => loadPlace(studio))
  const [page, setPage] = useState(initialPlace.page)
  const [error, setError] = useState<LoadError | null>(null)
  const [cursor, setCursor] = useState(initialPlace.cursor)
  const [reveal, setReveal] = useState<{ index: number; token: number } | null>(null)
  const revealSegment = (index: number) => setReveal((r) => ({ index, token: (r?.token ?? 0) + 1 }))

  const [saveFailed, setSaveFailed] = useState(false)
  useEffect(() => {
    if (studio) setSaveFailed(!saveSession(studio))
  }, [studio])

  // Browsers unload idle tabs and reload them on return, so come back to the same page and Segment.
  useEffect(() => {
    if (initialPlace.page !== 'studio' || !studio) return
    // The browser's own restore works in pixels, which the virtual list's estimated heights throw off.
    history.scrollRestoration = 'manual'
    if (initialPlace.top > 0) scrollToSegment(initialPlace.top, 'start')
  }, [])
  const restored = useRef(false)
  useEffect(() => {
    const save = () => savePlace({ page, cursor, top: topSegment() })
    // On load the scroll above has not happened yet, so saving now would record the top of the page.
    if (restored.current) save()
    restored.current = true
    // Scrolling alone does not re-render, so save again as the page is hidden or closed.
    document.addEventListener('visibilitychange', save)
    window.addEventListener('pagehide', save)
    return () => {
      document.removeEventListener('visibilitychange', save)
      window.removeEventListener('pagehide', save)
    }
  }, [page, cursor])

  // A file picked while another Document is saved waits here until the user confirms the replace.
  const [pending, setPending] = useState<File | null>(null)

  function onPick(file: File) {
    setError(null)
    if (studio) setPending(file)
    else void onFile(file)
  }

  async function onFile(file: File) {
    setPending(null)
    const result = loadDocument(new Uint8Array(await file.arrayBuffer()), file.name)
    if (result.ok) {
      setStudio(result.studio)
      setPage('studio')
      setCursor(null)
      setError(null)
    } else {
      setError(result.error)
    }
  }

  const changedSegments = useMemo(() => new Set(studio?.changes().segments), [studio])

  function onHistoryStep(step: { studio: Studio; at: number | null }) {
    if (step.studio === studio) return
    setStudio(step.studio)
    if (step.at !== null) {
      setCursor({ segment: step.at, offset: 0 })
      scrollToSegment(step.at)
    } else setCursor(null)
  }
  useUndoRedoShortcuts(studio, onHistoryStep)
  const notesOmitted = studio ? studio.notesOmitted('txt') : 0
  const unsafeSegments = studio ? studio.unsafeSegments('txt') : 0

  if (page === 'home' || !studio) {
    return (
      <main className="landing">
        <h1>BoSegmentation Studio</h1>
        <p className="intro">
          Review where a Tibetan text is divided into Segments. Upload a Document, then split, merge and annotate its Segments and export the result.
        </p>
        <label className="upload">
          Upload a .txt, .md or .json Document
          <input
            type="file"
            accept=".txt,.md,.json"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) onPick(f)
              e.target.value = ''
            }}
          />
        </label>
        <div role="alert" className="error">{error?.message}</div>
        {studio && pending && (
          <div className="confirm-replace" role="alertdialog" aria-label="Replace Document">
            <p>
              Load <strong>{pending.name}</strong>? It replaces <strong>{studio.fileName}</strong> and its unsaved edits. Export first if you
              want to keep them.
            </p>
            <button type="button" className="primary" onClick={() => void onFile(pending)}>
              Load {pending.name}
            </button>{' '}
            <button type="button" onClick={() => setPending(null)}>
              Cancel
            </button>
          </div>
        )}
        {studio && !pending && (
          <p>
            <button type="button" onClick={() => setPage('studio')}>
              Continue with {studio.fileName}
            </button>
          </p>
        )}
      </main>
    )
  }

  return (
    <main>
      <h1>BoSegmentation Studio</h1>
      <div role="status" className="notices">
        {saveFailed && <p className="warning">Could not save your work in this browser. Export now.</p>}
        {notesOmitted > 0 && (
          <p className="warning">{count(notesOmitted, 'Note', 'Notes')} will not be included in .txt or .md exports (use .json to keep them)</p>
        )}
        {unsafeSegments > 0 && (
          <p className="warning">
            {count(unsafeSegments, 'Segment contains', 'Segments contain')} a blank line and will not reload the same from .txt or .md
          </p>
        )}
      </div>
      {studio && (
        <>
          <div className="toolbar">
            <div className="toolbar-group">
              <button type="button" onClick={() => { setError(null); setPage('home') }}>← Home</button>
              <strong title="Current Document">{studio.fileName}</strong>
              <span>{count(studio.segments.length, 'Segment', 'Segments')}</span>
            </div>
            <div className="toolbar-group">
              <ChangeNav studio={studio} selected={cursor?.segment ?? null} onSelect={(segment) => setCursor({ segment, offset: 0 })} />
              <UndoRedoButtons studio={studio} onStep={onHistoryStep} />
            </div>
            <div className="toolbar-group">
              <TextSize />
            </div>
            <div className="toolbar-group export-group" role="group" aria-label="Export">
              {(['txt', 'json', 'md'] as ExportFormat[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  className={f === 'txt' ? 'primary' : undefined}
                  onClick={() => {
                    const out = studio.export(f)
                    download(out.text, out.fileName)
                  }}
                >
                  Export .{f}
                </button>
              ))}
            </div>
          </div>
          <p className="hint">
            Click in a Segment to place the cursor, then press Enter to split. Backspace at the start merges with the Segment above
            (Shift+Backspace merges as a new Line). Left and Right arrows move by Syllable, Up and Down between Segments.
          </p>
          <CardList
            count={studio.segments.length}
            reveal={reveal}
            renderRow={(i) => (
              <>
                <Card
                  index={i}
                  merge={i > 0 ? <MergeControl studio={studio} index={i - 1} onChange={(next) => { setStudio(next); setCursor(null); revealSegment(i - 1) }} /> : undefined}
                  changed={changedSegments.has(i)}
                  segment={studio.segments[i]}
                  cursor={cursor?.segment === i ? cursor.offset : null}
                  syllables={studio.syllableCount(i)}
                  onPlaceCursor={(raw) => {
                    const offset = studio.snap(i, raw)
                    setCursor({ segment: i, offset })
                    return offset
                  }}
                  onStep={(from, direction) => {
                    const offset = studio.adjacentEdge(i, from, direction)
                    setCursor({ segment: i, offset })
                    return offset
                  }}
                  onNavigate={(delta) => {
                    const to = i + delta
                    if (to < 0 || to >= studio.segments.length) return
                    setCursor({ segment: to, offset: 0 })
                    revealSegment(to)
                  }}
                  onSplit={() => {
                    if (!cursor || cursor.segment !== i) return
                    const next = studio.split(i, cursor.offset)
                    if (next === studio) return
                    setStudio(next)
                    setCursor({ segment: i + 1, offset: 0 })
                    revealSegment(i + 1)
                  }}
                  onSetNote={(note) => setStudio((prev) => (prev ? prev.setNote(i, note) : prev))}
                  onBackspace={(e) => {
                    const next = mergeOnBackspace(studio, i, cursor?.segment === i ? cursor.offset : -1, e)
                    if (next) {
                      setStudio(next)
                      setCursor(null)
                      revealSegment(i - 1)
                    }
                  }}
                />
              </>
            )}
          />
        </>
      )}
    </main>
  )
}
