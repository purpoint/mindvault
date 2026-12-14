const {ocrRows}=require('./ocr-rows.service')
const {amountOf}=require('./receipt-table.service')
const {parseMoney}=require('./money.service')
const height=w=>Math.max(1,w.bbox.y1-w.bbox.y0)
const conf=w=>w.confidence??90
function trimReceiptPrefixes(pages){
 const warnings=[]
 const prepared=pages.map(page=>{
  const rows=ocrRows(page),removed=new Set()
  const anchors=rows.flatMap(row=>{
   const words=row.words.filter(w=>/[a-z0-9]/i.test(w.text)),[q,a,b]=words
   return q&&a&&b&&/^\d{1,2}$/.test(q.text)&&conf(q)>=60&&/[a-z]{2}/i.test(a.text)&&/[a-z]{2}/i.test(b.text)&&conf(a)>=70&&conf(b)>=70?[{q,a}]:[]
  })
  for(const row of rows){
   const words=row.words.filter(w=>/[a-z0-9]/i.test(w.text))
   for(let i=1;i<words.length-2;i++){
    const q=words[i],a=words[i+1],b=words[i+2],prefix=words.slice(0,i)
    if(!/^\d{1,2}$/.test(q.text)||!/[a-z]{2}/i.test(a.text)||!/[a-z]{2}/i.test(b.text)||conf(a)<70||conf(b)<70||!prefix.every(w=>Number.isFinite(w.confidence)&&w.confidence<45))continue
    const anchored=anchors.some(anchor=>Math.abs(q.bbox.x0-anchor.q.bbox.x0)<height(q)&&Math.abs(a.bbox.x0-anchor.a.bbox.x0)<height(a)&&Math.abs(q.bbox.y0-anchor.q.bbox.y0)<=4*Math.max(height(q),height(anchor.q)))
    if(!anchored)continue
    prefix.forEach(w=>removed.add(w))
    warnings.push(`Page ${page.number}: background prefix before quantity removed using a nearby quantity/name column; verify original`)
    break
   }
  }
  return {...page,regions:(page.regions||[]).filter(w=>!removed.has(w))}
 })
 return {pages:prepared,warnings}
}
function filterFinancialDuplicates(lineItems,pages){
 const excludedRows=[],retained=[]
 for(const item of lineItems){
  const prior=retained.filter(r=>r.evidence.page===item.evidence.page),page=pages.find(p=>p.number===item.evidence.page),box=item.evidence.bbox,rows=page?ocrRows(page):[]
  const priorTotal=prior.reduce((sum,r)=>sum+Math.max(0,r.lineTotal),0)
  // A detached subtotal label can share the visual line with a spurious item
  // to its right. Require both geometry and an independently matching sum.
  const detached=box&&item.lineTotal>0&&prior.length>0&&Math.abs(priorTotal-item.lineTotal)<=.02&&rows.some(row=>{
   const label=row.words.filter(w=>conf(w)>=50&&/[a-z]/i.test(w.text))
   if(!/^(?:sub\s*total|grand\s*total|total)$/i.test(label.map(w=>w.text.replace(/[^a-z]/ig,'')).join(' ')))return false
   const left=Math.min(...label.map(w=>w.bbox.y0)),bottom=Math.max(...label.map(w=>w.bbox.y1)),right=Math.max(...label.map(w=>w.bbox.x1))
   return box.y1>=left&&box.y0<=bottom&&box.x0>right
  })
  // A damaged subtotal can be corroborated by a following explicit rate,
  // its charge, and a separately recognized final TOTAL. Keep the charge row
  // for review; do not remove uncertain names or infer missing item amounts.
  const index=lineItems.indexOf(item),charge=lineItems[index+1]
  const subtotal=box&&item.quantity===null&&/^(?:[a-z]{0,3}total|grand\s+total)$/i.test(item.description)&&prior.length>0&&item.lineTotal>Math.max(...prior.map(r=>r.lineTotal))&&charge?.evidence.page===item.evidence.page&&charge.quantity===null&&charge.unitPrice>0&&charge.unitPrice<=30&&Math.abs(item.lineTotal*charge.unitPrice/100-charge.lineTotal)<=.02&&rows.some(row=>{
   const total=row.words.find(w=>/^total$/i.test(w.text)&&conf(w)>=70),amount=amountOf(row.words.filter(w=>/[a-z0-9]/i.test(w.text)))
   return total&&amount&&row.bbox.y0>box.y0&&row.bbox.y0-box.y1<height(total)*10&&Math.abs(amount.value-item.lineTotal-charge.lineTotal)<=.02
  })
  if(detached||subtotal)excludedRows.push({...item,reason:'Financial summary or payment row',corroboration:detached?'Detached financial label and matching item sum':'Subtotal, rate, charge and final total agree'})
  else retained.push(item)
 }
 return {lineItems:retained,excludedRows}
}
function separateQuantityColumns(lineItems,pages){
 const warnings=[]
 const wordsFor=item=>{
  const box=item.evidence.bbox
  return box?(pages.find(p=>p.number===item.evidence.page)?.regions||[]).filter(w=>{const x=(w.bbox.x0+w.bbox.x1)/2,y=(w.bbox.y0+w.bbox.y1)/2;return x>=box.x0&&x<=box.x1&&y>=box.y0&&y<=box.y1&&/[a-z0-9]/i.test(w.text)}).sort((a,b)=>a.bbox.x0-b.bbox.x0):[]
 }
 const anchors=lineItems.flatMap(item=>{
  if(!(item.quantity>0)||!(item.unitPrice>0)||Math.abs(item.quantity*item.unitPrice-item.lineTotal)>.02)return []
  const words=wordsFor(item),q=words.find(w=>/^(\d+(?:\.\d+)?)x\.?$/i.test(w.text)&&Number(w.text.match(/\d+(?:\.\d+)?/)[0])===item.quantity),name=words.find(w=>/[a-z]{2}/i.test(w.text))
  if(!q||!name)return []
  const amounts=words.filter(w=>w.bbox.x0>q.bbox.x1&&parseMoney(w.text)!==null)
  if(amounts.length<2)return []
  return [{item,q,name,unit:amounts.at(-2),total:amounts.at(-1)}]
 })
 const rows=lineItems.map(item=>{
  if(item.quantity!==null)return item
  const words=wordsFor(item),index=words.findIndex(w=>/^\d+(?:\.\d+)?x\.?$/i.test(w.text)&&conf(w)>=50)
  if(index<1)return item
  const q=words[index],after=words.slice(index+1),total=after.find(w=>parseMoney(w.text)===item.lineTotal),unit=after.find(w=>w!==total&&/\d.*[.,]\d/.test(w.text))
  const peers=anchors.filter(a=>a.item!==item&&a.item.evidence.page===item.evidence.page&&Math.abs(a.q.bbox.x0-q.bbox.x0)<height(q)&&total&&unit&&Math.abs(a.total.bbox.x0-total.bbox.x0)<height(total)&&Math.abs(a.unit.bbox.x0-unit.bbox.x0)<height(unit))
  if(peers.length<2)return item
  let before=words.slice(0,index)
  while(before.length>1&&/^[a-z]$/i.test(before[0].text)&&conf(before[0])<45&&peers.every(a=>before[0].bbox.x1<a.name.bbox.x0&&Math.abs(before[1].bbox.x0-a.name.bbox.x0)<height(before[1])))before=before.slice(1)
  const description=before.map(w=>w.text).join(' ')
  if(!/[a-z]{2}/i.test(description))return item
  warnings.push(`Page ${item.evidence.page}: quantity/name boundary corroborated by two explicit quantity, unit-price and total rows; uncertain unit price retained; verify source`)
  return {...item,description,quantity:Number(q.text.match(/\d+(?:\.\d+)?/)[0])}
 })
 return {lineItems:rows,warnings}
}
module.exports={trimReceiptPrefixes,filterFinancialDuplicates,separateQuantityColumns}
