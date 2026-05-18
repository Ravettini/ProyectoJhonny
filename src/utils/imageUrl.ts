const DRIVE_HOST = /drive\.google\.com/i

/** ID de archivo de Drive (solo letras, números, _ y -). */
function sanitizeDriveFileId(raw: string | null | undefined): string | null {
  if (!raw) return null
  const match = raw.trim().match(/^([a-zA-Z0-9_-]+)/)
  return match?.[1] ?? null
}

/** Extrae el ID desde enlaces de compartir de Google Drive. */
export function extractGoogleDriveFileId(url: string): string | null {
  try {
    const parsed = new URL(url.startsWith('//') ? `https:${url}` : url)
    if (!DRIVE_HOST.test(parsed.hostname)) return null

    const fromPath = parsed.pathname.match(/\/(?:file\/)?d\/([a-zA-Z0-9_-]+)/)?.[1]
    if (fromPath) return fromPath

    const fromIdParam = sanitizeDriveFileId(parsed.searchParams.get('id'))
    if (fromIdParam) return fromIdParam
  } catch {
    /* seguir con regex suelta */
  }

  const loose =
    url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/)?.[1] ??
    url.match(/[?&]id=([a-zA-Z0-9_-]+)/)?.[1]
  return loose ?? null
}

/** Formato que funciona en &lt;img&gt; para imágenes públicas en Drive. */
export function toGoogleDriveThumbnailUrl(fileId: string): string {
  return `https://drive.google.com/thumbnail?id=${fileId}&sz=w1000`
}

/**
 * - Enlaces de Drive → formato thumbnail (id + sz=w1000).
 * - Otras URLs → tal cual (solo trim).
 */
export function normalizeImageUrl(input: string): string {
  const trimmed = input.trim()
  if (!trimmed) return ''

  if (DRIVE_HOST.test(trimmed)) {
    const fileId = extractGoogleDriveFileId(trimmed)
    if (fileId) return toGoogleDriveThumbnailUrl(fileId)
    return trimmed
  }

  if (trimmed.startsWith('//')) return `https:${trimmed}`
  return trimmed
}

export function isRemoteImageUrl(value: string): boolean {
  const n = normalizeImageUrl(value)
  return /^https?:\/\//i.test(n)
}
