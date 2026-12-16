const {extractTables}=require('../real-v11/baseline/tables.service'),{parseMoney}=require('../real-v11/baseline/money.service'),{insertStable}=require('../real-v17/candidate')
const MIN_CONFIDENCE=70,STRONG_CONFIDENCE=85,WEAK_CONFIDENCE=70
const overlap=(a,b)=>a&&b&&Math.min(a.y1,b.y1)-Math.max(a.y0,b.y0)>=Math.min(a.y1-a.y0,b.y1-b.y0)*.5
const norm=s=>String(s).toLowerCase().replace(/\s+/g,' ').trim(),tokens=s=>norm(s).split(' ').map(s=>s.replace(/[^a-z0-9]/g,'')).filter(Boolean)
function merge(before,recognition,primary){
 if(recognition.reads.length!==2)return before
 const rows=recognition.reads.map(p=>extractTables([p],{receipt:true}).lineItems),pairs=[]
 for(const a of rows[0]){const matches=rows[1].filter(b=>norm(a.description)===norm(b.description)&&a.lineTotal===b.lineTotal&&overlap(a.evidence.bbox,b.evidence.bbox));if(matches.length!==1)continue
  const b=matches[0];if(a.lineTotal<=0||a.quantity>99||b.quantity>99||!/[a-z]{3}/i.test(a.description))continue
  const wordLists=[a,b].map((r,i)=>{
   const box=r.evidence.bbox,words=recognition.reads[i].regions.filter(w=>w.bbox.y0>=box.y0-2&&w.bbox.y1<=box.y1+2&&w.bbox.x0>=box.x0-2&&w.bbox.x1<=box.x1+2).sort((a,b)=>a.bbox.x0-b.bbox.x0),selected=[];let cursor=0
   for(const token of tokens(r.description)){const index=words.findIndex((w,index)=>index>=cursor&&tokens(w.text).join('')===token);if(index<0)return [];selected.push(words[index]);cursor=index+1}
   const prices=words.slice(cursor).filter(w=>/[.,]\d{2,3}/.test(w.text)&&parseMoney(w.text)===r.lineTotal);if(prices.length!==1)return [];return [...selected,prices[0]]
  })
  const strong=/^[a-z][a-z0-9 ()&.'/-]{2,}$/i.test(a.description)&&wordLists.every((words,i)=>words.length&&words.every(w=>{
   const matches=wordLists[1-i].filter(n=>tokens(n.text).join('')===tokens(w.text).join('')&&overlap(w.bbox,n.bbox)&&Math.min(w.bbox.x1,n.bbox.x1)-Math.max(w.bbox.x0,n.bbox.x0)>=Math.min(w.bbox.x1-w.bbox.x0,n.bbox.x1-n.bbox.x0)*.5)
   if(matches.length!==1)return false
   const n=matches[0];return Math.min(w.confidence,n.confidence)>=MIN_CONFIDENCE&&Math.max(w.confidence,n.confidence)>=STRONG_CONFIDENCE
  }))
  if(strong)pairs.push({...a,quantity:a.quantity===b.quantity?a.quantity:null})
 }
 const after=before.map(old=>{
  if(old.evidence.page!==primary.number||!old.evidence.bbox)return old
  const matches=pairs.filter(r=>r.lineTotal===old.lineTotal&&overlap(r.evidence.bbox,old.evidence.bbox)&&(r.quantity==null||old.quantity==null||r.quantity===old.quantity));if(matches.length!==1||norm(matches[0].description)===norm(old.description))return old
  const r=matches[0],target=tokens(r.description),source=tokens(old.description),weak=primary.regions.filter(w=>overlap(w.bbox,old.evidence.bbox)&&w.confidence<WEAK_CONFIDENCE).flatMap(w=>tokens(w.text)),removed=source.filter(t=>!target.includes(t))
  if(!removed.length||removed.some(t=>!weak.includes(t))||target.length>source.length*2||target.length<source.length/2)return old
  return {...old,description:r.description,evidence:{...old.evidence,text:r.evidence.text,priorDescription:old.description,priorText:old.evidence.text,recognitionEngine:'Native strip consensus',corroborationText:r.evidence.text}}
 })
 const extra=pairs.filter(r=>r.quantity>0&&r.quantity<=99&&!before.some(old=>old.evidence.page===r.evidence.page&&old.evidence.bbox&&Math.min(old.evidence.bbox.y1,r.evidence.bbox.y1)>Math.max(old.evidence.bbox.y0,r.evidence.bbox.y0)))
 return insertStable(after.every((r,i)=>r===before[i])?before:after,extra)
}
module.exports={merge,overlap}
