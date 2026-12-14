function extractTables(pages){
  const lineItems=[],warnings=[]
  for(const page of pages){
    let active=false
    for(const line of page.text.split('\n')){
      if(/description|item/i.test(line)&&/qty|quantity/i.test(line)&&/price/i.test(line)&&/amount|total/i.test(line)){active=true;continue}
      if(!active||!line.trim())continue
      if(/^\s*(subtotal|tax|grand total|total amount)\b/i.test(line)){active=false;continue}
      if(page.method==='ocr'){warnings.push(`Page ${page.number}: OCR table requires review; column spacing is unreliable`);active=false;continue}
      const cells=line.trim().split(/\s*\|\s*|\t+| {2,}/).filter(Boolean)
      if(cells.length!==4){warnings.push(`Page ${page.number}: unsupported table row retained in source: ${line}`);continue}
      const [description,...numbers]=cells
      const parsed=numbers.map(c=>/^[$€£₹]?\s*\d+(?:,\d{3})*(?:\.\d+)?$/.test(c)?Number(c.replace(/[^\d.]/g,'')):NaN)
      if(parsed.some(n=>!Number.isFinite(n))){warnings.push(`Page ${page.number}: invalid numeric table cells`);continue}
      const [quantity,unitPrice,lineTotal]=parsed
      if(Math.abs(quantity*unitPrice-lineTotal)>.02)warnings.push(`Page ${page.number}: line item total mismatch`)
      lineItems.push({description,quantity,unitPrice,lineTotal,evidence:{page:page.number,text:line,bbox:null}})
    }
  }
  return {lineItems,warnings}
}
module.exports={extractTables}
