const {test}=require('node:test'),assert=require('node:assert/strict')
for(const persistenceFails of [false,true])test(`optional neural enrichment follows baseline persistence and RAG; persistence failure=${persistenceFails}`,async t=>{
 const Document=require('../models/Document.model'),intelligence=require('../services/intelligence.service'),native=require('../services/native-ocr-recovery.service'),neural=require('../services/neural-ocr-recovery.service'),events=[],writes=[],pages=[{number:1,method:'ocr',text:'Receipt\nTotal 7.00',regions:[]}]
 t.mock.method(Document,'findById',async()=>({filename:'test.png',extractionMode:'offline',status:'uploaded'}))
 t.mock.method(Document,'findByIdAndUpdate',async(id,update)=>{events.push(update.ragStatus?'rag':update.extraction?.neuralOcr?'neural-save':update.extraction?'baseline-save':'status');if(update.extraction?.neuralOcr&&persistenceFails)throw Error('database unavailable');writes.push(update)})
 t.mock.method(intelligence,'extractDocument',async()=>({pages,mimeType:'image/png',pageCount:1,metadata:{}}))
 let baseline
 t.mock.method(native,'recoverReceiptTables',async input=>{baseline={...input.extraction,nativeOcr:{status:'completed'},lineItems:[{description:'Paper',lineTotal:7,evidence:{page:1}}]};return baseline})
 t.mock.method(neural,'recoverNeuralReceiptTables',async input=>{events.push('neural');assert(events.includes('rag'));assert.equal(input.extraction,baseline);assert.equal(input.pages,pages);return {...input.extraction,neuralOcr:{status:'completed'},lineItems:[...input.extraction.lineItems,{description:'Folder',lineTotal:8,evidence:{page:1}}]}})
 t.mock.method(console,'error',()=>{})
 const key=process.env.PINECONE_API_KEY;process.env.PINECONE_API_KEY='';const filename=require.resolve('../services/processor.service');delete require.cache[filename]
 try{const result=await require(filename).processDocument('test-document');assert.equal(result.pages,1)}finally{delete require.cache[filename];if(key===undefined)delete process.env.PINECONE_API_KEY;else process.env.PINECONE_API_KEY=key}
 assert(events.indexOf('baseline-save')<events.indexOf('rag'));assert(events.indexOf('rag')<events.indexOf('neural'));assert.equal(writes.filter(w=>w.extraction?.neuralOcr).length,persistenceFails?0:1);assert.equal(writes.find(w=>w.pages).pages[0].text,'Receipt\nTotal 7.00')
})
