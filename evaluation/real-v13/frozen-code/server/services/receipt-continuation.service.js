const {ocrRows}=require('./ocr-rows.service')
const height=b=>Math.max(1,b.y1-b.y0)
const conf=w=>w.confidence??90
function continueReceiptNames(lineItems,pages){
 const additions=new Map(),warnings=[]
 for(const page of pages){
  const rows=ocrRows(page),items=lineItems.filter(i=>i.evidence.page===page.number),candidates=[]
  for(const item of items){
   const b=item.evidence.bbox;if(!b||!(item.lineTotal>0))continue
   const tokens=new Set(item.description.toLowerCase().split(/\s+/)),name=(page.regions||[]).find(w=>/[a-z]{2}/i.test(w.text)&&tokens.has(w.text.toLowerCase())&&w.bbox.y0>=b.y0&&w.bbox.y1<=b.y1&&conf(w)>=60)
   if(!name)continue
   const rawNext=rows.find(r=>r.bbox.y0>=b.y1-height(name.bbox)*.5&&r.bbox.y0>b.y0+height(name.bbox)*.5&&r.bbox.y0-b.y1<=height(name.bbox)*1.5)
   if(!rawNext||rawNext.words.some(w=>/\d/.test(w.text)))continue
   const words=rawNext.words.filter(w=>/[a-z]/i.test(w.text))
   if(!words.length)continue
   const next={words,text:words.map(w=>w.text).join(' '),bbox:{x0:Math.min(...words.map(w=>w.bbox.x0)),y0:Math.min(...words.map(w=>w.bbox.y0)),x1:Math.max(...words.map(w=>w.bbox.x1)),y1:Math.max(...words.map(w=>w.bbox.y1))}}
   if(!next||!next.words.length||next.words.length>4||next.words.some(w=>!/^[-a-z']{2,}$/i.test(w.text)||conf(w)<75)||/\b(total|subtotal|tax|cash|change|thank|extra|less|no|receipt|payment|paid|service)\b/i.test(next.text))continue
   if(Math.abs(next.bbox.x0-name.bbox.x0)>height(name.bbox)||items.some(other=>other!==item&&other.evidence.bbox&&next.bbox.y0>=other.evidence.bbox.y0&&next.bbox.y0<=other.evidence.bbox.y1))continue
   candidates.push({item,name,row:next})
  }
  for(const c of candidates){
   if(!candidates.some(other=>other.item!==c.item&&other.row!==c.row&&Math.abs(other.name.bbox.x0-c.name.bbox.x0)<=Math.max(height(other.name.bbox),height(c.name.bbox))))continue
   const a=c.item.evidence.bbox,b=c.row.bbox
   additions.set(c.item,{...c.item,description:c.item.description+' '+c.row.text,evidence:{...c.item.evidence,text:c.item.evidence.text+'\n'+c.row.text,bbox:{x0:Math.min(a.x0,b.x0),y0:Math.min(a.y0,b.y0),x1:Math.max(a.x1,b.x1),y1:Math.max(a.y1,b.y1)}}})
   warnings.push(`Page ${page.number}: aligned description continuation attached using repeated row layout; verify wrapping/modifiers`)
  }
 }
 return {lineItems:lineItems.map(item=>additions.get(item)||item),warnings}
}
module.exports={continueReceiptNames}
