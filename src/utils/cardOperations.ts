/**
 * Deteccion y manipulacion de "tarjetas" (cards) en newsletters.
 * Para newsletters con section.note, el flip es toggle de clase "reverse"
 * (el CSS del newsletter ya invierte columnas y border-radius).
 */

const CARD_ATTR = 'data-card-id'
const CARD_CLASS = 'visual-editor-card'

function isBodyOrHtml(el: Element | null): boolean {
  if (!el) return true
  const tag = el.tagName.toLowerCase()
  return tag === 'body' || tag === 'html'
}

function isLayoutContainer(el: Element): boolean {
  return ['tr', 'td', 'table', 'tbody', 'div', 'section', 'article'].includes(
    el.tagName.toLowerCase(),
  )
}

function hasMeaningfulText(el: Element): boolean {
  if (el.querySelector('h1,h2,h3,h4,h5,h6,p,a,button')) return true
  return (el.textContent ?? '').replace(/\s+/g, ' ').trim().length >= 10
}

function looksLikeNewsCard(el: Element): boolean {
  return Boolean(el.querySelector('img')) && hasMeaningfulText(el)
}

function isNoteSection(el: Element): boolean {
  return el.tagName.toLowerCase() === 'section' && el.classList.contains('note')
}

function isFeaturedSection(el: Element): boolean {
  return el.tagName.toLowerCase() === 'section' && el.classList.contains('featured')
}

function isKnownCardSection(el: Element): boolean {
  return isNoteSection(el) || isFeaturedSection(el)
}

function findCardContainerForImage(img: Element): Element | null {
  let el: Element | null = img.parentElement
  let fallbackLayout: Element | null = null
  while (el && !isBodyOrHtml(el)) {
    if (isLayoutContainer(el)) {
      fallbackLayout ??= el
      if (looksLikeNewsCard(el)) return el
    }
    el = el.parentElement
  }
  return fallbackLayout
}

function detectKnownCardSections(doc: Document): Element[] {
  return Array.from(doc.querySelectorAll('section.note, section.featured'))
}

function detectCardsHeuristic(doc: Document): Element[] {
  const cards: Element[] = []
  const seen = new Set<Element>()
  Array.from(doc.querySelectorAll('img')).forEach((img) => {
    const card = findCardContainerForImage(img)
    if (!card || seen.has(card)) return
    seen.add(card)
    cards.push(card)
  })
  return cards
}

export function detectAndMarkCards(doc: Document): void {
  doc.querySelectorAll(`[${CARD_ATTR}]`).forEach((el) => {
    el.removeAttribute(CARD_ATTR)
    el.classList.remove(CARD_CLASS)
  })

  const known = detectKnownCardSections(doc)
  const cards = known.length > 0 ? known : detectCardsHeuristic(doc)

  cards.forEach((card, idx) => {
    card.setAttribute(CARD_ATTR, `card-${idx}`)
    card.classList.add(CARD_CLASS)
  })
}

export function canFlipCard(card: Element): boolean {
  return isKnownCardSection(card)
}

function renumberEditorIds(doc: Document): void {
  doc.querySelectorAll('[data-editor-id]').forEach((node, idx) => {
    node.setAttribute('data-editor-id', `editable-${idx}`)
  })
}

function cleanPreviewArtifacts(card: Element): void {
  card.querySelectorAll('.visual-editor-selected').forEach((el) => {
    el.classList.remove('visual-editor-selected')
  })
  card.classList.remove('visual-editor-card-active')
}

/**
 * Detecta un "separador" entre tarjetas: un hermano sin imagen y con muy poco
 * texto (típicamente la línea punteada de los newsletters).
 */
function isSeparatorLike(el: Element | null): boolean {
  if (!el) return false
  if (el.hasAttribute(CARD_ATTR)) return false
  if (el.querySelector('img')) return false
  const text = (el.textContent ?? '').replace(/\s+/g, ' ').trim()
  if (text.length > 12) return false
  return true
}

