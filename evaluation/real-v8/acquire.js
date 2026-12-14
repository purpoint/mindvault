const fs=require('fs/promises'),path=require('path'),crypto=require('crypto'),{execFileSync}=require('child_process')
const dir=path.join(__dirname,'../.cache/receipts')
async function acquire(partition='development'){
 await fs.mkdir(dir,{recursive:true})
 if(partition==='heldOut'){
  const spec=require('./parquet-source.json'),target=path.join(dir,'cord-train-1.parquet')
  try{await fs.access(target)}catch{execFileSync('curl',['--location','--fail','--retry','2','--output',target,spec.url],{stdio:'inherit'})}
  execFileSync(process.env.MINDVAULT_EVAL_PYTHON||'python3',[path.join(__dirname,'acquire-parquet.py')],{stdio:'inherit'});return
 }
 if(partition!=='development')throw Error('Unknown partition')
 const samples=[]
 for(const spec of [{split:'validation',offset:50,length:16},{split:'test',offset:76,length:24},{split:'validation',offset:82,length:18}]){
  const response=await fetch(`https://datasets-server.huggingface.co/rows?dataset=naver-clova-ix%2Fcord-v2&config=default&split=${spec.split}&offset=${spec.offset}&length=${spec.length}`,{signal:AbortSignal.timeout(30000)})
  if(!response.ok)throw Error('Metadata HTTP '+response.status)
  const data=await response.json();if(data.rows.length!==spec.length)throw Error('Incomplete metadata')
  for(const row of data.rows){const file=`${spec.split}-${row.row_idx}.jpg`,target=path.join(dir,file);let bytes
   try{bytes=await fs.readFile(target)}catch{const r=await fetch(row.row.image.src,{signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error('Image HTTP '+r.status);bytes=Buffer.from(await r.arrayBuffer());await fs.writeFile(target,bytes)}
   samples.push({id:row.row_idx,split:spec.split,file,sha256:crypto.createHash('sha256').update(bytes).digest('hex'),annotation:JSON.parse(row.row.ground_truth)})
  }
 }
 await require('../real-v7/acquire').acquire('heldOut')
 samples.push(...require('../real-v7/heldOut.json').samples)
 const target=path.join(__dirname,'development.json'),prior=JSON.parse(await fs.readFile(target))
 if(JSON.stringify(prior.samples)!==JSON.stringify(samples))throw Error('Development snapshot changed')
 console.log('Acquired development: 74 images')
}
if(require.main===module)acquire(process.argv[2]).catch(e=>{console.error(e);process.exitCode=1})
module.exports={acquire,dir}
