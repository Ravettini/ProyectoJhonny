import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import type { ImageAsset } from '../types'
import { parseNewsletterFolderFiles } from '../utils/fileReaders'

type UploadScreenProps = {
  onReady: (html: string, imageMap: Map<string, ImageAsset>) => void
  onError: (message: string | null) => void
  onNotice?: (message: string | null) => void
}

export function UploadScreen({ onReady, onError, onNotice }: UploadScreenProps) {
  const folderRef = useRef<HTMLInputElement>(null)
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

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h2 className="text-xl font-semibold text-slate-900">
          Visual Newsletter Editor
        </h2>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed">
          Subí <strong>una carpeta</strong> que tenga adentro tu archivo{' '}
          <code className="rounded bg-slate-100 px-1 text-xs">.html</code> y las
          carpetas de imágenes (por ejemplo{' '}
          <code className="rounded bg-slate-100 px-1 text-xs">imgs/...</code>).
          El navegador te deja elegir la carpeta completa; ahí debe estar todo.
        </p>

        <div className="mt-6">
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
            className="w-full rounded-xl bg-slate-800 px-4 py-3.5 text-sm font-medium text-white shadow-sm transition hover:bg-slate-900 disabled:opacity-60 md:w-auto"
          >
            {busy ? 'Leyendo carpeta…' : 'Elegir carpeta del newsletter'}
          </button>
        </div>

        <p className="mt-4 text-xs text-slate-500">
          Si hay varios archivos <code className="text-slate-600">.html</code> o{' '}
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
