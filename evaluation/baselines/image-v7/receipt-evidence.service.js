const {ocrRows}=require('./ocr-rows.service')
const {parseMoney}=require('./money.service')
const height=w=>Math.max(1,w.bbox.y1-w.bbox.y0)
const confidence=w=>w.confidence??90
// Table-only repairs: never feed normalized tokens back into OCR or its gate.
function prepareReceiptEvidence(pages){
 const warnings=[]
 const prepared=pages.map(page=>{
  const rows=ocrRows(page),replacements=new Map(),removed=new Set()
  const quantityAnchors=rows.flatMap(r=>{
   const words=r.words.filter(w=>/[a-z0-9]/i.test(w.text)),[q,name]=words
   return q&&name&&/^\d{1,2}$/.test(q.text)&&confidence(q)>=75&&/[a-z]{2}/i.test(name.text)&&confidence(name)>=60&&name.bbox.x0-q.bbox.x1>height(q)?[{q,name}]:[]
  })
  for(const row of rows){
   const words=row.words.filter(w=>/[a-z0-9]/i.test(w.text)),[first,next]=words
   if(first&&next&&/^[Il]$/.test(first.text)&&confidence(first)<60&&quantityAnchors.some(a=>Math.abs(first.bbox.x0-a.q.bbox.x0)<height(first)&&Math.abs(next.bbox.x0-a.name.bbox.x0)<height(next))){
    replacements.set(first,{...first,text:'1'})
    warnings.push(`Page ${page.number}: quantity-like OCR stroke normalized using adjacent quantity/description columns; verify original`)
   }
   for(let i=0;i<words.length-1;i++){
    const a=words[i],b=words[i+1]
    if(/^\d{1,3}[.,]$/.test(a.text)&&/^[\dOCoc]{3}$/.test(b.text)&&(b.text.match(/\d/g)||[]).length>=2&&confidence(a)>=40&&confidence(b)>=40&&b.bbox.x0-a.bbox.x1<height(a)*2){
     replacements.set(a,{...a,text:a.text+b.text.replace(/[OCoc]/g,'0'),bbox:{x0:a.bbox.x0,y0:Math.min(a.bbox.y0,b.bbox.y0),x1:b.bbox.x1,y1:Math.max(a.bbox.y1,b.bbox.y1)},confidence:Math.min(confidence(a),confidence(b))})
     removed.add(b)
     warnings.push(`Page ${page.number}: split grouped amount normalized from ${a.text} ${b.text}; verify original`)
    }
   }
   // Closing quotation marks are scanner noise only in a grouped price token
   // next to another price. Preserve the full original page for review.
   for(let i=0;i<words.length-1;i++){
    const a=words[i],b=words[i+1]
    if(/^\d{1,3}(?:[.,]\d{3})+["']$/.test(a.text)&&parseMoney(b.text)!==null){
     replacements.set(a,{...a,text:a.text.slice(0,-1)})
     warnings.push(`Page ${page.number}: trailing quote removed from grouped unit price; verify original`)
    }
   }
   // A distant low-confidence digit must not override a clear formatted price.
   const candidates=words.filter(w=>/^\d{1,3}(?:[.,]\d{3})+$/.test(w.text)&&confidence(w)>=70)
   const amount=candidates.at(-1)
   if(amount)for(const w of words){
    if(w.bbox.x0-amount.bbox.x1>height(amount)*2&&/^\d{1,2}$/.test(w.text)&&confidence(w)<45&&parseMoney(amount.text)>=100){
     removed.add(w)
     warnings.push(`Page ${page.number}: ignored distant low-confidence numeric fragment after price; verify source`)
    }
   }
  }
  return {...page,regions:(page.regions||[]).filter(w=>!removed.has(w)).map(w=>replacements.get(w)||w)}
 })
 return {pages:prepared,warnings}
}
function separateQuantitySuffix(lineItems){
 const warnings=[]
 const rows=lineItems.map(item=>{
  const m=item.description.match(/^(.*?)\s+(\d+(?:\.\d+)?)x\.?$/i)
  if(!m||item.quantity!==null||!(item.unitPrice>0)||Math.abs(Number(m[2])*item.unitPrice-item.lineTotal)>.02)return item
  warnings.push(`Page ${item.evidence.page}: quantity suffix separated from description using explicit unit price and total; verify source`)
  return {...item,description:m[1],quantity:Number(m[2])}
 })
 return {lineItems:rows,warnings}
}
module.exports={prepareReceiptEvidence,separateQuantitySuffix}
