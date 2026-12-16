const fs=require('fs'),path=require('path'),crypto=require('crypto'),os=require('os'),{loadSnapshot}=require('../load-snapshot'),{repair}=require('./candidate'),{referenceItems,tableScore}=require('../real-v8/metrics'),{variants}=require('../real-v8/variants'),{createWorker}=require('../../server/node_modules/tesseract.js')
const hash=b=>crypto.createHash('sha256').update(b).digest('hex')
function verify(){for(const [f,h]of Object.entries(require('./freeze.json').hashes))if(hash(fs.readFileSync(path.join(__dirname,'../..',f)))!==h)throw Error('Frozen file changed '+f)}
async function run(split){verify();const baseline=loadSnapshot(path.join(__dirname,'../real-v11/baseline/tables.service.js')),results=[];let worker
const samples=split==='development'?require('../real-v8/development.json').samples:require('./heldOut.json').samples
try{if(split==='heldOut')worker=await createWorker('eng',1,{cachePath:os.tmpdir()})
for(const sample of samples)for(const variant of split==='development'?['original','noise','rotated90','skew7']:await variants(fs.readFileSync(path.join(__dirname,'../.cache/receipts',sample.file)))){
const name=typeof variant==='string'?variant:variant.name,record={id:sample.id,split:sample.split,variant:name,error:null},truth=referenceItems(sample.annotation);let page
if(split==='development'){const f=path.join(__dirname,'../.cache/receipts',`v8-development-${sample.split}-${sample.id}-${name}-trace.json`);if(fs.existsSync(f))page=JSON.parse(fs.readFileSync(f));else record.error='Prior OCR rejection'}else{try{page=await loadSnapshot(path.join(__dirname,'../real-v11/baseline/ocr.service.js')).recognize(worker,variant.bytes,Date.now()+120000);record.imageSha256=hash(variant.bytes)}catch(e){record.error=e.message}}
record.ocrSha256=page?hash(JSON.stringify(page)):null
const before=page?baseline.extractTables([page],{receipt:true}).lineItems:[],after=page?repair(before,[page]):[]
record.baseline={table:tableScore(truth,before),predicted:before};record.candidate={table:tableScore(truth,after),predicted:after};results.push(record);console.log(split,sample.id,name,record.candidate.table.exactRows-record.baseline.table.exactRows)
}}finally{if(worker)await worker.terminate()}
fs.writeFileSync(path.join(__dirname,split+'-results.json'),JSON.stringify({partition:split,results},null,2)+'\n')}
if(require.main===module)run(process.argv[2]).catch(e=>{console.error(e);process.exitCode=1});module.exports={verify}
