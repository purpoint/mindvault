const fs = require('fs/promises')
const { execFile } = require('child_process')
const { promisify } = require('util')
const os = require('os')
const path = require('path')
const pdfParse = require('pdf-parse')
const { createWorker } = require('tesseract.js')

const run = promisify(execFile)
const MAX_PAGES = Number(process.env.MAX_DOCUMENT_PAGES || 20)
const OCR_DPI = Math.min(Number(process.env.OCR_DPI || 150), 200)
const MIN_TEXT = 24
const createOcrWorker = () => createWorker('eng', 1, { cachePath:os.tmpdir() })

function detectType(buffer) {
  if (buffer.subarray(0, 5).toString() === '%PDF-') return 'application/pdf'
  if (buffer.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) {
    checkPixels(buffer.readUInt32BE(16), buffer.readUInt32BE(20))
    return 'image/png'
  }
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    let offset=2
    while (offset+9<buffer.length) {
      if (buffer[offset]!==0xff) break
      const marker=buffer[offset+1], length=buffer.readUInt16BE(offset+2)
      if (length<2 || offset+length+2>buffer.length) break
      if ([0xc0,0xc1,0xc2,0xc3].includes(marker)) { checkPixels(buffer.readUInt16BE(offset+7), buffer.readUInt16BE(offset+5)); return 'image/jpeg' }
      offset += length+2
    }
    throw new Error('Malformed JPEG image')
  }
  throw new Error('Unsupported file signature. Upload a PDF, PNG, or JPEG.')
}
function checkPixels(width,height) {
  if (!width || !height || width*height>Number(process.env.MAX_IMAGE_PIXELS || 12000000)) throw new Error('Image resolution exceeds limit')
}

function clean(text) { return String(text || '').replace(/\r/g, '').replace(/[ \t]+/g, ' ').trim() }

async function nativePages(buffer) {
  let pages, result, lastError
  for (let attempt=0; attempt<6; attempt++) {
    pages = []
    try { result = await pdfParse(buffer, { max:MAX_PAGES+1, pagerender: async page => {
    const content = await page.getTextContent({ normalizeWhitespace: false })
    const rows = new Map()
    for (const item of content.items) {
      const y = Math.round(item.transform?.[5] || 0)
      if (!rows.has(y)) rows.set(y, [])
      rows.get(y).push(item)
    }
    const lines = [...rows.entries()].sort((a,b) => b[0]-a[0]).map(([,items]) =>
      items.sort((a,b) => (a.transform?.[4] || 0)-(b.transform?.[4] || 0)).map(i => i.str).join('  ').trim()
    ).filter(Boolean)
    pages.push({ number: page.pageNumber, text: lines.join('\n'), method: 'native', regions: [] })
    return lines.join('\n')
    } }); break } catch (error) { lastError = error }
  }
  if (!result) throw lastError
  return { pages, info: result.info || {}, pageCount: result.numpages }
}

async function limited(promise, deadline) {
  const remaining=deadline-Date.now()
  if (remaining<=0) throw new Error('Document processing time limit exceeded')
  let timer
  try { return await Promise.race([promise,new Promise((_,reject)=>{ timer=setTimeout(()=>reject(new Error('Document processing time limit exceeded')),remaining) })]) }
  finally { clearTimeout(timer) }
}
async function ocrImage(filePath, worker, deadline) {
  const result = await limited(worker.recognize(filePath),deadline)
  const data = result.data
  const regions = (data.words || []).filter(w => clean(w.text)).map(w => ({
    text: clean(w.text), bbox: w.bbox ? { x0:w.bbox.x0, y0:w.bbox.y0, x1:w.bbox.x1, y1:w.bbox.y1 } : null
  }))
  return { text: clean(data.text), regions }
}

