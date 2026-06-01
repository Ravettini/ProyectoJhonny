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
  doc.querySelectorAll('[data-card-id]').forEach((el) => {
    el.removeAttribute('data-card-id')
  })
  doc.querySelectorAll('.visual-editor-card').forEach((el) => {
    el.classList.remove('visual-editor-card')
  })
  doc.querySelectorAll('.visual-editor-card-active').forEach((el) => {
    el.classList.remove('visual-editor-card-active')
  })

  const style = doc.getElementById('visual-editor-style')
  if (style) {
    style.remove()
  }
}

// Importación dinámica para evitar ciclo con exportEmailHtml (que importa de aquí).
import { buildEmailHtml } from './exportEmailHtml'

/**
 * HTML que se descarga / copia / mete en el ZIP. Pasa siempre por el exportador
 * email-friendly (tablas + estilos inline) para que sea compatible con Doppler,
 * Gmail, Outlook y otros clientes de email.
 */
export function buildExportHtml(workingDocument: Document): string {
  return buildEmailHtml(workingDocument)
}
