function repair(lineItems,pages){
 return lineItems.map(item=>{
  if(!/^I\s+[A-Z]{2}/.test(item.description)||item.quantity!==null)return item
  const page=pages.find(p=>p.number===item.evidence.page),b=item.evidence.bbox
  if(!page||!b)return item
  const words=page.regions.filter(w=>w.bbox.y0>=b.y0-2&&w.bbox.y1<=b.y1+2).sort((a,b)=>a.bbox.x0-b.bbox.x0)
  const q=words.find(w=>w.text==='I'),name=words.find(w=>w.text===item.description.split(' ')[1])
  if(!q||!name||q.confidence>=60||!words.some(w=>/^[A-Z]{3,}$/.test(w.text)&&w.confidence>=75))return item
  const h=q.bbox.y1-q.bbox.y0
  const peer=page.regions.find(w=>/^[1-9]$/.test(w.text)&&w.confidence>=45&&Math.abs(w.bbox.x0-q.bbox.x0)<h&&Math.abs(w.bbox.y0-q.bbox.y0)>h)
  if(!peer||name.bbox.x0-q.bbox.x1<h*.5)return item
  return {...item,description:item.description.slice(2),quantity:1}
 })
}
module.exports={repair}