async function extractDocument(filePath, options = {}) {
  const buffer = await fs.readFile(filePath)
  const mimeType = detectType(buffer)
  const deadline = Date.now() + Number(options.timeoutMs || process.env.PROCESS_TIMEOUT_MS || 120000)
  const assertTime = () => { if (Date.now() > deadline) throw new Error('Document processing time limit exceeded') }
  if (mimeType !== 'application/pdf') {
    let worker
    try {
      worker = await createOcrWorker()
      assertTime()
      const ocr = await ocrImage(filePath, worker, deadline)
      if (!ocr.text) throw new Error('OCR found no readable text in image')
      return { mimeType, pageCount: 1, pages: [{ number:1, method:'ocr', ...ocr }], metadata: {} }
    } finally { if (worker) await worker.terminate() }
  }
  const native = await limited(nativePages(buffer),deadline)
  if (native.pageCount > MAX_PAGES) throw new Error(`PDF exceeds ${MAX_PAGES} page limit`)
  if (native.pages.length !== native.pageCount) throw new Error('PDF page extraction was incomplete')
  const scanned = native.pages.filter(page => page.text.length < MIN_TEXT)
  if (scanned.length) {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'mindvault-ocr-'))
    let worker
    try {
      worker = await createOcrWorker()
      for (const page of scanned) {
        assertTime()
        const prefix = path.join(dir, `page-${page.number}`)
        try {
          await run('pdftoppm', ['-f', String(page.number), '-l', String(page.number), '-singlefile', '-scale-to', String(Math.floor(OCR_DPI * 11)), '-png', filePath, prefix], { timeout: Math.max(1000, deadline-Date.now()), maxBuffer: 1024*1024, env:{ ...process.env, XDG_CACHE_HOME:process.env.XDG_CACHE_HOME || os.tmpdir() } })
        } catch (error) {
          throw new Error(`Page ${page.number} needs OCR, but PDF rendering failed. Install Poppler for local OCR.`)
        }
        const ocr = await ocrImage(prefix + '.png', worker, deadline)
        if (!ocr.text) throw new Error(`OCR found no readable text on page ${page.number}`)
        Object.assign(page, ocr, { method:'ocr' })
      }
    } finally { if (worker) await worker.terminate(); await fs.rm(dir, { recursive:true, force:true }) }
  }
  assertTime()
  return { mimeType, pageCount:native.pageCount, pages:native.pages, metadata:native.info }
}

