// Reading order depends only on word geometry, never dataset category labels.
function groupWords(regions){
 const words=regions.filter(w=>w.text?.trim()&&w.bbox&&['x0','y0','x1','y1'].every(k=>Number.isFinite(w.bbox[k]))&&w.bbox.x1>w.bbox.x0&&w.bbox.y1>w.bbox.y0)
 const heights=words.map(w=>w.bbox.y1-w.bbox.y0).sort((a,b)=>a-b), tolerance=(heights[Math.floor(heights.length/2)]||10)*0.55
 const slopes=words.map(w=>w.slope).filter(s=>Number.isFinite(s)&&Math.abs(s)<0.3).sort((a,b)=>a-b),slope=slopes[Math.floor(slopes.length/2)]||0
 const center=w=>(w.bbox.y0+w.bbox.y1)/2-slope*(w.bbox.x0+w.bbox.x1)/2
 const rows=[]
 for(const word of [...words].sort((a,b)=>center(a)-center(b))){
  const cy=center(word)
  let row=rows.find(r=>Math.abs(r.cy-cy)<=tolerance)
  if(!row){row={cy,words:[]};rows.push(row)}
  row.words.push(word)
 }
 return rows.sort((a,b)=>a.cy-b.cy).map(r=>{
  r.words.sort((a,b)=>a.bbox.x0-b.bbox.x0)
  return {words:r.words,text:r.words.map(w=>w.text).join(' '),bbox:{x0:Math.min(...r.words.map(w=>w.bbox.x0)),y0:Math.min(...r.words.map(w=>w.bbox.y0)),x1:Math.max(...r.words.map(w=>w.bbox.x1)),y1:Math.max(...r.words.map(w=>w.bbox.y1))}}
 })
}
module.exports={groupWords}
