const test=require('node:test'),assert=require('node:assert/strict')
const {prepareReceiptEvidence,separateQuantitySuffix}=require('../services/receipt-evidence.service')
const {extractTables}=require('../services/tables.service')
const word=(text,x,lineId=0,confidence=90,y=10)=>({text,lineId,confidence,bbox:{x0:x,y0:y,x1:x+30,y1:y+20}})
const page=regions=>({number:1,method:'ocr',regions,text:'original source'})
test('a distant low-confidence digit does not override a clear price; original OCR is immutable',()=>{
 const p=page([word('1',0),word('Tea',70),word('10.000',300),word('8',500,0,18)]),before=JSON.stringify(p)
 const r=extractTables([p],{receipt:true});assert.equal(r.lineItems[0].lineTotal,10000);assert.equal(r.lineItems[0].description,'Tea');assert.match(r.warnings.join(' '),/numeric fragment/);assert.equal(JSON.stringify(p),before)
 for(const [x,confidence]of [[335,18],[500,80]]){const original=page([word('10.000',300),word('8',x,0,confidence)]);assert.equal(prepareReceiptEvidence([original]).pages[0].regions.length,2)}
})
test('split grouped amount permits constrained OCR zero repair but rejects speculative letters',()=>{
 const p=page([word('1',0),word('Paper',70),word('85,',300,0,48),word('00C',335,0,48)])
 const r=extractTables([p],{receipt:true});assert.equal(r.lineItems[0].lineTotal,85000);assert.match(r.warnings.join(' '),/split grouped amount/)
 for(const text of ['coc','0CC'])assert.equal(prepareReceiptEvidence([page([word('85,',300),word(text,335)])]).pages[0].regions.length,2)
})
test('quantity-like OCR stroke needs an adjacent credible quantity column',()=>{
 const p=page([word('2',10),word('Coffee',100),word('20.000',300),word('I',10,1,45,40),word('Tea',100,1,90,40),word('10.000',300,1,90,40)])
 const r=extractTables([p],{receipt:true});assert.equal(r.lineItems[1].description,'Tea');assert.equal(r.lineItems[1].quantity,1)
 const alone=page(p.regions.slice(3));assert.equal(prepareReceiptEvidence([alone]).pages[0].regions[0].text,'I')
})
test('Nx quantity suffix is separated only with explicit, consistent unit-price evidence',()=>{
 const item={description:'Paper 2x',quantity:null,unitPrice:3,lineTotal:6,evidence:{page:1,text:'Paper 2x 3.00 6.00'}}
 const r=separateQuantitySuffix([item]);assert.equal(r.lineItems[0].description,'Paper');assert.equal(r.lineItems[0].quantity,2);assert.equal(item.description,'Paper 2x');assert.equal(r.lineItems[0].evidence,item.evidence)
 for(const other of [{...item,unitPrice:null},{...item,lineTotal:7},{...item,description:'Paper 2x premium'},{...item,quantity:1}])assert.equal(separateQuantitySuffix([other]).lineItems[0],other)
})
test('unit-price closing quote is repaired only next to another numeric price',()=>{
 const r=extractTables([page([word('Paper',0),word('2x',200),word('3,000"',300),word('6,000',450)])],{receipt:true});assert.equal(r.lineItems[0].description,'Paper');assert.equal(r.lineItems[0].unitPrice,3000);assert.equal(r.lineItems[0].quantity,2)
 const p=page([word('3,000"',300),word('Paper',450)]);assert.equal(prepareReceiptEvidence([p]).pages[0].regions[0].text,'3,000"')
})
test('uncertain short names retain source-backed amounts for review',()=>{
 const {filterReceiptRows}=require('../services/receipt-precision.service')
 for(const [description,lineTotal,unitPrice]of [['Lox',12000,12000],['PIS',16363,null]]){
  const item={description,quantity:null,unitPrice,lineTotal,evidence:{page:1,text:description+' '+lineTotal,bbox:{x0:0,y0:10,x1:400,y1:30}}}
  const p=page([word(description,0,0,20),word(String(lineTotal),300,0,95)])
  assert.deepEqual(filterReceiptRows([item],[p]).lineItems,[item])
  assert.equal(filterReceiptRows([item],[p]).excludedRows.length,0)
 }
})