const kinds = [
  ['invoice', /\binvoice(?:\s+(?:no|number|#))?\b/i],
  ['receipt', /\breceipt\b|thank you for (?:your )?purchase/i],
  ['purchase_order', /\bpurchase\s+order\b|\bp\.o\.\s*(?:no|number|#)/i]
]
function classify(pages) {
  const text = pages.map(p => p.text).join('\n')
  const hits = kinds.filter(([,pattern]) => pattern.test(text))
  if (hits.length !== 1) return { type: hits.length ? 'unknown' : (text.length > 100 ? 'general' : 'unknown'), evidence: hits.map(([type]) => type) }
  return { type:hits[0][0], evidence:[hits[0][0] + ' keyword in source'] }
}

const fields = {
  invoice: {
    invoiceNumber:/\binvoice\s*(?:no\.?|number|#)\s*[:#-]?\s*([A-Z0-9][A-Z0-9/-]*)/i,
    invoiceDate:/\binvoice\s*date\s*:?\s*([^\n]+)/i,
    dueDate:/\bdue\s*date\s*:?\s*([^\n]+)/i,
    vendorName:/\b(?:vendor|supplier|from)\s*:?\s*([^\n]+)/i,
    customerName:/\b(?:customer|bill\s*to)\s*:?\s*([^\n]+)/i,
    currency:/\bcurrency\s*:?\s*([A-Z]{3})\b/i,
    subtotal:/\bsubtotal\s*:?\s*([$€£₹]?\s*[\d,.]+)/i,
    tax:/\b(?:tax|vat|gst)\s*:?\s*([$€£₹]?\s*[\d,.]+)/i,
    totalAmount:/\b(?:grand\s*total|total\s*(?:amount|due)?)\s*:?\s*([$€£₹]?\s*[\d,.]+)/i
  },
  receipt: {
    merchantName:/\b(?:merchant|store)\s*:?\s*([^\n]+)/i,
    transactionDate:/\b(?:transaction\s*date|date)\s*:?\s*([^\n]+)/i,
    tax:/\b(?:tax|vat|gst)\s*:?\s*([$€£₹]?\s*[\d,.]+)/i,
    total:/\btotal\s*:?\s*([$€£₹]?\s*[\d,.]+)/i,
    currency:/\bcurrency\s*:?\s*([A-Z]{3})\b/i,
    paymentMethod:/\b(?:payment\s*method|paid\s*by)\s*:?\s*([^\n]+)/i
  },
  purchase_order: {
    purchaseOrderNumber:/\b(?:purchase\s*order|p\.o\.)\s*(?:no\.?|number|#)\s*[:#-]?\s*([A-Z0-9][A-Z0-9/-]*)/i,
    buyer:/\bbuyer\s*:?\s*([^\n]+)/i,
    supplier:/\bsupplier\s*:?\s*([^\n]+)/i,
    orderDate:/\border\s*date\s*:?\s*([^\n]+)/i,
    deliveryDate:/\bdelivery\s*date\s*:?\s*([^\n]+)/i,
    totalAmount:/\b(?:grand\s*total|total\s*amount)\s*:?\s*([$€£₹]?\s*[\d,.]+)/i
  }
}
const numeric = new Set(['subtotal','tax','total','totalAmount'])
const dates = new Set(['invoiceDate','dueDate','transactionDate','orderDate','deliveryDate'])
const schemas = Object.fromEntries(Object.entries(fields).map(([type, spec]) => [type, {
  type:'object', additionalProperties:false, required:Object.keys(spec),
  properties:Object.fromEntries(Object.keys(spec).map(key => [key, { type:numeric.has(key)?['number','null']:['string','null'] }]))
}]))
function validateFields(type, values) {
  const schema=schemas[type]
  if (!schema) return []
  const errors=[]
  for (const key of schema.required) {
    if (!Object.hasOwn(values,key)) errors.push(`Missing schema key ${key}`)
    else if (values[key]!==null && typeof values[key]!==schema.properties[key].type[0]) errors.push(`Invalid type for ${key}`)
  }
  for (const key of Object.keys(values)) if (!Object.hasOwn(schema.properties,key)) errors.push(`Unexpected schema key ${key}`)
  return errors
}
function normalize(key, raw) {
  if (numeric.has(key)) { const n = Number(raw.replace(/[^\d.-]/g,'')); return Number.isFinite(n) ? n : null }
  if (dates.has(key)) { const d = new Date(raw); return !Number.isNaN(d.getTime()) ? d.toISOString().slice(0,10) : null }
  return raw.trim() || null
}
function extractFields(type, pages) {
  const schema = fields[type] || {}
  const result = {}, evidence = {}, warnings = []
  for (const [key, pattern] of Object.entries(schema)) {
    result[key] = null
    for (const page of pages) {
      const match = page.text.match(pattern)
      if (!match) continue
      const value = normalize(key, match[1])
      if (value === null) warnings.push(`Invalid ${key} on page ${page.number}`)
      result[key] = value
      evidence[key] = { page:page.number, text:match[0].trim(), bbox:null }
      break
    }
  }
  if (type === 'invoice' && result.subtotal != null && result.tax != null && result.totalAmount != null && Math.abs(result.subtotal + result.tax - result.totalAmount) > 0.02) warnings.push('Subtotal plus tax does not match total amount')
  warnings.push(...validateFields(type,result))
  const lineItems = []
  for (const page of pages) {
    const lines = page.text.split('\n')
    const header = lines.findIndex(line => /description|item/i.test(line) && /qty|quantity/i.test(line) && /price|amount/i.test(line))
    if (header < 0) continue
    for (const line of lines.slice(header + 1)) {
      if (/\b(?:subtotal|tax|total)\b/i.test(line)) break
      const match = line.match(/^(.+?)\s{2,}(\d+(?:\.\d+)?)\s+([$€£₹]?[\d,.]+)\s+([$€£₹]?[\d,.]+)\s*$/)
      if (!match) continue
      const quantity = Number(match[2]), unitPrice = normalize('total', match[3]), lineTotal = normalize('total', match[4])
      if (Math.abs(quantity * unitPrice - lineTotal) > 0.02) warnings.push(`Line item on page ${page.number} has inconsistent total`)
      lineItems.push({ description:match[1].trim(), quantity, unitPrice, lineTotal, evidence:{ page:page.number, text:line, bbox:null } })
    }
  }
  return { fields:result, evidence, warnings, lineItems }
}
module.exports = { detectType, extractDocument, classify, extractFields, normalize, schemas, validateFields }
