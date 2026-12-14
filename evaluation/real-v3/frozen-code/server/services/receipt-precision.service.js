// Apply after OCR selection: changing these rules must not affect OCR acceptance
// or the recovery candidates chosen by ocr.service.
function filterReceiptRows(lineItems) {
  const excludedRows=[], retained=[]
  for(const item of lineItems){
    // Scanner borders can become one or two short tokens before a footer label.
    // Require the financial label at the start, not within a product name.
    const label=item.description.replace(/^(?:[a-z]{1,2}\s+){0,2}(?=(?:sub\s*total|grand\s*total|total|cash|change|payment|paid|tendered)\b)/i,'')
    const summary=/^(?:sub\s*total|grand\s*total|total|cash|change|payment|paid|tendered)\b/i.test(label)
    const payment=/^(?:(?:[a-z]{1,2})\s+)?(?:[a-z]+\s+)?pay\b.*\(\s*\d+(?:[.,]\d+)?\s*%\s*\)/i.test(item.description)||/^EDC$/i.test(item.description)
    if(summary||payment)excludedRows.push({...item,reason:'Financial summary or payment row'})
    else retained.push(item)
  }
  return {lineItems:retained,excludedRows}
}
module.exports={filterReceiptRows}
