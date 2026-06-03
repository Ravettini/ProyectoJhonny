import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from 'react'
import type { ImageAsset, SelectedElementData } from '../types'
import { buildExportHtml } from '../utils/exportHtml'
import { buildNewsletterZip } from '../utils/exportZip'
import { buildPreviewHtml, updateElementInDom } from '../utils/htmlDocument'
import { readImageFolderFiles, revokeImageAssets } from '../utils/fileReaders'
import { resolveImageSrc } from '../utils/imageResolver'
import { normalizeImageUrl } from '../utils/imageUrl'
import {
  addCardAfter,
  addCardAfterSectionTitle,
  addSectionTitleAtEnd,
  addSectionTitleBeforeCard,
  flipCardImagePosition,
  removeCard,
  removeSectionTitle,
} from '../utils/cardOperations'
import { FloatingToolbar } from './FloatingToolbar'
import { MobilePreviewModal } from './MobilePreviewModal'
import { NewsletterIframe } from './NewsletterIframe'
import { TopBar } from './TopBar'

type EditorShellProps = {
  originalDocument: Document
  workingDocument: Document
  setWorkingDocument: (doc: Document) => void
  selected: SelectedElementData | null
  setSelected: (value: SelectedElementData | null) => void
  imageMap: Map<string, ImageAsset>
  setImageMap: (map: Map<string, ImageAsset>) => void
  onLoadAnother: () => void
}

async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result)
      else reject(new Error('No se pudo convertir la imagen'))
    }
    reader.onerror = () => reject(new Error('No se pudo convertir la imagen'))
    reader.readAsDataURL(file)
  })
}

