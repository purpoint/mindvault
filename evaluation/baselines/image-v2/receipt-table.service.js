const {groupWords}=require('./layout.service'),{parseMoney}=require('./money.service')
function receiptTable(pages){const lineItems=[],warnings=[]
 for(const page of pages){
 if(!(page.regions||[]).length){warnings.push(`Page ${page.number}: receipt items need word coordinates`);continue}
 const rows=require('./ocr-rows.service').ocrRows(page);let started=false
 for(const row of rows){
 const text=row.text
 if(/\b(sub\s*total|grand\s*total|total|tax|pajak|ppn|pb\s*1|cash|change|kembali|tunai|payment|paid|discount)\b/i.test(text)){if(started)break;continue}
 if(/\b(date|time|tel|phone|bill|table|meja|order|invoice|receipt|no\.?|visa|mastercard|card|thank|www|http)\b|\d{1,2}[:/]\d{2}/i.test(text))continue
 const words=row.words,last=words.at(-1);if(!last)continue
 const amount=parseMoney(last.text);if(amount===null||last.bbox.x0<row.bbox.x0+(row.bbox.x1-row.bbox.x0)*.45)continue
 let description=words.slice(0,-1).map(w=>w.text).join(' ').replace(/^[^a-z0-9]+/i,''),quantity=null,unitPrice=null
 const prefix=description.match(/^(\d+(?:\.\d+)?)\s+(?:x\s+)?(.+)$/i)
 if(prefix){quantity=Number(prefix[1]);description=prefix[2]}
 const suffix=description.match(/^(.*?)\s+[xX](\d+(?:\.\d+)?)$/);if(suffix){description=suffix[1];quantity=Number(suffix[2])}
 const unit=description.match(/^(.*?)\s+(\d[\d,.]*)$/);if(unit&&parseMoney(unit[2])!==null&&/[.,]/.test(unit[2])){description=unit[1];unitPrice=parseMoney(unit[2])}
 if(!/[a-z]{2}/i.test(description)||description.length<3||/:|@/.test(description))continue
 // Avoid interpreting short standalone identifiers as prices before an item block.
 if(!started&&!prefix&&!suffix&&!/[.,]/.test(last.text))continue
 started=true
 lineItems.push({description,quantity,unitPrice,lineTotal:amount,evidence:{page:page.number,text,bbox:row.bbox,coordinateSpace:page.coordinateSpace||'source-image'}})
 }
 }
 if(!lineItems.length)warnings.push('No supported receipt item rows detected; review source')
 else warnings.push('Receipt items inferred from row geometry; verify descriptions and missing quantities/prices')
 return {lineItems,warnings}
}
module.exports={receiptTable}
