const fs=require('fs/promises'),path=require('path'),crypto=require('crypto'),os=require('os')
const {createWorker}=require('../../server/node_modules/tesseract.js')
const {variants}=require('../real-v8/variants'),{referenceItems,tableScore}=require('../real-v8/metrics'),{checkFreeze}=require('./development'),{joinSplitWords}=require('../real-v9/wordjoin'),{loadSnapshot}=require('../load-snapshot')
const {filterFinancial}=require('./financial')
const hash=b=>crypto.createHash('sha256').update(b).digest('hex')
async function run(){checkFreeze()
 const samples=require('./heldOut.json').samples,worker=await createWorker('eng',1,{cachePath:os.tmpdir()})
 const ocr=loadSnapshot(path.join(__dirname,'../real-v8/frozen-code/server/services/ocr.service.js'))
 const baseline=loadSnapshot(path.join(__dirname,'../baselines/image-v8/tables.service.js'))
 const improved=loadSnapshot(path.join(__dirname,'../real-v8/frozen-code/server/services/tables.service.js'))
 const results=[]
 try{for(const sample of samples){const source=await fs.readFile(path.join(__dirname,'../.cache/receipts',sample.file));if(hash(source)!==sample.sha256)throw Error('Source image changed')
  for(const variant of await variants(source)){
   const record={id:sample.id,split:sample.split,variant:variant.name,imageSha256:hash(variant.bytes),error:null}
   try{
    const page=await ocr.recognize(worker,variant.bytes,Date.now()+120000)
    record.ocrSha256=hash(JSON.stringify(page))
    const before=baseline.extractTables([page],{receipt:true}),after=improved.extractTables([page],{receipt:true})
    const joined=joinSplitWords(after.lineItems,page),filtered=filterFinancial(joined.lineItems),truth=referenceItems(sample.annotation)
    record.baseline={table:tableScore(truth,before.lineItems),predicted:before.lineItems}
    record.candidate={table:tableScore(truth,filtered.lineItems),predicted:filtered.lineItems,excludedRows:filtered.excludedRows,warnings:joined.warnings}
   }catch(error){record.error=error.message;const truth=referenceItems(sample.annotation);for(const method of ['baseline','candidate'])record[method]={table:tableScore(truth,[]),predicted:[]}}
   results.push(record);console.log(sample.id,variant.name,record.error||`${record.baseline.table.exactRows} → ${record.candidate.table.exactRows} exact`)
  }
 }}finally{await worker.terminate()}
 await fs.writeFile(path.join(__dirname,'heldOut-results.json'),JSON.stringify({partition:'heldOut',independentReceipts:samples.length,results},null,2)+'\n')
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1})
module.exports={run}
