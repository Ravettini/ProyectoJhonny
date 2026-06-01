import type { EditableKind, SelectedElementData } from '../types'
import { resolveImageSrc } from './imageResolver'
import { normalizeImageUrl } from './imageUrl'
import { detectAndMarkCards } from './cardOperations'
import type { ImageAsset } from '../types'

const EDITABLE_SELECTOR = 'h1,h2,h3,h4,h5,h6,p,a,button,img'
const FORBIDDEN_CONTAINER = 'script,style,noscript'

export function parseHtmlToDocument(rawHtml: string): Document {
  return new DOMParser().parseFromString(rawHtml, 'text/html')
}

export function withEditorBindings(doc: Document): Document {
  const clone = doc.cloneNode(true) as Document
  const nodes = clone.querySelectorAll(EDITABLE_SELECTOR)
  let index = 0
  nodes.forEach((node) => {
    if (node.closest(FORBIDDEN_CONTAINER)) return
    node.setAttribute('data-editor-id', `editable-${index}`)
    node.classList.add('visual-editor-editable')
    if (node.tagName.toLowerCase() === 'img') {
      const img = node as HTMLImageElement
      if (!img.getAttribute('data-editor-original-src')) {
        img.setAttribute('data-editor-original-src', img.getAttribute('src') ?? '')
      }
    }
    index += 1
  })
  detectAndMarkCards(clone)
  return clone
}

export function serializeDocument(doc: Document): string {
  const dt = doc.doctype
  const dtLine = dt ? `<!DOCTYPE ${dt.name}>` : '<!DOCTYPE html>'
  return `${dtLine}\n${doc.documentElement.outerHTML}`
}

export function injectEditorStyle(doc: Document): void {
  const style = doc.createElement('style')
  style.id = 'visual-editor-style'
  style.textContent = `
.visual-editor-editable:hover {
  outline: 2px dashed #00a6a6;
  cursor: text;
}
.visual-editor-editable img,
img.visual-editor-editable {
  cursor: pointer;
}
.visual-editor-selected {
  outline: 3px solid #00384f !important;
  outline-offset: 3px;
}
/* Algunos newsletters traen user-select:none; sin esto no se puede escribir. */
.visual-editor-editable[contenteditable="true"],
.visual-editor-selected[contenteditable="true"] {
  user-select: text !important;
  -webkit-user-select: text !important;
}
button.visual-editor-editable[contenteditable="true"] {
  pointer-events: auto;
}
/* Refuerzo para que el navegador permita escribir y borrar dentro del preview */
[data-editor-id][contenteditable="true"] {
  -webkit-user-modify: read-write !important;
}
/* Solo preview: envoltorio + botón por imagen (no existe en el documento exportado) */
.visual-editor-img-wrap {
  position: relative;
  display: inline-block;
  max-width: 100%;
  vertical-align: middle;
  z-index: 0;
}
.visual-editor-img-wrap > img {
  display: block;
  max-width: 100%;
  height: auto;
}
/* Label + input nativo: el usuario abre el archivo sin input.click() programático */
.visual-editor-img-replace-label {
  position: absolute;
  right: 6px;
  bottom: 6px;
  z-index: 2147483646;
  cursor: pointer;
  display: inline-block;
  margin: 0;
  padding: 0;
}
.visual-editor-img-file {
  position: absolute;
  inset: 0;
  width: 100%;
  min-height: 100%;
  opacity: 0.01;
  cursor: pointer;
  font-size: 0;
  z-index: 2;
}
.visual-editor-img-replace-ui {
  position: relative;
  z-index: 1;
  display: inline-block;
  font-size: 11px;
  font-weight: 600;
  padding: 6px 10px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.45);
  background: rgba(0, 56, 79, 0.92);
  color: #fff;
  font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.25);
  pointer-events: none;
}
.visual-editor-img-replace-label:hover .visual-editor-img-replace-ui {
  background: rgba(0, 80, 110, 0.95);
}
.visual-editor-img-url-bar {
  position: absolute;
  left: 6px;
  right: 6px;
  bottom: 6px;
  z-index: 2147483645;
  display: flex;
  gap: 4px;
  align-items: center;
}
.visual-editor-img-url-input {
  flex: 1;
  min-width: 0;
  font-size: 11px;
  padding: 5px 8px;
  border-radius: 6px;
  border: 1px solid rgba(255, 255, 255, 0.5);
  background: rgba(255, 255, 255, 0.95);
  color: #0f172a;
  font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
}
.visual-editor-img-url-btn {
  flex-shrink: 0;
  font-size: 11px;
  font-weight: 600;
  padding: 5px 8px;
  border-radius: 6px;
  border: 1px solid rgba(255, 255, 255, 0.45);
  background: rgba(0, 56, 79, 0.92);
  color: #fff;
  cursor: pointer;
  font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
}
.visual-editor-img-url-btn:hover {
  background: rgba(0, 80, 110, 0.95);
}
/* Resalte sutil cuando hay un elemento de la tarjeta seleccionado */
.visual-editor-card.visual-editor-card-active {
  outline: 2px dashed rgba(0, 56, 79, 0.55);
  outline-offset: 4px;
}
`
  doc.head.appendChild(style)
}