export function EditorShell({
  originalDocument,
  workingDocument,
  setWorkingDocument,
  selected,
  setSelected,
  imageMap,
  setImageMap,
  onLoadAnother,
}: EditorShellProps) {
  const folderInputRef = useRef<HTMLInputElement>(null)
  const workingDocRef = useRef(workingDocument)
  workingDocRef.current = workingDocument
  const selectedRef = useRef(selected)
  selectedRef.current = selected

  const [hrefValue, setHrefValue] = useState('')
  const [imageSrcValue, setImageSrcValue] = useState('')
  const [imageAltValue, setImageAltValue] = useState('')
  const [imageLinkValue, setImageLinkValue] = useState('')
  const [previewHtmlSnapshot, setPreviewHtmlSnapshot] = useState<string | null>(null)

  useEffect(() => {
    const input = folderInputRef.current
    if (!input) return
    input.multiple = true
    try {
      input.setAttribute('webkitdirectory', '')
      input.setAttribute('directory', '')
    } catch {
      /* no-op */
    }
  }, [])

  const previewHtml = useMemo(
    () => buildPreviewHtml(workingDocument, imageMap),
    [workingDocument, imageMap],
  )

  const updateSelectedFields = useCallback((data: SelectedElementData) => {
    setSelected(data)
    setHrefValue(data.kind === 'link' ? (data.href ?? '') : '')
    if (data.kind === 'image') {
      setImageSrcValue(data.originalSrc ?? data.src ?? '')
      setImageAltValue(data.alt ?? '')
      setImageLinkValue(data.linkHref ?? '')
    } else {
      setImageSrcValue('')
      setImageAltValue('')
      setImageLinkValue('')
    }
  }, [])

  const onTextBlur = useCallback((id: string, text: string) => {
    const doc = updateElementInDom(workingDocRef.current, id, { text })
    setWorkingDocument(doc)
    const node = doc.querySelector(`[data-editor-id="${id}"]`)
    const newText = node?.textContent ?? ''
    const sel = selectedRef.current
    if (sel?.id === id) {
      setSelected({ ...sel, text: newText })
    }
  }, [setWorkingDocument, setSelected])

  const onImageUploadById = useCallback(
    async (id: string, file: File) => {
      const base64 = await fileToBase64(file)
      const el = workingDocRef.current.querySelector(
        `[data-editor-id="${id}"]`,
      ) as HTMLImageElement | null
      const alt = el?.getAttribute('alt') ?? ''
      const doc = updateElementInDom(workingDocRef.current, id, {
        src: base64,
        alt,
      })
      setWorkingDocument(doc)
      const sel = selectedRef.current
      if (sel?.id === id && sel.kind === 'image') {
        setSelected({
          ...sel,
          src: base64,
          originalSrc: base64,
          alt,
        })
        setImageSrcValue(base64)
        setImageAltValue(alt)
      }
    },
    [setWorkingDocument],
  )

  const onApplyLink = () => {
    if (!selected || selected.kind !== 'link') return
    const doc = updateElementInDom(workingDocument, selected.id, {
      href: hrefValue.trim() || '#',
    })
    setWorkingDocument(doc)
    const node = doc.querySelector(`[data-editor-id="${selected.id}"]`) as HTMLElement | null
    let hrefOut = hrefValue.trim() || '#'
    if (node) {
      const t = node.tagName.toLowerCase()
      if (t === 'a') {
        hrefOut = node.getAttribute('href') ?? '#'
      } else if (t === 'button') {
        const pa = node.parentElement
        if (pa?.tagName.toLowerCase() === 'a') {
          hrefOut = pa.getAttribute('href') ?? '#'
        }
      }
    }
    updateSelectedFields({
      ...selected,
      href: hrefOut,
      text: node?.textContent ?? selected.text,
      tagName: node ? node.tagName.toLowerCase() : selected.tagName,
    })
  }

  const onClearLink = () => {
    setHrefValue('#')
    if (!selected || selected.kind !== 'link') return
    const doc = updateElementInDom(workingDocument, selected.id, { href: '#' })
    setWorkingDocument(doc)
    updateSelectedFields({ ...selected, href: '#' })
  }

  const applyImageSrc = useCallback(
    (id: string, rawSrc: string, alt: string) => {
      const src = normalizeImageUrl(rawSrc)
      if (!src.trim()) return
      const doc = updateElementInDom(workingDocRef.current, id, { src, alt })
      setWorkingDocument(doc)
      const sel = selectedRef.current
      if (sel?.id === id && sel.kind === 'image') {
        updateSelectedFields({
          ...sel,
          src,
          originalSrc: src,
          alt,
        })
        setImageSrcValue(src)
        setImageAltValue(alt)
      }
    },
    [setWorkingDocument, updateSelectedFields],
  )

  const onApplyImage = () => {
    if (!selected || selected.kind !== 'image') return
    applyImageSrc(selected.id, imageSrcValue, imageAltValue)
  }

  const onApplyImageLink = () => {
    if (!selected || selected.kind !== 'image') return
    const doc = updateElementInDom(workingDocRef.current, selected.id, {
      linkHref: imageLinkValue.trim(),
    })
    setWorkingDocument(doc)
    const img = doc.querySelector(`[data-editor-id="${selected.id}"]`) as HTMLImageElement | null
    const parentA = img?.parentElement?.tagName.toLowerCase() === 'a' ? img.parentElement : null
    const linkOut = parentA ? (parentA.getAttribute('href') ?? '') : ''
    updateSelectedFields({
      ...selected,
      linkHref: linkOut,
    })
    setImageLinkValue(linkOut)
  }

  const onImageUrlById = useCallback(
    (id: string, url: string) => {
      const el = workingDocRef.current.querySelector(
        `[data-editor-id="${id}"]`,
      ) as HTMLImageElement | null
      const alt = el?.getAttribute('alt') ?? ''
      applyImageSrc(id, url, alt)
    },
    [applyImageSrc],
  )

  const onReplaceImage = async (file: File) => {
    if (!selected || selected.kind !== 'image') return
    const base64 = await fileToBase64(file)
    setImageSrcValue(base64)
    const doc = updateElementInDom(workingDocument, selected.id, { src: base64, alt: imageAltValue })
    setWorkingDocument(doc)
    updateSelectedFields({
      ...selected,
      src: base64,
      originalSrc: base64,
      alt: imageAltValue,
    })
  }

  const onDownload = () => {
    const html = buildExportHtml(workingDocument)
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'newsletter-editado.html'
    a.click()
    URL.revokeObjectURL(url)
  }

  const onDownloadZip = async () => {
    try {
      const blob = await buildNewsletterZip(workingDocument, imageMap)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'newsletter-carpeta.zip'
      a.click()
      URL.revokeObjectURL(url)
    } catch (e) {
      console.error(e)
      window.alert(
        'No se pudo generar el ZIP. Probá de nuevo o usá “Solo HTML”.',
      )
    }
  }

  const onCopy = async () => {
    const html = buildExportHtml(workingDocument)
    await navigator.clipboard.writeText(html)
  }

  const onOpenPreview = useCallback(() => {
    // Clonamos el doc y resolvemos las imágenes locales (paths relativos como
    // "imgs/foto.jpg" o sin imageMap aún) usando el imageMap actual. Si no lo
    // hacemos, en el iframe del modal los src relativos no resuelven (la base
    // del srcdoc es about:srcdoc) y el preview queda en blanco.
    const docForPreview = workingDocRef.current.cloneNode(true) as Document
    docForPreview.querySelectorAll('img').forEach((node) => {
      const img = node as HTMLImageElement
      const src = img.getAttribute('src') ?? ''
      const resolved = resolveImageSrc(src, imageMap)
      if (resolved && resolved !== src) img.setAttribute('src', resolved)
    })
    setPreviewHtmlSnapshot(buildExportHtml(docForPreview))
  }, [imageMap])

  const onClosePreview = useCallback(() => {
    setPreviewHtmlSnapshot(null)
  }, [])

  const onRestore = () => {
    setWorkingDocument(originalDocument.cloneNode(true) as Document)
    setSelected(null)
  }

  const onAddCardAfter = useCallback(
    (cardId: string) => {
      const doc = addCardAfter(workingDocRef.current, cardId)
      setWorkingDocument(doc)
    },
    [setWorkingDocument],
  )

  const onDeleteCard = useCallback(
    (cardId: string) => {
      const doc = removeCard(workingDocRef.current, cardId)
      setWorkingDocument(doc)
      setSelected(null)
    },
    [setWorkingDocument, setSelected],
  )

  const onFlipCardImage = useCallback(
    (cardId: string) => {
      const doc = flipCardImagePosition(workingDocRef.current, cardId)
      setWorkingDocument(doc)
    },
    [setWorkingDocument],
  )

  const onAddSectionTitleBeforeCard = useCallback(
    (cardId: string) => {
      const doc = addSectionTitleBeforeCard(workingDocRef.current, cardId)
      setWorkingDocument(doc)
    },
    [setWorkingDocument],
  )

  const onAddSectionAtEnd = useCallback(() => {
    const doc = addSectionTitleAtEnd(workingDocRef.current)
    setWorkingDocument(doc)
  }, [setWorkingDocument])

  const onDeleteSectionTitle = useCallback(
    (editorId: string) => {
      const doc = removeSectionTitle(workingDocRef.current, editorId)
      setWorkingDocument(doc)
      setSelected(null)
    },
    [setWorkingDocument, setSelected],
  )

  const onAddCardAfterSection = useCallback(
    (sectionEditorId: string) => {
      const doc = addCardAfterSectionTitle(workingDocRef.current, sectionEditorId)
      setWorkingDocument(doc)
    },
    [setWorkingDocument],
  )

  const onFolderSelected = async (event: ChangeEvent<HTMLInputElement>) => {
    const list = Array.from(event.target.files ?? [])
    event.target.value = ''
    if (list.length === 0) return
    revokeImageAssets(imageMap)
    const map = await readImageFolderFiles(list)
    setImageMap(map)
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <TopBar
        onLoadOther={onLoadAnother}
        onLoadFolder={() => folderInputRef.current?.click()}
        onAddSection={onAddSectionAtEnd}
        onPreview={onOpenPreview}
        onDownload={onDownload}
        onDownloadZip={onDownloadZip}
        onCopy={onCopy}
        onRestore={onRestore}
      />

      <input
        ref={folderInputRef}
        type="file"
        className="hidden"
        multiple
        onChange={onFolderSelected}
      />
      <main className="mx-auto grid w-full max-w-[1400px] gap-4 px-3 py-5 md:px-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0">
          <NewsletterIframe
            previewHtml={previewHtml}
            selectedId={selected?.id ?? null}
            onElementClick={updateSelectedFields}
            onTextBlur={onTextBlur}
            onImageUploadById={onImageUploadById}
            onImageUrlById={onImageUrlById}
          />
        </div>

        <aside className="lg:sticky lg:top-[88px] lg:self-start">
          <FloatingToolbar
            selected={selected}
            hrefValue={hrefValue}
            onHrefValueChange={setHrefValue}
            imageSrcValue={imageSrcValue}
            onImageSrcValueChange={setImageSrcValue}
            imageAltValue={imageAltValue}
            onImageAltValueChange={setImageAltValue}
            imageLinkValue={imageLinkValue}
            onImageLinkValueChange={setImageLinkValue}
            onApplyImageLink={onApplyImageLink}
            onApplyLink={onApplyLink}
            onClearLink={onClearLink}
            onApplyImage={onApplyImage}
            onReplaceImage={onReplaceImage}
            onDone={() => setSelected(null)}
            onAddCardAfter={onAddCardAfter}
            onDeleteCard={onDeleteCard}
            onFlipCardImage={onFlipCardImage}
            onAddSectionTitleBeforeCard={onAddSectionTitleBeforeCard}
            onDeleteSectionTitle={onDeleteSectionTitle}
            onAddCardAfterSection={onAddCardAfterSection}
          />
        </aside>
      </main>

      {previewHtmlSnapshot !== null && (
        <MobilePreviewModal html={previewHtmlSnapshot} onClose={onClosePreview} />
      )}
    </div>
  )
}
