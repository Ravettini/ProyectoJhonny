/**
 * Convierte el documento del newsletter (CSS moderno con grid/flex/var) a un
 * HTML 100% compatible con clientes de email: tablas + estilos inline +
 * colores hex + medidas explícitas. Doppler, Gmail y Outlook lo renderizan
 * con la misma estructura visual que el editor.
 *
 * El preview del editor sigue usando el HTML original; sólo el export
 * pasa por aquí.
 */

import { stripEditorMarkupFromDoc } from './exportHtml'

const COLORS = {
  azul: '#153244',
  cyan: '#8DE2D6',
  cyanClaro: '#effbf8',
  amarillo: '#FFCC00',
  blanco: '#ffffff',
  fondo: '#e9f5f3',
}

const FONT = "Archivo, Arial, Helvetica, sans-serif"
const MAX_WIDTH = 620
const SEPARATOR_CLASS = 'separator'

/* --------------------------------- helpers -------------------------------- */

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function attr(el: Element, name: string, fallback = ''): string {
  return el.getAttribute(name) ?? fallback
}

function inner(el: Element | null | undefined): string {
  return el ? el.innerHTML : ''
}

function getAnchorAncestor(el: Element): HTMLAnchorElement | null {
  const parent = el.parentElement
  if (parent && parent.tagName.toLowerCase() === 'a') return parent as HTMLAnchorElement
  return null
}

function imgTag(img: Element, options: { width?: string; height?: string; styleExtra?: string }): string {
  const src = attr(img, 'src')
  const alt = attr(img, 'alt')
  const widthAttr = options.width ?? '100%'
  const style = [
    'display:block',
    'border:0',
    'outline:none',
    'text-decoration:none',
    '-ms-interpolation-mode:bicubic',
    options.styleExtra ?? '',
  ]
    .filter(Boolean)
    .join(';')
  const heightAttr = options.height ? ` height="${escapeHtml(options.height)}"` : ''
  return `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" width="${escapeHtml(widthAttr)}"${heightAttr} style="${style}">`
}

function wrapInAnchorIfNeeded(img: Element, inner: string): string {
  const a = getAnchorAncestor(img)
  if (!a) return inner
  const href = a.getAttribute('href') ?? '#'
  return `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;border:0;display:block;">${inner}</a>`
}

function renderButton(btn: Element, fallbackVariant: 'cyan' | 'yellow' = 'cyan'): string {
  const isYellow = btn.classList.contains('yellow') || fallbackVariant === 'yellow'
  const bg = isYellow ? COLORS.amarillo : COLORS.cyan
  const fg = COLORS.azul

  let href = '#'
  const tag = btn.tagName.toLowerCase()
  if (tag === 'a') {
    href = btn.getAttribute('href') ?? '#'
  } else {
    const wrap = btn.closest('a')
    if (wrap) href = wrap.getAttribute('href') ?? '#'
  }

  const label = (btn.textContent ?? '').trim()
  const style = [
    'display:inline-block',
    `background:${bg}`,
    `color:${fg}`,
    `font-family:${FONT}`,
    'font-size:11px',
    'font-weight:800',
    'text-decoration:none',
    'padding:9px 16px',
    'border-radius:999px',
    'line-height:1',
    'mso-padding-alt:9px 16px',
    'white-space:nowrap',
  ].join(';')
  return `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer" style="${style}">${escapeHtml(label)}</a>`
}

/* ------------------------------ renderers --------------------------------- */

function renderHeaderTopDeco(el: Element): string {
  const img = el.querySelector('img')
  if (!img) return ''
  const usemap = img.getAttribute('usemap') ?? ''
  const mapEl = usemap ? el.querySelector(`map[name="${usemap.replace(/^#/, '')}"]`) : null
  const mapHtml = mapEl ? mapEl.outerHTML : ''
  const usemapAttr = usemap ? ` usemap="${escapeHtml(usemap)}"` : ''
  const src = attr(img, 'src')
  const alt = attr(img, 'alt')
  return `<tr><td style="padding:0;font-size:0;line-height:0;background:${COLORS.blanco};">
  <img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}"${usemapAttr} width="${MAX_WIDTH}" style="display:block;width:100%;max-width:${MAX_WIDTH}px;height:auto;border:0;">
  ${mapHtml}
</td></tr>`
}

function renderHeaderWrap(el: Element): string {
  const img = el.querySelector('img')
  if (!img) return ''
  const inner = imgTag(img, { width: String(MAX_WIDTH), styleExtra: `width:100%;max-width:${MAX_WIDTH}px;height:auto;` })
  return `<tr><td style="padding:0 0 18px;background:${COLORS.blanco};font-size:0;line-height:0;">
  ${wrapInAnchorIfNeeded(img, inner)}
</td></tr>`
}

