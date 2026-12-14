// Frozen scalar extraction baseline from commit 4cd329d.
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

function extract(type,pages){const result={};for(const [key,pattern] of Object.entries(fields[type]||{})){result[key]=null;for(const page of pages){const match=page.text.match(pattern);if(match){result[key]=normalize(key,match[1]);break}}}return result}
module.exports={extract}
