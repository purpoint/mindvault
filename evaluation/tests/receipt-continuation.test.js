const test=require('node:test'),assert=require('node:assert/strict'),{continueReceiptNames}=require('../real-v8/frozen-code/server/services/receipt-continuation.service')
const word=(text,x,y,lineId,confidence=90)=>({text,lineId,confidence,bbox:{x0:x,y0:y,x1:x+50,y1:y+20}})
function fixture(){const p={number:1,regions:[word('Rice',100,10,0),word('Bowl',160,10,0),word('10.000',500,10,0),word('Crispy',100,28,1),word('Fish',100,80,2),word('Plate',160,80,2),word('20.000',500,80,2),word('Grilled',100,100,3)]};const rows=[{description:'Rice Bowl',quantity:1,unitPrice:null,lineTotal:10000,evidence:{page:1,text:'Rice Bowl 10.000',bbox:{x0:100,y0:10,x1:550,y1:30}}},{description:'Fish Plate',quantity:1,unitPrice:null,lineTotal:20000,evidence:{page:1,text:'Fish Plate 20.000',bbox:{x0:100,y0:80,x1:550,y1:100}}}];return {p,rows}}
test('repeated aligned wrapping retains confident suffixes and extends source evidence without mutating OCR',()=>{
 const {p,rows}=fixture(),before=JSON.stringify({p,rows}),r=continueReceiptNames(rows,[p]);assert.deepEqual(r.lineItems.map(x=>x.description),['Rice Bowl Crispy','Fish Plate Grilled']);assert.equal(r.lineItems[0].lineTotal,10000);assert.equal(r.lineItems[0].quantity,1);assert.equal(r.lineItems[0].unitPrice,null);assert.match(r.lineItems[0].evidence.text,/\nCrispy/);assert.equal(r.lineItems[0].evidence.bbox.y1,48);assert.equal(JSON.stringify({p,rows}),before)
})
test('single, weak, financial and indented modifier-like continuations stay uncertain',()=>{
 const {p,rows}=fixture();assert.deepEqual(continueReceiptNames([rows[0]],[p]).lineItems,[rows[0]])
 for(const kind of ['weak','financial','indented']){const copy={...p,regions:p.regions.map(w=>{if(!['Crispy','Grilled'].includes(w.text))return w;if(kind==='weak')return {...w,confidence:30};if(kind==='financial')return {...w,text:'Subtotal'};return {...w,bbox:{...w.bbox,x0:300,x1:350}}})};assert.deepEqual(continueReceiptNames(rows,[copy]).lineItems,rows)}
})
