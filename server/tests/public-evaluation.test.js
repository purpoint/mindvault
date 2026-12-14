const test=require('node:test'),assert=require('node:assert/strict')
const {pagesOf}=require('../../evaluation/receipt-benchmark')
const development=require('../../evaluation/public/cord-dev-50.json'),heldOut=require('../../evaluation/public/cord-heldout-50.json')
test('public partitions are disjoint and exclude previously inspected test receipts',()=>{
 assert.equal(development.length,50);assert.equal(heldOut.length,50)
 const keys=development.map(r=>r.annotation.meta.split+':'+r.id)
 for(const r of heldOut){assert.equal(r.annotation.meta.split,'test');assert.ok(r.id>=10&&r.id<60);assert.ok(!keys.includes('test:'+r.id))}
 for(const r of development)assert.equal(r.annotation.meta.split,'valid')
})
test('public source reconstruction cannot read semantic categories or field labels',()=>{
 const annotation=structuredClone(development[0].annotation),before=pagesOf(annotation)
 annotation.gt_parse={total:{total_price:'INVENTED'}}
 for(const line of annotation.valid_line){line.category='INVENTED';line.group_id=999;for(const word of line.words){word.is_key=999;word.row_id=999}}
 assert.deepEqual(pagesOf(annotation),before)
})
