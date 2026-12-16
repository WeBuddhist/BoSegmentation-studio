import { Fragment, useState } from 'react'
import { caretAtCardStart, MergeControl, mergeOnBackspace } from './MergeControl'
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

  async function onFile(file: File) {
    const result = loadDocument(new Uint8Array(await file.arrayBuffer()), file.name)
    if (result.ok) {
      setStudio(result.studio)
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
            <button
              onClick={() => {
                const out = studio.export(format)
                download(out.text, out.fileName)
              }}
            >
              Export
            </button>
          </div>
          <ol className="cards">
            {studio.segments.map((seg, i) => (
              <Fragment key={i}>
              {i > 0 && <MergeControl studio={studio} index={i - 1} onChange={setStudio} />}
              <li className="card">
                <span className="num">{i + 1}</span>
                <div
                  className="text"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    const atStart = caretAtCardStart(e.currentTarget)
                    const next = mergeOnBackspace(studio, i, atStart ? 0 : -1, e)
                    if (next) setStudio(next)
                  }}
                >
                  {seg.text.split('\n').map((line, j) => (
                    <div key={j} className="line">{line}</div>
                  ))}
                </div>
              </li>
              </Fragment>
            ))}
          </ol>
        </>
      )}
    </main>
  )
}
