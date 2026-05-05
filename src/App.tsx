import { useEffect, useMemo, useState } from 'react'
import { EditorShell } from './components/EditorShell'
import { UploadScreen } from './components/UploadScreen'
import type { ImageAsset, SelectedElementData } from './types'
import { parseHtmlToDocument, withEditorBindings } from './utils/htmlDocument'
import { revokeImageAssets } from './utils/fileReaders'

export default function App() {
  const [originalHtml, setOriginalHtml] = useState<string | null>(null)
  const [originalDocument, setOriginalDocument] = useState<Document | null>(null)
  const [workingDocument, setWorkingDocument] = useState<Document | null>(null)
  const [selected, setSelected] = useState<SelectedElementData | null>(null)
  const [imageMap, setImageMap] = useState<Map<string, ImageAsset>>(new Map())
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    return () => {
      revokeImageAssets(imageMap)
    }
  }, [imageMap])

  const onReady = (html: string, initialImageMap: Map<string, ImageAsset>) => {
    try {
      const parsed = parseHtmlToDocument(html)
      const bound = withEditorBindings(parsed)
      const origBound = withEditorBindings(parsed)
      const count = bound.querySelectorAll('[data-editor-id]').length
      if (count === 0) {
        setError('No se detectaron elementos editables en el HTML.')
        return
      }
      setError(null)
      setOriginalHtml(html)
      setOriginalDocument(origBound)
      setWorkingDocument(bound)
      setSelected(null)
      setImageMap(initialImageMap)
    } catch {
      setError('No se pudo parsear el HTML.')
    }
  }

  const onLoadAnother = () => {
    revokeImageAssets(imageMap)
    setOriginalHtml(null)
    setOriginalDocument(null)
    setWorkingDocument(null)
    setSelected(null)
    setImageMap(new Map())
    setError(null)
    setNotice(null)
  }

  const content = useMemo(() => {
    if (!originalHtml || !originalDocument || !workingDocument) {
      return (
        <UploadScreen
          onReady={onReady}
          onError={setError}
          onNotice={setNotice}
        />
      )
    }
    return (
      <EditorShell
        originalDocument={originalDocument}
        workingDocument={workingDocument}
        setWorkingDocument={setWorkingDocument}
        selected={selected}
        setSelected={setSelected}
        imageMap={imageMap}
        setImageMap={setImageMap}
        onLoadAnother={onLoadAnother}
      />
    )
  }, [originalHtml, originalDocument, workingDocument, selected, imageMap])

  return (
    <div className="min-h-screen bg-slate-100">
      {error ? (
        <div className="mx-auto max-w-4xl px-4 pt-6">
          <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>
        </div>
      ) : null}
      {notice ? (
        <div className="mx-auto max-w-4xl px-4 pt-4">
          <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">{notice}</p>
        </div>
      ) : null}
      {content}
    </div>
  )
}
