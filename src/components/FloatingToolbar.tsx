import { useRef } from 'react'
import type { SelectedElementData } from '../types'

type FloatingToolbarProps = {
  selected: SelectedElementData | null
  hrefValue: string
  onHrefValueChange: (value: string) => void
  imageSrcValue: string
  onImageSrcValueChange: (value: string) => void
  imageAltValue: string
  onImageAltValueChange: (value: string) => void
  onApplyLink: () => void
  onClearLink: () => void
  onApplyImage: () => void
  onReplaceImage: (file: File) => void
  onDone: () => void
  onAddCardAfter: (cardId: string) => void
  onDeleteCard: (cardId: string) => void
  onFlipCardImage: (cardId: string) => void
}

export function FloatingToolbar(props: FloatingToolbarProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const { selected } = props
  if (!selected) return null

  const cardId = selected.cardId

  return (
    <div className="sticky top-[66px] z-10 mx-auto mt-3 w-full max-w-[980px] flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
      {cardId ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 px-3 py-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Tarjeta
          </span>
          <button
            type="button"
            onClick={() => props.onAddCardAfter(cardId)}
            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
          >
            + Agregar tarjeta abajo
          </button>
          <button
            type="button"
            onClick={() => props.onFlipCardImage(cardId)}
            className="rounded-lg bg-slate-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
          >
            Imagen ⇄ (izquierda/derecha)
          </button>
          <button
            type="button"
            onClick={() => {
              if (window.confirm('¿Eliminar esta tarjeta? No se puede deshacer (salvo Restaurar original).')) {
                props.onDeleteCard(cardId)
              }
            }}
            className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-700"
          >
            Eliminar tarjeta
          </button>
        </div>
      ) : null}
      
      {selected.kind === 'text' ? (
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-slate-700">Editando texto ({selected.tagName.toUpperCase()})</p>
          <button type="button" onClick={props.onDone} className="rounded-lg bg-slate-800 px-3 py-2 text-sm text-white">Listo</button>
        </div>
      ) : null}

      {selected.kind === 'link' ? (
        <div className="flex flex-col gap-2 md:flex-row md:items-center">
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <input
              type="text"
              value={props.hrefValue}
              onChange={(e) => props.onHrefValueChange(e.target.value)}
              placeholder="https://…, mailto:… o ruta relativa"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            {selected.tagName === 'button' ? (
              <span className="text-xs text-slate-500">
                {props.hrefValue === '#' || !props.hrefValue
                  ? 'Si el botón no está dentro de un enlace, al aplicar se convertirá en <a> con la misma apariencia.'
                  : 'Si está dentro de <a>, se actualiza el href del enlace padre.'}
              </span>
            ) : null}
          </div>
          <button type="button" onClick={props.onApplyLink} className="rounded-lg bg-cyan-700 px-3 py-2 text-sm text-white">Aplicar URL</button>
          <button type="button" onClick={props.onClearLink} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">Quitar link</button>
          <button type="button" onClick={props.onDone} className="rounded-lg bg-slate-800 px-3 py-2 text-sm text-white">Listo</button>
        </div>
      ) : null}

      {selected.kind === 'image' ? (
        <div className="flex flex-col gap-3">
          <div className="grid gap-2 md:grid-cols-[1fr_auto]">
            <div className="flex min-w-0 flex-col gap-1">
              <label className="text-xs font-medium text-slate-600">URL de imagen (Drive, Imgur, etc.)</label>
              <input
                type="url"
                value={props.imageSrcValue}
                onChange={(e) => props.onImageSrcValueChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    props.onApplyImage()
                  }
                }}
                placeholder="https://drive.google.com/file/d/.../view o URL directa .jpg"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <p className="text-xs text-slate-500">
                En Google Drive pegá el enlace de compartir: al aplicar se convierte a{' '}
                <code className="text-[11px]">thumbnail?id=…&amp;sz=w1000</code>. El archivo debe estar en
                Cualquiera con el enlace. Otras URLs (Imgur, .jpg) se guardan tal cual.
              </p>
            </div>
            <button
              type="button"
              onClick={props.onApplyImage}
              className="h-fit rounded-lg bg-cyan-700 px-4 py-2 text-sm font-medium text-white md:self-end"
            >
              Aplicar URL
            </button>
          </div>
          <div className="grid gap-2 md:grid-cols-[1fr_auto_auto]">
            <input
              type="text"
              value={props.imageAltValue}
              onChange={(e) => props.onImageAltValueChange(e.target.value)}
              placeholder="Texto alternativo (alt)"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm whitespace-nowrap"
            >
              Subir archivo
            </button>
            <button type="button" onClick={props.onDone} className="rounded-lg bg-slate-800 px-3 py-2 text-sm text-white">
              Listo
            </button>
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (file) props.onReplaceImage(file)
              }}
            />
          </div>
        </div>
      ) : null}
      </div>
  )
}