/** Envuelve cada img editable con un botón “Subir imagen” (solo para el HTML del iframe). */
function wrapPreviewImagesWithReplaceControl(doc: Document): void {
  const imgs = Array.from(doc.querySelectorAll('img[data-editor-id]'))
  for (const img of imgs) {
    const id = img.getAttribute('data-editor-id')
    if (!id) continue
    const parent = img.parentNode
    if (!parent) continue
    const wrap = doc.createElement('span')
    wrap.className = 'visual-editor-img-wrap'
    parent.insertBefore(wrap, img)
    wrap.appendChild(img)
    const urlBar = doc.createElement('div')
    urlBar.className = 'visual-editor-img-url-bar'
    const urlInput = doc.createElement('input')
    urlInput.type = 'text'
    urlInput.className = 'visual-editor-img-url-input'
    urlInput.setAttribute('data-replace-img-id', id)
    urlInput.placeholder = 'URL o enlace de Drive'
    const urlBtn = doc.createElement('button')
    urlBtn.type = 'button'
    urlBtn.className = 'visual-editor-img-url-btn'
    urlBtn.setAttribute('data-replace-img-id', id)
    urlBtn.textContent = 'URL'
    urlBar.appendChild(urlInput)
    urlBar.appendChild(urlBtn)
    wrap.appendChild(urlBar)

    const label = doc.createElement('label')
    label.className = 'visual-editor-img-replace-label'
    const fileInput = doc.createElement('input')
    fileInput.type = 'file'
    fileInput.accept = 'image/*'
    fileInput.className = 'visual-editor-img-file'
    fileInput.setAttribute('data-replace-img-id', id)
    const ui = doc.createElement('span')
    ui.className = 'visual-editor-img-replace-ui'
    ui.textContent = 'Subir'
    label.appendChild(fileInput)
    label.appendChild(ui)
    wrap.appendChild(label)
  }
}

export function buildPreviewHtml(
  workingDocument: Document,
  imageMap: Map<string, ImageAsset>,
): string {
  const doc = workingDocument.cloneNode(true) as Document
  doc.querySelectorAll('img').forEach((node) => {
    const img = node as HTMLImageElement
    const src = img.getAttribute('src') ?? ''
    const resolved = normalizeImageUrl(resolveImageSrc(src, imageMap))
    img.setAttribute('src', resolved)
  })
  wrapPreviewImagesWithReplaceControl(doc)
  /* Edición directa: sin esto el primer clic no alcanza para activar escritura en muchos casos */
  doc.querySelectorAll('[data-editor-id]').forEach((node) => {
    if (node.tagName.toLowerCase() === 'img') return
    node.setAttribute('contenteditable', 'true')
    node.setAttribute('spellcheck', 'false')
  })
  injectEditorStyle(doc)
  return serializeDocument(doc)
}

function findCardIdForElement(el: Element): string | undefined {
  const card = el.closest('[data-card-id]')
  return card?.getAttribute('data-card-id') ?? undefined
}

