const {groupWords}=require('./layout.service')
function ocrRows(page){
 const words=page.regions||[]
 if(page.segmentationMode===11)return groupWords(words)
 if(!words.length||!words.every(w=>Number.isInteger(w.lineId)))return groupWords(words)
 const lines=new Map();for(const w of words){if(!lines.has(w.lineId))lines.set(w.lineId,[]);lines.get(w.lineId).push(w)}
 return [...lines.values()].map(words=>{words.sort((a,b)=>a.bbox.x0-b.bbox.x0);return {words,text:words.map(w=>w.text).join(' '),bbox:{x0:Math.min(...words.map(w=>w.bbox.x0)),y0:Math.min(...words.map(w=>w.bbox.y0)),x1:Math.max(...words.map(w=>w.bbox.x1)),y1:Math.max(...words.map(w=>w.bbox.y1))}}}).sort((a,b)=>a.bbox.y0-b.bbox.y0)
}
module.exports={ocrRows}
