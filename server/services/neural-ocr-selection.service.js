const {merge:recover}=require('./neural-ocr-consensus.service'),{createReader}=require('./neural-ocr-reader.service'),{layoutPage}=require('./neural-ocr-layout.service'),{extractTables}=require('./tables.service'),{overlap}=require('./neural-ocr-names.service')
const key=s=>String(s).toLowerCase().replace(/[^a-z0-9]/g,'')
function merge(before,recognition,primary){
 const reads=recognition.reads.map(layoutPage),result=recover(before,{...recognition,reads},primary)
 const guarded=result.map(item=>{
  const old=before.find(old=>old.evidence.bbox===item.evidence.bbox)
  if(!old||old===item||old.description===item.description)return item
  const target=item.description.toLowerCase().split(/\s+/).map(key),removed=old.description.toLowerCase().split(/\s+/).map(key).filter(t=>!target.includes(t)),words=primary.regions.filter(w=>removed.includes(key(w.text))&&w.bbox.x0>=old.evidence.bbox.x0-2&&w.bbox.x1<=old.evidence.bbox.x1+2&&w.bbox.y0>=old.evidence.bbox.y0-2&&w.bbox.y1<=old.evidence.bbox.y1+2)
  if(!words.length||words.some(w=>!reads.every(page=>page.regions.some(n=>target.includes(key(n.text))&&Math.min(w.bbox.x1,n.bbox.x1)-Math.max(w.bbox.x0,n.bbox.x0)>=Math.min(w.bbox.x1-w.bbox.x0,n.bbox.x1-n.bbox.x0)*.5&&Math.abs((w.bbox.y0+w.bbox.y1-n.bbox.y0-n.bbox.y1)/2)<=Math.max(w.bbox.y1-w.bbox.y0,n.bbox.y1-n.bbox.y0)*.35))))return old
  return item
 })
 const output=guarded.map(item=>{
  if(before.includes(item))return item
  const corroboration=reads.flatMap(page=>extractTables([page],{receipt:true}).lineItems.filter(row=>row.description.toLowerCase()===item.description.toLowerCase()&&row.lineTotal===item.lineTotal&&overlap(row.evidence.bbox,item.evidence.bbox)).sort((a,b)=>Math.abs(a.evidence.bbox.y0+a.evidence.bbox.y1-item.evidence.bbox.y0-item.evidence.bbox.y1)-Math.abs(b.evidence.bbox.y0+b.evidence.bbox.y1-item.evidence.bbox.y0-item.evidence.bbox.y1)).slice(0,1).map(row=>({engine:page.recognitionEngine,page:row.evidence.page,text:row.evidence.text,bbox:row.evidence.bbox})))
  return {...item,evidence:{...item.evidence,recognitionEngine:'RapidOCR PP-OCRv6 + PP-OCRv5 Latin consensus',corroboration}}
 })
 return output.length===before.length&&output.every((item,index)=>item===before[index])?before:output
}
module.exports={merge,createReader}
