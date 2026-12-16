const sharp=require('../../server/node_modules/sharp'),fs=require('fs/promises'),path=require('path'),os=require('os'),{promisify}=require('util'),execFile=promisify(require('child_process').execFile)
const {parseMoney}=require('../real-v11/baseline/money.service')
const {renderPreview}=require('../../server/services/preview.service'),{parseTsv,insertStable}=require('../real-v17/candidate'),{extractTables}=require('../real-v11/baseline/tables.service'),{ocrRows}=require('../real-v11/baseline/ocr-rows.service')
const MIN_CONFIDENCE=70,STRONG_CONFIDENCE=85,WEAK_CONFIDENCE=70
const overlap=(a,b)=>a&&b&&Math.min(a.y1,b.y1)-Math.max(a.y0,b.y0)>=Math.min(a.y1-a.y0,b.y1-b.y0)*.5
const norm=s=>String(s).toLowerCase().replace(/\s+/g,' ').trim(),tokens=s=>norm(s).split(' ').map(s=>s.replace(/[^a-z0-9]/g,'')).filter(Boolean)
function bands(primary,native){
 const size=primary.normalizedDimensions,result=[]
 for(const p of [native,primary].filter(Boolean))for(const r of extractTables([p],{receipt:true}).lineItems){
  const box=r.evidence.bbox;if(!box||box.y1-box.y0<5||box.y1-box.y0>=120||r.lineTotal<=0||!/[a-z]{3}/i.test(r.description)||!/[.,]\d{2,3}/.test(r.evidence.text))continue
  const b={x0:Math.max(0,Math.floor(box.x0)-64),x1:Math.min(size.width,Math.ceil(box.x1)+16),y0:Math.max(0,Math.floor(box.y0)-3),y1:Math.min(size.height,Math.ceil(box.y1)+3)}
  if(!result.some(old=>overlap(old,b)))result.push(b)
 }
 return result.sort((a,b)=>a.y0-b.y0).slice(0,16)
}
async function recognize(input,primary,native,mimeType='image/png',deadline=Date.now()+20000){
 if(!primary)throw Error('Baseline OCR rejection preserved')
 const selected=bands(primary,native);if(!selected.length)return {reads:[],bands:[]}
 let aligned=await renderPreview(input,mimeType,primary)
 aligned=await sharp(aligned).greyscale().png().toBuffer()
 if(primary.preprocessing==='illumination'){const {data,info}=await sharp(aligned).raw().toBuffer({resolveWithObject:true}),bg=await sharp(aligned).blur(20).raw().toBuffer();for(let i=0;i<data.length;i++)data[i]=Math.min(255,Math.round(data[i]*255/Math.max(1,bg[i])));aligned=await sharp(data,{raw:info}).median(3).png().toBuffer()}else aligned=await sharp(aligned).median(3).png().toBuffer()
 const width=primary.normalizedDimensions.width,cropWidth=Math.max(...selected.map(b=>b.x1-b.x0)),scale=Math.min(2,2400/cropWidth),outWidth=Math.round(cropWidth*scale),pad=12,placements=[];let top=0
 for(const b of selected){const height=Math.round((b.y1-b.y0)*scale);placements.push({...b,top,height});top+=height+pad*2}
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'mindvault-line-ocr-')),reads=[]
 try{for(const psm of [6,11]){
  const layers=[]
  for(const b of placements){let image=sharp(aligned).extract({left:b.x0,top:b.y0,width:b.x1-b.x0,height:b.y1-b.y0}).greyscale();image=psm===6?image.median(3):image.normalize();const input=await image.resize(Math.round((b.x1-b.x0)*scale),b.height,{fit:'fill'}).png().toBuffer();layers.push({input,left:pad,top:b.top+pad})}
  const size={width:outWidth+pad*2,height:top},bytes=await sharp({create:{...size,channels:3,background:'white'}}).composite(layers).png().toBuffer(),file=path.join(directory,`strips-${psm}.png`);await fs.writeFile(file,bytes)
  if(Date.now()>=deadline)throw Error('Strip OCR budget reached')
  const {stdout}=await execFile(process.env.NATIVE_TESSERACT_PATH||'/opt/homebrew/bin/tesseract',[file,'stdout','--tessdata-dir',process.env.NATIVE_TESSDATA_DIR||path.resolve(__dirname,'../.cache/ocr-best'),'-l','eng+ind','--oem','1','--psm',String(psm),'--dpi','150','-c','tessedit_create_tsv=1','-c',`thresholding_method=${psm===6?2:0}`],{timeout:Math.max(1,Math.min(10000,deadline-Date.now())),maxBuffer:8388608,env:{...process.env,OMP_THREAD_LIMIT:'1'}})
  const result=parseTsv(stdout,size),regions=[]
  for(const w of result.regions){const cy=(w.bbox.y0+w.bbox.y1)/2,b=placements.find(b=>cy>=b.top+pad&&cy<=b.top+pad+b.height);if(!b)continue
   const x0=Math.max(b.x0,(w.bbox.x0-pad)/scale+b.x0),x1=Math.min(b.x1,(w.bbox.x1-pad)/scale+b.x0),y0=Math.max(b.y0,(w.bbox.y0-b.top-pad)/scale+b.y0),y1=Math.min(b.y1,(w.bbox.y1-b.top-pad)/scale+b.y0);if(x1>x0&&y1>y0)regions.push({...w,lineId:placements.indexOf(b),bbox:{x0,y0,x1,y1}})
  }
  reads.push({...primary,text:result.text,regions,segmentationMode:11,recognitionEngine:`Native strip consensus PSM${psm}`})
 }}finally{await fs.rm(directory,{recursive:true,force:true})}
 return {reads,bands:selected}
}
function merge(before,recognition,primary){
 if(recognition.reads.length!==2)return before
 const rows=recognition.reads.map(p=>extractTables([p],{receipt:true}).lineItems),pairs=[]
 for(const a of rows[0]){const matches=rows[1].filter(b=>norm(a.description)===norm(b.description)&&a.lineTotal===b.lineTotal&&overlap(a.evidence.bbox,b.evidence.bbox));if(matches.length!==1)continue
  const b=matches[0];if(a.lineTotal<=0||a.quantity>99||b.quantity>99||!/[a-z]{3}/i.test(a.description))continue
  const wordLists=[a,b].map((r,i)=>{
   const box=r.evidence.bbox,words=recognition.reads[i].regions.filter(w=>w.bbox.y0>=box.y0-2&&w.bbox.y1<=box.y1+2&&w.bbox.x0>=box.x0-2&&w.bbox.x1<=box.x1+2).sort((a,b)=>a.bbox.x0-b.bbox.x0),selected=[];let cursor=0
   for(const token of tokens(r.description)){const index=words.findIndex((w,index)=>index>=cursor&&tokens(w.text).join('')===token);if(index<0)return [];selected.push(words[index]);cursor=index+1}
   const prices=words.slice(cursor).filter(w=>/[.,]\d{2,3}/.test(w.text)&&parseMoney(w.text)===r.lineTotal);if(prices.length!==1)return [];return [...selected,prices[0]]
  })
  const strong=/^[a-z][a-z0-9 ()&.'/-]{2,}$/i.test(a.description)&&wordLists.every((words,i)=>words.length&&words.every(w=>{
   const matches=wordLists[1-i].filter(n=>tokens(n.text).join('')===tokens(w.text).join('')&&overlap(w.bbox,n.bbox)&&Math.min(w.bbox.x1,n.bbox.x1)-Math.max(w.bbox.x0,n.bbox.x0)>=Math.min(w.bbox.x1-w.bbox.x0,n.bbox.x1-n.bbox.x0)*.5)
   if(matches.length!==1)return false
   const n=matches[0];return Math.min(w.confidence,n.confidence)>=MIN_CONFIDENCE&&Math.max(w.confidence,n.confidence)>=STRONG_CONFIDENCE
  }))
  if(strong)pairs.push({...a,quantity:a.quantity===b.quantity?a.quantity:null})
 }
 const after=before.map(old=>{
  if(old.evidence.page!==primary.number||!old.evidence.bbox)return old
  const matches=pairs.filter(r=>r.lineTotal===old.lineTotal&&overlap(r.evidence.bbox,old.evidence.bbox)&&(r.quantity==null||old.quantity==null||r.quantity===old.quantity));if(matches.length!==1||norm(matches[0].description)===norm(old.description))return old
  const r=matches[0],target=tokens(r.description),source=tokens(old.description),weak=primary.regions.filter(w=>overlap(w.bbox,old.evidence.bbox)&&w.confidence<WEAK_CONFIDENCE).flatMap(w=>tokens(w.text)),removed=source.filter(t=>!target.includes(t))
  if(!removed.length||removed.some(t=>!weak.includes(t))||target.length>source.length*2||target.length<source.length/2)return old
  return {...old,description:r.description,evidence:{...old.evidence,text:r.evidence.text,priorDescription:old.description,priorText:old.evidence.text,recognitionEngine:'Native strip consensus',corroborationText:r.evidence.text}}
 })
 const extra=pairs.filter(r=>r.quantity>0&&r.quantity<=99&&!before.some(old=>old.evidence.page===r.evidence.page&&old.evidence.bbox&&Math.min(old.evidence.bbox.y1,r.evidence.bbox.y1)>Math.max(old.evidence.bbox.y0,r.evidence.bbox.y0)))
 return insertStable(after.every((r,i)=>r===before[i])?before:after,extra)
}
module.exports={recognize,merge,bands,overlap}
