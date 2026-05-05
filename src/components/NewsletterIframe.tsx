import { useEffect, useRef } from 'react'
import type { SelectedElementData } from '../types'
import { getSelectedElementData } from '../utils/htmlDocument'

type NewsletterIframeProps = {
  previewHtml: string
  selectedId: string | null
  onElementClick: (data: SelectedElementData) => void
  onTextBlur: (id: string, text: string) => void
  /** El archivo se elige con &lt;input type="file"&gt; nativo dentro del iframe (label), sin .click() programático. */
  onImageUploadById: (id: string, file: File) => void
}

export function NewsletterIframe({
  previewHtml,
  selectedId,
  onElementClick,
  onTextBlur,
  onImageUploadById,
}: NewsletterIframeProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const onImageUploadRef = useRef(onImageUploadById)
  onImageUploadRef.current = onImageUploadById

  useEffect(() => {
    const iframe = iframeRef.current
    if (!iframe) return

    let removeDocListeners: (() => void) | undefined

    const bindToCurrentDocument = () => {
      removeDocListeners?.()
      const doc = iframe.contentDocument
      if (!doc?.documentElement) return

      if (selectedId) {
        doc.querySelectorAll('.visual-editor-selected').forEach((el) => {
          el.classList.remove('visual-editor-selected')
        })
        const selected = doc.querySelector(`[data-editor-id="${selectedId}"]`)
        if (selected) selected.classList.add('visual-editor-selected')
      }

      const handleImageFileChange = (event: Event) => {
        const target = event.target as EventTarget | null
        if (!target) return
        const maybeInput = target as Partial<HTMLInputElement> & {
          tagName?: string
          classList?: { contains: (token: string) => boolean }
          getAttribute?: (name: string) => string | null
        }
        if ((maybeInput.tagName ?? '').toLowerCase() !== 'input') return
        if ((maybeInput.type ?? '').toLowerCase() !== 'file') return
        if (!maybeInput.classList?.contains('visual-editor-img-file')) return
        const id = maybeInput.getAttribute?.('data-replace-img-id') ?? null
        const file = maybeInput.files?.[0]
        const input = maybeInput as HTMLInputElement
        input.value = ''
        if (id && file) onImageUploadRef.current(id, file)
      }

      const handleElementClick = (event: MouseEvent) => {
        const target = event.target as Element | null
        if (!target) return
        if (target.closest('.visual-editor-img-replace-label')) return

        const editable = target.closest('[data-editor-id]')
        if (!editable) return

        const tag = editable.tagName.toLowerCase()
        if (tag === 'a' || (tag === 'button' && editable.closest('a'))) {
          event.preventDefault()
        }

        doc.querySelectorAll('.visual-editor-selected').forEach((el) => {
          el.classList.remove('visual-editor-selected')
        })
        editable.classList.add('visual-editor-selected')

        const data = getSelectedElementData(editable)
        if (data) onElementClick(data)
      }

      const handleFocusOut = (event: FocusEvent) => {
        const t = event.target as Node | null
        if (!t) return
        const el =
          t.nodeType === Node.TEXT_NODE ? t.parentElement : (t as Element)
        if (!el) return
        const host = el.closest('[data-editor-id]')
        if (!host || host.tagName.toLowerCase() === 'img') return
        const id = host.getAttribute('data-editor-id')
        if (!id) return
        const next = event.relatedTarget as Node | null
        if (next && host.contains(next)) return
        onTextBlur(id, host.textContent ?? '')
      }

      doc.addEventListener('change', handleImageFileChange)
      doc.addEventListener('click', handleElementClick)
      doc.addEventListener('focusout', handleFocusOut, true)

      removeDocListeners = () => {
        doc.removeEventListener('change', handleImageFileChange)
        doc.removeEventListener('click', handleElementClick)
        doc.removeEventListener('focusout', handleFocusOut, true)
      }
    }

    const onFrameLoad = () => {
      bindToCurrentDocument()
    }

    iframe.addEventListener('load', onFrameLoad)
    bindToCurrentDocument()

    return () => {
      iframe.removeEventListener('load', onFrameLoad)
      removeDocListeners?.()
    }
  }, [previewHtml, selectedId, onElementClick, onTextBlur])

  return (
    <div className="mx-auto w-full max-w-[980px] rounded-2xl border border-slate-200 bg-white p-3 shadow-md">
      <div className="mx-auto w-full max-w-[620px] overflow-hidden rounded-xl border border-slate-200 bg-white">
        <iframe
          ref={iframeRef}
          title="Newsletter Preview"
          srcDoc={previewHtml}
          className="min-h-[800px] w-full border-0 bg-white"
        />
      </div>
    </div>
  )
}
