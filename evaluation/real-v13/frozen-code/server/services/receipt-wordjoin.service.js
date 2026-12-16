// Post-OCR table repair. Keep original recognized text and evidence unchanged.
// Standalone short words must not be merged into their preceding token.
const standalone=new Set(['of','to','in','on','at','by','or','an','is','as','up','go','no','so','do','be','us'])
function joinSplitWords(lineItems,page){
  const warnings=[]
  const updated=lineItems.map(item=>{
    const bounds=item.evidence?.bbox
    if(item.evidence?.page!==page.number||!bounds)return item
    const words=(page.regions||[]).filter(w=>w.bbox&&w.bbox.y0>=bounds.y0-2&&w.bbox.y1<=bounds.y1+2)
      .sort((a,b)=>a.bbox.x0-b.bbox.x0)
    let description=item.description
    for(let i=0;i<words.length-1;i++){
      const a=words[i],b=words[i+1]
      if(!/^[A-Z][a-z]{2,}$/.test(a.text)||!/^[a-z]{2}$/.test(b.text)||standalone.has(b.text)||a.lineId!==b.lineId||a.confidence<60||b.confidence<60)continue
      const gap=b.bbox.x0-a.bbox.x1,height=Math.max(a.bbox.y1-a.bbox.y0,b.bbox.y1-b.bbox.y0)
      if(gap<0||gap>=height*.6)continue
      const sequence=a.text+' '+b.text
      if(!description.includes(sequence))continue
      description=description.replace(sequence,a.text+b.text)
      warnings.push(`Page ${page.number}: joined adjacent recognized word fragments in ${sequence}; verify source`)
    }
    return description===item.description?item:{...item,description}
  })
  return {lineItems:updated,warnings}
}
module.exports={joinSplitWords}
