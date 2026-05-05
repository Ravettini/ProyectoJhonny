import type { ImageAsset } from '../types'

function normalizePath(value: string): string {
  return value.replaceAll('\\', '/').replace(/^\/+/, '').toLowerCase()
}

function isDirectUrl(src: string): boolean {
  return /^(https?:|data:|blob:|\/\/)/i.test(src)
}

export function resolveImageSrc(src: string, imageMap: Map<string, ImageAsset>): string {
  if (!src || isDirectUrl(src)) return src

  const normalized = normalizePath(src)
  const entries = Array.from(imageMap.entries())

  const exact = entries.find(([path]) => normalizePath(path) === normalized)
  if (exact) return exact[1].objectUrl

  const bySuffix = entries.find(([path]) => {
    const p = normalizePath(path)
    return p.endsWith(`/${normalized}`) || normalized.endsWith(`/${p}`)
  })
  if (bySuffix) return bySuffix[1].objectUrl

  const srcParts = normalized.split('/')
  const srcTail2 = srcParts.slice(-2).join('/')
  const tailMatch = entries.find(([path]) => {
    const pTail2 = normalizePath(path).split('/').slice(-2).join('/')
    return pTail2 === srcTail2
  })
  if (tailMatch) return tailMatch[1].objectUrl

  const fileName = srcParts[srcParts.length - 1] ?? ''
  const fileNameMatches = entries.filter(([path]) => {
    const p = normalizePath(path)
    return p.endsWith(`/${fileName}`) || p === fileName
  })
  if (fileNameMatches.length === 1) return fileNameMatches[0][1].objectUrl

  return src
}

/** Igual que la resolución de preview, pero devuelve el asset para leer el File en export ZIP. */
export function findImageAssetForSrc(
  src: string,
  imageMap: Map<string, ImageAsset>,
): ImageAsset | null {
  if (!src || isDirectUrl(src)) return null

  const normalized = normalizePath(src)
  const entries = Array.from(imageMap.entries())

  const exact = entries.find(([path]) => normalizePath(path) === normalized)
  if (exact) return exact[1]

  const bySuffix = entries.find(([path]) => {
    const p = normalizePath(path)
    return p.endsWith(`/${normalized}`) || normalized.endsWith(`/${p}`)
  })
  if (bySuffix) return bySuffix[1]

  const srcParts = normalized.split('/')
  const srcTail2 = srcParts.slice(-2).join('/')
  const tailMatch = entries.find(([path]) => {
    const pTail2 = normalizePath(path).split('/').slice(-2).join('/')
    return pTail2 === srcTail2
  })
  if (tailMatch) return tailMatch[1]

  const fileName = srcParts[srcParts.length - 1] ?? ''
  const fileNameMatches = entries.filter(([path]) => {
    const p = normalizePath(path)
    return p.endsWith(`/${fileName}`) || p === fileName
  })
  if (fileNameMatches.length === 1) return fileNameMatches[0][1]

  return null
}
