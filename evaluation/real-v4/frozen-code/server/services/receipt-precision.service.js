// Apply after OCR selection: changing these rules must not affect OCR acceptance
// or the recovery candidates chosen by ocr.service.
function filterReceiptRows(lineItems,pages=[]) {
  const excludedRows=[], retained=[]
  for(const item of lineItems){
    // Scanner borders can become one or two short tokens before a footer label.
    // Require the financial label at the start, not within a product name.
    const label=item.description.replace(/^(?:[a-z]{1,2}\s+){0,2}(?=(?:sub\s*total|grand\s*total|total|cash|change|payment|paid|tendered)\b)/i,'')
    const summary=/^(?:sub\s*total|grand\s*total|total|cash|change|payment|paid|tendered)\b/i.test(label)
    const payment=/^(?:(?:[a-z]{1,2})\s+)?(?:[a-z]+\s+)?pay\b.*\(\s*\d+(?:[.,]\d+)?\s*%\s*\)/i.test(item.description)||/^EDC$/i.test(item.description)
    const tokens=new Set(item.description.toLowerCase().split(/\s+/).map(s=>s.replace(/^[^a-z0-9]+|[^a-z0-9]+$/g,'')))
    const box=item.evidence?.bbox
    const names=box?(pages.find(p=>p.number===item.evidence.page)?.regions||[]).filter(w=>{
      const b=w.bbox;if(!b)return false;const x=(b.x0+b.x1)/2,y=(b.y0+b.y1)/2
      return x>=box.x0&&x<=box.x1&&y>=box.y0&&y<=box.y1&&/[a-z]{2}/i.test(w.text)&&tokens.has(w.text.toLowerCase().replace(/^[^a-z0-9]+|[^a-z0-9]+$/g,''))
    }):[]
    // Keep uncertain product words when a credible quantity supports the row.
    // Missing confidences are not evidence of noise. This rejects only rows
    // of short fragments whose entire name lacks a minimally credible word.
    // Longer uncertain names remain available for review.
    const unsupported=item.quantity===null&&!item.modifiers?.length&&!/[a-z]{4}/i.test(item.description)&&names.length>0&&names.every(w=>Number.isFinite(w.confidence)&&w.confidence<45)
    if(summary||payment||unsupported)excludedRows.push({...item,reason:unsupported&&!summary&&!payment?'No credible description word or quantity':'Financial summary or payment row'})
    else retained.push(item)
  }
  return {lineItems:retained,excludedRows}
}
module.exports={filterReceiptRows}