export function getSelectedElementData(el: Element): SelectedElementData | null {
  const id = el.getAttribute('data-editor-id')
  if (!id) return null

  const cardId = findCardIdForElement(el)
  const tagName = el.tagName.toLowerCase()
  if (tagName === 'img') {
    const img = el as HTMLImageElement
    return {
      id,
      kind: 'image',
      tagName,
      cardId,
      src: img.getAttribute('src') ?? '',
      originalSrc: img.getAttribute('data-editor-original-src') ?? img.getAttribute('src') ?? '',
      alt: img.getAttribute('alt') ?? '',
    }
  }

  const isLink = tagName === 'a' || tagName === 'button'
  if (isLink) {
    const parent = el.parentElement
    const parentIsA = parent?.tagName.toLowerCase() === 'a'
    const href =
      tagName === 'a'
        ? ((el as HTMLAnchorElement).getAttribute('href') ?? '#')
        : parentIsA
          ? ((parent as HTMLAnchorElement).getAttribute('href') ?? '#')
          : (el as HTMLButtonElement).getAttribute('formaction') ?? '#'
    return {
      id,
      kind: 'link',
      tagName,
      cardId,
      text: el.textContent ?? '',
      href,
    }
  }

  return {
    id,
    kind: 'text',
    tagName,
    cardId,
    text: el.textContent ?? '',
  }
}

/** Botón suelto → enlace con las mismas clases/estilo (típico en newsletters tipo “botón”). */
function replaceButtonWithAnchor(
  doc: Document,
  btn: HTMLButtonElement,
  href: string,
): void {
  const a = doc.createElement('a')
  const editorId = btn.getAttribute('data-editor-id')
  if (editorId) a.setAttribute('data-editor-id', editorId)
  a.setAttribute('href', href)
  if (btn.className) a.className = btn.className
  const st = btn.getAttribute('style')
  if (st) a.setAttribute('style', st)
  for (const attr of Array.from(btn.attributes)) {
    const n = attr.name.toLowerCase()
    if (
      n === 'data-editor-id' ||
      n === 'type' ||
      n === 'name' ||
      n === 'value' ||
      n === 'form' ||
      n === 'formaction' ||
      n === 'class' ||
      n === 'style' ||
      n === 'href' ||
      n.startsWith('on')
    ) {
      continue
    }
    a.setAttribute(attr.name, attr.value)
  }
  a.innerHTML = btn.innerHTML
  btn.parentNode?.replaceChild(a, btn)
}

export function updateElementInDom(
  workingDocument: Document,
  id: string,
  patch: Partial<SelectedElementData>,
): Document {
  const doc = workingDocument.cloneNode(true) as Document
  const el = doc.querySelector(`[data-editor-id="${id}"]`)
  if (!el) return workingDocument

  const tag = el.tagName.toLowerCase()

  if (patch.text !== undefined && tag !== 'img') {
    el.textContent = patch.text
  }

  if (patch.href !== undefined && tag === 'a') {
    const href = patch.href.trim() || '#'
    ;(el as HTMLAnchorElement).setAttribute('href', href)
  }

  if (patch.href !== undefined && tag === 'button') {
    const href = patch.href.trim() || '#'
    const parent = el.parentElement
    if (parent && parent.tagName.toLowerCase() === 'a') {
      ;(parent as HTMLAnchorElement).setAttribute('href', href)
    } else {
      replaceButtonWithAnchor(doc, el as HTMLButtonElement, href)
    }
  }

  if (patch.src !== undefined && tag === 'img') {
    const img = el as HTMLImageElement
    const src = normalizeImageUrl(patch.src)
    img.setAttribute('data-editor-original-src', src)
    img.removeAttribute('src')
    img.setAttribute('src', src)
    img.src = src
  }

  if (patch.alt !== undefined && tag === 'img') {
    ;(el as HTMLImageElement).setAttribute('alt', patch.alt)
  }

  return doc
}

export function getElementKind(tagName: string): EditableKind {
  if (tagName === 'img') return 'image'
  if (tagName === 'a' || tagName === 'button') return 'link'
  return 'text'
}
