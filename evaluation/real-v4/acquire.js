const fs=require('fs/promises'),path=require('path'),crypto=require('crypto')
const dir=path.join(__dirname,'../.cache/receipts')
async function acquire(split){
 const spec=split==='development'?{split:'validation',offset:50}:{split:'test',offset:84}
 const url=`https://datasets-server.huggingface.co/rows?dataset=naver-clova-ix%2Fcord-v2&config=default&split=${spec.split}&offset=${spec.offset}&length=16`
 const response=await fetch(url,{signal:AbortSignal.timeout(30000)});if(!response.ok)throw new Error('Dataset metadata HTTP '+response.status)
 const data=await response.json();if(data.rows.length!==16)throw new Error('Incomplete dataset response')
 await fs.mkdir(dir,{recursive:true});const samples=[]
 for(const row of data.rows){
  const id=row.row_idx,file=`${spec.split}-${id}.jpg`,target=path.join(dir,file)
  let bytes;try{bytes=await fs.readFile(target)}catch{const r=await fetch(row.row.image.src,{signal:AbortSignal.timeout(30000)});if(!r.ok)throw new Error('Image HTTP '+r.status);bytes=Buffer.from(await r.arrayBuffer());await fs.writeFile(target,bytes)}
  samples.push({id,split:spec.split,file,sha256:crypto.createHash('sha256').update(bytes).digest('hex'),annotation:JSON.parse(row.row.ground_truth)})
 }
 if(split==='development')samples.push(...require('../real-v3/heldOut.json').samples)
 const target=path.join(__dirname,split+'.json');try{const prior=JSON.parse(await fs.readFile(target));if(prior.samples.some((s,i)=>s.sha256!==samples[i].sha256||JSON.stringify(s.annotation)!==JSON.stringify(samples[i].annotation)))throw new Error('Public image or annotation snapshot changed')}catch(e){if(e.code!=='ENOENT')throw e}
 const manifest={dataset:'CORD v2',source:'https://huggingface.co/datasets/naver-clova-ix/cord-v2',license:'CC BY 4.0',partition:split,range:split==='development'?'validation 50–65 plus promoted test 76–83':spec.offset+'–'+(spec.offset+15),samples}
 await fs.writeFile(target,JSON.stringify(manifest,null,2)+'\n');console.log('Acquired '+split+': '+samples.length+' images')
}
if(require.main===module)acquire(process.argv[2]||'development').catch(e=>{console.error(e);process.exitCode=1})
module.exports={acquire,dir}
