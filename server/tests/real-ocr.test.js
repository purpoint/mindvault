const test=require('node:test'),assert=require('node:assert/strict')
const {receiptTable}=require('../services/receipt-table.service'),{quality}=require('../services/ocr.service')
const {unrotateBox}=require('../../evaluation/real/variants'),{ocrScore,tableScore}=require('../../evaluation/real/metrics')
const word=(text,x,y,lineId)=>({text,lineId,confidence:90,bbox:{x0:x,y0:y,x1:x+30,y1:y+12}})
test('headerless receipt rows retain missing prices as null and exclude payment rows',()=>{
 const page={number:2,regions:[word('2',10,10,0),word('Paper',70,10,0),word('7.00',300,10,0),word('Subtotal',10,30,1),word('7.00',300,30,1),word('Cash',10,50,2),word('10.00',300,50,2)]}
 const r=receiptTable([page]);assert.equal(r.lineItems.length,1);assert.equal(r.lineItems[0].description,'Paper');assert.equal(r.lineItems[0].quantity,2);assert.equal(r.lineItems[0].unitPrice,null);assert.equal(r.lineItems[0].lineTotal,7)
})
test('OCR line grouping preserves sloped receipt rows from recognized line IDs',()=>{
 const {ocrRows}=require('../services/ocr-rows.service')
 const rows=ocrRows({regions:[word('Paper',10,30,0),word('7.00',300,10,0),word('Total',10,60,1),word('7.00',300,40,1)]});assert.equal(rows.length,2);assert.equal(rows[0].text,'Paper 7.00')
})
test('rotation scoring rejects empty high-confidence output',()=>{
 assert.equal(quality([]),0);assert.ok(quality([word('TOTAL',10,10,0),word('12.00',100,10,0)])>0)
})
test('quarter-turn coordinate restoration is exact',()=>{
 const restored=unrotateBox({x0:60,y0:10,x1:80,y1:30},90,100,200,200,100)
 assert.ok(Math.abs(restored.x0-10)<1e-8);assert.ok(Math.abs(restored.y0-20)<1e-8)
})
test('OCR metrics count missing annotated lines as deletions',()=>{
 const a={valid_line:[{words:[{text:'hello',quad:{x1:0,x2:50,x3:50,x4:0,y1:0,y2:0,y3:10,y4:10}}]}]}
 const r=ocrScore(a,[],1,1);assert.equal(r.cer,1);assert.equal(r.wer,1)
})
test('table alignment penalizes both missing and extra public receipt rows',()=>{
 const truth=[{description:'paper',lineTotal:7}],r=tableScore(truth,[{description:'Paper',lineTotal:7},{description:'extra',lineTotal:1}]);assert.equal(r.exactRows,1);assert.equal(r.rowPrecision,.5);assert.equal(r.rowRecall,1);assert.equal(tableScore(truth,[]).cellAccuracy,0)
})

test('low-quality OCR becomes an explicit failure instead of successful garbage',async()=>{
 const fs=require('fs/promises'),path=require('path'),{recognize}=require('../services/ocr.service')
 const bytes=await fs.readFile(path.join(__dirname,'fixtures/invoice-scan.png'))
 const worker={setParameters:async()=>{},recognize:async()=>({data:{text:'garbage',confidence:10,blocks:[]}})}
 await assert.rejects(recognize(worker,bytes),/quality below minimum/)
})
const optionalOcr=process.env.RUN_OCR_TESTS==='1'?test:test.skip
optionalOcr('real pixel rotation and noisy image regression preserve invoice identifier',async()=>{
 const fs=require('fs/promises'),path=require('path'),os=require('os'),{createWorker}=require('tesseract.js'),{variants}=require('../../evaluation/real/variants'),{recognize}=require('../services/ocr.service')
 const bytes=await fs.readFile(path.join(__dirname,'fixtures/invoice-scan.png')),worker=await createWorker('eng',1,{cachePath:os.tmpdir()})
 try{for(const v of (await variants(bytes)).filter(v=>['rotated90','noise'].includes(v.name))){const page=await recognize(worker,v.bytes);assert.match(page.text,/INV-123/);assert.ok(page.regions.length>0);if(v.name==='rotated90')assert.equal(page.rotationDegrees,270)}}finally{await worker.terminate()}
})
