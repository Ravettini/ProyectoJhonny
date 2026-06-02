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
  const reverseLayout = !imageFirst

  const h2 = copy.querySelector('h2')
  const paragraphs = Array.from(copy.querySelectorAll('p'))
  const btn = copy.querySelector('a, button')

  const IMG_COL = 260
  const TEXT_COL = MAX_WIDTH - IMG_COL

  const innerImg = imgTag(img, {
    width: String(IMG_COL),
    styleExtra: `width:100%;max-width:${IMG_COL}px;height:auto;display:block;`,
  })
  const imgContent = wrapInAnchorIfNeeded(img, innerImg)

  const headingHtml = h2
    ? `<h2 style="margin:0 0 8px;font-size:16px;line-height:1.15;font-weight:800;color:${COLORS.cyan};font-family:${FONT};">${inner(h2)}</h2>`
    : ''
  const paragraphsHtml = paragraphs
    .map((p) => `<p style="margin:0 0 10px;font-size:11px;line-height:1.35;color:${COLORS.blanco};font-family:${FONT};">${inner(p)}</p>`)
    .join('')
  const ctaHtml = btn ? renderButton(btn, 'yellow') : ''

  const textInner = `<div style="padding:18px 18px 16px;color:${COLORS.blanco};font-family:${FONT};text-align:left;">
    ${headingHtml}${paragraphsHtml}${ctaHtml}
  </div>`

  return renderFluidPair({
    leftWidth: IMG_COL,
    rightWidth: TEXT_COL,
    leftContent: imgContent,
    rightContent: textInner,
    reverseDesktop: reverseLayout,
    rowPadding: '0',
    rowBackground: COLORS.azul,
    leftBackground: COLORS.azul,
    rightBackground: COLORS.azul,
    extraClass: 'feat',
  })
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

  const INNER = MAX_WIDTH - 44 // 576 (menos padding lateral 22 + 22)
  const COL = Math.floor(INNER / 2)

  const innerImg = imgTag(img, {
    width: String(COL),
    styleExtra: `width:100%;max-width:${COL}px;height:auto;display:block;border-radius:16px;`,
  })
  const imgContent = wrapInAnchorIfNeeded(img, innerImg)

  const headingHtml = h3
    ? `<h3 style="margin:0 0 10px;font-size:14px;line-height:1.2;font-weight:800;color:${COLORS.azul};font-family:${FONT};">${inner(h3)}</h3>`
    : ''
  const paragraphsHtml = paragraphs
    .map((p) => `<p style="margin:0 0 12px;font-size:11px;line-height:1.4;color:${COLORS.azul};font-family:${FONT};">${inner(p)}</p>`)
    .join('')
  const ctaHtml = btn ? renderButton(btn) : ''

  const textInner = `<div style="padding:18px 16px;color:${COLORS.azul};font-family:${FONT};text-align:left;">
    ${headingHtml}${paragraphsHtml}${ctaHtml}
  </div>`

  return renderFluidPair({
    leftWidth: COL,
    rightWidth: COL,
    leftContent: imgContent,
    rightContent: textInner,
    reverseDesktop: isReverse,
    rowPadding: '18px 22px',
    rowBackground: COLORS.blanco,
    rightBackground: COLORS.cyanClaro,
    rightRadius: '16px',
    extraClass: 'note',
  })
}

/**
 * Renderiza un par "imagen + texto" usando el Fluid Hybrid Approach:
 *  - En desktop (>= ~520px): dos columnas lado a lado (vía <div inline-block>
 *    en clientes modernos y <table> con celdas en Outlook gracias al comentario
 *    condicional <!--[if mso]-->).
 *  - En mobile: los <div> con `max-width` y `width:100%` se apilan
 *    naturalmente, sin depender de @media queries (Gmail Android no las
 *    aplica de forma confiable). La imagen siempre queda arriba porque va
 *    primero en el DOM.
 *  - Para "reverse" (imagen a la derecha en desktop), aplicamos
 *    `direction:rtl` en el wrapper exterior: invierte el orden visual de los
 *    inline-blocks sin afectar el orden DOM, así en mobile la imagen sigue
 *    apareciendo arriba. En Outlook usamos celdas en el orden invertido
 *    dentro del comentario condicional.
 */
