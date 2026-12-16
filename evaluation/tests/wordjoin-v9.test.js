const {test}=require('node:test'),assert=require('node:assert/strict')
const {joinSplitWords}=require('../real-v9/wordjoin')
const box=(x0,x1)=>({x0,y0:10,x1,y1:30})
const item={description:'Nasi Put ih',lineTotal:30000,evidence:{page:1,text:'Nasi Put ih 30.000',bbox:{x0:0,y0:8,x1:120,y1:32}}}
const page={number:1,regions:[{text:'Nasi',bbox:box(0,20),lineId:0,confidence:95},{text:'Put',bbox:box(25,55),lineId:0,confidence:90},{text:'ih',bbox:box(65,75),lineId:0,confidence:80}]}
test('source backed adjacent suffix joins only in extracted description',()=>{
 const original=JSON.stringify(page),result=joinSplitWords([item],page)
 assert.equal(result.lineItems[0].description,'Nasi Putih')
 assert.equal(result.lineItems[0].evidence.text,item.evidence.text)
 assert.equal(JSON.stringify(page),original)
})
test('distinct short word, weak OCR, wrong line and wide gap remain separate',()=>{
 for(const altered of [
  {...page,regions:page.regions.map(w=>w.text==='Put'?{...w,text:'PUT'}:w)},
  {...page,regions:page.regions.map(w=>w.text==='ih'?{...w,confidence:40}:w)},
  {...page,regions:page.regions.map(w=>w.text==='ih'?{...w,lineId:1}:w)},
  {...page,regions:page.regions.map(w=>w.text==='ih'?{...w,bbox:box(85,95)}:w)}
 ])assert.equal(joinSplitWords([item],altered).lineItems[0].description,item.description)
})
