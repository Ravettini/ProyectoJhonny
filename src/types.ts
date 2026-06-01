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
}

export interface ImageAsset {
  file: File
  objectUrl: string
  relativePath: string
  fileName: string
}
