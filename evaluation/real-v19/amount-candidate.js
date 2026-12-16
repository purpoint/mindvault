const {merge:mergeNames,overlap}=require('./name-consensus'),{extractTables}=require('../real-v11/baseline/tables.service'),{parseMoney}=require('../real-v11/baseline/money.service')
const MAX_SOURCE_CONFIDENCE=85,NAME_MIN=50,NAME_STRONG=70,PRICE_MIN=70,PRICE_STRONG=85
const norm=s=>String(s).toLowerCase().replace(/\s+/g,' ').trim(),key=s=>norm(s).replace(/[^a-z0-9]/g,'')
function pricedRows(recognition){
 if(recognition.reads.length!==2)return []
 const lists=recognition.reads.map(p=>extractTables([p],{receipt:true}).lineItems),pairs=[]
 for(const a of lists[0]){const matches=lists[1].filter(b=>norm(a.description)===norm(b.description)&&a.lineTotal===b.lineTotal&&overlap(a.evidence.bbox,b.evidence.bbox));if(matches.length!==1||a.lineTotal<=0||!(/^[a-z][a-z0-9 ()&.'/-]{2,}$/i.test(a.description)))continue
  const b=matches[0],tokens=norm(a.description).split(' ').map(key),selected=[a,b].map((r,i)=>{
   const box=r.evidence.bbox,words=recognition.reads[i].regions.filter(w=>w.bbox.x0>=box.x0-2&&w.bbox.x1<=box.x1+2&&w.bbox.y0>=box.y0-2&&w.bbox.y1<=box.y1+2).sort((a,b)=>a.bbox.x0-b.bbox.x0);let cursor=0;const names=[]
   for(const token of tokens){const index=words.findIndex((w,index)=>index>=cursor&&key(w.text)===token);if(index<0)return null;names.push(words[index]);cursor=index+1}
   const prices=words.slice(cursor).filter(w=>/[.,]\d{2,3}/.test(w.text)&&parseMoney(w.text)===r.lineTotal);return prices.length===1?{words:[...names,prices[0]],price:prices[0]}:null
  })
  if(selected.some(x=>!x))continue
  const agrees=selected.every((s,i)=>s.words.every(w=>{const matches=selected[1-i].words.filter(n=>key(n.text)===key(w.text)&&overlap(w.bbox,n.bbox)&&Math.min(w.bbox.x1,n.bbox.x1)-Math.max(w.bbox.x0,n.bbox.x0)>=Math.min(w.bbox.x1-w.bbox.x0,n.bbox.x1-n.bbox.x0)*.5);return matches.length===1&&Math.min(w.confidence,matches[0].confidence)>=(w===s.price?PRICE_MIN:NAME_MIN)&&Math.max(w.confidence,matches[0].confidence)>=(w===s.price?PRICE_STRONG:NAME_STRONG)}))
  if(agrees){const strongNames=selected[0].words.slice(0,-1).every((w,index)=>Math.min(w.confidence,selected[1].words[index].confidence)>=70&&Math.max(w.confidence,selected[1].words[index].confidence)>=85);pairs.push({row:a,other:b,prices:selected.map(x=>x.price),strongNames})}
 }
 return pairs
}
function merge(before,recognition,primary){
 const named=mergeNames(before,recognition,primary),pairs=pricedRows(recognition)
 const result=named.map(old=>{
  if(old.evidence.page!==primary.number||!old.evidence.bbox||!Number.isFinite(old.lineTotal)||old.lineTotal<=0)return old
  const matches=pairs.filter(({row})=>norm(row.description)===norm(old.description)&&row.lineTotal!==old.lineTotal&&overlap(row.evidence.bbox,old.evidence.bbox)&&(row.quantity==null||old.quantity==null||row.quantity===old.quantity))
  if(matches.length!==1)return old
  const {row,other,prices}=matches[0],box=old.evidence.bbox,sources=primary.regions.filter(w=>w.confidence<MAX_SOURCE_CONFIDENCE&&parseMoney(w.text)===old.lineTotal&&w.bbox.x0>=box.x0-2&&w.bbox.x1<=box.x1+2&&overlap(w.bbox,box)&&prices.every(p=>overlap(p.bbox,w.bbox)&&Math.min(p.bbox.x1,w.bbox.x1)-Math.max(p.bbox.x0,w.bbox.x0)>=(w.bbox.x1-w.bbox.x0)*.75))
  if(sources.length!==1)return old
  return {...old,lineTotal:row.lineTotal,evidence:{...old.evidence,text:row.evidence.text,priorText:old.evidence.text,priorLineTotal:old.lineTotal,recognitionEngine:'Native strip consensus amount repair',corroboration:[row.evidence.text,other.evidence.text]}}
 })
 return result.every((r,i)=>r===named[i])?named:result
}
module.exports={merge,pricedRows}
