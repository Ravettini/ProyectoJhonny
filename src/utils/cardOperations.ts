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

/**
 * Repara cards `section.note` cuya estructura interna se rompió (por ediciones,
 * envoltorios de enlace, copy/paste, etc.). Garantiza:
 *  - El <img> queda dentro de un <div class="note-media"> (o, si está dentro de
 *    un <a>, el <a> queda dentro del .note-media).
 *  - El texto (h3, p, botón) queda dentro de un <article class="note-card">.
 * Si ya están bien armadas, no toca nada.
 */
export function normalizeNoteCardStructure(doc: Document): void {
  const notes = doc.querySelectorAll('section.note')
  notes.forEach((note) => {
    const img = note.querySelector('img')
    if (img) {
      const mediaAncestor = img.closest('.note-media')
      if (!mediaAncestor || !note.contains(mediaAncestor)) {
        let wrap: Element = img
        const parentA = img.parentElement
        if (parentA && parentA.tagName.toLowerCase() === 'a' && note.contains(parentA)) {
          wrap = parentA
        }
        const media = doc.createElement('div')
        media.className = 'note-media'
        wrap.parentNode?.insertBefore(media, wrap)
        media.appendChild(wrap)
      }
    }

    if (!note.querySelector('.note-card')) {
      const stray = Array.from(note.children).filter((child) => {
        if (child.matches('.note-media')) return false
        if (child.matches('br')) return false
        return child.matches('h1,h2,h3,h4,h5,h6,p,a,button,ul,ol,div,span')
      })
      if (stray.length > 0) {
        const article = doc.createElement('article')
        article.className = 'note-card'
        stray[0].parentNode?.insertBefore(article, stray[0])
        stray.forEach((s) => article.appendChild(s))
      }
    }
  })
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

  normalizeNoteCardStructure(doc)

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

const EDITABLE_SELECTOR = 'h1,h2,h3,h4,h5,h6,p,a,button,img'
const FORBIDDEN_CONTAINER = 'script,style,noscript'

function renumberEditorIds(doc: Document): void {
  let index = 0
  doc.querySelectorAll(EDITABLE_SELECTOR).forEach((node) => {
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

const SECTION_TITLE_SELECTOR = 'h2.section-title'

export function isSectionTitle(el: Element): boolean {
  return el.matches(SECTION_TITLE_SELECTOR)
}

function createSectionTitleElement(doc: Document, text: string): HTMLHeadingElement {
  const h2 = doc.createElement('h2')
  h2.className = 'section-title'
  h2.textContent = text
  return h2
}

function findSectionTitleInsertBefore(container: Element): Element | null {
  return (
    container.querySelector(':scope > footer.footer-newsletter') ??
    container.querySelector(':scope > footer') ??
    container.querySelector(':scope > section.banner-beneficios')
  )
}

export function addSectionTitleBeforeCard(
  doc: Document,
  cardId: string,
  text = 'Nueva sección',
): Document {
  const clone = doc.cloneNode(true) as Document
  const card = clone.querySelector(`[${CARD_ATTR}="${cardId}"]`)
  if (!card?.parentNode) return doc

  const h2 = createSectionTitleElement(clone, text)
  card.parentNode.insertBefore(h2, card)
  renumberEditorIds(clone)
  detectAndMarkCards(clone)
  return clone
}

export function addSectionTitleAtEnd(doc: Document, text = 'Nueva sección'): Document {
  const clone = doc.cloneNode(true) as Document
  const cards = Array.from(clone.querySelectorAll(`[${CARD_ATTR}]`))
  const container =
    (cards.length > 0 ? cards[cards.length - 1].parentElement : null) ??
    clone.querySelector('main.page') ??
    clone.body
  if (!container) return doc

  const h2 = createSectionTitleElement(clone, text)
  const insertBefore = findSectionTitleInsertBefore(container)

  if (insertBefore) {
    container.insertBefore(h2, insertBefore)
  } else if (cards.length > 0) {
    const lastCard = cards[cards.length - 1]
    container.insertBefore(h2, lastCard.nextSibling)
  } else {
    container.appendChild(h2)
  }

  renumberEditorIds(clone)
  detectAndMarkCards(clone)
  return clone
}

function findTemplateNoteCard(doc: Document): Element | null {
  return (
    doc.querySelector('section.note') ??
    doc.querySelector(`[${CARD_ATTR}]`)
  )
}

export function addCardAfterSectionTitle(doc: Document, sectionEditorId: string): Document {
  const clone = doc.cloneNode(true) as Document
  const title = clone.querySelector(`[data-editor-id="${sectionEditorId}"]`)
  if (!title || !isSectionTitle(title) || !title.parentNode) return doc

  const template = findTemplateNoteCard(clone)
  if (!template) return doc

  const newCard = template.cloneNode(true) as Element
  cleanPreviewArtifacts(newCard)
  newCard.classList.remove('visual-editor-selected')
  newCard.removeAttribute(CARD_ATTR)

  title.parentNode.insertBefore(newCard, title.nextSibling)

  const next = newCard.nextElementSibling
  if (next && !isSeparatorLike(next) && next.hasAttribute(CARD_ATTR)) {
    const separatorTemplate = clone.querySelector('.separator, [class*="separator"]')
    if (separatorTemplate) {
      const newSeparator = separatorTemplate.cloneNode(true) as Element
      newCard.parentNode?.insertBefore(newSeparator, newCard.nextSibling)
    }
  }

  renumberEditorIds(clone)
  detectAndMarkCards(clone)
  return clone
}

export function removeSectionTitle(doc: Document, editorId: string): Document {
  const clone = doc.cloneNode(true) as Document
  const el = clone.querySelector(`[data-editor-id="${editorId}"]`)
  if (!el || !isSectionTitle(el)) return doc

  el.remove()
  renumberEditorIds(clone)
  detectAndMarkCards(clone)
  return clone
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
