const {ocrRows}=require('./ocr-rows.service')
const normalized=s=>s.toLowerCase()
function restoreReceiptPunctuation(lineItems,pages){
 const warnings=[]
 const rows=lineItems.map(item=>{
  const page=pages.find(p=>p.number===item.evidence.page),box=item.evidence.bbox
  if(!page||!box)return item
  const source=ocrRows(page).flatMap(r=>r.words).filter(w=>{const b=w.bbox,x=(b.x0+b.x1)/2,y=(b.y0+b.y1)/2;return x>=box.x0&&x<=box.x1&&y>=box.y0&&y<=box.y1})
  const target=item.description.split(/\s+/),candidates=new Set()
  for(let start=0;start<source.length;start++){
   let j=start,inserted=0,parts=[],valid=true
   for(let i=0;i<target.length;i++){
    while(j<source.length&&/^[&()]$/.test(source[j].text)&&normalized(source[j].text)!==normalized(target[i])){
     if((source[j].confidence??0)>=60){parts.push(source[j].text);inserted++}
     j++
    }
    const word=source[j]
    if(!word){valid=false;break}
    if(normalized(word.text)===normalized(target[i]))parts.push(target[i])
    else if(i===0&&word.text==='('+target[i]&&(word.confidence??0)>=60){parts.push(word.text);inserted++}
    else{valid=false;break}
    j++
   }
   if(!valid||inserted>3)continue
   const description=parts.join(' ').replace(/\(\s+/g,'(').replace(/\s+\)/g,')')
   const balance=s=>(s.match(/\(/g)||[]).length-(s.match(/\)/g)||[]).length
   if(Math.abs(balance(description))>Math.abs(balance(item.description)))continue
   candidates.add(description)
  }
  if(candidates.size!==1)return item
  const description=[...candidates][0]
  if(description===item.description)return item
  warnings.push(`Page ${item.evidence.page}: recognized description punctuation restored from confident source tokens; verify original`)
  return {...item,description}
 })
 return {lineItems:rows,warnings}
}
module.exports={restoreReceiptPunctuation}
