const {groupWords}=require('./layout.service')
const {parseMoney}=require('./money.service')
function extractTables(pages,options={}){
  const lineItems=[],warnings=[]
  for(const page of pages){
    let active=false, columns=null
    const geometric=page.method==='ocr' && (page.regions || []).length>0
    const rows=geometric?require('./ocr-rows.service').ocrRows(page):page.text.split('\n').map(text=>({text}))
    for(const row of rows){
      let line=row.text
      if(geometric && /description|item/i.test(line) && /qty|quantity/i.test(line) && /price/i.test(line) && /amount|total/i.test(line)){
        const anchors=[/^(?:description|item)$/i,/^(?:qty|quantity)$/i,/^price$/i,/^(?:amount|total)$/i].map(re=>row.words.find(w=>re.test(w.text)))
        if(anchors.every(Boolean) && anchors.every((w,i)=>i===0||w.bbox.x0>anchors[i-1].bbox.x1)){columns=anchors.map(w=>w.bbox);active=true;continue}
        warnings.push(`Page ${page.number}: ambiguous OCR table header`);active=false;continue
      }
      if(/description|item/i.test(line)&&/qty|quantity/i.test(line)&&/price/i.test(line)&&/amount|total/i.test(line)){active=true;continue}
      if(!active||!line.trim())continue
      if(/^\s*(subtotal|tax|grand total|total amount)\b/i.test(line)){active=false;continue}
      if(page.method==='ocr' && !columns){warnings.push(`Page ${page.number}: OCR table requires review; column spacing is unreliable`);active=false;continue}
      let cells=line.trim().split(/\s*\|\s*|\t+| {2,}/).filter(Boolean)
      if(columns){
        const height=columns[1].y1-columns[1].y0
        const boundaries=[columns[1].x0-height*2,(columns[1].x1+columns[2].x0)/2,(columns[2].x1+columns[3].x0)/2]
        const groups=[[],[],[],[]]
        for(const word of row.words){const x=(word.bbox.x0+word.bbox.x1)/2;const index=boundaries.filter(b=>x>b).length;groups[index].push(word.text)}
        cells=groups.map(g=>g.join(' '))
      }
      if(cells.length!==4){warnings.push(`Page ${page.number}: unsupported table row retained in source: ${line}`);continue}
      const [description,...numbers]=cells
      const parsed=numbers.map(c=>parseMoney(c))
      if(parsed.some(n=>n===null||!Number.isFinite(n))){warnings.push(`Page ${page.number}: invalid numeric table cells`);continue}
      const [quantity,unitPrice,lineTotal]=parsed
      if(Math.abs(quantity*unitPrice-lineTotal)>.02)warnings.push(`Page ${page.number}: line item total mismatch`)
      lineItems.push({description,quantity,unitPrice,lineTotal,evidence:{page:page.number,text:line,bbox:row.bbox || null}})
    }
  }
  if(options.receipt && !lineItems.length){
    const columns=require('./receipt-columns.service').trimReceiptPrefixes(pages)
    const prepared=require('./receipt-evidence.service').prepareReceiptEvidence(columns.pages)
    const receipt=require('./receipt-table.service').receiptTable(prepared.pages)
    const separated=require('./receipt-evidence.service').separateQuantitySuffix(receipt.lineItems)
    const quantityColumns=require('./receipt-columns.service').separateQuantityColumns(separated.lineItems,prepared.pages)
    const continuation=require('./receipt-continuation.service').continueReceiptNames(quantityColumns.lineItems,prepared.pages)
    const punctuation=require('./receipt-punctuation.service').restoreReceiptPunctuation(continuation.lineItems,prepared.pages)
    const financial=require('./receipt-columns.service').filterFinancialDuplicates(punctuation.lineItems,pages)
    const filtered=require('./receipt-precision.service').filterReceiptRows(financial.lineItems)
    filtered.excludedRows.push(...financial.excludedRows)
    const joined=pages.reduce((current,page)=>{
      const result=require('./receipt-wordjoin.service').joinSplitWords(current,page)
      warnings.push(...result.warnings)
      return result.lineItems
    },filtered.lineItems)
    const final=require('./receipt-final-filter.service').filterFinancial(joined)
    const excludedRows=[...filtered.excludedRows,...final.excludedRows]
    return {lineItems:final.lineItems,excludedRows,warnings:[...warnings,...columns.warnings,...prepared.warnings,...separated.warnings,...quantityColumns.warnings,...continuation.warnings,...punctuation.warnings,...receipt.warnings,...excludedRows.map(r=>`Page ${r.evidence.page}: excluded ${/Financial|item-count/i.test(r.reason)?'financial':'unsupported'} row from items: ${r.description}; ${r.corroboration||r.reason}; source evidence retained`)]}
  }
  return {lineItems,warnings}
}
module.exports={extractTables}
