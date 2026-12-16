const sharp=require('../../server/node_modules/sharp')
const fs=require('fs/promises'),path=require('path'),os=require('os'),{promisify}=require('util'),execFile=promisify(require('child_process').execFile)
const {renderPreview}=require('../../server/services/preview.service'),{extractTables}=require('../real-v11/baseline/tables.service')
async function recognize(input,before,mimeType='image/png'){
 if(!before)throw Error('Baseline OCR rejection preserved')
 const page=before,aligned=await renderPreview(input,mimeType,page)
 let bytes=await sharp(aligned).greyscale().png().toBuffer()
 if(page.preprocessing==='illumination'){
  const {data,info}=await sharp(bytes).raw().toBuffer({resolveWithObject:true}),background=await sharp(bytes).blur(20).raw().toBuffer()
  for(let i=0;i<data.length;i++)data[i]=Math.min(255,Math.round(data[i]*255/Math.max(1,background[i])))
  bytes=await sharp(data,{raw:info}).median(3).png().toBuffer()
 }else if(page.preprocessing==='denoised')bytes=await sharp(bytes).median(3).png().toBuffer()
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'mindvault-native-ocr-'))
 try{
 const file=path.join(directory,'page.png');await fs.writeFile(file,bytes)
 const {stdout}=await execFile(process.env.NATIVE_TESSERACT_PATH||'/opt/homebrew/bin/tesseract',[file,'stdout','--tessdata-dir',process.env.NATIVE_TESSDATA_DIR||path.resolve(__dirname,'../.cache/ocr-best'),'-l','eng+ind','--oem','1','--psm','11','--dpi','150','-c','tessedit_create_tsv=1'],{timeout:20000,maxBuffer:8388608,env:{...process.env,OMP_THREAD_LIMIT:'1'}})
 const result=parseTsv(stdout,page.normalizedDimensions)
 const confidence=result.regions.reduce((n,w)=>n+w.confidence,0)/(result.regions.length||1)
 if(!result.text.trim()||result.regions.filter(w=>w.confidence>=45&&/[a-z0-9]{2}/i.test(w.text)).length<3)throw Error('Native OCR quality below minimum')
 return {...page,...result,confidence,segmentationMode:11,recognitionEngine:'Native Tesseract best eng+ind'}
 }finally{await fs.rm(directory,{recursive:true,force:true})}
}
function merge(before,page,baselinePage){
 const extra=extractTables([page],{receipt:true}).lineItems.filter(item=>item.quantity>0&&item.quantity<=99&&item.lineTotal>0&&/^[a-z0-9 ()&.'/-]{3,}$/i.test(item.description)&&/[.,]\d{2,3}/.test(item.evidence.text))
 const eligible=extra.filter(item=>{
 const b=item.evidence.bbox
 if(!b)return false
 const words=page.regions.filter(w=>w.bbox.y0>=b.y0-2&&w.bbox.y1<=b.y1+2)
 words.sort((a,b)=>a.bbox.x0-b.bbox.x0)
 if(!words.length||words.some((w,i)=>w.confidence<(i===0&&Number(w.text)===item.quantity?60:85)))return false
 return true
 })
 const overlap=(a,b)=>a&&b&&Math.min(a.y1,b.y1)-Math.max(a.y0,b.y0)>=Math.min(a.y1-a.y0,b.y1-b.y0)*.5
 const norm=s=>s.toLowerCase().replace(/\s+/g,' ').trim()
 const rawRows=extractTables([page],{receipt:true}).lineItems
 const refined=before.map(old=>{
  if(!baselinePage||old.evidence.page!==baselinePage.number||!old.evidence.bbox)return old
  const candidates=rawRows.filter(item=>item.lineTotal===old.lineTotal&&(old.quantity===null||item.quantity===null||item.quantity===old.quantity)&&overlap(old.evidence.bbox,item.evidence.bbox))
  if(candidates.length!==1)return old
  const b=old.evidence.bbox,words=baselinePage.regions.filter(w=>w.bbox.y0>=b.y0-2&&w.bbox.y1<=b.y1+2&&/^[a-z]{3,}$/i.test(w.text)&&w.confidence<45&&old.description.includes(w.text))
  let description=old.description,text=old.evidence.text;const repairs=[]
  for(const w of words){
   if(description.indexOf(w.text)!==description.lastIndexOf(w.text))continue
   const matches=page.regions.filter(n=>/^[a-z]{3,}$/i.test(n.text)&&n.confidence>=85&&norm(candidates[0].description).includes(norm(n.text))&&overlap(w.bbox,n.bbox)&&Math.min(w.bbox.x1,n.bbox.x1)-Math.max(w.bbox.x0,n.bbox.x0)>=Math.min(w.bbox.x1-w.bbox.x0,n.bbox.x1-n.bbox.x0)*.5)
   if(matches.length!==1||norm(matches[0].text)===norm(w.text))continue
   description=description.replace(w.text,matches[0].text);text=text.replace(w.text,matches[0].text)
   repairs.push({original:w.text,recognized:matches[0].text,bbox:matches[0].bbox,confidence:matches[0].confidence})
  }
  return repairs.length?{...old,description,evidence:{...old.evidence,text,priorText:old.evidence.text,priorDescription:old.description,corroborationText:candidates[0].evidence.text,repairs}}:old
 })
 const additions=eligible.filter(item=>!before.some(old=>old.evidence.page===item.evidence.page&&old.evidence.bbox&&Math.min(old.evidence.bbox.y1,item.evidence.bbox.y1)-Math.max(old.evidence.bbox.y0,item.evidence.bbox.y0)>0))
 return insertStable(refined.every((item,i)=>item===before[i])?before:refined,additions)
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
function parseTsv(tsv,size){
 const regions=[],lineIds=new Map(),lines=new Map()
 for(const line of tsv.split(/\r?\n/).slice(1)){
  const c=line.split('\t');if(c.length<12||c[0]!=='5')continue
  const text=c.slice(11).join('\t').trim(),x=Number(c[6]),y=Number(c[7]),width=Number(c[8]),height=Number(c[9]),confidence=Number(c[10])
  if(!text||![x,y,width,height,confidence].every(Number.isFinite)||x<0||y<0||width<=0||height<=0||x+width>size.width||y+height>size.height||confidence<0||confidence>100)continue
  const key=c.slice(1,5).join(':');if(!lineIds.has(key))lineIds.set(key,lineIds.size)
  const lineId=lineIds.get(key);if(!lines.has(lineId))lines.set(lineId,[]);lines.get(lineId).push(text)
  regions.push({text,confidence,lineId,bbox:{x0:x,y0:y,x1:x+width,y1:y+height}})
 }
 return {regions,text:[...lines.values()].map(x=>x.join(' ')).join('\n')}
}
module.exports={recognize,merge,insertStable,parseTsv}
