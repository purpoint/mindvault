const sharp=require('../../server/node_modules/sharp')
const {extractTables}=require('../../server/services/tables.service')
const {renderPreview}=require('../../server/services/preview.service')
// Re-read uncertain alphabetic tokens from original aligned pixels. Accept only
// agreement between two independently preprocessed reads, retaining source boxes.
async function improve(worker,input,page){
 const items=extractTables([page],{receipt:true}).lineItems
 const uncertain=page.regions.map((w,index)=>({w,index})).filter(({w})=>/^[A-Za-z]{3,}$/.test(w.text)&&w.confidence<75&&items.some(item=>{const b=item.evidence.bbox;return b&&item.description.includes(w.text)&&w.bbox.y0>=b.y0-2&&w.bbox.y1<=b.y1+2})).slice(0,12)
 if(!uncertain.length)return page
 const aligned=await renderPreview(input,'image/png',page),regions=page.regions.map(w=>({...w})),repairs=[]
 try{for(const {w,index}of uncertain){
 const b=w.bbox,size=page.normalizedDimensions,pad=3,left=Math.max(0,Math.floor(b.x0)-pad),top=Math.max(0,Math.floor(b.y0)-pad),width=Math.min(size.width-left,Math.ceil(b.x1)-left+pad),height=Math.min(size.height-top,Math.ceil(b.y1)-top+pad)
 if(width<3||height<3)continue
 const crop=await sharp(aligned).extract({left,top,width,height}).resize({height:Math.min(180,height*3)}).greyscale().normalise().png().toBuffer()
 const variants=[crop,await sharp(crop).threshold(170).png().toBuffer()],reads=[]
 for(const bytes of variants){await worker.setParameters({tessedit_pageseg_mode:'8',user_defined_dpi:'300'});const {data}=await worker.recognize(bytes);reads.push({text:data.text.trim(),confidence:data.confidence})}
 const [a,c]=reads
 const original=w.text.toLowerCase(),recognized=a.text.toLowerCase();let cursor=0
 for(const letter of recognized)if(letter===original[cursor])cursor++
 if(recognized.length<=original.length||cursor!==original.length)continue
 if(a.text.toLowerCase()!==c.text.toLowerCase()||!/^[A-Za-z]{3,}$/.test(a.text)||Math.min(a.confidence,c.confidence)<85||a.text.toLowerCase()===w.text.toLowerCase())continue
 regions[index]={...w,text:a.text,confidence:Math.min(a.confidence,c.confidence),originalText:w.text}
 repairs.push({index,original:w.text,recognized:a.text,confidence:regions[index].confidence})
 }}finally{await worker.setParameters({tessedit_pageseg_mode:'6',user_defined_dpi:'150'})}
 if(!repairs.length)return page
 const lines=new Map();for(const w of regions){const key=w.lineId??0;if(!lines.has(key))lines.set(key,[]);lines.get(key).push(w.text)}
 return {...page,regions,text:[...lines.values()].map(w=>w.join(' ')).join('\n'),recognitionRepairs:repairs}
}
module.exports={improve}
