import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist/legacy/build/pdf.mjs'
import worker from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'
GlobalWorkerOptions.workerSrc = worker
const base = import.meta.env.DEV ? '/node_modules/pdfjs-dist/' : '/assets/pdf/'
export function openPdf(data: ArrayBuffer) {
  return getDocument({
    data,
    cMapUrl: base + 'cmaps/',
    standardFontDataUrl: base + 'standard_fonts/',
    wasmUrl: base + 'wasm/',
    iccUrl: base + 'iccs/',
    useWorkerFetch: true,
    enableXfa: false,
    canvasMaxAreaInBytes: 16777216,
  })
}
export async function inspect(file: File) {
  if (!file.size || file.size > 32 * 1024 * 1024) throw Error('Choose a non-empty PDF up to 32 MB.')
  const bytes = await file.arrayBuffer()
  if (!new TextDecoder().decode(bytes.slice(0, 1024)).includes('%PDF-')) throw Error('Choose a PDF file.')
  const task = openPdf(bytes)
  try {
    const doc = await task.promise
    await doc.getPage(1)
    return doc.numPages
  } catch {
    throw Error('Unable to open this PDF. Choose a valid file without password protection.')
  } finally {
    await task.destroy()
  }
}
