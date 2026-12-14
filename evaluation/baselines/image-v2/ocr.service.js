const sharp=require('sharp'),{groupWords}=require('./layout.service')
async function bounded(promise,deadline){let timer;try{return await Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('OCR processing time limit exceeded')),Math.max(1,deadline-Date.now()))})])}finally{clearTimeout(timer)}}
function longest(values){let best=[0,0],start=0;for(let i=0;i<=values.length;i++){if(i<values.length&&values[i]){if(i-start+1>best[1]-best[0])best=[start,i+1]}else start=i+1}return best}
async function prepare(input){
 const original=await sharp(input).metadata();if(!original.width||!original.height||original.width*original.height>12000000)throw new Error('Image resolution exceeds limit')
 const {data,info}=await sharp(input).resize({width:256,height:256,fit:'inside',withoutEnlargement:true}).greyscale().raw().toBuffer({resolveWithObject:true})
 const columns=Array(info.width).fill(0),rows=Array(info.height).fill(0)
 for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++)if(data[y*info.width+x]>185){columns[x]++;rows[y]++}
 const [x0,x1]=longest(columns.map(n=>n/info.height>.55)),[y0,y1]=longest(rows.map(n=>n/info.width>.55))
 let left=0,top=0,width=original.width,height=original.height
 if((x1-x0)/info.width>.35){left=Math.max(0,Math.floor(x0*original.width/info.width)-6);width=Math.min(original.width-left,Math.ceil((x1-x0)*original.width/info.width)+12)}
 if((y1-y0)/info.height>.35){top=Math.max(0,Math.floor(y0*original.height/info.height)-6);height=Math.min(original.height-top,Math.ceil((y1-y0)*original.height/info.height)+12)}
 const base=await sharp(input).extract({left,top,width,height}).greyscale().resize({width:1600,height:2000,fit:'inside',withoutEnlargement:false}).png().toBuffer()
 const [{data:pixels,info:rawInfo},background]=await Promise.all([sharp(base).raw().toBuffer({resolveWithObject:true}),sharp(base).blur(20).raw().toBuffer()])
 for(let i=0;i<pixels.length;i++)pixels[i]=Math.min(255,Math.round(pixels[i]*255/Math.max(1,background[i])))
 const bytes=await sharp(pixels,{raw:rawInfo}).median(3).png().toBuffer()
 const meta=await sharp(bytes).metadata()
 return {bytes,rawBytes:base,crop:{left,top,width,height},preparedDimensions:{width:meta.width,height:meta.height},originalDimensions:{width:original.width,height:original.height}}
}
function quality(regions){
 const labels=regions.filter(w=>/^(?:total|subtotal|cash|change|tax|invoice|receipt|amount|paid|date|qty|quantity|price|payment|tunai|kembali|pajak|item|description)$/i.test(w.text.replace(/[:.,]/g,''))).length
 const useful=regions.filter(w=>(w.confidence||0)>=55&&/^[a-z0-9.,()-]{3,}$/i.test(w.text))
 const itemRows=require('./ocr-rows.service').ocrRows({regions}).filter(r=>/^\W*\d+\s+[a-z].*\d[\d,.]*$/i.test(r.text)&&!/[=:]/.test(r.text)).length
 return labels*1000+itemRows*500+useful.reduce((n,w)=>n+w.confidence*w.text.length,0)/Math.max(1,regions.length)
}
async function read(worker,bytes,deadline){
 const {data}=await bounded(worker.recognize(bytes,{}, {blocks:true}),deadline);let lineId=0
 const words=(data.blocks||[]).flatMap(b=>(b.paragraphs||[]).flatMap(p=>(p.lines||[]).flatMap(l=>{const id=lineId++;return (l.words||[]).map(w=>({...w,lineId:id}))})))
 const regions=words.filter(w=>w.text?.trim()).map(w=>({text:w.text,bbox:w.bbox,confidence:w.confidence,lineId:w.lineId}))
 return {text:data.text.trim(),regions,confidence:data.confidence}
}
async function recognize(worker,input,deadline=Date.now()+120000){
 const prepared=await prepare(input),coarse=await sharp(prepared.bytes).resize({width:800,height:800,fit:'inside',withoutEnlargement:true}).png().toBuffer()
 await worker.setParameters({tessedit_pageseg_mode:'6',user_defined_dpi:'150'})
 let best=null
 for(const angle of [0,90,180,270,-7,7]){
  if(Date.now()>=deadline)throw new Error('OCR processing time limit exceeded')
  const bytes=angle?await sharp(coarse).rotate(angle,{background:'white'}).png().toBuffer():coarse
  const result=await read(worker,bytes,deadline),score=quality(result.regions)
  if(!best||score>best.score)best={score,angle}
 }
 let result=null,meta=null,selectedAngle=best.angle,selectedScore=-1,preprocessing='illumination'
 for(const angle of [...new Set([best.angle,...(Math.abs(best.angle)===7?[0]:[])])])for(const [method,inputBytes] of [['illumination',prepared.bytes],['grayscale',prepared.rawBytes]]){
  const bytes=angle?await sharp(inputBytes).rotate(angle,{background:'white'}).png().toBuffer():inputBytes
  const candidate=await read(worker,bytes,deadline),score=quality(candidate.regions)
  if(score>selectedScore){selectedScore=score;result=candidate;meta=await sharp(bytes).metadata();selectedAngle=angle;preprocessing=method}
 }
 if(!result.text)throw new Error('OCR found no readable text')
 if(result.confidence<30 || result.regions.filter(w=>(w.confidence||0)>=45&&/[a-z0-9]{2}/i.test(w.text)).length<3)throw new Error('OCR quality below minimum; upload a clearer or better aligned scan')
 return {...result,number:1,method:'ocr',rotationDegrees:selectedAngle,preprocessing,normalizedDimensions:{width:meta.width,height:meta.height},originalDimensions:prepared.originalDimensions,preparedDimensions:prepared.preparedDimensions,crop:prepared.crop,coordinateSpace:'normalized-image',warnings:['OCR uses automatic crop/orientation; verify the original image and normalized-coordinate evidence']}
}
module.exports={recognize,prepare,quality}
