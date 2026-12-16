const fs=require('fs/promises'),path=require('path'),os=require('os'),{promisify}=require('util'),execFile=promisify(require('child_process').execFile)
const {renderPreview}=require('../../server/services/preview.service'),{extractTables}=require('../real-v11/baseline/tables.service')
async function recognize(input,before,mimeType='image/png'){
 if(!before)throw Error('Baseline OCR rejection preserved')
 const page=before,bytes=await renderPreview(input,mimeType,page)
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'mindvault-vision-'))
 try{
 const file=path.join(directory,'page.png');await fs.writeFile(file,bytes)
 const {stdout}=await execFile(process.env.VISION_OCR_BINARY||'/private/tmp/mindvault-vision-ocr',[file],{timeout:20000,maxBuffer:8388608})
 const result=JSON.parse(stdout),size=page.normalizedDimensions
 if(result.width!==size.width||result.height!==size.height)throw Error('Vision coordinate frame mismatch')
 const regions=result.regions.map(w=>({...w,bbox:{x0:Math.max(0,w.bbox.x0),y0:Math.max(0,w.bbox.y0),x1:Math.min(size.width,w.bbox.x1),y1:Math.min(size.height,w.bbox.y1)}})).filter(w=>w.bbox.x1>w.bbox.x0&&w.bbox.y1>w.bbox.y0)
 const confidence=regions.reduce((n,w)=>n+w.confidence,0)/(regions.length||1)
 if(!result.text.trim()||confidence<60||regions.filter(w=>w.confidence>=45&&/[a-z0-9]{2}/i.test(w.text)).length<3)throw Error('Vision quality below minimum')
 return {...page,text:result.text,regions,confidence,segmentationMode:11,recognitionEngine:'Apple Vision accurate revision '+result.revision}
 }finally{await fs.rm(directory,{recursive:true,force:true})}
}
function merge(before,page){
 const extra=extractTables([page],{receipt:true}).lineItems.filter(item=>item.quantity>0&&item.quantity<=99&&item.lineTotal>0&&/^[a-z0-9 ()&.'/-]{3,}$/i.test(item.description)&&/[.,]\d{2,3}/.test(item.evidence.text))
 const additions=extra.filter(item=>{
 const b=item.evidence.bbox
 if(!b)return false
 const words=page.regions.filter(w=>w.bbox.y0>=b.y0-2&&w.bbox.y1<=b.y1+2)
 if(!words.length||words.some(w=>w.confidence<90))return false
 return !before.some(old=>{const a=old.evidence.bbox;if(old.evidence.page!==item.evidence.page||!a)return false;return Math.min(a.y1,b.y1)-Math.max(a.y0,b.y0)>0})
 })
 return insertStable(before,additions)
}
function insertStable(before,additions){
 if(!additions.length)return before
 const result=[...before]
 for(const item of [...additions].sort((a,b)=>a.evidence.page-b.evidence.page||a.evidence.bbox.y0-b.evidence.bbox.y0)){
  const index=result.findIndex(old=>old.evidence.page>item.evidence.page||(old.evidence.page===item.evidence.page&&old.evidence.bbox&&old.evidence.bbox.y0>item.evidence.bbox.y0))
  result.splice(index<0?result.length:index,0,item)
 }
 return result
}
module.exports={recognize,merge,insertStable}
