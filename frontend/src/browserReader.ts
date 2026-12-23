import { createWorker, OEM, PSM } from 'tesseract.js'
import { names, products } from './catalog'
import { clean } from './knowledge'
import type { ScanResult } from './types'

const amount = /^(\d+(?:\.\d+)?)\s*((?:mcg|mg|g|µg|IU|%)(?:\s*\/\s*(?:\d+(?:\.\d+)?\s*)?mL)?)$/i
const printedForm = (s: string) => clean(s).replace('film coated', 'film-coated').replace(/(tablet|capsule|caplet|lozenge)s$/, '$1')
const forms = new Set([...products.map(p => clean(p.dosage_form)), 'coated tablet', 'caplet'])

// Handle "120 mg / 5 mL Syrup" and "Tablets USP, 200 mg" without
// scavenging unrelated numbers elsewhere on the package.
function amountLine(text: string) {
  const plain = text.replace(/^USP,?\s+/i, '')
  const direct = amount.exec(plain)
  if (direct) return { match: direct, form: null }
  const parts = plain.split(/\s+/)
  for (let i = 1; i < parts.length; i++) {
    const left = parts.slice(0, i).join(' ').replace(/\s+USP,?$/i, '')
    const right = parts.slice(i).join(' ')
    for (const [dose, form] of [[left, right], [right, left]]) {
      const match = amount.exec(dose)
      if (match && forms.has(printedForm(form))) return { match, form }
    }
  }
}

// Only copy visible text. A known brand alone never supplies a strength or ingredient.
export function parse(lines: string[]): ScanResult {
  const label: ScanResult = { product_name: null, dosage_form: null, ingredients: [], review_lines: lines }
  const rows = lines.flatMap(line => {
    const active = /^active ingredients?\s*:/i.test(line)
    const text = line.replace(/^active ingredients?\s*:\s*/i, '').trim()
    const parts = text.split(/\s*[+;]\s*/)
    // Keep unreadable parts of an ingredient list, without splitting brands like Neozep Z+ Forte.
    const list = parts.length > 1 && (active || parts.some(p => names.has(clean(p.split(/\d/)[0]))))
    return (list ? parts : [text]).map(part => ({ line: part, expected: list || (active && !!text) }))
  })
  for (const [index, { line, expected }] of rows.entries()) {
    const brand = line.replace(/[®™]/g, '').trim()
    if (products.some(p => clean(p.name) === clean(brand))) label.product_name = brand
    if (forms.has(printedForm(line))) label.dosage_form ??= line
    const normalized = line.replace(/^[^\p{L}\d]+|[\s)\]®™-]+$/gu, '').trim()
    const entry = [...names].sort((a,b) => b.length - a.length)
      .find(n => normalized.toLowerCase() === n || normalized.toLowerCase().startsWith(n + ' ') ||
        normalized.toLowerCase().startsWith(n + ':'))
    if (!entry) {
      if (expected) label.ingredients.push({ name: null, strength_value: null, unit: null, raw_text: line || null })
      continue
    }
    const printed = normalized.slice(0,entry.length)
    const suffix = normalized.slice(entry.length).replace(/^[\s:…]+/, '')
    const following = rows[index + 1]?.line ?? ''
    const formOnly = forms.has(printedForm(suffix))
    if (formOnly) label.dosage_form ??= suffix
    const separate = (!suffix || formOnly) && !rows[index + 1]?.expected &&
      !names.has(clean(rows[index - 1]?.line)) && !amountLine(rows[index + 2]?.line ?? '')
    const result = amountLine(separate ? following : suffix)
    const match = result?.match
    if (result?.form) label.dosage_form ??= result.form
    label.ingredients.push({
      name: printed,
      strength_value: match ? Number(match[1]) : null,
      unit: match?.[2] ?? null,
      raw_text: separate && match ? line + '\n' + following : line,
    })
  }
  return label
}

export async function read(photo: File, signal: AbortSignal): Promise<ScanResult> {
  if (photo.size > 10 * 1024 * 1024) throw new Error('Choose a photo smaller than 10 MB.')
  signal.throwIfAborted()
  const bitmap = await createImageBitmap(photo).catch(() => {
    throw new Error('This browser could not open the photo. Try a JPEG or PNG.')
  })
  const canvas = document.createElement('canvas')
  const scale = Math.min(1.3, 1500 / Math.max(bitmap.width, bitmap.height))
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)

  const stop = AbortSignal.any([signal, AbortSignal.timeout(90000)])
  let worker: Awaited<ReturnType<typeof createWorker>> | undefined
  const cancelled = new Promise<never>((_, reject) => {
    stop.addEventListener('abort', () => reject(stop.reason), { once: true })
  })
  async function recognize() {
    stop.throwIfAborted()
    worker = await createWorker('eng', OEM.LSTM_ONLY, {
      workerPath: '/reader/worker.min.js', workerBlobURL: false,
      corePath: '/reader/core.js', langPath: '/reader', gzip: false,
      cacheMethod: 'none', errorHandler: () => {},
    })
    if (stop.aborted) return worker.terminate().then(() => stop.throwIfAborted())
    async function pass(engine: Awaited<ReturnType<typeof createWorker>>, mode: PSM) {
      await engine.setParameters({ tessedit_pageseg_mode: mode })
      const { data } = await engine.recognize(canvas)
      return parse(data.text.split(/\r?\n/).map(line => line.trim()).filter(Boolean))
    }
    const first = await pass(worker, PSM.SINGLE_BLOCK)
    if (first.ingredients.length || stop.aborted) return first
    const retryScale = Math.min(1.3, 1650 / Math.max(bitmap.width, bitmap.height))
    canvas.width = Math.max(1, Math.round(bitmap.width * retryScale))
    canvas.height = Math.max(1, Math.round(bitmap.height * retryScale))
    const context = canvas.getContext('2d')!
    context.filter = 'grayscale(1) contrast(1.55)'
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const retry = await pass(worker, PSM.SPARSE_TEXT)
    return retry.ingredients.length || (!first.product_name && retry.product_name) ? retry : first
  }
  try {
    const result = await Promise.race([recognize(), cancelled])
    if (!result) throw new Error()
    return result
  } catch {
    stop.throwIfAborted()
    throw new Error('The English reader could not read this photo. Try again or enter the label manually.')
  } finally {
    bitmap.close()
    await worker?.terminate()
  }
}
