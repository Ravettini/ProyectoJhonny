type TopBarProps = {
  onLoadOther: () => void
  onLoadFolder: () => void
  onAddSection: () => void
  onPreview: () => void
  onDownload: () => void
  onDownloadZip: () => void
  onCopy: () => void
  onRestore: () => void
}

export function TopBar({
  onLoadOther,
  onLoadFolder,
  onAddSection,
  onPreview,
  onDownload,
  onDownloadZip,
  onCopy,
  onRestore,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur shadow-sm">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-5 py-3">
        <div className="mr-auto flex items-center gap-2">
          <span
            aria-hidden
            className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-cyan-500 to-slate-800 text-white shadow-sm"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h10M4 18h16" />
            </svg>
          </span>
          <div className="flex flex-col leading-tight">
            <h1 className="text-base font-semibold text-slate-900">Visual Newsletter Editor</h1>
            <p className="text-xs text-slate-500">Editá, agregá o reorganizá tarjetas sin tocar HTML</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-100/70 p-1">
          <ToolbarButton onClick={onLoadOther} label="Cargar carpeta" />
          <ToolbarButton onClick={onLoadFolder} label="Imágenes" />
          <ToolbarButton onClick={onAddSection} label="+ Sección" />
          <ToolbarButton onClick={onRestore} label="Restaurar" tone="warn" />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onPreview}
            className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-300 bg-cyan-50 px-3 py-1.5 text-sm font-medium text-cyan-800 transition hover:bg-cyan-100"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="6" y="2.5" width="12" height="19" rx="2.5" />
              <path strokeLinecap="round" d="M10 18.5h4" />
            </svg>
            Ver en móvil
          </button>
          <ToolbarButton onClick={onCopy} label="Copiar HTML" variant="ghost" />
          <ToolbarButton onClick={onDownload} label="Solo HTML" variant="outline" />
          <button
            type="button"
            onClick={onDownloadZip}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-600 to-slate-800 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:from-cyan-700 hover:to-slate-900"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v12m0 0l-4-4m4 4l4-4M4 20h16" />
            </svg>
            Descargar ZIP
          </button>
        </div>
      </div>
    </header>
  )
}

type ToolbarButtonProps = {
  onClick: () => void
  label: string
  variant?: 'solid' | 'outline' | 'ghost'
  tone?: 'default' | 'warn'
}

function ToolbarButton({ onClick, label, variant = 'solid', tone = 'default' }: ToolbarButtonProps) {
  const base = 'rounded-lg px-3 py-1.5 text-sm font-medium transition'
  const styles = (() => {
    if (variant === 'outline') {
      return 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
    }
    if (variant === 'ghost') {
      return 'text-slate-600 hover:bg-slate-200/70'
    }
    if (tone === 'warn') {
      return 'bg-amber-100 text-amber-900 hover:bg-amber-200'
    }
    return 'bg-white text-slate-700 hover:bg-slate-50 shadow-sm border border-slate-200'
  })()
  return (
    <button type="button" onClick={onClick} className={`${base} ${styles}`}>
      {label}
    </button>
  )
}
