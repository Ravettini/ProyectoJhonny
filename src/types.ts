export type EditableKind = 'text' | 'link' | 'image'

export interface SelectedElementData {
  id: string
  kind: EditableKind
  tagName: string
  text?: string
  href?: string
  src?: string
  originalSrc?: string
  alt?: string
  /** ID de la tarjeta (card) contenedora, si la hay. */
  cardId?: string
  /** Si la tarjeta admite invertir imagen/texto (section.note con clase reverse). */
  cardFlippable?: boolean
  /** URL de enlace al hacer clic en la imagen (cuando está envuelta en `<a>`). */
  linkHref?: string
  /** Si el elemento es un título de sección (`h2.section-title`). */
  isSectionTitle?: boolean
}

export interface ImageAsset {
  file: File
  objectUrl: string
  relativePath: string
  fileName: string
}
