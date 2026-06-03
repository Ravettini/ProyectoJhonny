import { useEffect, useMemo, useState } from 'react'

type MobilePreviewModalProps = {
  html: string
  onClose: () => void
}

type Device = {
  id: string
  label: string
  width: number
  height: number
  hint: string
}

const DEVICES: Device[] = [
  { id: 'mobile-sm', label: 'Móvil chico', width: 360, height: 720, hint: 'Android estándar' },
  { id: 'mobile-md', label: 'Móvil medio', width: 390, height: 780, hint: 'iPhone 14' },
  { id: 'mobile-lg', label: 'Móvil grande', width: 430, height: 820, hint: 'iPhone Pro Max' },
  { id: 'tablet', label: 'Tablet', width: 600, height: 900, hint: 'Mail tablet' },
  { id: 'desktop', label: 'Desktop', width: 720, height: 900, hint: 'Inbox web' },
]

export function MobilePreviewModal({ html, onClose }: MobilePreviewModalProps) {
  const [deviceId, setDeviceId] = useState<string>('mobile-md')
  const device = useMemo(
    () => DEVICES.find((d) => d.id === deviceId) ?? DEVICES[1],
    [deviceId],
  )

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handler)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', handler)
      document.body.style.overflow = prevOverflow
    }
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-slate-900/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Vista previa móvil del newsletter"
    >
      <div className="flex flex-wrap items-center gap-3 border-b border-slate-700 bg-slate-900 px-5 py-3 text-white shadow">
        <div className="mr-auto flex flex-col leading-tight">
          <h2 className="text-sm font-semibold">Vista previa del email</h2>
          <p className="text-xs text-slate-300">
            Así se va a ver en {device.label.toLowerCase()} ({device.width}px) ·{' '}
            <span className="text-slate-400">{device.hint}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-800/80 p-1">
          {DEVICES.map((d) => {
            const active = d.id === deviceId
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => setDeviceId(d.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'bg-cyan-500 text-white shadow'
                    : 'text-slate-200 hover:bg-slate-700'
                }`}
              >
                {d.label}
                <span className="ml-1 text-[10px] text-slate-300/80">
                  {d.width}px
                </span>
              </button>
            )
          })}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="ml-2 inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-white/20"
          aria-label="Cerrar vista previa"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 6l12 12M6 18L18 6" />
          </svg>
          Cerrar
        </button>
      </div>

      <div className="flex flex-1 items-start justify-center overflow-auto bg-slate-200/10 p-6">
        <div
          className="flex flex-col items-center"
          style={{ maxWidth: '100%' }}
        >
          <div
            className="relative overflow-hidden rounded-[36px] border-[10px] border-slate-900 bg-white shadow-2xl"
            style={{
              width: `${device.width}px`,
              maxWidth: '100%',
            }}
          >
            <div
              className="absolute left-1/2 top-2 z-10 h-1.5 w-16 -translate-x-1/2 rounded-full bg-slate-700"
              aria-hidden
            />
            <iframe
              key={`${deviceId}-${html.length}`}
              title={`Vista previa ${device.label}`}
              srcDoc={html}
              sandbox="allow-popups allow-popups-to-escape-sandbox"
              style={{
                width: '100%',
                height: `${device.height}px`,
                border: 0,
                display: 'block',
                background: '#fff',
              }}
            />
          </div>
          <p className="mt-3 max-w-sm text-center text-xs text-slate-200">
            Esta vista usa el HTML <strong>tal como se exporta</strong> (tablas
            + estilos inline). Es lo que va a llegar al inbox de Gmail, Outlook
            o Doppler.
          </p>
        </div>
      </div>
    </div>
  )
}
