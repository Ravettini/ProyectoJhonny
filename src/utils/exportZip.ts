import JSZip from 'jszip'
import type { ImageAsset } from '../types'
import { serializeDocument } from './htmlDocument'
import { stripEditorMarkupFromDoc } from './exportHtml'
import { findImageAssetForSrc } from './imageResolver'

function parseDataUrlBase64(dataUrl: string): string | null {
  const m = /^data:[^;,]+;base64,(.*)$/i.exec(dataUrl.trim().replace(/\s/g, ''))
  return m?.[1]?.trim() ?? null
}

function mimeFromDataUrl(dataUrl: string): string {
  const m = /^data:([^;,]+);base64,/i.exec(dataUrl)
  return m?.[1]?.trim() ?? 'image/png'
}

function extFromMime(mime: string): string {
  const m = mime.toLowerCase()
  if (m.includes('png')) return 'png'
  if (m.includes('jpeg') || m.includes('jpg')) return 'jpg'
  if (m.includes('gif')) return 'gif'
  if (m.includes('webp')) return 'webp'
  if (m.includes('svg')) return 'svg'
  return 'bin'
}

function normalizeAssetPath(src: string): string {
  let p = src.replaceAll('\\', '/').replace(/^(\.\/)+/, '').replace(/^\/+/, '')
  if (p.includes('..')) p = 'assets/imagen.png'
  return p
}

function allocatePath(desired: string, used: Set<string>): string {
  let p = normalizeAssetPath(desired)
  if (!p) p = 'assets/imagen.png'
  if (!used.has(p)) {
    used.add(p)
    return p
  }
  const match = p.match(/^(.*)(\.[^./]+)$/)
  const base = match ? match[1] : p
  const ext = match ? match[2] : ''
  let i = 2
  let candidate = `${base}-${i}${ext}`
  while (used.has(candidate)) {
    i++
    candidate = `${base}-${i}${ext}`
  }
  used.add(candidate)
  return candidate
}

/**
 * ZIP listo para descomprimir en una carpeta: newsletter.html + rutas de imágenes locales / embebidas.
 * URLs http(s) en src se dejan como están (no se descargan).
 */
export async function buildNewsletterZip(
  workingDocument: Document,
  imageMap: Map<string, ImageAsset>,
): Promise<Blob> {
  const zip = new JSZip()
  const doc = workingDocument.cloneNode(true) as Document
  const usedPaths = new Set<string>()
  const srcToZipPath = new Map<string, string>()
  let dataImgCounter = 0

  const imgs = Array.from(doc.querySelectorAll('img'))
  for (const img of imgs) {
    const srcAttr = img.getAttribute('src') ?? ''
    if (!srcAttr) continue

    const cached = srcToZipPath.get(srcAttr)
    if (cached) {
      img.setAttribute('src', cached)
      continue
    }

    const orig = img.getAttribute('data-editor-original-src') ?? srcAttr

    if (srcAttr.startsWith('data:')) {
      const b64 = parseDataUrlBase64(srcAttr)
      if (!b64) continue
      const mime = mimeFromDataUrl(srcAttr)
      const ext = extFromMime(mime)
      let desired =
        orig && !orig.startsWith('data:') && !/^https?:/i.test(orig)
          ? normalizeAssetPath(orig)
          : `assets/imagen-${++dataImgCounter}.${ext}`
      if (!desired.includes('.')) desired = `${desired}.${ext}`
      const zipPath = allocatePath(desired, usedPaths)
      zip.file(zipPath, b64, { base64: true })
      srcToZipPath.set(srcAttr, zipPath)
      img.setAttribute('src', zipPath)
    } else if (!/^https?:/i.test(srcAttr) && !srcAttr.startsWith('//')) {
      const asset = findImageAssetForSrc(srcAttr, imageMap)
      if (asset) {
        const rel = normalizeAssetPath(srcAttr)
        const zipPath = allocatePath(rel, usedPaths)
        const buf = await asset.file.arrayBuffer()
        zip.file(zipPath, buf)
        srcToZipPath.set(srcAttr, zipPath)
        img.setAttribute('src', zipPath)
      }
    }
  }

  stripEditorMarkupFromDoc(doc)
  zip.file('newsletter.html', serializeDocument(doc))

  return zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  })
}
