const {test}=require('node:test'),assert=require('node:assert/strict'),{repair}=require('../real-v11/candidate')
const word=(text,x,y,confidence=90)=>({text,bbox:{x0:x,y0:y,x1:x+12,y1:y+30},confidence})
const item={description:'I BAKSO BNGKS',quantity:null,lineTotal:15000,evidence:{page:1,text:'I BAKSO BNGKS 15.000',bbox:{x0:0,y0:0,x1:200,y1:30}}}
const page={number:1,regions:[word('I',0,0,40),word('BAKSO',40,0,40),word('BNGKS',90,0),word('6',0,60,80)]}
test('quantity stroke repair needs another aligned quantity and recognized name evidence',()=>{
 const before=JSON.stringify(page),r=repair([item],[page])[0];assert.equal(r.description,'BAKSO BNGKS');assert.equal(r.quantity,1);assert.deepEqual(r.evidence,item.evidence);assert.equal(JSON.stringify(page),before)
 assert.equal(repair([item],[{...page,regions:page.regions.slice(0,3)}])[0],item)
 assert.equal(repair([item],[{...page,regions:page.regions.map(w=>w.text==='I'?{...w,confidence:90}:w)}])[0],item)
})
test('strict fresh recall gate rejects the neutral result',()=>{
 const {spawnSync}=require('child_process'),path=require('path')
 const r=spawnSync(process.execPath,[path.join(__dirname,'../real-v11/acceptance.js')],{encoding:'utf8'})
 assert.equal(r.status,1);assert.match(r.stderr,/recall did not improve/)
})
