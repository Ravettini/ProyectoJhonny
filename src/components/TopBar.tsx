type TopBarProps = {
  onLoadOther: () => void
  onLoadFolder: () => void
  onDownload: () => void
  onDownloadZip: () => void
  onCopy: () => void
  onRestore: () => void
}

export function TopBar({
  onLoadOther,
  onLoadFolder,
  onDownload,
  onDownloadZip,
  onCopy,
  onRestore,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-4 py-3">
        <h1 className="mr-auto text-lg font-semibold text-slate-900">Visual Newsletter Editor</h1>
        <button type="button" onClick={onLoadOther} className="rounded-lg border border-slate-300 px-3 py-2 text-sm hover:bg-slate-50">Cargar otra carpeta</button>
        <button type="button" onClick={onLoadFolder} className="rounded-lg border border-slate-300 px-3 py-2 text-sm hover:bg-slate-50">Actualizar carpeta (imágenes)</button>
        <button type="button" onClick={onRestore} className="rounded-lg border border-slate-300 px-3 py-2 text-sm hover:bg-slate-50">Restaurar original</button>
        <button type="button" onClick={onCopy} className="rounded-lg border border-slate-300 px-3 py-2 text-sm hover:bg-slate-50">Copiar HTML</button>
        <button type="button" onClick={onDownload} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm hover:bg-slate-50">Solo HTML</button>
        <button type="button" onClick={onDownloadZip} className="rounded-lg bg-slate-800 px-3 py-2 text-sm font-medium text-white hover:bg-slate-900">Descargar ZIP (HTML + imágenes)</button>
      </div>
    </header>
  )
}
