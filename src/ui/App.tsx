import { Card } from './Card'
import { useState } from 'react'
import { CardList } from './CardList'
import { TextSize } from './TextSize'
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
  const [studio, setStudio] = useState<Studio | null>(null)
  const [error, setError] = useState<LoadError | null>(null)
  const [format, setFormat] = useState<ExportFormat>('txt')
  const [cursor, setCursor] = useState<{ segment: number; offset: number } | null>(null)
  const [reveal, setReveal] = useState<{ index: number; token: number } | null>(null)
  const revealSegment = (index: number) => setReveal((r) => ({ index, token: (r?.token ?? 0) + 1 }))

  async function onFile(file: File) {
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

  return (
    <main>
      <h1>BoSegmentation Studio</h1>
      <label className="upload">
        Upload a .txt or .md Document
        <input
          type="file"
          accept=".txt,.md"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) void onFile(f)
            e.target.value = ''
          }}
        />
      </label>
      {error && <p role="alert" className="error">{error.message}</p>}
      {studio && (
        <>
          <div className="toolbar">
            <strong>{studio.fileName}</strong>
            <span>{studio.segments.length} Segments</span>
            <label>
              Export as{' '}
              <select value={format} onChange={(e) => setFormat(e.target.value as ExportFormat)}>
                <option value="txt">.txt</option>
                <option value="md">.md</option>
              </select>
            </label>
            <TextSize />
            <button
              onClick={() => {
                const out = studio.export(format)
                download(out.text, out.fileName)
              }}
            >
              Export
            </button>
          </div>
          <CardList
            count={studio.segments.length}
            reveal={reveal}
            renderRow={(i) => (
              <>
                {i > 0 && <MergeControl studio={studio} index={i - 1} onChange={(next) => { setStudio(next); setCursor(null); revealSegment(i - 1) }} />}
                <Card
                  index={i}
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
