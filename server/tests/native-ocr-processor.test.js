const {test}=require('node:test'),assert=require('node:assert/strict')
test('processor persists native table recovery and retains original OCR text and field evidence',async t=>{
 const Document=require('../models/Document.model'),intelligence=require('../services/intelligence.service'),recovery=require('../services/native-ocr-recovery.service'),writes=[]
 const pages=[{number:1,method:'ocr',text:'Receipt\nTotal 7.00',regions:[]}],lineItem={description:'Paper',quantity:1,lineTotal:7,evidence:{page:1,text:'1 Paper 7.00',recognitionEngine:'Native Tesseract best eng+ind',bbox:{x0:0,y0:20,x1:100,y1:40}}}
 t.mock.method(Document,'findById',async()=>({filename:'test.png',extractionMode:'offline',status:'uploaded'}))
 t.mock.method(Document,'findByIdAndUpdate',async(id,update)=>writes.push(update))
 t.mock.method(intelligence,'extractDocument',async()=>({pages,mimeType:'image/png',pageCount:1,metadata:{}}))
 let originalFields
 t.mock.method(recovery,'recoverReceiptTables',async input=>{assert.equal(input.type,'receipt');assert.equal(input.pages,pages);assert.equal(input.mimeType,'image/png');originalFields=input.extraction.fields;return {...input.extraction,lineItems:[lineItem],nativeOcr:{rowsAdded:1,rowsRefined:0}}})
 const key=process.env.PINECONE_API_KEY;process.env.PINECONE_API_KEY=''
 const modulePath=require.resolve('../services/processor.service');delete require.cache[modulePath]
 try{await require(modulePath).processDocument('test-document')}finally{delete require.cache[modulePath];if(key===undefined)delete process.env.PINECONE_API_KEY;else process.env.PINECONE_API_KEY=key}
 const persisted=writes.find(w=>w.extraction);assert.equal(persisted.extraction.fields,originalFields);assert.equal(persisted.extraction.lineItems[0],lineItem);assert.equal(persisted.extraction.nativeOcr.rowsAdded,1);assert.equal(persisted.pages[0].text,'Receipt\nTotal 7.00');assert.equal(persisted.pages[0].regions,pages[0].regions)
})
