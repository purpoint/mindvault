const test=require('node:test'),assert=require('node:assert/strict')
const {trimReceiptPrefixes,filterFinancialDuplicates,separateQuantityColumns}=require('../real-v8/frozen-code/server/services/receipt-columns.service')
const w=(text,x,y,lineId=0,confidence=90)=>({text,confidence,lineId,bbox:{x0:x,y0:y,x1:x+25,y1:y+20}})
const p=regions=>({number:1,method:'ocr',text:'Original OCR',regions})
const item=(description,lineTotal,y,x=100,unitPrice=null,quantity=null)=>({description,lineTotal,unitPrice,quantity,evidence:{page:1,text:description+' '+lineTotal,bbox:{x0:x,y0:y,x1:600,y1:y+20}}})
test('quantity prefix repair needs nearby aligned quantity/name columns and weak prefix words',()=>{
 const page=p([w('2',100,10),w('Hot',150,10),w('Tea',200,10),w('noise',0,50,1,0),w('2',100,50,1,30),w('Iced',150,50,1),w('Tea',200,50,1),w('8.000',500,50,1)])
 const before=JSON.stringify(page),r=trimReceiptPrefixes([page]);assert.equal(r.pages[0].regions.length,7);assert.match(r.warnings[0],/background prefix/);assert.equal(JSON.stringify(page),before)
 for(const change of ['no-anchor','strong-prefix','distant-anchor']){
  const regions=page.regions.map(x=>({...x,bbox:{...x.bbox}}));if(change==='no-anchor')regions.splice(0,3);if(change==='strong-prefix')regions[3].confidence=80;if(change==='distant-anchor')for(const x of regions.slice(0,3))Object.assign(x.bbox,{y0:500,y1:520})
  assert.equal(trimReceiptPrefixes([p(regions)]).pages[0].regions.length,regions.length)
 }
})
test('detached subtotal needs matching preceding item sum and overlapping geometry',()=>{
 const rows=[item('Tea',17000,10),item('ot x',17000,52,400)],page=p([w('SUB',0,65),w('TOTAL',70,65)])
 const before=JSON.stringify(rows),r=filterFinancialDuplicates(rows,[page]);assert.equal(r.lineItems.length,1);assert.equal(r.excludedRows[0].evidence,rows[1].evidence);assert.match(r.excludedRows[0].corroboration,/matching item sum/);assert.equal(JSON.stringify(rows),before)
 for(const other of [[rows[0],{...rows[1],lineTotal:18000}],[rows[0],item('Other tea',17000,52,0)],[rows[0],item('ot x',0,52,400)]])assert.equal(filterFinancialDuplicates(other,[page]).lineItems.length,2)
 assert.equal(filterFinancialDuplicates(rows,[]).lineItems.length,2)
})
test('damaged subtotal requires rate, charge and an independently recognized final total',()=>{
 const rows=[item('Tea',10000,10),item('contotal',20000,40),item('Charge',2000,65,100,10)],page=p([w('TOTAL',100,100),w('22.000',500,100)])
 const r=filterFinancialDuplicates(rows,[page]);assert.deepEqual(r.lineItems.map(x=>x.description),['Tea','Charge']);assert.equal(r.excludedRows[0].description,'contotal')
 assert.equal(filterFinancialDuplicates(rows,[]).lineItems.length,3)
 assert.equal(filterFinancialDuplicates([rows[0],rows[1],{...rows[2],unitPrice:null}],[page]).lineItems.length,3)
 assert.equal(filterFinancialDuplicates(rows,[p([w('TOTAL',100,100),w('23.000',500,100)])]).lineItems.length,3)
})
function quantityFixture(){
 const words=[w('Paper',100,10),w('1x',300,10),w('3.000',400,10),w('3.000',500,10),w('Sugar',100,50,1),w('2x',300,50,1),w('3.000',400,50,1),w('6.000',500,50,1),w('k',60,90,2,20),w('Tea',100,90,2),w('1x.',300,90,2,60),w('£0,000',400,90,2),w('9.000',500,90,2)]
 return {page:p(words),rows:[item('Paper',3000,10,100,3000,1),item('Sugar',6000,50,100,3000,2),item('k Tea 1x. £0,000',9000,90,60)]}
}
test('quantity-column consensus recovers the name but leaves uncertain unit price null',()=>{
 const {page,rows}=quantityFixture(),before=JSON.stringify({page,rows}),r=separateQuantityColumns(rows,[page])
 assert.equal(r.lineItems[2].description,'Tea');assert.equal(r.lineItems[2].quantity,1);assert.equal(r.lineItems[2].unitPrice,null);assert.equal(r.lineItems[2].lineTotal,9000);assert.equal(r.lineItems[2].evidence,rows[2].evidence);assert.equal(JSON.stringify({page,rows}),before)
})
test('quantity-column repair needs two consistent peers and does not erase credible prefixes',()=>{
 const {page,rows}=quantityFixture();assert.equal(separateQuantityColumns(rows.slice(1),[page]).lineItems[1],rows[2])
 assert.equal(separateQuantityColumns([rows[0],{...rows[1],lineTotal:7000},rows[2]],[page]).lineItems[2],rows[2])
 const strong={...page,regions:page.regions.map(x=>x.text==='k'?{...x,confidence:90}:x)};assert.equal(separateQuantityColumns(rows,[strong]).lineItems[2].description,'k Tea')
})
