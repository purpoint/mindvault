const {parseMoney}=require('./money.service')
function receiptAmounts(pages){
 const values={total:null,tax:null},evidence={},warnings=[]
 const labels={total:/^(?:grand\s*total|total(?:\s*(?:amount|due|bayar))?|jumlah|amount\s*due)\b[.:]?/i,tax:/^(?:tax(?:\s*amt)?|vat|gst|ppn|pajak|pb\s*1|p\.rest)\b[.:]?/i}
 for(const [key,pattern] of Object.entries(labels)){
 const candidates=[]
 for(const page of pages){const lines=page.text.split('\n');for(let i=0;i<lines.length;i++){
 const line=lines[i].trim(),labelLine=line.replace(/^\d+\s+(?=total\b)/i,'').replace(/^for here\s+/i,''),m=labelLine.match(pattern);if(!m)continue
 const tail=labelLine.slice(m[0].length).replace(/^\s*[:.]?\s*/,'')
 if(key==='total'&&/^(?:disc|discount|qty|items|quantity|item)\b/i.test(tail))continue
 const next=lines[i+1]?.trim() || ''
 const part=(tail || (/^(?:Rp\.?\s*)?-?\d[\d.,]*$/.test(next)?next:'')).split(/\b(?:cash|change|kembali|tunai)\b/i)[0]
 const tokens=part.match(/(?:Rp\.?\s*)?-?\d[\d.,]*/g)||[]
 // Percentages can precede tax amounts; the monetary amount is the final token.
 const raw=tokens.at(-1);if(!raw)continue
 const value=parseMoney(raw);if(value===null)continue
 candidates.push({value,e:{page:page.number,text:tail?line:line+'\n'+lines[i+1],bbox:null}})
 }}
 const distinct=[...new Set(candidates.map(c=>c.value))]
 if(distinct.length===1){values[key]=distinct[0];evidence[key]=candidates[0].e}
 else if(distinct.length>1)warnings.push(`Conflicting ${key} amounts; review required`)
 }
 return {values,evidence,warnings}
}
module.exports={receiptAmounts}
