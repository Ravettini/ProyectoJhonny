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
}

export function FloatingToolbar(props: FloatingToolbarProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const { selected } = props
  if (!selected) return null

  return (
    <div className="sticky top-[66px] z-10 mx-auto mt-3 w-full max-w-[980px] rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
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
                  ? 'Si el botón no está dentro de un enlace, al aplicar se convertirá en &lt;a&gt; con la misma apariencia.'
                  : 'Si está dentro de &lt;a&gt;, se actualiza el href del enlace padre.'}
              </span>
            ) : null}
          </div>
          <button type="button" onClick={props.onApplyLink} className="rounded-lg bg-cyan-700 px-3 py-2 text-sm text-white">Aplicar URL</button>
          <button type="button" onClick={props.onClearLink} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">Quitar link</button>
          <button type="button" onClick={props.onDone} className="rounded-lg bg-slate-800 px-3 py-2 text-sm text-white">Listo</button>
        </div>
      ) : null}

      {selected.kind === 'image' ? (
        <div className="grid gap-2 md:grid-cols-[1fr_1fr_auto_auto]">
          <input
            type="text"
            value={props.imageSrcValue}
            onChange={(e) => props.onImageSrcValueChange(e.target.value)}
            placeholder="src"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="text"
            value={props.imageAltValue}
            onChange={(e) => props.onImageAltValueChange(e.target.value)}
            placeholder="alt"
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            Reemplazar imagen
          </button>
          <button type="button" onClick={props.onApplyImage} className="rounded-lg bg-cyan-700 px-3 py-2 text-sm text-white">Aplicar</button>
          <button type="button" onClick={props.onDone} className="rounded-lg bg-slate-800 px-3 py-2 text-sm text-white md:col-start-4">Listo</button>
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
      ) : null}
    </div>
  )
}
