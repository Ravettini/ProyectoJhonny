import type { ImageAsset } from '../types'

export function readHtmlFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('No se pudo leer el archivo HTML.'))
        return
      }
      resolve(reader.result)
    }
    reader.onerror = () => reject(new Error('Error leyendo el HTML.'))
    reader.readAsText(file, 'utf-8')
  })
}

function looksLikeImageFile(file: File): boolean {
  if (file.type.startsWith('image/')) return true
  // Al elegir carpeta, a veces el tipo MIME viene vacío.
  return /\.(png|jpe?g|gif|webp|svg|bmp|ico)$/i.test(file.name)
}

export async function readImageFolderFiles(files: File[]): Promise<Map<string, ImageAsset>> {
  const map = new Map<string, ImageAsset>()
  files.forEach((file) => {
    if (!looksLikeImageFile(file)) return
    const relativePath = ((file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name).replaceAll('\\', '/').replace(/^\/+/, '')
    const asset: ImageAsset = {
      file,
      objectUrl: URL.createObjectURL(file),
      relativePath,
      fileName: file.name,
    }
    map.set(relativePath, asset)
  })
  return map
}

/** @deprecated Prefer readImageFolderFiles(Array.from(list)) tras snapshotear el FileList. */
export async function readImageFolder(files: FileList): Promise<Map<string, ImageAsset>> {
  return readImageFolderFiles(Array.from(files))
}

export function revokeImageAssets(assets: Map<string, ImageAsset>): void {
  assets.forEach((asset) => URL.revokeObjectURL(asset.objectUrl))
}

export type ParseFolderSuccess = {
  ok: true
  html: string
  htmlFileName: string
  /** Aviso opcional (p. ej. varios .html en la carpeta). */
  notice?: string
  imageMap: Map<string, ImageAsset>
}

export type ParseFolderFailure = {
  ok: false
  error: string
}

export type ParseFolderResult = ParseFolderSuccess | ParseFolderFailure

/**
 * Una sola selección de carpeta: busca el HTML y arma el mapa de imágenes
 * con las rutas relativas que devuelve el navegador (webkitRelativePath).
 */
function isHtmlFileName(name: string): boolean {
  const n = name.toLowerCase()
  return n.endsWith('.html') || n.endsWith('.htm')
}

export async function parseNewsletterFolderFiles(
  list: File[],
): Promise<ParseFolderResult> {
  if (list.length === 0) {
    return { ok: false, error: 'No se seleccionaron archivos.' }
  }

  const htmlFiles = list.filter((f) => isHtmlFileName(f.name))
  if (htmlFiles.length === 0) {
    const sample = list
      .slice(0, 8)
      .map((f) => f.name)
      .join(', ')
    return {
      ok: false,
      error: `No encontramos ningún .html o .htm en la carpeta.${
        sample ? ` Ejemplos de lo que sí hay: ${sample}` : ''
      }`,
    }
  }

  let htmlFile: File
  let notice: string | undefined

  if (htmlFiles.length === 1) {
    htmlFile = htmlFiles[0]
  } else {
    const indexFile = htmlFiles.find((f) => {
      const n = f.name.toLowerCase()
      return n === 'index.html' || n === 'index.htm'
    })
    if (indexFile) {
      htmlFile = indexFile
      notice =
        'Había varios HTML; se usó index.html / index.htm. Renombrá o dejá un solo HTML si querés otro archivo principal.'
    } else {
      htmlFiles.sort((a, b) =>
        a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
      )
      htmlFile = htmlFiles[0]
      notice = `Había varios HTML; se abrió "${htmlFile.name}". Podés usar index.html como nombre único o dejar un solo HTML en la carpeta.`
    }
  }

  let html: string
  try {
    html = await readHtmlFile(htmlFile)
  } catch {
    return { ok: false, error: 'Error leyendo el archivo HTML.' }
  }

  if (!html.trim()) {
    return { ok: false, error: 'El HTML está vacío.' }
  }

  const imageMap = await readImageFolderFiles(list)

  return {
    ok: true,
    html,
    htmlFileName: htmlFile.name,
    notice,
    imageMap,
  }
}

/** Usá parseNewsletterFolderFiles(Array.from(input.files)) después de snapshotear. */
export async function parseNewsletterFolder(
  files: FileList,
): Promise<ParseFolderResult> {
  return parseNewsletterFolderFiles(Array.from(files))
}