function renderFeatured(el: Element): string {
  const img = el.querySelector(':scope > img')
  const copy = el.querySelector(':scope > div')
  if (!img || !copy) return ''

  const children = Array.from(el.children)
  const imageFirst = children.indexOf(img) < children.indexOf(copy)
  const useRtl = !imageFirst

  const h2 = copy.querySelector('h2')
  const paragraphs = Array.from(copy.querySelectorAll('p'))
  const btn = copy.querySelector('a, button')

  const innerImg = imgTag(img, {
    width: '100%',
    styleExtra: `width:100%;max-width:100%;height:auto;`,
  })
  const imgCell = `<td dir="ltr" valign="top" width="42%" class="feat-cell feat-img" style="vertical-align:top;padding:0;font-size:0;line-height:0;width:42%;background:${COLORS.azul};">${wrapInAnchorIfNeeded(img, innerImg)}</td>`

  const headingHtml = h2
    ? `<h2 style="margin:0 0 8px;font-size:16px;line-height:1.15;font-weight:800;color:${COLORS.cyan};font-family:${FONT};">${inner(h2)}</h2>`
    : ''
  const paragraphsHtml = paragraphs
    .map((p) => `<p style="margin:0 0 10px;font-size:11px;line-height:1.35;color:${COLORS.blanco};font-family:${FONT};">${inner(p)}</p>`)
    .join('')
  const ctaHtml = btn ? renderButton(btn, 'yellow') : ''

  const textCell = `<td dir="ltr" valign="middle" width="58%" class="feat-cell feat-text" style="vertical-align:middle;background:${COLORS.azul};color:${COLORS.blanco};padding:18px 18px 16px 18px;width:58%;font-family:${FONT};">
    ${headingHtml}${paragraphsHtml}${ctaHtml}
  </td>`

  const rtlAttr = useRtl ? ' dir="rtl"' : ''
  return `<tr><td style="padding:0;background:${COLORS.azul};">
  <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background:${COLORS.azul};"${rtlAttr}>
    <tr>${imgCell}${textCell}</tr>
  </table>
</td></tr>`
}

function renderBanner(el: Element): string {
  const img = el.querySelector('img')
  if (!img) return ''
  const isBeneficios = el.classList.contains('banner-beneficios')
  const padBottom = isBeneficios ? '0' : '18px'
  const innerImg = imgTag(img, {
    width: '100%',
    styleExtra: `width:100%;max-width:${MAX_WIDTH - 44}px;height:auto;border-radius:18px;`,
  })
  return `<tr><td style="padding:18px 22px ${padBottom};font-size:0;line-height:0;background:${COLORS.blanco};">
  ${wrapInAnchorIfNeeded(img, innerImg)}
</td></tr>`
}

function renderSeparator(): string {
  return `<tr><td style="padding:0 22px;background:${COLORS.blanco};">
  <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
    <tr><td style="font-size:0;line-height:0;border-top:2px dashed ${COLORS.amarillo};height:1px;">&nbsp;</td></tr>
  </table>
</td></tr>`
}

function renderNote(el: Element): string {
  const isReverse = el.classList.contains('reverse')
  const media = el.querySelector('.note-media')
  const card = el.querySelector('.note-card')
  if (!media || !card) return ''

  const img = media.querySelector('img')
  if (!img) return ''

  const h3 = card.querySelector('h3')
  const paragraphs = Array.from(card.querySelectorAll('p'))
  const btn = card.querySelector('a, button')

  // Desktop: la imagen va a la IZQUIERDA en cards normales y a la DERECHA en
  // cards reverse. Lo logramos con dir="rtl" sobre la table (que invierte
  // celdas en desktop) y mantenemos el orden DOM "imagen primero, texto
  // segundo" para que en móvil se apilen con la imagen arriba siempre.
  const mediaRadius = isReverse ? '0 22px 22px 0' : '22px 0 0 22px'
  const cardRadius = isReverse ? '22px 0 0 22px' : '0 22px 22px 0'

  const innerImg = imgTag(img, {
    width: '100%',
    styleExtra: `width:100%;max-width:100%;height:auto;border-radius:${mediaRadius};`,
  })
  const imgCell = `<td dir="ltr" valign="top" width="50%" class="note-cell note-img" style="vertical-align:top;padding:0;font-size:0;line-height:0;width:50%;">${wrapInAnchorIfNeeded(img, innerImg)}</td>`

  const headingHtml = h3
    ? `<h3 style="margin:0 0 10px;font-size:14px;line-height:1.2;font-weight:800;color:${COLORS.azul};font-family:${FONT};">${inner(h3)}</h3>`
    : ''
  const paragraphsHtml = paragraphs
    .map((p) => `<p style="margin:0 0 12px;font-size:11px;line-height:1.4;color:${COLORS.azul};font-family:${FONT};">${inner(p)}</p>`)
    .join('')
  const ctaHtml = btn ? renderButton(btn) : ''

  const textCell = `<td dir="ltr" valign="middle" width="50%" class="note-cell note-text" style="vertical-align:middle;background:${COLORS.cyanClaro};padding:18px 16px;border-radius:${cardRadius};width:50%;font-family:${FONT};">
    ${headingHtml}${paragraphsHtml}${ctaHtml}
  </td>`

  const rtlAttr = isReverse ? ' dir="rtl"' : ''
  return `<tr><td style="padding:18px 22px;background:${COLORS.blanco};">
  <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%"${rtlAttr}>
    <tr>${imgCell}${textCell}</tr>
  </table>
</td></tr>`
}

