const fs=require('fs'),path=require('path'),os=require('os'),{createWorker}=require('../../server/node_modules/tesseract.js'),{loadSnapshot}=require('../load-snapshot'),{variants}=require('../real-v8/variants'),{referenceItems,tableScore}=require('../real-v8/metrics'),{scoreOcr}=require('../real-v13/run'),native17=require('../real-v17/candidate'),{createReader,merge}=require('./candidate'),{verify,hash}=require('./verify')
async function run(shard=0){verify();require('../real-v17/verify').verifyModels();if(hash(fs.readFileSync(process.env.NATIVE_TESSERACT_PATH||'/opt/homebrew/bin/tesseract'))!==require('./freeze.json').nativeBinarySha256)throw Error('Wrong native CLI')
 const samples=require('./heldOut.json').samples,worker=await createWorker('eng',1,{cachePath:os.tmpdir()}),ocr=loadSnapshot(path.join(__dirname,'../real-v11/baseline/ocr.service.js')),tables=loadSnapshot(path.join(__dirname,'../real-v11/baseline/tables.service.js')),results=[]
 try{for(const [index,s]of samples.entries()){if(index%3!==shard)continue;const bytes=fs.readFileSync(path.join(__dirname,'../.cache/receipts',s.file));if(hash(bytes)!==s.sha256)throw Error('Source changed')
 for(const variant of await variants(bytes)){
 const r={id:s.id,split:s.split,variant:variant.name,index,imageSha256:hash(variant.bytes),baselineError:null,candidateError:null,native17Error:null,recoveryError:null};let primary,native,recognition,deadline
 try{primary=await ocr.recognize(worker,variant.bytes,Date.now()+120000)}catch(e){r.baselineError=e.message}
 r.candidateError=r.baselineError
 if(primary){deadline=Date.now()+20000;try{native=await native17.recognize(variant.bytes,primary)}catch(e){r.native17Error=e.message}}
 const base=primary?tables.extractTables([primary],{receipt:true}).lineItems:[],before=native?native17.merge(base,native,primary):base
 if(primary){const neuralDeadline=Date.now()+20000;const reader=createReader();try{recognition=await reader.recognize(variant.bytes,primary,'image/png',neuralDeadline)}catch(e){r.recoveryError=e.message}finally{reader.close()}}
 const after=recognition?merge(before,recognition,primary):before,truth=referenceItems(s.annotation),ocrScore=scoreOcr(primary,s,variant)
 r.primaryOcrSha256=primary?hash(JSON.stringify(primary)):null;r.baseline={ocr:ocrScore,table:tableScore(truth,before),predicted:before};r.candidate={ocr:ocrScore,table:tableScore(truth,after),predicted:after}
 const trace=JSON.stringify({primary:primary||null,native:native||null,neural:recognition||null}),file=`v19-heldOut-${s.id}-${variant.name}-trace.json`;fs.writeFileSync(path.join(__dirname,'../.cache/receipts',file),trace);r.traceFile=file;r.traceSha256=hash(trace);results.push(r)
 console.log(shard,s.id,variant.name,'rows',r.candidate.table.exactRows-r.baseline.table.exactRows,'cells',r.candidate.table.exactCells-r.baseline.table.exactCells,r.recoveryError||'')
 }}}finally{await worker.terminate()}
 fs.writeFileSync(path.join(__dirname,`../.cache/receipts/v19-heldOut-shard${shard}.json`),JSON.stringify(results,null,2)+'\n')
}
if(require.main===module)run(Number(process.argv[2]||0)).catch(e=>{console.error(e);process.exitCode=1});module.exports={run}
