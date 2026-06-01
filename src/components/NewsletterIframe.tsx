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
  onImageUrlById: (id: string, url: string) => void
}

export function NewsletterIframe({
  previewHtml,
  selectedId,
  onElementClick,
  onTextBlur,
  onImageUploadById,
  onImageUrlById,
}: NewsletterIframeProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const onImageUploadRef = useRef(onImageUploadById)
  onImageUploadRef.current = onImageUploadById
  const onImageUrlRef = useRef(onImageUrlById)
  onImageUrlRef.current = onImageUrlById

  // Capturar scroll ANTES de que React aplique el nuevo srcDoc (durante render).
  const lastPreviewRef = useRef(previewHtml)
  const savedScrollRef = useRef<{ win: number; iframe: number } | null>(null)
  if (lastPreviewRef.current !== previewHtml) {
    const iframeDoc = iframeRef.current?.contentDocument
    const iframeScroll = iframeDoc?.scrollingElement?.scrollTop ?? 0
    savedScrollRef.current = {
      win: typeof window !== 'undefined' ? window.scrollY : 0,
      iframe: iframeScroll,
    }
    lastPreviewRef.current = previewHtml
  }

  useEffect(() => {
    const iframe = iframeRef.current
    if (!iframe) return

    let removeDocListeners: (() => void) | undefined

    const bindToCurrentDocument = () => {
      removeDocListeners?.()
      const doc = iframe.contentDocument
      if (!doc?.documentElement) return

      doc.querySelectorAll('.visual-editor-card-active').forEach((el) => {
        el.classList.remove('visual-editor-card-active')
      })
      if (selectedId) {
        doc.querySelectorAll('.visual-editor-selected').forEach((el) => {
          el.classList.remove('visual-editor-selected')
        })
        const selected = doc.querySelector(`[data-editor-id="${selectedId}"]`)
        if (selected) {
          selected.classList.add('visual-editor-selected')
          const card = selected.closest('[data-card-id]')
          if (card) card.classList.add('visual-editor-card-active')
        }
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

      const applyUrlFromInput = (id: string) => {
        const input = doc.querySelector(
          `.visual-editor-img-url-input[data-replace-img-id="${id}"]`,
        ) as HTMLInputElement | null
        const url = input?.value?.trim() ?? ''
        if (url) onImageUrlRef.current(id, url)
      }

      const handleImageUrlClick = (event: MouseEvent) => {
        const target = event.target as Element | null
        if (!target) return
        const btn = target.closest('.visual-editor-img-url-btn')
        if (!btn) return
        event.preventDefault()
        event.stopPropagation()
        const id = btn.getAttribute('data-replace-img-id')
        if (id) applyUrlFromInput(id)
      }

      const handleImageUrlKeydown = (event: KeyboardEvent) => {
        const target = event.target as Element | null
        if (!target?.classList?.contains('visual-editor-img-url-input')) return
        if (event.key !== 'Enter') return
        event.preventDefault()
        const id = target.getAttribute('data-replace-img-id')
        if (id) applyUrlFromInput(id)
      }

      const handleElementClick = (event: MouseEvent) => {
        const target = event.target as Element | null
        if (!target) return
        if (target.closest('.visual-editor-img-replace-label')) return
        if (target.closest('.visual-editor-img-url-bar')) return

        const editable = target.closest('[data-editor-id]')
        if (!editable) return

        const tag = editable.tagName.toLowerCase()
        if (tag === 'a' || (tag === 'button' && editable.closest('a'))) {
          event.preventDefault()
        }

        doc.querySelectorAll('.visual-editor-selected').forEach((el) => {
          el.classList.remove('visual-editor-selected')
        })
        doc.querySelectorAll('.visual-editor-card-active').forEach((el) => {
          el.classList.remove('visual-editor-card-active')
        })
        editable.classList.add('visual-editor-selected')
        const card = editable.closest('[data-card-id]')
        if (card) card.classList.add('visual-editor-card-active')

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
      doc.addEventListener('click', handleImageUrlClick)
      doc.addEventListener('click', handleElementClick)
      doc.addEventListener('keydown', handleImageUrlKeydown)
      doc.addEventListener('focusout', handleFocusOut, true)

      removeDocListeners = () => {
        doc.removeEventListener('change', handleImageFileChange)
        doc.removeEventListener('click', handleImageUrlClick)
        doc.removeEventListener('click', handleElementClick)
        doc.removeEventListener('keydown', handleImageUrlKeydown)
        doc.removeEventListener('focusout', handleFocusOut, true)
      }
    }

    const restoreScroll = () => {
      const saved = savedScrollRef.current
      if (!saved) return
      const iframeDoc = iframeRef.current?.contentDocument
      if (iframeDoc?.scrollingElement) {
        iframeDoc.scrollingElement.scrollTop = saved.iframe
      }
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: saved.win })
      }
      savedScrollRef.current = null
    }

    const onFrameLoad = () => {
      bindToCurrentDocument()
      // Doble RAF para esperar a que el contenido se mida antes de scrollear.
      requestAnimationFrame(() => requestAnimationFrame(restoreScroll))
    }

    iframe.addEventListener('load', onFrameLoad)
    bindToCurrentDocument()
    requestAnimationFrame(() => requestAnimationFrame(restoreScroll))

    return () => {
      iframe.removeEventListener('load', onFrameLoad)
      removeDocListeners?.()
    }
  }, [previewHtml, selectedId, onElementClick, onTextBlur, onImageUrlById])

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
