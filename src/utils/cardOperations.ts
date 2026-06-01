/**
 * Detección y manipulación de "tarjetas" (cards) en newsletters.
 * Una tarjeta = contenedor que tiene una imagen + texto/CTA en columnas (típico newsletter por tabla).
 */

const CARD_ATTR = 'data-card-id'
const CARD_CLASS = 'visual-editor-card'

function isBodyOrHtml(el: Element | null): boolean {
  if (!el) return true
  const tag = el.tagName.toLowerCase()
  return tag === 'body' || tag === 'html'
}

/**
 * Busca el contenedor "tarjeta" para una imagen.
 * Heurística: el primer ancestro `<tr>` con 2+ celdas, o si no existe, la `<table>` más cercana.
 */
function findCardContainerForImage(img: Element): Element | null {
  let el: Element | null = img.parentElement
  let fallbackTable: Element | null = null
  while (el && !isBodyOrHtml(el)) {
    const tag = el.tagName.toLowerCase()
    if (tag === 'tr') {
      const tds = el.querySelectorAll(':scope > td, :scope > th')
      if (tds.length >= 2) return el
    }
    if (tag === 'table' && !fallbackTable) {
      fallbackTable = el
    }
    el = el.parentElement
  }
  return fallbackTable
}

/**
 * Marca todas las tarjetas detectadas con `data-card-id` y la clase `visual-editor-card`.
 * Se ejecuta una sola vez al cargar y luego cada vez que cambia la estructura.
 */
export function detectAndMarkCards(doc: Document): void {
  doc.querySelectorAll(`[${CARD_ATTR}]`).forEach((el) => {
    el.removeAttribute(CARD_ATTR)
    el.classList.remove(CARD_CLASS)
  })

  const imgs = Array.from(doc.querySelectorAll('img'))
  const cards: Element[] = []
  const seen = new Set<Element>()
  for (const img of imgs) {
    const card = findCardContainerForImage(img)
    if (!card || seen.has(card)) continue
    seen.add(card)
    cards.push(card)
  }

  cards.forEach((card, idx) => {
    card.setAttribute(CARD_ATTR, `card-${idx}`)
    card.classList.add(CARD_CLASS)
  })
}

/** Renumera todos los `data-editor-id` para que no haya duplicados después de clonar. */
function renumberEditorIds(doc: Document): void {
  const nodes = doc.querySelectorAll('[data-editor-id]')
  nodes.forEach((node, idx) => {
    node.setAttribute('data-editor-id', `editable-${idx}`)
  })
}

/** Limpia clases/atributos de selección y wraps de preview (los reaplica buildPreviewHtml). */
function cleanPreviewArtifacts(card: Element): void {
  card.querySelectorAll('.visual-editor-selected').forEach((el) => {
    el.classList.remove('visual-editor-selected')
  })
  card.querySelectorAll('.visual-editor-img-wrap').forEach((wrap) => {
    const img = wrap.querySelector('img')
    if (img && wrap.parentNode) {
      wrap.parentNode.insertBefore(img, wrap)
    }
    wrap.remove()
  })
}

export function addCardAfter(doc: Document, cardId: string): Document {
  const clone = doc.cloneNode(true) as Document
  const card = clone.querySelector(`[${CARD_ATTR}="${cardId}"]`)
  if (!card || !card.parentNode) return doc

  const newCard = card.cloneNode(true) as Element
  cleanPreviewArtifacts(newCard)
  newCard.classList.remove('visual-editor-selected')

  card.parentNode.insertBefore(newCard, card.nextSibling)

  renumberEditorIds(clone)
  detectAndMarkCards(clone)
  return clone
}

export function removeCard(doc: Document, cardId: string): Document {
  const clone = doc.cloneNode(true) as Document
  const card = clone.querySelector(`[${CARD_ATTR}="${cardId}"]`)
  if (!card) return doc

  card.remove()
  renumberEditorIds(clone)
  detectAndMarkCards(clone)
  return clone
}

/**
 * Invierte la posición de la imagen dentro de una tarjeta.
 * Funciona para `<tr>` con varias celdas (caso típico) reordenando los `<td>` directos.
 */
export function flipCardImagePosition(doc: Document, cardId: string): Document {
  const clone = doc.cloneNode(true) as Document
  const card = clone.querySelector(`[${CARD_ATTR}="${cardId}"]`)
  if (!card) return doc

  const tag = card.tagName.toLowerCase()
  if (tag === 'tr') {
    const cells = Array.from(card.querySelectorAll(':scope > td, :scope > th'))
    if (cells.length < 2) return doc
    const imgCellIdx = cells.findIndex((cell) => cell.querySelector('img'))
    if (imgCellIdx === -1) return doc
    const otherIdx = imgCellIdx === 0 ? cells.length - 1 : 0
    const a = cells[imgCellIdx]
    const b = cells[otherIdx]
    const parent = card
    const marker = clone.createTextNode('')
    parent.insertBefore(marker, a)
    parent.insertBefore(a, b)
    parent.insertBefore(b, marker)
    marker.remove()
    return clone
  }

  // Fallback para tarjetas que no son <tr>: reordenar primer hijo con imagen vs los demás.
  const childWithImg = Array.from(card.children).find((c) => c.querySelector('img'))
  if (!childWithImg) return doc
  const firstChild = card.firstElementChild
  if (firstChild === childWithImg) {
    card.appendChild(childWithImg)
  } else {
    card.insertBefore(childWithImg, firstChild)
  }
  return clone
}
