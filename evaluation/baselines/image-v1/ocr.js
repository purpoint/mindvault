const {groupWords}=require('./layout.service')
async function recognize(worker,image){
 const {data}=await worker.recognize(image,{}, {blocks:true})
 const words=data.words || (data.blocks || []).flatMap(b=>(b.paragraphs || []).flatMap(p=>(p.lines || []).flatMap(l=>l.words || [])))
 const regions=words.filter(w=>w.text?.trim()).map(w=>({text:w.text,bbox:w.bbox}))
 return {number:1,method:'ocr',text:groupWords(regions).map(r=>r.text).join('\n')||data.text.trim(),regions,confidence:data.confidence}
}
module.exports={recognize}
