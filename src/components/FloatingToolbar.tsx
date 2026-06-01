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
  imageLinkValue: string
  onImageLinkValueChange: (value: string) => void
  onApplyImageLink: () => void
  onApplyLink: () => void
  onClearLink: () => void
  onApplyImage: () => void
  onReplaceImage: (file: File) => void
  onDone: () => void
  onAddCardAfter: (cardId: string) => void
  onDeleteCard: (cardId: string) => void
  onFlipCardImage: (cardId: string) => void
  onAddSectionTitleBeforeCard: (cardId: string) => void
  onDeleteSectionTitle: (editorId: string) => void
  onAddCardAfterSection: (sectionEditorId: string) => void
}

function KindBadge({ kind, tagName }: { kind: string; tagName: string }) {
  const label =
    kind === 'image' ? 'Imagen' : kind === 'link' ? 'Enlace' : 'Texto'
  const color =
    kind === 'image'
      ? 'bg-violet-100 text-violet-700'
      : kind === 'link'
        ? 'bg-cyan-100 text-cyan-700'
        : 'bg-amber-100 text-amber-700'
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${color}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {label} <span className="opacity-60">· {tagName.toUpperCase()}</span>
    </span>
  )
}

export function FloatingToolbar(props: FloatingToolbarProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const { selected } = props

  if (!selected) {
    return (
      <div className="flex w-full flex-col gap-3 rounded-2xl border border-dashed border-slate-300 bg-white/70 p-5 text-slate-500">
        <h3 className="text-sm font-semibold text-slate-700">Panel de edición</h3>
        <p className="text-xs leading-relaxed">
          Hacé clic en un <strong>título, párrafo, imagen o botón</strong> del newsletter para
          editarlo. Si el elemento está dentro de una tarjeta, vas a poder
          <strong> agregar, eliminar o invertir</strong> la imagen desde acá.
        </p>
      </div>
    )
  }

  const cardId = selected.cardId
  const cardFlippable = selected.cardFlippable === true

  return (
    <div className="flex w-full flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-md">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <KindBadge kind={selected.kind} tagName={selected.tagName} />
        <button
          type="button"
          onClick={props.onDone}
          className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
        >
          Listo
        </button>
      </div>

      {cardId ? (
        <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-gradient-to-br from-slate-50 to-cyan-50 px-3 py-3">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Tarjeta
          </span>
          <div className={cardFlippable ? 'grid grid-cols-2 gap-2' : 'flex flex-col gap-2'}>
            <button
              type="button"
              onClick={() => props.onAddCardAfter(cardId)}
              className="inline-flex items-center justify-center gap-1 rounded-lg bg-emerald-600 px-2 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700"
            >
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14M5 12h14" />
              </svg>
              Agregar abajo
            </button>
            {cardFlippable ? (
              <button
                type="button"
                onClick={() => props.onFlipCardImage(cardId)}
                className="inline-flex items-center justify-center gap-1 rounded-lg bg-slate-700 px-2 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-slate-800"
              >
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M7 16h10M7 16l3-3m-3 3l3 3M17 8H7m10 0l-3-3m3 3l-3 3" />
                </svg>
                Imagen ⇄ texto
              </button>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => props.onAddSectionTitleBeforeCard(cardId)}
            className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14M5 12h14" />
            </svg>
            Título de sección arriba
          </button>
          <button
            type="button"
            onClick={() => {
              if (window.confirm('¿Eliminar esta tarjeta? Podés volver con Restaurar.')) {
                props.onDeleteCard(cardId)
              }
            }}
            className="inline-flex items-center justify-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-rose-700"
          >
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" />
            </svg>
            Eliminar tarjeta
          </button>
        </div>
      ) : null}

      {selected.isSectionTitle ? (
        <div className="flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-3">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-800">
            Título de sección
          </span>
          <p className="text-xs text-amber-900/80">
            Editá el texto haciendo clic en el título del newsletter.
          </p>
          <button
            type="button"
            onClick={() => props.onAddCardAfterSection(selected.id)}
            className="inline-flex items-center justify-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700"
          >
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14M5 12h14" />
            </svg>
            Agregar tarjeta debajo
          </button>
          <button
            type="button"
            onClick={() => {
              if (window.confirm('¿Eliminar este título de sección?')) {
                props.onDeleteSectionTitle(selected.id)
              }
            }}
            className="inline-flex items-center justify-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-rose-700"
          >
            Eliminar título de sección
          </button>
        </div>
      ) : null}

      {selected.kind === 'text' && !selected.isSectionTitle ? (
        <p className="text-xs text-slate-500">
          Hacé clic en el texto del newsletter para editarlo directamente. Al terminar tocá Listo.
        </p>
      ) : null}

      {selected.kind === 'link' ? (
        <div className="flex flex-col gap-2">
          <label className="text-xs font-medium text-slate-600">URL del enlace</label>
          <input
            type="text"
            value={props.hrefValue}
            onChange={(e) => props.onHrefValueChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                props.onApplyLink()
              }
            }}
            placeholder="https://…  mailto:…  o ruta relativa"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-200"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={props.onApplyLink}
              className="flex-1 rounded-lg bg-cyan-600 px-3 py-2 text-sm font-semibold text-white hover:bg-cyan-700"
            >
              Aplicar
            </button>
            <button
              type="button"
              onClick={props.onClearLink}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50"
            >
              Quitar
            </button>
          </div>
          {selected.tagName === 'button' ? (
            <span className="text-xs text-slate-500">
              Si el botón no está dentro de un enlace, al aplicar se convertirá en un &lt;a&gt; con el mismo estilo.
            </span>
          ) : null}
        </div>
      ) : null}

      {selected.kind === 'image' ? (
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-2">
            <label className="text-xs font-medium text-slate-600">URL de imagen</label>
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
              placeholder="https://… o enlace de Drive"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-200"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={props.onApplyImage}
                className="flex-1 rounded-lg bg-cyan-600 px-3 py-2 text-sm font-semibold text-white hover:bg-cyan-700"
              >
                Aplicar URL
              </button>
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                Subir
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
            <p className="text-[11px] leading-snug text-slate-500">
              Drive: pegá el enlace de compartir (debe estar en &quot;Cualquiera con el
              enlace&quot;). Otras URLs (Imgur, .jpg) se usan tal cual.
            </p>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-slate-600">Texto alternativo (alt)</label>
            <input
              type="text"
              value={props.imageAltValue}
              onChange={(e) => props.onImageAltValueChange(e.target.value)}
              placeholder="Descripción de la imagen"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-200"
            />
          </div>

          <div className="flex flex-col gap-2 border-t border-slate-200 pt-3">
            <label className="text-xs font-medium text-slate-600">
              URL del enlace (clic en la imagen)
            </label>
            <input
              type="url"
              value={props.imageLinkValue}
              onChange={(e) => props.onImageLinkValueChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  props.onApplyImageLink()
                }
              }}
              placeholder="https://instagram.com/…"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-200"
            />
            <button
              type="button"
              onClick={props.onApplyImageLink}
              className="rounded-lg bg-violet-600 px-3 py-2 text-sm font-semibold text-white hover:bg-violet-700"
            >
              Aplicar enlace
            </button>
            <p className="text-[11px] leading-snug text-slate-500">
              Dejá el campo vacío y aplicá para quitar el enlace de la imagen.
            </p>
          </div>
        </div>
      ) : null}
    </div>
  )
}
