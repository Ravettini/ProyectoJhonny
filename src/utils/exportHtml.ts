import { serializeDocument } from './htmlDocument'

/** Quita marcas del editor del documento (mutación in-place sobre el clon). */
export function stripEditorMarkupFromDoc(doc: Document): void {
  doc.querySelectorAll('[data-editor-id]').forEach((el) => {
    el.removeAttribute('data-editor-id')
  })
  doc.querySelectorAll('[contenteditable]').forEach((el) => {
    el.removeAttribute('contenteditable')
  })
  doc.querySelectorAll('.visual-editor-editable').forEach((el) => {
    el.classList.remove('visual-editor-editable')
  })
  doc.querySelectorAll('.visual-editor-selected').forEach((el) => {
    el.classList.remove('visual-editor-selected')
  })
  doc.querySelectorAll('[data-editor-original-src]').forEach((el) => {
    el.removeAttribute('data-editor-original-src')
  })

  const style = doc.getElementById('visual-editor-style')
  if (style) {
    style.remove()
  }
}

export function buildExportHtml(workingDocument: Document): string {
  const doc = workingDocument.cloneNode(true) as Document
  stripEditorMarkupFromDoc(doc)
  return serializeDocument(doc)
}
