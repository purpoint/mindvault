import { test } from 'node:test'
import assert from 'node:assert/strict'
import { evidenceBoxes } from '../src/utils/evidence.js'
const box={x0:10,y0:20,x1:30,y1:40}
const page={number:1,method:'ocr',coordinateSpace:'normalized-image',normalizedDimensions:{width:100,height:100},regions:[{text:'Invoice',bbox:box},{text:'INV-123',bbox:{...box,x0:40,x1:90}}]}
test('unique exact citation maps to word rectangles',()=>{
 assert.equal(evidenceBoxes(page,{page:1,text:'Invoice INV-123'}).length,2)
 assert.equal(evidenceBoxes(page,{page:1,text:'inv-123'}).length,1)
})
test('ambiguous, partial, wrong page, native and malformed evidence abstain',()=>{
 for(const [p,e] of [[page,{page:1,text:'INV-12'}],[page,{page:2,text:'Invoice'}],[{...page,method:'native'},{page:1,bbox:box}],[{...page,regions:[...page.regions,...page.regions]},{page:1,text:'Invoice'}],[page,{page:1,bbox:{...box,x1:101}}],[page,{page:1,text:'absent'}],[{...page,regions:[{text:'Invoice',bbox:{...box,x0:-1}}]},{page:1,text:'Invoice'}]]) assert.deepEqual(evidenceBoxes(p,e),[])
})
test('row boxes use the normalized frame without coordinate guessing',()=>{
 assert.deepEqual(evidenceBoxes(page,{page:1,bbox:box}),[box])
 assert.deepEqual(evidenceBoxes({...page,coordinateSpace:'original'},{page:1,bbox:box}),[])
})