function renderSectionTitle(el: Element): string {
  return `<tr><td style="padding:18px 22px 2px;font-size:34px;line-height:1;font-style:italic;font-weight:900;color:${COLORS.azul};font-family:${FONT};background:${COLORS.blanco};">${escapeHtml(el.textContent ?? '')}</td></tr>`
}

const SOCIAL_LABEL_TO_SHORT: Record<string, string> = {
  'Sitio web': 'WEB',
  'Sitio Web': 'WEB',
  Web: 'WEB',
  Instagram: 'IG',
  YouTube: 'YT',
  Youtube: 'YT',
  Facebook: 'FB',
  LinkedIn: 'IN',
  Twitter: 'X',
  X: 'X',
  TikTok: 'TT',
  Tiktok: 'TT',
}

function shortenSocialLabel(label: string): string {
  const trimmed = label.trim()
  if (!trimmed) return '·'
  const direct = SOCIAL_LABEL_TO_SHORT[trimmed]
  if (direct) return direct
  return trimmed.substring(0, 2).toUpperCase()
}

function renderFooter(el: Element): string {
  const parts: string[] = []

  const brand = el.querySelector('.brand-footer')
  if (brand) {
    const img = brand.querySelector('img')
    if (img) {
      const innerImg = imgTag(img, {
        width: '100%',
        styleExtra: `width:100%;max-width:${MAX_WIDTH - 36}px;height:auto;`,
      })
      parts.push(`<tr><td style="padding:0 18px 10px;background:${COLORS.blanco};font-size:0;line-height:0;">
        ${wrapInAnchorIfNeeded(img, innerImg)}
      </td></tr>`)
    }
  }

  const social = el.querySelector('.social-footer')
  if (social) {
    const links = Array.from(social.querySelectorAll('a'))
    const cells = links
      .map((a) => {
        const href = a.getAttribute('href') ?? '#'
        const label = a.getAttribute('aria-label') ?? ''
        const txt = shortenSocialLabel(label)
        return `<td align="center" valign="middle" style="padding:0 7px;">
          <a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(label)}" style="display:inline-block;width:26px;height:26px;line-height:22px;border:2px solid ${COLORS.azul};border-radius:50%;text-align:center;color:${COLORS.azul};text-decoration:none;font-family:${FONT};font-size:9px;font-weight:800;">${escapeHtml(txt)}</a>
        </td>`
      })
      .join('')
    parts.push(`<tr><td align="center" style="background:${COLORS.cyan};padding:28px 0 24px;">
      <table role="presentation" border="0" cellpadding="0" cellspacing="0" align="center"><tr>${cells}</tr></table>
    </td></tr>`)
  }

  const legal = el.querySelector('.legal')
  if (legal) {
    parts.push(`<tr><td style="background:${COLORS.azul};color:${COLORS.blanco};padding:28px 32px 34px;font-size:9px;line-height:1.4;font-family:${FONT};">
      <div style="border-top:1px solid rgba(255,255,255,.7);margin-bottom:17px;font-size:0;line-height:0;">&nbsp;</div>
      <div>${legal.innerHTML}</div>
      <div style="border-top:1px solid rgba(255,255,255,.7);margin-top:17px;font-size:0;line-height:0;">&nbsp;</div>
    </td></tr>`)
  }

  return parts.join('\n')
}

/* -------------------------- top-level dispatch ---------------------------- */

