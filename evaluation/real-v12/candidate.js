function repair(lineItems,pages){return lineItems.map(item=>{
 const page=pages.find(p=>p.number===item.evidence.page),box=item.evidence.bbox;if(!page||!box)return item
 const words=page.regions.filter(w=>w.bbox.y0>=box.y0-2&&w.bbox.y1<=box.y1+2).sort((a,b)=>a.bbox.x0-b.bbox.x0)
 const prefix=item.description.split(/\s+/)[0],q=words.find(w=>w.text===prefix),name=words.find(w=>w.text===item.description.split(/\s+/)[1])
 if(!q||!name||!/^(?:[A-Za-z]|[A-Z]{2})$/.test(prefix)||q.confidence>=60||!words.some(w=>/^[a-z]{3,}$/i.test(w.text)&&w.confidence>=75))return item
 const h=q.bbox.y1-q.bbox.y0
 const peers=page.regions.filter(w=>/^[1-9]$/.test(w.text)&&w.confidence>=45&&Math.abs(w.bbox.x0-q.bbox.x0)<h&&Math.abs(w.bbox.y0-q.bbox.y0)>h)
 if(!peers.length||name.bbox.x0-q.bbox.x1<h*.5)return item
 return {...item,description:item.description.slice(prefix.length+1),quantity:/^[Il]$/.test(prefix)?1:item.quantity}
})}
module.exports={repair}
