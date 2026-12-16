// Use detector-line membership and within-line slopes to keep tall neural word
// rectangles from associating an adjacent item's name with a prior row's price.
function layoutPage(page){
 const lines=new Map();for(const w of page.regions){const list=lines.get(w.lineId)||[];list.push(w);lines.set(w.lineId,list)}
 const slopes=[]
 for(const words of lines.values()){
  const usable=words.filter(w=>w.confidence>=70),xs=usable.map(w=>(w.bbox.x0+w.bbox.x1)/2),ys=usable.map(w=>(w.bbox.y0+w.bbox.y1)/2)
  if(xs.length<2||Math.max(...xs)-Math.min(...xs)<100)continue
  const mx=xs.reduce((n,x)=>n+x,0)/xs.length,my=ys.reduce((n,y)=>n+y,0)/ys.length,variance=xs.reduce((n,x)=>n+(x-mx)**2,0),slope=xs.reduce((n,x,i)=>n+(x-mx)*(ys[i]-my),0)/variance
  if(Number.isFinite(slope)&&Math.abs(slope)<.25)slopes.push(slope)
 }
 slopes.sort((a,b)=>a-b);const slope=slopes[Math.floor(slopes.length/2)]||0,heights=page.regions.map(w=>w.bbox.y1-w.bbox.y0).sort((a,b)=>a-b),tolerance=(heights[Math.floor(heights.length/2)]||10)*.35,blocks=[...lines.values()].map(words=>({words,x0:Math.min(...words.map(w=>w.bbox.x0)),x1:Math.max(...words.map(w=>w.bbox.x1)),cy:words.reduce((n,w)=>n+(w.bbox.y0+w.bbox.y1)/2-slope*(w.bbox.x0+w.bbox.x1)/2,0)/words.length})).sort((a,b)=>a.cy-b.cy),rows=[]
 for(const block of blocks){const possible=rows.filter(row=>Math.abs(row.cy-block.cy)<=tolerance&&!row.blocks.some(b=>Math.min(b.x1,block.x1)-Math.max(b.x0,block.x0)>Math.min(b.x1-b.x0,block.x1-block.x0)*.5)).sort((a,b)=>Math.abs(a.cy-block.cy)-Math.abs(b.cy-block.cy));let row=possible[0]
  if(!row){row={cy:block.cy,blocks:[]};rows.push(row)}row.blocks.push(block);row.cy=row.blocks.reduce((n,b)=>n+b.cy,0)/row.blocks.length
 }
 rows.sort((a,b)=>a.cy-b.cy)
 return {...page,segmentationMode:6,regions:rows.flatMap((row,lineId)=>row.blocks.flatMap(b=>b.words.map(w=>({...w,lineId})))),layout:{method:'detector blocks and nearest deskewed row',slope,tolerance}}
}
module.exports={layoutPage}
