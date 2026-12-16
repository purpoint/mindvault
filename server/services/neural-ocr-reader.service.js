const {spawn}=require('child_process'),readline=require('readline'),fs=require('fs/promises'),path=require('path'),os=require('os'),{renderPreview}=require('./preview.service')
function createReader(){
 const child=spawn(process.env.NEURAL_OCR_PYTHON||'python3',[path.join(__dirname,'../native/neural-ocr.py')],{stdio:['pipe','pipe','pipe'],env:{...Object.fromEntries(['PATH','HOME','TMPDIR','LANG','LC_ALL','SYSTEMROOT','NEURAL_OCR_MODEL_DIR'].filter(k=>process.env[k]!==undefined).map(k=>[k,process.env[k]])),OMP_NUM_THREADS:'1',OPENBLAS_NUM_THREADS:'1',PYTHONNOUSERSITE:'1',PYTHONDONTWRITEBYTECODE:'1',PYTHONUTF8:'1'}}),pending=new Map();let serial=0,dead=false
 child.stderr.on('data',()=>{})
 const fail=error=>{dead=true;for(const p of pending.values())p.reject(error);pending.clear()};child.on('error',fail);child.stdin.on('error',fail);child.on('exit',()=>fail(Error('Neural OCR helper exited')))
 readline.createInterface({input:child.stdout}).on('line',line=>{let data;try{data=JSON.parse(line)}catch{return}const p=pending.get(data.id);if(!p)return;pending.delete(data.id);data.error?p.reject(Error(data.error)):p.resolve(data)})
 async function recognize(input,primary,mimeType='image/png',deadline=Date.now()+20000){
  if(!primary)throw Error('Baseline OCR rejection preserved');if(dead)throw Error('Neural OCR helper unavailable')
  const image=await renderPreview(input,mimeType,primary),directory=await fs.mkdtemp(path.join(os.tmpdir(),'mindvault-neural-'))
  try{const file=path.join(directory,'page.png');await fs.writeFile(file,image);if(dead)throw Error('Neural OCR helper unavailable');const id=++serial;let timer
   const data=await new Promise((resolve,reject)=>{pending.set(id,{resolve:v=>{clearTimeout(timer);resolve(v)},reject:e=>{clearTimeout(timer);reject(e)}});timer=setTimeout(()=>{pending.delete(id);dead=true;child.kill();reject(Error('Neural OCR helper time limit exceeded'))},Math.max(1,deadline-Date.now()));child.stdin.write(JSON.stringify({id,file})+'\n')})
   if(!Array.isArray(data.reads)||data.reads.length!==2)throw Error('Invalid neural OCR response')
   const {width,height}=primary.normalizedDimensions
   const reads=data.reads.map((data,index)=>{
    if(typeof data.text!=='string'||data.text.length>60000||!Array.isArray(data.regions)||data.regions.length>5000)throw Error('Invalid neural OCR page')
    const regions=data.regions.filter(w=>typeof w.text==='string'&&w.text&&Number.isInteger(w.lineId)&&w.lineId>=0&&Number.isFinite(w.confidence)&&w.confidence>=0&&w.confidence<=100&&w.bbox&&Object.values(w.bbox).every(Number.isFinite)&&w.bbox.x0>=0&&w.bbox.y0>=0&&w.bbox.x1>w.bbox.x0&&w.bbox.y1>w.bbox.y0&&w.bbox.x1<=width&&w.bbox.y1<=height)
    return {...primary,text:data.text,regions,segmentationMode:11,recognitionEngine:index===0?'RapidOCR PP-OCRv6 small':'RapidOCR PP-OCRv5 Latin mobile',elapsed:data.elapsed}
   })
   return {reads}

  }finally{await fs.rm(directory,{recursive:true,force:true})}
 }
 return {recognize,close:()=>{child.kill();fail(Error('Neural OCR helper closed'))}}
}
module.exports={createReader}
