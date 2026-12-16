const {test}=require('node:test'),assert=require('node:assert/strict'),{recoverNeuralReceiptTables,remainingBudget}=require('../services/neural-ocr-recovery.service')
const old={description:'Paper',quantity:1,lineTotal:7,evidence:{page:1,text:'1 Paper 7.00',bbox:{x0:0,y0:0,x1:100,y1:20}}},extra={...old,description:'Folder',evidence:{...old.evidence,text:'1 Folder 7.00',bbox:{x0:0,y0:30,x1:100,y1:50}}},extraction={fields:{total:14},lineItems:[old],warnings:[],nativeOcr:{status:'completed',rowsAdded:1}},pages=[{number:1,method:'ocr',text:'unchanged primary'}],input={type:'receipt',extraction,pages,file:'unused.png',mimeType:'image/png'}
test('disabled, non-receipt and unavailable native paths never start a neural helper',async()=>{
 const readerFactory=()=>{throw Error('must not start')}
 assert.equal(await recoverNeuralReceiptTables(input,{enabled:false,readerFactory}),extraction)
 assert.equal(await recoverNeuralReceiptTables({...input,type:'invoice'},{enabled:true,readerFactory}),extraction)
 const result=await recoverNeuralReceiptTables({...input,extraction:{...extraction,nativeOcr:{status:'unavailable'}}},{enabled:true,readerFactory});assert.equal(result.neuralOcr.status,'unavailable');assert.equal(result.lineItems,extraction.lineItems)
})
test('model/runtime failures preserve native table gains, fields, pages and close the helper',async()=>{
 let closed=false;const snapshot=JSON.stringify(input),readerFactory=()=>({recognize:async()=>{throw Error('missing or invalid model')},close(){closed=true}}),result=await recoverNeuralReceiptTables(input,{enabled:true,readerFactory})
 assert(closed);assert.equal(result.lineItems,extraction.lineItems);assert.equal(result.fields,extraction.fields);assert.equal(result.nativeOcr,extraction.nativeOcr);assert.equal(result.neuralOcr.failures,1);assert.equal(result.neuralOcr.status,'unavailable');assert.equal(JSON.stringify(input),snapshot)
})
test('incremental recovery retains source evidence, counts additions and closes the helper',async()=>{
 let closed=false;const result=await recoverNeuralReceiptTables(input,{enabled:true,readerFactory:()=>({recognize:async()=>({}),close(){closed=true}}),select:items=>[...items,extra]})
 assert(closed);assert.equal(result.lineItems[0],old);assert.equal(result.neuralOcr.rowsAdded,1);assert.equal(result.neuralOcr.rowsRefined,0);assert.equal(result.nativeOcr.rowsAdded,1);assert.equal(result.fields,extraction.fields)
})
test('shared document budget stops additional inference and preserves every remaining native row',async()=>{
 let now=0,calls=0,closed=false;const result=await recoverNeuralReceiptTables({...input,pages:[...pages,{number:2,method:'native'},{number:3,method:'ocr'}]},{enabled:true,clock:()=>now,budgetMs:20000,readerFactory:()=>({recognize:async()=>{calls++;now=19000;return{}},close(){closed=true}}),select:items=>items})
 assert.equal(calls,1);assert(closed);assert.equal(result.neuralOcr.skipped,1);assert.equal(result.lineItems,extraction.lineItems)
})
test('remaining budget reserves time for job completion and never exceeds20 seconds',()=>{
 assert.equal(remainingBudget(0,{clock:()=>1000,jobTimeoutMs:300000}),20000)
 assert.equal(remainingBudget(0,{clock:()=>275000,jobTimeoutMs:300000}),0)
 assert.equal(remainingBudget(0,{clock:()=>260000,jobTimeoutMs:300000}),10000)
 assert.equal(remainingBudget(0,{clock:()=>0,jobTimeoutMs:NaN}),0)
})
