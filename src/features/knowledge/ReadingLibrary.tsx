import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import { Card } from '../../components/ui/Card'
import { Button, buttonClass, inputClass } from '../../components/ui/Button'
import { ProgressBar } from '../../components/ui/Progress'
import { library, type Reading } from '../../services/reading'
import { useSubject } from '../../hooks/useSubject'
import { inspect, openPdf } from './pdf'

const home = '/knowledge/reading'
const storageError = 'Could not save on this device. Check free space and storage permissions.'
export default function ReadingLibrary() {
  const { copyId } = useParams()
  const navigate = useNavigate()
  const books = useLiveQuery(() => library.books.orderBy('updatedAt').reverse().toArray())
  const file = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [remove, setRemove] = useState('')
  async function add(item: File) {
    setBusy(true)
    setError('')
    try {
      const pages = await inspect(item)
      const id = await library.addCopy(item, pages).catch(() => {
        throw Error(storageError)
      })
      navigate(home + '/' + id)
    } catch (e) {
      setError(e instanceof Error ? e.message : storageError)
    } finally {
      setBusy(false)
    }
  }
  const selected = books?.find((b) => b.id === copyId)
  if (copyId && books)
    return selected ? (
      <Reader key={copyId} book={selected} />
    ) : (
      <Link to={home}>Copy unavailable · Back to Reading Library</Link>
    )
  return (
    <div className="space-y-4 border-t border-line pt-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Reading Library</h2>
        <input
          type="file"
          hidden
          ref={file}
          accept="application/pdf,.pdf"
          aria-label="Choose PDF"
          onChange={(e) => {
            const chosen = e.target.files?.[0]
            e.target.value = ''
            if (chosen) void add(chosen)
          }}
        />
        <Button variant="primary" className="min-h-11" disabled={busy} onClick={() => file.current?.click()}>
          {busy ? 'Opening…' : 'Import PDF'}
        </Button>
      </div>
      <p className="text-sm text-muted">
        Private to this app on this device · Up to 32 MB per PDF. Copies, notes and bookmarks are outside ASCEND
        backups. Clearing app or browser data can erase them. Keep your originals.
      </p>
      {error && <p role="alert">{error}</p>}
      {!books ? (
        <p>Opening library…</p>
      ) : !books.length ? (
        <Card>Choose a PDF to start reading. Your place is saved as you turn pages.</Card>
      ) : (
        books.map((b) => (
          <Card key={b.id} className="space-y-3">
            <p className="label">
              PDF · {(b.bytes / 1048576).toFixed(2)} MB · Page {b.page} of {b.pages}
            </p>
            <h3 className="break-words text-lg font-semibold">{b.title}</h3>
            <ProgressBar label="Reading position" height={6} value={(100 * b.page) / b.pages} />
            <p className="text-sm text-muted">
              {b.bookmarks.length} bookmarks · {Object.keys(b.notes).length} notes
            </p>
            <div className="flex flex-wrap gap-2">
              <Link to={home + '/' + b.id} className={buttonClass('primary', 'min-h-11')}>
                Resume · p. {b.page}
              </Link>
              <Button variant="ghost" onClick={() => setRemove(b.id)}>
                Remove copy
              </Button>
            </div>
            {remove === b.id && (
              <div className="space-y-2 border-t border-line pt-3">
                <p>
                  Permanently delete this local copy, position, bookmarks and notes? Your original file and lesson
                  progress stay intact.
                </p>
                <Button onClick={() => setRemove('')}>Cancel</Button>{' '}
                <Button
                  variant="danger"
                  onClick={() => void library.removeCopy(b.id).catch(() => setError(storageError))}
                >
                  Delete local copy
                </Button>
              </div>
            )}
          </Card>
        ))
      )}
    </div>
  )
}

