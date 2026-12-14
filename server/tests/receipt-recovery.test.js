const test=require('node:test'),assert=require('node:assert/strict')
const {receiptTable}=require('../services/receipt-table.service')
const w=(text,x,lineId=0,confidence=90,y=10)=>({text,lineId,confidence,bbox:{x0:x,y0:y,x1:x+30,y1:y+20}})
const page=regions=>({number:1,regions})
test('receipt parser reads amounts before OCR borders and trailing garbage',()=>{
 const r=receiptTable([page([w('|',0),w('2',40),w('Paper',90),w('7.00',300),w('EEE',360,0,0)])]);assert.equal(r.lineItems.length,1);assert.equal(r.lineItems[0].description,'Paper');assert.equal(r.lineItems[0].lineTotal,7)
})
test('receipt parser starts at a confident quantity after distant background noise',()=>{
 const r=receiptTable([page([w('4',0,0,20),w('noise',40,0,30),w('2',180),w('Office',230),w('paper',280),w('7.00',500)])]);assert.equal(r.lineItems[0].description,'Office paper');assert.equal(r.lineItems[0].quantity,2)
})
test('split thousands and constrained trailing OCR zero confusion are grounded and warned',()=>{
 const r=receiptTable([page([w('1',10),w('Large',60),w('1',110),w('11',300),w('000',335)]),page([w('1',10),w('Paper',60),w('85.00C',300)])]);assert.deepEqual(r.lineItems.map(r=>r.lineTotal),[11000,85000]);assert.equal(r.lineItems[0].description,'Large 1');assert.ok(r.warnings.some(w=>w.includes('normalized')))
})
test('marked modifiers are preserved under their parent rather than emitted as top-level purchases',()=>{
 const r=receiptTable([page([w('1',10),w('Pastry',60),w('20.000',300),w('1',10,1,90,40),w('*Rhum',60,1,90,40),w('0',300,1,90,40)])]);assert.equal(r.lineItems.length,1);assert.equal(r.lineItems[0].modifiers[0].description,'*Rhum');assert.equal(r.lineItems[0].modifiers[0].lineTotal,0)
})
test('wrapped item descriptions attach to adjacent numeric rows with source evidence',()=>{
 const r=receiptTable([page([w('Blueberry',10),w('Fuji',80),w('40.000',10,1,90,40),w('x1',160,1,90,40),w('40.000',300,1,90,40)])]);assert.equal(r.lineItems.length,1);assert.equal(r.lineItems[0].description,'Blueberry Fuji');assert.equal(r.lineItems[0].unitPrice,40000);assert.equal(r.lineItems[0].quantity,1);assert.ok(r.lineItems[0].evidence.text.includes('\n'))
})
test('OCR gate stays intact while alternate segmentation can recover coherent text',async()=>{
 const fs=require('fs/promises'),path=require('path'),{recognize}=require('../services/ocr.service');let mode=6
 const worker={setParameters:async p=>{if(p.tessedit_pageseg_mode)mode=Number(p.tessedit_pageseg_mode)},recognize:async()=>({data:mode===11?{text:'TOTAL amount 12.00',confidence:70,blocks:[{paragraphs:[{lines:[{words:[w('TOTAL',10),w('amount',70),w('12.00',200)]}]}]}]}:{text:'noise',confidence:10,blocks:[]}})}
 const result=await recognize(worker,await fs.readFile(path.join(__dirname,'fixtures/invoice-scan.png')));assert.equal(result.segmentationMode,11);assert.equal(result.confidence,70)
})
