import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import type { ImageAsset } from '../types'
import { parseNewsletterFolderFiles, readHtmlFile } from '../utils/fileReaders'

type UploadScreenProps = {
  onReady: (html: string, imageMap: Map<string, ImageAsset>) => void
  onError: (message: string | null) => void
  onNotice?: (message: string | null) => void
}

export function UploadScreen({ onReady, onError, onNotice }: UploadScreenProps) {
  const folderRef = useRef<HTMLInputElement>(null)
  const htmlFileRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [lastSummary, setLastSummary] = useState<string | null>(null)
  const [cardError, setCardError] = useState<string | null>(null)

  useEffect(() => {
    const input = folderRef.current
    if (!input) return
    input.multiple = true
    try {
      input.setAttribute('webkitdirectory', '')
      input.setAttribute('directory', '')
    } catch {
      /* algunos navegadores no exponen directory */
    }
  }, [])

  const onFolderChange = async (event: ChangeEvent<HTMLInputElement>) => {
    // Importante: copiar a array ANTES de limpiar el input; si no, el FileList
    // puede quedar vacío tras el await y parece que "no pasa nada".
    const list = Array.from(event.target.files ?? [])
    event.target.value = ''
    if (list.length === 0) return

    onError(null)
    onNotice?.(null)
    setCardError(null)
    setBusy(true)
    try {
      const result = await parseNewsletterFolderFiles(list)
      if (!result.ok) {
        setCardError(result.error)
        onError(result.error)
        setLastSummary(null)
        return
      }
      if (result.notice) {
        onNotice?.(result.notice)
      }
      setLastSummary(
        `Listo: ${result.htmlFileName} · ${result.imageMap.size} imagen(es) en la carpeta`,
      )
      onReady(result.html, result.imageMap)
    } catch {
      const msg = 'No se pudo procesar la carpeta. Probá de nuevo.'
      setCardError(msg)
      onError(msg)
      setLastSummary(null)
    } finally {
      setBusy(false)
    }
  }

  const onSingleHtmlChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    onError(null)
    onNotice?.(null)
    setCardError(null)
    setBusy(true)
    try {
      const html = await readHtmlFile(file)
      if (!html.trim()) {
        const msg = 'El HTML está vacío.'
        setCardError(msg)
        onError(msg)
        setLastSummary(null)
        return
      }
      setLastSummary(`Listo: ${file.name} · sin imágenes locales`)
      onNotice?.(
        'Cargaste un HTML suelto: las imágenes locales no van a aparecer hasta que cargues la carpeta de imágenes (botón "Imágenes" en la barra) o uses URLs absolutas (Drive, https://, etc.).',
      )
      onReady(html, new Map())
    } catch {
      const msg = 'No se pudo leer el archivo HTML.'
      setCardError(msg)
      onError(msg)
      setLastSummary(null)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h2 className="text-xl font-semibold text-slate-900">
          Visual Newsletter Editor
        </h2>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed">
          Tenés dos formas de empezar:
        </p>
        <ul className="mt-2 list-disc pl-5 text-sm text-slate-600 leading-relaxed">
          <li>
            <strong>Carpeta completa</strong> con tu archivo{' '}
            <code className="rounded bg-slate-100 px-1 text-xs">.html</code> y las
            subcarpetas de imágenes (por ejemplo{' '}
            <code className="rounded bg-slate-100 px-1 text-xs">imgs/...</code>) — así
            ves todo desde el inicio.
          </li>
          <li>
            <strong>Solo el archivo HTML</strong> — las imágenes locales no se ven hasta
            que cargues la carpeta de imágenes desde el botón{' '}
            <em>“Imágenes”</em> de la barra superior, o uses URLs absolutas (Drive,
            https://…).
          </li>
        </ul>

        <div className="mt-6 flex flex-col gap-3 md:flex-row md:items-center">
          <input
            ref={folderRef}
            type="file"
            className="hidden"
            multiple
            onChange={onFolderChange}
          />
          <button
            type="button"
            onClick={() => folderRef.current?.click()}
            disabled={busy}
            className="rounded-xl bg-slate-800 px-4 py-3.5 text-sm font-medium text-white shadow-sm transition hover:bg-slate-900 disabled:opacity-60"
          >
            {busy ? 'Leyendo…' : 'Elegir carpeta del newsletter'}
          </button>

          <input
            ref={htmlFileRef}
            type="file"
            accept=".html,.htm,text/html"
            className="hidden"
            onChange={onSingleHtmlChange}
          />
          <button
            type="button"
            onClick={() => htmlFileRef.current?.click()}
            disabled={busy}
            className="rounded-xl border border-slate-300 bg-white px-4 py-3.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-60"
          >
            {busy ? 'Leyendo…' : 'Subir solo HTML'}
          </button>
        </div>

        <p className="mt-4 text-xs text-slate-500">
          Si elegís una carpeta con varios archivos{' '}
          <code className="text-slate-600">.html</code> o{' '}
          <code className="text-slate-600">.htm</code>, se usa{' '}
          <code className="text-slate-600">index.html</code> /{' '}
          <code className="text-slate-600">index.htm</code> si existe; si no, el
          primero por orden de nombre.
        </p>

        {cardError ? (
          <p
            className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            role="alert"
          >
            {cardError}
          </p>
        ) : null}

        {lastSummary ? (
          <p className="mt-4 text-sm text-emerald-800">{lastSummary}</p>
        ) : null}
      </div>
    </div>
  )
}