export function addCardAfter(doc: Document, cardId: string): Document {
  const clone = doc.cloneNode(true) as Document
  const card = clone.querySelector(`[${CARD_ATTR}="${cardId}"]`)
  if (!card || !card.parentNode) return doc

  const newCard = card.cloneNode(true) as Element
  cleanPreviewArtifacts(newCard)
  newCard.classList.remove('visual-editor-selected')

  const separatorTemplate =
    (isSeparatorLike(card.previousElementSibling) ? card.previousElementSibling : null) ??
    (isSeparatorLike(card.nextElementSibling) ? card.nextElementSibling : null)

  let insertionAnchor: Node = card
  if (separatorTemplate) {
    const newSeparator = separatorTemplate.cloneNode(true) as Element
    card.parentNode.insertBefore(newSeparator, insertionAnchor.nextSibling)
    insertionAnchor = newSeparator
  }
  card.parentNode.insertBefore(newCard, insertionAnchor.nextSibling)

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
 * Devuelve una nueva cadena de estilos con la propiedad indicada presente con
 * el valor dado; si ya existía, se reemplaza, y si no, se agrega al final.
 */
function setStyleProperty(style: string | null, property: string, value: string): string {
  const base = (style ?? '').trim()
  const re = new RegExp(`(?:^|;)\\s*${property}\\s*:\\s*[^;]*;?`, 'i')
  const stripped = base.replace(re, '').replace(/^;\s*/, '').trim()
  const prefix = stripped.length === 0 ? '' : stripped.endsWith(';') ? `${stripped} ` : `${stripped}; `
  return `${prefix}${property}: ${value}`
}

function getStyleProperty(style: string | null, property: string): string | null {
  if (!style) return null
  const match = style.match(new RegExp(`(?:^|;)\\s*${property}\\s*:\\s*([^;]+)`, 'i'))
  return match ? match[1].trim() : null
}

/**
 * Flip de section.featured. Como el CSS del newsletter no tiene una variante
 * .featured.reverse, hacemos dos cosas para mantener la consistencia visual:
 *  1. Intercambiamos el orden DOM de la imagen (`<img class="photo">`) y el
 *     bloque de texto (`<div class="featured-copy">`).
 *  2. Invertimos `grid-template-columns` inline para que el bloque de texto
 *     siga ocupando la columna más ancha y la imagen la más angosta.
 */
function flipFeaturedSection(card: Element): boolean {
  const img = card.querySelector(':scope > img')
  const copy = card.querySelector(':scope > div')
  if (!img || !copy) return false

  if (img.compareDocumentPosition(copy) & Node.DOCUMENT_POSITION_FOLLOWING) {
    card.insertBefore(copy, img)
  } else {
    card.insertBefore(img, copy)
  }

  const style = card.getAttribute('style')
  const current = getStyleProperty(style, 'grid-template-columns')
  let newColumns: string
  if (current) {
    const parts = current.split(/\s+/).filter(Boolean)
    if (parts.length >= 2) {
      newColumns = parts.slice().reverse().join(' ')
    } else {
      newColumns = parts.join(' ')
    }
  } else {
    newColumns = '1.15fr .85fr'
  }
  card.setAttribute('style', setStyleProperty(style, 'grid-template-columns', newColumns))
  return true
}

export function flipCardImagePosition(doc: Document, cardId: string): Document {
  const clone = doc.cloneNode(true) as Document
  const card = clone.querySelector(`[${CARD_ATTR}="${cardId}"]`)
  if (!card) return doc

  let changed = false
  if (isNoteSection(card)) {
    card.classList.toggle('reverse')
    changed = true
  } else if (isFeaturedSection(card)) {
    changed = flipFeaturedSection(card)
  }

  if (!changed) return doc

  renumberEditorIds(clone)
  detectAndMarkCards(clone)
  return clone
}
