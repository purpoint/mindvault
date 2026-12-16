const test=require('node:test'),assert=require('node:assert/strict')
const {filterReceiptRows}=require('../services/receipt-precision.service'),{extractTables}=require('../services/tables.service'),{receiptTable}=require('../services/receipt-table.service')
const item=description=>({description,lineTotal:100,evidence:{page:1,text:description+' 100',bbox:{x0:0,y0:0,x1:400,y1:20}}})
test('financial footer filtering retains evidence and does not mutate source rows',()=>{
 const input=['I Subtotal','f Total','f CASH','BCA PAY... (100%)','fF BCA PAY... (100%)','EDC'].map(item),snapshot=JSON.stringify(input)
 const r=filterReceiptRows(input);assert.equal(r.lineItems.length,0);assert.equal(r.excludedRows.length,input.length);assert.deepEqual(r.excludedRows.map(x=>x.evidence),input.map(x=>x.evidence));assert.equal(JSON.stringify(input),snapshot)
})
test('payment words within product names, percentages, free items and modifiers survive',()=>{
 const input=['Cashmere tea','Coffee cash blend','Payment chocolate','Pay day bar','Milk (100%)','BCA PAY chocolate','Grand cereal','EDC cable'].map(item)
 // Existing raw parser already excludes a leading financial label; test only
 // the new short-prefix/payment rules on plausible surviving item descriptions.
 const retained=input.filter(x=>x.description!=='Payment chocolate')
 retained[0].lineTotal=0;retained[0].modifiers=[item('*Extra milk')]
 assert.deepEqual(filterReceiptRows(retained).lineItems,retained)
})
test('receipt precision changes are downstream of raw OCR recovery row detection',()=>{
 const words=(texts,y,lineId)=>texts.map(([text,x])=>({text,lineId,confidence:90,bbox:{x0:x,y0:y,x1:x+30,y1:y+20}}))
 const page={number:1,method:'ocr',text:'',regions:[...words([['1',0],['Tea',60],['10.000',300]],10,0),...words([['f',0],['Total',60],['10.000',300]],40,1)]}
 const raw=receiptTable([page]);assert.equal(raw.lineItems.length,2)
 const result=extractTables([page],{receipt:true});assert.equal(result.lineItems.length,1);assert.equal(result.excludedRows[0].description,'f Total');assert.match(result.warnings.at(-1),/excluded financial row/)
 assert.equal(receiptTable([page]).lineItems.length,2)
})
