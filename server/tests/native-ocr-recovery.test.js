const {test}=require('node:test'),assert=require('node:assert/strict'),{recoverReceiptTables,check}=require('../services/native-ocr-recovery.service')
const old={description:'Paper',quantity:1,lineTotal:7,evidence:{page:1,text:'1 Paper 7.00',bbox:{x0:0,y0:0,x1:100,y1:20}}},extra={...old,description:'Folder',evidence:{...old.evidence,text:'1 Folder 7.00',bbox:{x0:0,y0:30,x1:100,y1:50}}},extraction={fields:{total:14},lineItems:[old],warnings:[]},pages=[{number:1,method:'ocr',text:'baseline'}],input={type:'receipt',extraction,pages,file:'unused.png',mimeType:'image/png'}
test('disabled and non-receipt paths preserve extraction without invoking native engine',async()=>{
 const engine={check:()=>{throw Error('must not call')}}
 assert.equal(await recoverReceiptTables(input,{enabled:false,engine}),extraction)
 assert.equal(await recoverReceiptTables({...input,type:'invoice'},{enabled:true,engine}),extraction)
})
test('missing assets and helper failures keep existing table, fields and OCR unchanged',async()=>{
 const snapshot=JSON.stringify(input)
 for(const engine of [{check:async()=>{throw Error('missing model')}},{recognize:async()=>{throw Error('timeout')}}]){
  const result=await recoverReceiptTables(input,{enabled:true,engine});assert.equal(result.lineItems,extraction.lineItems);assert.equal(result.fields,extraction.fields);assert(result.warnings.length);assert(['partial','unavailable'].includes(result.nativeOcr.status))
 }
 assert.equal(JSON.stringify(input),snapshot)
})
test('recovered rows carry native evidence provenance while original OCR and fields stay intact',async()=>{
 const snapshot=JSON.stringify(input),engine={recognize:async()=>({}),merge:items=>[...items,extra]},result=await recoverReceiptTables(input,{enabled:true,engine})
 assert.equal(result.lineItems[0],old);assert.match(result.lineItems[1].evidence.recognitionEngine,/Tesseract/);assert.equal(result.fields,extraction.fields);assert.equal(result.nativeOcr.rowsAdded,1);assert.equal(result.nativeOcr.rowsRefined,0);assert.equal(JSON.stringify(input),snapshot)
})
test('word refinements preserve prior source evidence and count separately from new rows',async()=>{
 const refined={...old,description:'PAPER',evidence:{...old.evidence,priorDescription:old.description}},result=await recoverReceiptTables(input,{enabled:true,engine:{recognize:async()=>({}),merge:()=>[refined]}})
 assert.equal(result.nativeOcr.rowsAdded,0);assert.equal(result.nativeOcr.rowsRefined,1);assert.equal(result.lineItems[0].evidence.priorDescription,'Paper')
})
test('document budget prevents another native helper and native text pages are skipped',async()=>{
 let time=0,calls=0;const result=await recoverReceiptTables({...input,pages:[...pages,{number:2,method:'native'},{number:3,method:'ocr'}]},{enabled:true,clock:()=>time,engine:{recognize:async()=>{calls++;time=10000;return{}},merge:items=>items}})
 assert.equal(calls,1);assert.equal(result.nativeOcr.skipped,1);assert.equal(result.nativeOcr.status,'partial');assert.equal(result.lineItems[0],old)
})
const live=process.env.RUN_NATIVE_OCR_TESTS==='1'?test:test.skip
live('production native preflight accepts the pinned full-precision assets and validated CLI',async()=>{await check()})
test('unsupported CLI fails before model loading',async()=>{
 const previous=process.env.NATIVE_TESSERACT_PATH;process.env.NATIVE_TESSERACT_PATH=process.execPath
 try{await assert.rejects(check(),/requires validated Tesseract 5\.5\.5/)}finally{if(previous===undefined)delete process.env.NATIVE_TESSERACT_PATH;else process.env.NATIVE_TESSERACT_PATH=previous}
})
live('same-size modified model fails its pinned SHA256 without running recognition',async()=>{
 const fs=require('fs/promises'),os=require('os'),path=require('path'),directory=await fs.mkdtemp(path.join(os.tmpdir(),'mindvault-invalid-model-')),previous=process.env.NATIVE_TESSDATA_DIR,source=previous||path.join(__dirname,'../ocr-models')
 try{const bytes=await fs.readFile(path.join(source,'eng.traineddata'));bytes[0]^=1;await fs.writeFile(path.join(directory,'eng.traineddata'),bytes);process.env.NATIVE_TESSDATA_DIR=directory;await assert.rejects(check(),/model mismatch/)}finally{if(previous===undefined)delete process.env.NATIVE_TESSDATA_DIR;else process.env.NATIVE_TESSDATA_DIR=previous;await fs.rm(directory,{recursive:true,force:true})}
})
test('explicit neural mode enables its native comparator before neural enrichment',async()=>{
 const a=process.env.ENABLE_NATIVE_RECEIPT_OCR,b=process.env.ENABLE_NEURAL_RECEIPT_OCR;process.env.ENABLE_NATIVE_RECEIPT_OCR='';process.env.ENABLE_NEURAL_RECEIPT_OCR='true'
 try{const result=await recoverReceiptTables(input,{engine:{recognize:async()=>({}),merge:items=>items}});assert.equal(result.nativeOcr.pagesAttempted,1)}finally{if(a===undefined)delete process.env.ENABLE_NATIVE_RECEIPT_OCR;else process.env.ENABLE_NATIVE_RECEIPT_OCR=a;if(b===undefined)delete process.env.ENABLE_NEURAL_RECEIPT_OCR;else process.env.ENABLE_NEURAL_RECEIPT_OCR=b}
})
