const fs=require('fs'),path=require('path'),crypto=require('crypto'),os=require('os'),{createWorker}=require('../../server/node_modules/tesseract.js'),{loadSnapshot}=require('../load-snapshot'),{variants}=require('../real-v8/variants'),{referenceItems,tableScore}=require('../real-v8/metrics'),{scoreOcr}=require('../real-v13/run'),{recognize,merge}=require('./candidate')
const hash=b=>crypto.createHash('sha256').update(b).digest('hex')
const {verify,verifyModels}=require('./verify')
async function run(split){if(split!=='heldOut')throw Error('Use development.js for replayed development');verifyModels();
const tables=loadSnapshot(path.join(__dirname,'../real-v11/baseline/tables.service.js')),ocr=loadSnapshot(path.join(__dirname,'../real-v11/baseline/ocr.service.js')),results=[],samples=split==='development'?require('../real-v8/development.json').samples:require('./heldOut.json').samples;let worker
try{if(split==='heldOut')worker=await createWorker('eng',1,{cachePath:os.tmpdir()})
for(const [index,sample] of samples.entries()){if(index%2!==Number(process.env.EVALUATION_SHARD||0))continue;const source=fs.readFileSync(path.join(__dirname,'../.cache/receipts',sample.file));if(hash(source)!==sample.sha256)throw Error('Source hash changed')
for(const variant of await variants(source)){
const r={id:sample.id,split:sample.split,variant:variant.name,imageSha256:hash(variant.bytes),baselineError:null,candidateError:null,recoveryError:null};let before,vision
if(split==='development'){
const prior=require('../real-v8/development-baseline.json').results.find(x=>x.id===sample.id&&x.sampleSplit===sample.split&&x.variant===variant.name);if(!prior||prior.imageSha256!==r.imageSha256)throw Error('Development image changed');r.baselineError=prior.error
if(!prior.error){before=JSON.parse(fs.readFileSync(path.join(__dirname,'../.cache/receipts',`v8-development-${sample.split}-${sample.id}-${variant.name}-trace.json`)));if(hash(JSON.stringify(before))!==prior.ocrSha256)throw Error('Development OCR changed')}
}else{try{before=await ocr.recognize(worker,variant.bytes,Date.now()+120000)}catch(e){r.baselineError=e.message}}
r.candidateError=r.baselineError
if(before){try{vision=await recognize(variant.bytes,before)}catch(e){r.recoveryError=e.message}}
const baseline=before?tables.extractTables([before],{receipt:true}).lineItems:[],candidate=vision?merge(baseline,vision,before):baseline,truth=referenceItems(sample.annotation)
r.baseline={ocrSha256:before?hash(JSON.stringify(before)):null,ocr:scoreOcr(before,sample,variant),table:tableScore(truth,baseline),predicted:baseline}
r.candidate={ocrSha256:vision?hash(JSON.stringify(vision)):r.baseline.ocrSha256,ocr:scoreOcr(vision||before,sample,variant),table:tableScore(truth,candidate),predicted:candidate}
r.added=candidate.filter(x=>!x.evidence.priorDescription&&!baseline.includes(x));r.refined=candidate.filter(x=>x.evidence.priorDescription);const trace=JSON.stringify({baseline:before||null,native:vision||null}),traceFile=`v17-heldOut-${sample.id}-${variant.name}-trace.json`;fs.writeFileSync(path.join(__dirname,'../.cache/receipts',traceFile),trace);r.traceFile=traceFile;r.traceSha256=hash(trace);results.push(r)
console.log(split,sample.id,variant.name,'rows',r.candidate.table.exactRows-r.baseline.table.exactRows,'cells',r.candidate.table.exactCells-r.baseline.table.exactCells,'added',r.added.length,r.recoveryError||'')
}}}finally{if(worker)await worker.terminate()}
fs.writeFileSync(path.join(__dirname,split+'-shard'+(process.env.EVALUATION_SHARD||0)+'.json'),JSON.stringify({partition:split,results},null,2)+'\n')}
if(require.main===module)run(process.argv[2]).catch(e=>{console.error(e);process.exitCode=1});module.exports={verify}
