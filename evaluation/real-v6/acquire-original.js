const fs=require('fs/promises'),path=require('path'),crypto=require('crypto')
const dir=path.join(__dirname,'../.cache/receipts')
async function acquire(partition='development'){
 if(!['development','heldOut'].includes(partition))throw Error('Unknown partition')
 const specs=partition==='development'?[{split:'validation',offset:50,length:16},{split:'test',offset:76,length:24}]:[{split:'validation',offset:82,length:18},{split:'train',offset:0,length:6}]
 const samples=[];await fs.mkdir(dir,{recursive:true})
 for(const spec of specs){
  const response=await fetch(`https://datasets-server.huggingface.co/rows?dataset=naver-clova-ix%2Fcord-v2&config=default&split=${spec.split}&offset=${spec.offset}&length=${spec.length}`,{signal:AbortSignal.timeout(30000)})
  if(!response.ok)throw Error('Dataset metadata HTTP '+response.status)
  const data=await response.json();if(data.rows.length!==spec.length)throw Error('Incomplete response')
  for(const row of data.rows){
   const file=`${spec.split}-${row.row_idx}.jpg`,target=path.join(dir,file);let bytes
   try{bytes=await fs.readFile(target)}catch{const r=await fetch(row.row.image.src,{signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error('Image HTTP '+r.status);bytes=Buffer.from(await r.arrayBuffer());await fs.writeFile(target,bytes)}
   samples.push({id:row.row_idx,split:spec.split,file,sha256:crypto.createHash('sha256').update(bytes).digest('hex'),annotation:JSON.parse(row.row.ground_truth)})
  }
 }
 const target=path.join(__dirname,partition+'.json')
 try{const prior=JSON.parse(await fs.readFile(target));if(prior.samples.length!==samples.length||prior.samples.some((s,i)=>JSON.stringify(s)!==JSON.stringify(samples[i])))throw Error('Image or annotation snapshot changed')}catch(e){if(e.code!=='ENOENT')throw e}
 await fs.writeFile(target,JSON.stringify({dataset:'CORD v2',source:'https://huggingface.co/datasets/naver-clova-ix/cord-v2',license:'CC BY 4.0',partition,range:partition==='development'?'validation 50–65 plus promoted test 76–99':'fresh validation 82–99 plus train 0–5',samples},null,2)+'\n')
 console.log('Acquired '+partition+': '+samples.length+' images')
}
if(require.main===module)acquire(process.argv[2]).catch(e=>{console.error(e);process.exitCode=1})
module.exports={acquire,dir}