function renderFluidPair(opts: {
  leftWidth: number
  rightWidth: number
  leftContent: string
  rightContent: string
  reverseDesktop: boolean
  rowPadding: string
  rowBackground: string
  leftBackground?: string
  rightBackground?: string
  rightRadius?: string
  extraClass: 'note' | 'feat'
}): string {
  const {
    leftWidth,
    rightWidth,
    leftContent,
    rightContent,
    reverseDesktop,
    rowPadding,
    rowBackground,
    leftBackground = '',
    rightBackground = '',
    rightRadius = '',
    extraClass,
  } = opts

  const leftBgStyle = leftBackground ? `background:${leftBackground};` : ''
  const rightBgStyle = rightBackground ? `background:${rightBackground};` : ''
  const rightRadiusStyle = rightRadius ? `border-radius:${rightRadius};` : ''

  // ---- Outlook (mso): tabla real con celdas en el orden visual correcto ----
  const msoLeftCell = `<td valign="top" width="${leftWidth}" style="vertical-align:top;padding:0;font-size:0;line-height:0;width:${leftWidth}px;${leftBgStyle}">${leftContent}</td>`
  const msoRightCell = `<td valign="middle" width="${rightWidth}" style="vertical-align:middle;padding:0;width:${rightWidth}px;${rightBgStyle}${rightRadiusStyle}">${rightContent}</td>`
  const msoRow = reverseDesktop ? `${msoRightCell}${msoLeftCell}` : `${msoLeftCell}${msoRightCell}`
  const mso = `<!--[if mso | IE]><table role="presentation" border="0" cellpadding="0" cellspacing="0" width="${leftWidth + rightWidth}" style="width:${leftWidth + rightWidth}px;"><tr>${msoRow}</tr></table><![endif]-->`

  // ---- Modernos: divs inline-block que se apilan en mobile ----------------
  const leftDiv = `<div class="stack-col stack-${extraClass}-img" style="display:inline-block;vertical-align:top;width:100%;max-width:${leftWidth}px;font-size:0;line-height:0;direction:ltr;${leftBgStyle}">${leftContent}</div>`
  const rightDiv = `<div class="stack-col stack-${extraClass}-text" style="display:inline-block;vertical-align:top;width:100%;max-width:${rightWidth}px;direction:ltr;${rightBgStyle}${rightRadiusStyle}">${rightContent}</div>`
  const dirStyle = reverseDesktop ? 'direction:rtl;' : ''
  const fluid = `<!--[if !mso]><!--><div style="font-size:0;line-height:0;text-align:center;${dirStyle}">${leftDiv}${rightDiv}</div><!--<![endif]-->`

  return `<tr><td style="padding:${rowPadding};background:${rowBackground};">
${mso}${fluid}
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

/**
 * Asegura que TODO <a href> del documento abra en una pestaña nueva.
 * Aplica a links en imágenes, en botones y a cualquier <a> dentro del texto.
 * Sólo se omite cuando href empieza con '#' (anclas internas) o 'mailto:'/'tel:'.
 */
function forceLinksOpenInNewTab(doc: Document): void {
  doc.querySelectorAll('a[href]').forEach((anchor) => {
    const href = (anchor.getAttribute('href') ?? '').trim()
    if (!href) return
    const lower = href.toLowerCase()
    if (lower.startsWith('mailto:') || lower.startsWith('tel:')) return
    if (href.startsWith('#')) return
    anchor.setAttribute('target', '_blank')
    const rel = (anchor.getAttribute('rel') ?? '').toLowerCase()
    const parts = new Set(rel.split(/\s+/).filter(Boolean))
    parts.add('noopener')
    parts.add('noreferrer')
    anchor.setAttribute('rel', Array.from(parts).join(' '))
  })
}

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
  forceLinksOpenInNewTab(doc)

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
  body, .email-shell,
  .stack-note-img, .stack-note-text,
  .stack-feat-img, .stack-feat-text {
    background:${COLORS.blanco} !important;
    color:${COLORS.azul} !important;
  }
  .stack-note-text { background:${COLORS.cyanClaro} !important; }
  .stack-feat-text, .stack-feat-img { background:${COLORS.azul} !important; color:${COLORS.blanco} !important; }
}
[data-ogsc] body, [data-ogsc] .email-shell { background:${COLORS.blanco} !important; }
[data-ogsc] .stack-note-text { background:${COLORS.cyanClaro} !important; color:${COLORS.azul} !important; }
[data-ogsc] .stack-feat-text, [data-ogsc] .stack-feat-img { background:${COLORS.azul} !important; color:${COLORS.blanco} !important; }

/* Mobile: las stack-col ya se apilan solas (max-width + inline-block).
   Acá solo reforzamos el ancho completo y arreglamos border-radius para que
   queden bonitos arriba/abajo en lugar de a los lados. */
@media only screen and (max-width:520px) {
  table.email-shell, table.email-shell > tbody > tr > td { width:100% !important; }
  .stack-col {
    max-width:100% !important;
    width:100% !important;
  }
  .stack-note-img img, .stack-feat-img img {
    width:100% !important;
    height:auto !important;
    border-radius:16px 16px 0 0 !important;
  }
  .stack-note-text {
    border-radius:0 0 16px 16px !important;
  }
  .stack-feat-text {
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