function Reader({ book: b }: { book: Reading }) {
  const subject = useSubject('book-lab')
  const [error, setError] = useState('')
  const [zoom, setZoom] = useState(1)
  const [doc, setDoc] = useState<PDFDocumentProxy>()
  const top = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let active = true
    let task: ReturnType<typeof openPdf> | undefined
    async function load() {
      const blob = await library.copies.get(b.id)
      if (!blob) throw Error()
      const data = await blob.arrayBuffer()
      if (!active) return
      task = openPdf(data)
      const pdf = await task.promise
      if (active) setDoc(pdf)
    }
    void load().catch(() => {
      if (active) setError('Could not open the local copy. Try reopening the library or importing the original again.')
    })
    return () => {
      active = false
      void task?.destroy()
    }
  }, [b.id])
  async function save(fn: (item: Reading) => void) {
    setError('')
    try {
      await library.change(b.id, fn)
      return true
    } catch {
      setError(storageError)
      return false
    }
  }
  const page = b.page
  const marked = b.bookmarks.includes(page)
  const [draft, setDraft] = useState(b.notes[page] ?? '')
  const dirty = draft !== (b.notes[page] ?? '')
  const track = subject?.courses.find((c) => c.id === b.track)
  async function go(n: number) {
    if (n < 1 || n > b.pages || !Number.isInteger(n)) return
    if (dirty && !window.confirm('Discard the unsaved note and turn the page?')) return
    if (
      await save((item) => {
        item.page = n
      })
    ) {
      setDraft(b.notes[n] ?? '')
      top.current?.scrollIntoView({ block: 'start' })
    }
  }
  const navigation = (
    <div className="flex flex-wrap items-center justify-between gap-1">
      <Button className="min-h-11" disabled={page === 1} onClick={() => void go(page - 1)}>
        Previous
      </Button>
      <form
        key={page}
        className="flex items-center gap-1 text-sm"
        onSubmit={(e) => {
          e.preventDefault()
          void go(Number(new FormData(e.currentTarget).get('page')))
        }}
      >
        <input
          type="number"
          name="page"
          aria-label="Page number"
          className="h-10 w-14 border border-line bg-surface px-1"
          min={1}
          max={b.pages}
          required
          defaultValue={page}
        />
        <span>/ {b.pages}</span>
        <button className="min-h-10 px-1 font-semibold underline">Go</button>
      </form>
      <Button className="min-h-11" variant="primary" disabled={page === b.pages} onClick={() => void go(page + 1)}>
        Next
      </Button>
    </div>
  )
  return (
    <div ref={top} className="min-w-0 scroll-mt-20 space-y-3 border-t border-line pt-3">
      <Link to={home} className="text-sm underline">
        ← Reading Library
      </Link>
      <h2 className="break-words text-lg font-semibold">{b.title}</h2>
      {navigation}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          aria-pressed={marked}
          className="min-h-11"
          onClick={() =>
            void save((item) => {
              item.bookmarks = item.bookmarks.includes(page)
                ? item.bookmarks.filter((p) => p !== page)
                : [...item.bookmarks, page].sort((a, b) => a - b)
            })
          }
        >
          {marked ? 'Bookmarked' : 'Bookmark'}
        </Button>
        <select
          className="h-11 border border-line bg-surface px-2 text-sm"
          aria-label="Zoom"
          value={zoom}
          onChange={(e) => setZoom(Number(e.target.value))}
        >
          <option value={1}>Fit width</option>
          <option value={1.5}>150%</option>
          <option value={2}>200%</option>
          <option value={3}>300%</option>
        </select>
      </div>
      {error && <p role="alert">{error}</p>}
      {doc ? <Sheet key={page} doc={doc} page={page} zoom={zoom} /> : !error && <p role="status">Opening PDF…</p>}
      <Card className="space-y-3">
        <label className="block font-medium">
          Note for page {page}
          <textarea
            rows={3}
            maxLength={3000}
            className="mt-2 block w-full border border-line bg-surface p-2 text-base"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
        </label>
        <Button
          className="min-h-11"
          disabled={!dirty}
          onClick={() =>
            void save((item) => {
              if (draft.trim()) item.notes[page] = draft
              else delete item.notes[page]
            }).then((ok) => {
              if (ok && !draft.trim()) setDraft('')
            })
          }
        >
          {dirty ? (draft.trim() ? 'Save note' : 'Delete note') : draft ? 'Note saved' : 'Save note'}
        </Button>
        {dirty && <span className="ml-2 text-sm">Unsaved</span>}
        <p className="label">Bookmarks & notes</p>
        <div className="flex flex-wrap gap-2">
          {[...new Set([...b.bookmarks, ...Object.keys(b.notes).map(Number)])]
            .sort((a, b) => a - b)
            .map((n) => (
              <button
                key={n}
                className="max-w-full truncate border border-line px-3 py-3 text-sm"
                onClick={() => void go(n)}
              >
                {b.bookmarks.includes(n) ? '★ ' : ''}p. {n} {b.notes[n]}
              </button>
            ))}
          {!b.bookmarks.length && !Object.keys(b.notes).length && (
            <span className="text-sm text-muted">No saved pages yet.</span>
          )}
        </div>
        <label className="block">
          Link to Book Lab
          <select
            className={inputClass + ' mt-2 min-h-11'}
            value={b.track}
            onChange={(e) => {
              const value = e.target.value
              void save((item) => {
                item.track = value
              })
            }}
          >
            <option value="">No practice link</option>
            {subject?.courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </label>
        {track && (
          <Link className="block underline" to={'/knowledge/learn/book-lab?track=' + encodeURIComponent(track.id)}>
            Practice · {track.title} →
          </Link>
        )}
      </Card>
    </div>
  )
}

function Sheet({ doc, page, zoom }: { doc: PDFDocumentProxy; page: number; zoom: number }) {
  const frame = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [status, setStatus] = useState('Rendering…')
  useEffect(() => {
    const node = frame.current!
    const observer = new ResizeObserver(() => setWidth(node.clientWidth))
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    if (!width) return
    const node = frame.current!
    let active = true
    let cancel = () => {}
    async function paint() {
      setStatus('Rendering…')
      const sheet = await doc.getPage(page)
      if (!active) return
      const natural = sheet.getViewport({ scale: 1 })
      const size = width * zoom
      const scale = Math.min(
        (size * Math.max(1.5, devicePixelRatio)) / natural.width,
        Math.sqrt(5000000 / (natural.width * natural.height)),
        8192 / Math.max(natural.width, natural.height),
      )
      const viewport = sheet.getViewport({ scale })
      const canvas = document.createElement('canvas')
      canvas.width = Math.ceil(viewport.width)
      canvas.height = Math.ceil(viewport.height)
      canvas.style.width = size + 'px'
      canvas.style.maxWidth = 'none'
      canvas.setAttribute('aria-label', 'PDF page ' + page)
      const render = sheet.render({ canvas, viewport })
      cancel = () => render.cancel()
      await render.promise
      if (active) {
        node.replaceChildren(canvas)
        setStatus('')
      }
      sheet.cleanup()
    }
    void paint().catch(() => {
      if (active) setStatus('This page could not be displayed. Try another page.')
    })
    return () => {
      active = false
      cancel()
      node.replaceChildren()
    }
  }, [doc, page, width, zoom])
  return (
    <>
      {status && <p role="status">{status}</p>}
      <div ref={frame} className="w-full min-w-0 overflow-auto border border-line" style={{ maxHeight: '68dvh' }} />
    </>
  )
}
