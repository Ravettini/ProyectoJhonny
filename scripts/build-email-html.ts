/**
 * Convierte un archivo HTML de newsletter (el formato moderno con grid/flex)
 * al HTML email-compatible (tablas + estilos inline) usando exactamente la
 * misma lógica del editor. Útil cuando se quiere procesar un .html ya
 * editado sin abrir el editor del browser.
 *
 * Uso:
 *   npx tsx scripts/build-email-html.ts <input.html> [output.html]
 */

import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { JSDOM } from 'jsdom'

import { buildEmailHtml } from '../src/utils/exportEmailHtml'

const [, , inputArg, outputArg] = process.argv

if (!inputArg) {
  console.error('Uso: npx tsx scripts/build-email-html.ts <input.html> [output.html]')
  process.exit(1)
}

const inputPath = resolve(inputArg)
const defaultOutput = inputPath.replace(/\.html?$/i, '') + '.email.html'
const outputPath = resolve(outputArg ?? defaultOutput)

const raw = readFileSync(inputPath, 'utf-8')
const dom = new JSDOM(raw, { contentType: 'text/html' })

// jsdom expone Document/Element compatibles con la API del browser que usa
// el exportador (querySelector, classList, createElement, etc.).
const result = buildEmailHtml(dom.window.document as unknown as Document)
writeFileSync(outputPath, result, 'utf-8')

console.log(`OK → ${outputPath}`)
