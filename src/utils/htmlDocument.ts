import type { EditableKind, SelectedElementData } from '../types'
import { resolveImageSrc } from './imageResolver'
import { normalizeImageUrl } from './imageUrl'
import { canFlipCard, detectAndMarkCards, normalizeNoteCardStructure } from './cardOperations'
import type { ImageAsset } from '../types'

const EDITABLE_SELECTOR = 'h1,h2,h3,h4,h5,h6,p,a,button,img'
const FORBIDDEN_CONTAINER = 'script,style,noscript'

export function parseHtmlToDocument(rawHtml: string): Document {
  return new DOMParser().parseFromString(rawHtml, 'text/html')
}

export function withEditorBindings(doc: Document): Document {
  const clone = doc.cloneNode(true) as Document
  normalizeNoteCardStructure(clone)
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
/* Tarjeta: borde punteado tenue al pasar el mouse, fuerte al estar activa */
.visual-editor-card {
  transition: outline-color 120ms ease, box-shadow 120ms ease;
}
.visual-editor-card:hover {
  outline: 2px dashed rgba(6, 182, 212, 0.45);
  outline-offset: 6px;
  cursor: pointer;
}
.visual-editor-card.visual-editor-card-active {
  outline: 3px dashed rgb(6, 182, 212);
  outline-offset: 6px;
  box-shadow: 0 0 0 6px rgba(6, 182, 212, 0.08);
}
/* Refuerzo de border-radius en cards: si la card pierde su .note-media por
   alguna edición o copy/paste, igual queremos que la imagen se vea con el
   redondeo correcto. */
section.note { overflow: hidden; }
section.note > img,
section.note > a > img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
section.note .note-media,
section.note > a,
section.note > img {
  border-radius: 22px 0 0 22px;
}
section.note.reverse .note-media,
section.note.reverse > a,
section.note.reverse > img {
  border-radius: 0 22px 22px 0;
}
`
  doc.head.appendChild(style)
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
  /* Edición directa: sin esto el primer clic no alcanza para activar escritura en muchos casos */
  doc.querySelectorAll('[data-editor-id]').forEach((node) => {
    if (node.tagName.toLowerCase() === 'img') return
    node.setAttribute('contenteditable', 'true')
    node.setAttribute('spellcheck', 'false')
  })
  injectEditorStyle(doc)
  return serializeDocument(doc)
}

function findCardContext(el: Element): { cardId?: string; cardFlippable?: boolean } {
  const card = el.closest('[data-card-id]')
  if (!card) return {}
  return {
    cardId: card.getAttribute('data-card-id') ?? undefined,
    cardFlippable: canFlipCard(card),
  }
}

export function getSelectedElementData(el: Element): SelectedElementData | null {
  const id = el.getAttribute('data-editor-id')
  if (!id) return null

  const { cardId, cardFlippable } = findCardContext(el)
  const tagName = el.tagName.toLowerCase()
  if (tagName === 'img') {
    const img = el as HTMLImageElement
    const parentA = img.parentElement?.tagName.toLowerCase() === 'a' ? img.parentElement : null
    return {
      id,
      kind: 'image',
      tagName,
      cardId,
      cardFlippable,
      src: img.getAttribute('src') ?? '',
      originalSrc: img.getAttribute('data-editor-original-src') ?? img.getAttribute('src') ?? '',
      alt: img.getAttribute('alt') ?? '',
      linkHref: parentA ? (parentA.getAttribute('href') ?? '') : '',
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
      cardFlippable,
      text: el.textContent ?? '',
      href,
    }
  }

  return {
    id,
    kind: 'text',
    tagName,
    cardId,
    cardFlippable,
    isSectionTitle: el.matches('h2.section-title'),
    text: el.textContent ?? '',
  }
}

function applyImageLinkWrap(doc: Document, img: HTMLImageElement, linkHref: string): void {
  const href = linkHref.trim()
  const parent = img.parentElement

  if (!href) {
    if (parent?.tagName.toLowerCase() === 'a') {
      const anchor = parent
      anchor.parentNode?.insertBefore(img, anchor)
      anchor.remove()
    }
    return
  }

  if (parent?.tagName.toLowerCase() === 'a') {
    parent.setAttribute('href', href)
    parent.setAttribute('target', '_blank')
    parent.setAttribute('rel', 'noopener noreferrer')
    ensureAnchorFillsMedia(parent, img)
    return
  }

  const a = doc.createElement('a')
  a.setAttribute('href', href)
  a.setAttribute('target', '_blank')
  a.setAttribute('rel', 'noopener noreferrer')
  img.parentNode?.insertBefore(a, img)
  a.appendChild(img)
  ensureAnchorFillsMedia(a, img)
}

/**
 * Cuando el <a> está dentro de un contenedor de imagen (.note-media, .feat-media, etc.)
 * que usa `position:relative` + `overflow:hidden` para recortar con border-radius,
 * el <a> debe ocupar todo el contenedor y el <img> dentro debe ser bloque al 100%.
 * Así el recorte (border-radius) se sigue aplicando correctamente.
 */
function ensureAnchorFillsMedia(anchor: Element, img: HTMLImageElement): void {
  const media = anchor.closest('.note-media, .feat-media, .featured-media, .hero-media')
  if (!media) return
  const aEl = anchor as HTMLElement
  const prev = aEl.getAttribute('style') ?? ''
  const declarations = [
    'display:block',
    'position:absolute',
    'inset:0',
    'width:100%',
    'height:100%',
    'line-height:0',
    'text-decoration:none',
  ]
  const cleaned = prev
    .split(';')
    .map((s) => s.trim())
    .filter((s) => {
      if (!s) return false
      const key = s.split(':')[0]?.trim().toLowerCase()
      return !['display', 'position', 'inset', 'width', 'height', 'line-height', 'text-decoration'].includes(key)
    })
  aEl.setAttribute('style', [...cleaned, ...declarations].join('; '))
  const prevImg = img.getAttribute('style') ?? ''
  const cleanedImg = prevImg
    .split(';')
    .map((s) => s.trim())
    .filter((s) => {
      if (!s) return false
      const key = s.split(':')[0]?.trim().toLowerCase()
      return !['width', 'height', 'object-fit', 'display'].includes(key)
    })
  img.setAttribute(
    'style',
    [...cleanedImg, 'width:100%', 'height:100%', 'object-fit:cover', 'display:block'].join('; '),
  )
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

  if (patch.linkHref !== undefined && tag === 'img') {
    applyImageLinkWrap(doc, el as HTMLImageElement, patch.linkHref)
  }

  return doc
}

export function getElementKind(tagName: string): EditableKind {
  if (tagName === 'img') return 'image'
  if (tagName === 'a' || tagName === 'button') return 'link'
  return 'text'
}
