const {test}=require('node:test'),assert=require('node:assert/strict')
const {joinSplitWords}=require('../services/receipt-wordjoin.service')
const b=(x0,x1)=>({x0,y0:10,x1,y1:30})
function check(a,c){const description=`${a} ${c}`,item={description,evidence:{page:1,text:description,bbox:{x0:0,y0:8,x1:100,y1:32}}},page={number:1,regions:[{text:a,bbox:b(0,35),confidence:90,lineId:1},{text:c,bbox:b(40,55),confidence:90,lineId:1}]};return joinSplitWords([item],page).lineItems[0].description}
test('accepted word-fragment repair keeps common standalone words separate',()=>{
 assert.equal(check('Box','of'),'Box of')
 assert.equal(check('Pack','in'),'Pack in')
 assert.equal(check('Put','ih'),'Putih')
})
