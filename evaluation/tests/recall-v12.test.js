const {test}=require('node:test'),assert=require('node:assert/strict'),{repair}=require('../real-v12/candidate')
const word=(text,x,y,confidence=90)=>({text,bbox:{x0:x,y0:y,x1:x+12,y1:y+30},confidence})
const item={description:'ES QUARTO PASTA',quantity:null,lineTotal:50000,evidence:{page:1,text:'ES QUARTO PASTA 50.000',bbox:{x0:0,y0:0,x1:200,y1:30}}}
const page={number:1,regions:[word('ES',0,0,40),word('QUARTO',40,0),word('PASTA',90,0),word('2',0,60,80)]}
test('weak uppercase prefix requires source geometry and a peer quantity',()=>{
 const before=JSON.stringify(page),r=repair([item],[page])[0];assert.equal(r.description,'QUARTO PASTA');assert.deepEqual(r.evidence,item.evidence);assert.equal(JSON.stringify(page),before)
 for(const p of [{...page,regions:page.regions.slice(0,3)},{...page,regions:page.regions.map(w=>w.text==='ES'?{...w,confidence:90}:w)}])assert.equal(repair([item],[p])[0],item)
})
test('mixed-case short product words and page mismatch are preserved',()=>{
 const valid={...item,description:'Es QUARTO PASTA'}
 assert.equal(repair([valid],[{...page,regions:page.regions.map(w=>w.text==='ES'?{...w,text:'Es'}:w)}])[0],valid)
 assert.equal(repair([item],[{...page,number:2}])[0],item)
})
test('strict fresh recall gate rejects the neutral v12 result',()=>{
 const {spawnSync}=require('child_process'),path=require('path'),r=spawnSync(process.execPath,[path.join(__dirname,'../real-v12/acceptance.js')],{encoding:'utf8'})
 assert.equal(r.status,1);assert.match(r.stderr,/recall did not improve/)
})
