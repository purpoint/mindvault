const {test}=require('node:test'),assert=require('node:assert/strict')
const {filterFinancial}=require('../real-v10/financial')
const item=description=>({description,lineTotal:100,evidence:{page:1,text:description,bbox:null}})
test('financial and item-count rows are excluded only beside a retained item',()=>{
 const rows=[item('Nasi Putih'),item('DISC ITEM'),item('Before Rounding'),item('ITEMS 3')]
 const result=filterFinancial(rows)
 assert.deepEqual(result.lineItems,[rows[0]])
 assert.equal(result.excludedRows.length,3)
 assert.equal(result.excludedRows[0].evidence.text,'DISC ITEM')
})
test('a single uncertain amount and a product with a financial word are preserved',()=>{
 assert.equal(filterFinancial([item('otal')]).lineItems.length,1)
 assert.equal(filterFinancial([item('Tax Free Cake'),item('Nasi Putih')]).lineItems.length,2)
})
