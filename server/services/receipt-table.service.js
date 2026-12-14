const {parseMoney}=require('./money.service'),{ocrRows}=require('./ocr-rows.service')
const summary=/^(?:sub\s*total|subttl|grand\s*total|total|tax|pajak|ppn|p[b8]\s*[1il]|cash|change|kembali|tunai|payment|paid|discount|bayar|tendered|s[uv]c\s*chg|service)\b/i
function amountOf(words){
 for(let i=words.length-1;i>=0;i--){
  const token=words[i].text.replace(/^[^\w$€£₹-]+|[^\w.,-]+$/g,'')
  let raw=token,begin=i,corrected=false
  if(/^\d[\d.,]*[oOcC]$/.test(raw)&&/[.,]/.test(raw)){raw=raw.slice(0,-1)+'0';corrected=true}
  if(/^\d{3}$/.test(raw)&&i>0&&/^\d{1,3}$/.test(words[i-1].text)&&words[i].bbox.x0-words[i-1].bbox.x1<2*(words[i].bbox.y1-words[i].bbox.y0)){raw=words[i-1].text+raw;begin=i-1;corrected=true}
  const value=parseMoney(raw)
  if(value!==null)return {value,begin,end:i,raw,corrected}
 }
 return null
}
function boxUnion(a,b){return {x0:Math.min(a.x0,b.x0),y0:Math.min(a.y0,b.y0),x1:Math.max(a.x1,b.x1),y1:Math.max(a.y1,b.y1)}}
function receiptTable(pages){const lineItems=[],warnings=[]
 for(const page of pages){
  if(!(page.regions||[]).length){warnings.push(`Page ${page.number}: receipt items need word coordinates`);continue}
  const rows=ocrRows(page);let started=false,pending=null
  for(const row of rows){
   const words=row.words.filter(w=>/[a-z0-9]/i.test(w.text)),clean=words.map(w=>w.text).join(' ')
   if(!words.length)continue
   // Summary keywords may be preceded by low-confidence background fragments.
   const strong=words.filter(w=>w.confidence===undefined||w.confidence>=45).map(w=>w.text).join(' ').replace(/^\d+\s+(?=total\b)/i,'')
   if(summary.test(clean)||summary.test(strong)){pending=null;if(started)break;continue}
   if(/\b(date|time|tel|phone|bill|table|meja|order|invoice|receipt|visa|mastercard|card|thank|www|http)\b|\d{1,2}[:/]\d{2}/i.test(clean)){pending=null;continue}
   const amount=amountOf(words)
   if(!amount){if(/[a-z]{2}/i.test(clean)&&words.some(w=>(w.confidence??90)>=50))pending=row;continue}
   const priceWord=words[amount.begin],height=priceWord.bbox.y1-priceWord.bbox.y0
   if(priceWord.bbox.x0<row.bbox.x0+(row.bbox.x1-row.bbox.x0)*.45){pending=null;continue}
   let before=words.slice(0,amount.begin),quantity=null,unitPrice=null,evidenceText=row.text,bbox=row.bbox
   // Start at an isolated, well-recognized quantity after background noise.
   const q=before.findIndex(w=>/^\d+(?:\.\d+)?$/.test(w.text)&&(w.confidence??90)>=60)
   if(q>=0&&(q===0||before[q].bbox.x0-before[q-1].bbox.x1>height*1.5))before=before.slice(q)
   if(!before.some(w=>/[a-z]{2}/i.test(w.text))&&pending&&row.bbox.y0-pending.bbox.y1<=height*3){
    const qty=before.find(w=>/^x\d+(?:\.\d+)?$/i.test(w.text));if(qty)quantity=Number(qty.text.slice(1))
    const unit=before.find(w=>parseMoney(w.text)!==null&&/[.,]/.test(w.text));if(unit)unitPrice=parseMoney(unit.text)
    before=pending.words.filter(w=>/[a-z0-9]/i.test(w.text));evidenceText=pending.text+'\n'+row.text;bbox=boxUnion(pending.bbox,row.bbox)
   }
   pending=null
   let description=before.map(w=>w.text).join(' ').replace(/^[^a-z0-9]+/i,'')
   const prefix=description.match(/^(\d+(?:\.\d+)?)\s+(?:x\s+)?(.+)$/i);if(prefix){quantity=Number(prefix[1]);description=prefix[2]}
   const suffix=description.match(/^(.*?)\s+x(\d+(?:\.\d+)?)$/i);if(suffix){description=suffix[1];quantity=Number(suffix[2])}
   const unit=description.match(/^(.*?)\s+(\d[\d,.]*)$/);if(unit&&/[.,]/.test(unit[2])&&parseMoney(unit[2])!==null){description=unit[1];unitPrice=parseMoney(unit[2])}
   if(!/[a-z]{2}/i.test(description)||description.length<3||/:|@/.test(description)||summary.test(description))continue
   if(!started&&!/[.,]/.test(amount.raw)&&(quantity===null||amount.value<100))continue
   started=true
   if(amount.corrected)warnings.push(`Page ${page.number}: OCR amount normalized from source tokens; verify original`)
   const item={description,quantity,unitPrice,lineTotal:amount.value,evidence:{page:page.number,text:evidenceText,bbox,coordinateSpace:page.coordinateSpace||'source-image'}}
   if(/^[#*]+[a-z]/i.test(description)&&lineItems.length&&lineItems.at(-1).evidence.page===page.number){(lineItems.at(-1).modifiers ||= []).push(item);warnings.push(`Page ${page.number}: marked modifier retained under preceding item; verify hierarchy`)}else lineItems.push(item)
  }
 }
 warnings.push(lineItems.length?'Receipt rows reconstructed from OCR evidence; verify missing values, modifiers and wrapped text':'No supported receipt item rows detected; review source')
 return {lineItems,warnings}
}
module.exports={receiptTable,amountOf}