function renderTopLevel(el: Element): string {
  const tag = el.tagName.toLowerCase()
  const cls = el.classList

  if (tag === 'header' && cls.contains('top-deco')) return renderHeaderTopDeco(el)
  if (tag === 'section' && cls.contains('header-wrap')) return renderHeaderWrap(el)
  if (tag === 'section' && cls.contains('featured')) return renderFeatured(el)
  if (tag === 'section' && cls.contains('banner')) return renderBanner(el)
  if (tag === 'div' && cls.contains(SEPARATOR_CLASS)) return renderSeparator()
  if (tag === 'section' && cls.contains('note')) return renderNote(el)
  if (tag === 'h2' && cls.contains('section-title')) return renderSectionTitle(el)
  if (tag === 'footer') return renderFooter(el)
  return ''
}

/* ----------------------------- pre-process -------------------------------- */

function collapseSeparators(container: Element): void {
  const children = Array.from(container.children) as Element[]
  let prevWasSeparator = true
  for (const child of children) {
    const isSeparator = child.classList.contains(SEPARATOR_CLASS)
    if (isSeparator && prevWasSeparator) {
      child.remove()
      continue
    }
    prevWasSeparator = isSeparator
  }

  while (
    container.lastElementChild &&
    (container.lastElementChild as Element).classList.contains(SEPARATOR_CLASS)
  ) {
    container.lastElementChild.remove()
  }
}

/* ------------------------------- entry ------------------------------------ */

export function buildEmailHtml(workingDocument: Document): string {
  const doc = workingDocument.cloneNode(true) as Document
  stripEditorMarkupFromDoc(doc)

  const main = doc.querySelector('main.page') ?? doc.body
  if (!main) return ''

  collapseSeparators(main)

  const rows = Array.from(main.children)
    .map((child) => renderTopLevel(child))
    .filter((s) => s.length > 0)
    .join('\n')

  const title = doc.querySelector('title')?.textContent ?? 'Newsletter'

  return `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html xmlns="http://www.w3.org/1999/xhtml" lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="X-UA-Compatible" content="IE=edge">
<meta name="x-apple-disable-message-reformatting">
<meta name="format-detection" content="telephone=no,address=no,email=no,date=no">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light">
<title>${escapeHtml(title)}</title>
<style>
:root {
  color-scheme: light only;
  supported-color-schemes: light;
}
body, table, td, p, h1, h2, h3, h4, h5, h6, a { color-scheme: light only; }
img { border:0; outline:none; text-decoration:none; -ms-interpolation-mode:bicubic; max-width:100%; height:auto; }
table { border-collapse: collapse !important; }
.email-shell { background:${COLORS.blanco} !important; }

/* Modo oscuro: forzar fondo blanco y colores originales en Gmail dark / iOS dark */
@media (prefers-color-scheme: dark) {
  body, .email-shell, .note-cell, .note-text, .feat-cell, .feat-text {
    background:${COLORS.blanco} !important;
    color:${COLORS.azul} !important;
  }
  .note-text { background:${COLORS.cyanClaro} !important; }
  .feat-text { background:${COLORS.azul} !important; color:${COLORS.blanco} !important; }
}
[data-ogsc] body, [data-ogsc] .email-shell { background:${COLORS.blanco} !important; }
[data-ogsc] .note-text { background:${COLORS.cyanClaro} !important; color:${COLORS.azul} !important; }
[data-ogsc] .feat-text { background:${COLORS.azul} !important; color:${COLORS.blanco} !important; }

/* Mobile: apilar columnas y resetear radios */
@media only screen and (max-width:520px) {
  table.email-shell, table.email-shell > tbody > tr > td { width:100% !important; }

  .note-cell, .feat-cell {
    display:block !important;
    width:100% !important;
    max-width:100% !important;
    box-sizing:border-box !important;
    padding-left:0 !important;
    padding-right:0 !important;
  }
  .note-img, .feat-img {
    padding:0 !important;
  }
  .note-img img, .feat-img img {
    width:100% !important;
    height:auto !important;
    border-radius:16px 16px 0 0 !important;
    display:block !important;
  }
  .note-text {
    padding:16px 14px !important;
    border-radius:0 0 16px 16px !important;
  }
  .feat-text {
    padding:16px 14px !important;
    border-radius:0 !important;
  }
}
</style>
</head>
<body style="margin:0;padding:0;background:${COLORS.fondo};font-family:${FONT};color:${COLORS.azul};-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">
<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background:${COLORS.fondo};">
<tr><td align="center" style="padding:0;">
<table role="presentation" class="email-shell" border="0" cellpadding="0" cellspacing="0" width="${MAX_WIDTH}" style="max-width:${MAX_WIDTH}px;width:100%;background:${COLORS.blanco};">
${rows}
</table>
</td></tr>
</table>
</body>
</html>`
}
