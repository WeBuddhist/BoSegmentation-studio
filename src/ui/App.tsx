import { Card } from './Card'
import { ChangeNav } from './ChangeNav'
import { useEffect, useMemo, useState } from 'react'
import { CardList } from './CardList'
import { TextSize } from './TextSize'
import { loadSession, saveSession } from './savedSession'
import { UndoRedoButtons, useUndoRedoShortcuts } from './UndoRedo'
import { scrollToSegment } from './scroll'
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
  const [error, setError] = useState<LoadError | null>(null)
  const [format, setFormat] = useState<ExportFormat>(() => studio?.format ?? 'txt')
  const [cursor, setCursor] = useState<{ segment: number; offset: number } | null>(null)
  const [reveal, setReveal] = useState<{ index: number; token: number } | null>(null)
  const revealSegment = (index: number) => setReveal((r) => ({ index, token: (r?.token ?? 0) + 1 }))

  const [saveFailed, setSaveFailed] = useState(false)
  useEffect(() => {
    if (studio) setSaveFailed(!saveSession(studio))
  }, [studio])

  async function onFile(file: File) {
    if (studio && !window.confirm(`"${studio.fileName}" is open. Loading a new file replaces it. Export your work first if you want to keep it. Continue?`)) return
    const result = loadDocument(new Uint8Array(await file.arrayBuffer()), file.name)
    if (result.ok) {
      setStudio(result.studio)
      setCursor(null)
      setFormat(result.studio.format)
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
  const notesOmitted = studio ? studio.notesOmitted(format) : 0
  const unsafeSegments = studio ? studio.unsafeSegments(format) : 0

  return (
    <main>
      <h1>BoSegmentation Studio</h1>
      <label className="upload">
        Upload a .txt, .md or .json Document
        <input
          type="file"
          accept=".txt,.md,.json"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) void onFile(f)
            e.target.value = ''
          }}
        />
      </label>
      <div role="alert" className="error">{error?.message}</div>
      <div role="status" className="notices">
        {studio && saveFailed && <p className="warning">Could not save your work in this browser. Export now.</p>}
        {studio && notesOmitted > 0 && (
          <p className="warning">{count(notesOmitted, 'Note', 'Notes')} will not be included</p>
        )}
        {studio && unsafeSegments > 0 && (
          <p className="warning">
            {count(unsafeSegments, 'Segment contains', 'Segments contain')} a blank line and will not reload the same from .{format}
          </p>
        )}
      </div>
      {!studio && (
        <p className="intro">
          Review where a Tibetan text is divided into Segments. Upload a Document, then split, merge and annotate its Segments and export the result.
        </p>
      )}
      {studio && (
        <>
          <div className="toolbar">
            <div className="toolbar-group">
              <strong title="Current Document">{studio.fileName}</strong>
              <span>{count(studio.segments.length, 'Segment', 'Segments')}</span>
            </div>
            <div className="toolbar-group">
              <ChangeNav studio={studio} selected={cursor?.segment ?? null} onSelect={(segment) => setCursor({ segment, offset: 0 })} />
              <UndoRedoButtons studio={studio} onStep={onHistoryStep} />
            </div>
            <div className="toolbar-group">
              <label>
                Export as{' '}
                <select value={format} onChange={(e) => setFormat(e.target.value as ExportFormat)}>
                  <option value="txt">.txt</option>
                  <option value="md">.md</option>
                  <option value="json">.json</option>
                </select>
              </label>
              <TextSize />
            </div>
            <button
              type="button"
              className="primary"
              onClick={() => {
                const out = studio.export(format)
                download(out.text, out.fileName)
              }}
            >
              Export
            </button>
          </div>
          <p className="hint">
            Click in a Segment to place the cursor, then press Enter to split. Backspace at the start merges with the Segment above
            (Shift+Backspace merges as a new Line). Up and Down arrows move between Segments.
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
                  onPlaceCursor={(raw) => setCursor({ segment: i, offset: studio.snap(i, raw) })}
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
