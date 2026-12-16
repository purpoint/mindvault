const fs=require('fs'),path=require('path'),crypto=require('crypto'),os=require('os'),{createWorker}=require('../../server/node_modules/tesseract.js'),{loadSnapshot}=require('../load-snapshot'),{variants}=require('../real-v8/variants'),{referenceItems,tableScore}=require('../real-v8/metrics'),{scoreOcr}=require('../real-v13/run'),{recognize,merge}=require('./candidate')
const hash=b=>crypto.createHash('sha256').update(b).digest('hex')
async function run(shard=0){
 const samples=[...require('../real-v8/development.json').samples.map(s=>({...s,cached:true})),...require('../real-v14/heldOut.json').samples,...require('../real-v15/heldOut.json').samples],worker=await createWorker('eng',1,{cachePath:os.tmpdir()}),tables=loadSnapshot(path.join(__dirname,'../real-v11/baseline/tables.service.js')),ocr=loadSnapshot(path.join(__dirname,'../real-v11/baseline/ocr.service.js')),results=[]
 try{for(const [index,sample]of samples.entries()){if(index%2!==shard)continue
 const source=fs.readFileSync(path.join(__dirname,'../.cache/receipts',sample.file));if(hash(source)!==sample.sha256)throw Error('Source changed')
 for(const variant of await variants(source)){
 const r={id:sample.id,split:sample.split,variant:variant.name,index,imageSha256:hash(variant.bytes),baselineError:null,candidateError:null,recoveryError:null};let before,vision
 if(sample.cached){
 const prior=require('../real-v8/development-baseline.json').results.find(x=>x.id===sample.id&&x.sampleSplit===sample.split&&x.variant===variant.name);if(!prior||prior.imageSha256!==r.imageSha256)throw Error('Cached input changed');r.baselineError=prior.error
 if(!prior.error){before=JSON.parse(fs.readFileSync(path.join(__dirname,'../.cache/receipts',`v8-development-${sample.split}-${sample.id}-${variant.name}-trace.json`)));if(hash(JSON.stringify(before))!==prior.ocrSha256)throw Error('Cached OCR changed')}
 r.ocrProvenance='hash-verified cached baseline; fresh native best eng+ind'
 }else{const cached=path.join(__dirname,'../.cache/receipts',`v17-development-${sample.split}-${sample.id}-${variant.name}-trace.json`);if(fs.existsSync(cached))before=JSON.parse(fs.readFileSync(cached)).baseline;
 if(before)r.ocrProvenance='reused local baseline trace generated earlier in this development run; verified source pixels; new native recognition';else{try{before=await ocr.recognize(worker,variant.bytes,Date.now()+120000)}catch(e){r.baselineError=e.message};r.ocrProvenance='fresh paired baseline and native best eng+ind on promoted development data'}}
 r.candidateError=r.baselineError
 if(before){try{vision=await recognize(variant.bytes,before)}catch(e){r.recoveryError=e.message}}
 const b=before?tables.extractTables([before],{receipt:true}).lineItems:[],a=vision?merge(b,vision):b,truth=referenceItems(sample.annotation)
 r.baseline={ocrSha256:before?hash(JSON.stringify(before)):null,ocr:scoreOcr(before,sample,variant),table:tableScore(truth,b),predicted:b}
 r.candidate={ocrSha256:vision?hash(JSON.stringify(vision)):r.baseline.ocrSha256,ocr:scoreOcr(vision||before,sample,variant),table:tableScore(truth,a),predicted:a};r.added=a.filter(i=>!b.includes(i))
 const traceFile=`v17-development-${sample.split}-${sample.id}-${variant.name}-trace.json`,trace=JSON.stringify({baseline:before||null,vision:vision||null});fs.writeFileSync(path.join(__dirname,'../.cache/receipts',traceFile),trace);r.traceFile=traceFile;r.traceSha256=hash(trace)
 results.push(r);console.log(shard,sample.id,variant.name,'rows',r.candidate.table.exactRows-r.baseline.table.exactRows,'cells',r.candidate.table.exactCells-r.baseline.table.exactCells,'added',r.added.length,r.recoveryError||'')
 }} }finally{await worker.terminate()}
 fs.writeFileSync(path.join(__dirname,`../.cache/receipts/v17-development-shard${shard}.json`),JSON.stringify(results,null,2)+'\n')
}
if(require.main===module)run(Number(process.argv[2]||0)).catch(e=>{console.error(e);process.exitCode=1})
