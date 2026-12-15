const {test}=require('node:test'),assert=require('node:assert/strict'),sharp=require('sharp')
const {renderPreview}=require('../services/preview.service')
test('preview reconstructs crop, resize and rotations with exact pixel alignment',async()=>{
 const original=await sharp({create:{width:100,height:80,channels:3,background:'white'}}).composite([{input:Buffer.from('<svg width="10" height="10"><rect width="10" height="10" fill="red"/></svg>'),left:25,top:20}]).png().toBuffer()
 for(const rotationDegrees of [0,7,-7,90,180,270]) {
  const crop={left:10,top:10,width:80,height:60},preparedDimensions={width:160,height:120}
  const cropped=await sharp(original).extract(crop).resize(160,120).png().toBuffer()
  const expected=await sharp(cropped).rotate(rotationDegrees,{background:'white'}).png().toBuffer()
  const {width,height}=await sharp(expected).metadata()
  const page={method:'ocr',coordinateSpace:'normalized-image',originalDimensions:{width:100,height:80},preparedDimensions,normalizedDimensions:{width,height},crop,rotationDegrees}
  assert.deepEqual(await renderPreview(original,'image/png',page),expected)
  await assert.rejects(renderPreview(original,'image/png',{...page,normalizedDimensions:{width:width+1,height}}))
 }
})
test('preview rejects missing, stale and unsafe transforms',async()=>{
 for(const page of [null,{}, {method:'native'}, {method:'ocr',coordinateSpace:'normalized-image',originalDimensions:{width:50000,height:50000}}]) await assert.rejects(renderPreview(Buffer.alloc(0),'image/png',page))
})
