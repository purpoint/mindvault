const {test}=require('node:test'),assert=require('node:assert/strict'),{merge,bands,recognize}=require('../real-v18/candidate')
const word=(text,x,y=30,confidence=95,width=45)=>({text,confidence,bbox:{x0:x,y0:y,x1:x+width,y1:y+22}})
const page=(name='Paper',quantity=true)=>({number:1,method:'ocr',segmentationMode:11,coordinateSpace:'normalized-image',normalizedDimensions:{width:400,height:150},regions:[...(quantity?[word('1',10)]:[]),word(name,100),word('7.00',300)]})
const existing={description:'Poper',quantity:1,unitPrice:null,lineTotal:7,evidence:{page:1,text:'1 Poper 7.00',bbox:{x0:10,y0:30,x1:345,y1:52},coordinateSpace:'normalized-image'}}
const primary={...page('Poper'),regions:page('Poper').regions.map(w=>w.text==='Poper'?{...w,confidence:55}:w)}
test('two geometrically corroborated reads recover only missing quantity-backed rows',()=>{
 const reads=[page(),page()],snapshot=JSON.stringify({reads,primary}),result=merge([],{reads},primary)
 assert.equal(result.length,1);assert.equal(result[0].description,'Paper');assert.equal(result[0].lineTotal,7);assert.equal(JSON.stringify({reads,primary}),snapshot)
 assert.equal(merge([],{reads:[page('Paper',false),page('Paper',false)]},primary).length,0)
 assert.equal(merge([],{reads:[page('Ser 5%'),page('Ser 5%')]},primary).length,0)
})
test('disagreement, low confidence, missing second read and spatial mismatch preserve baseline',()=>{
 const before=[existing]
 const weak={...page(),regions:page().regions.map(w=>w.text==='7.00'?{...w,confidence:69}:w)},shifted={...page(),regions:page().regions.map(w=>w.text==='Paper'?{...w,bbox:{...w.bbox,x0:200,x1:245}}:w)}
 for(const reads of [[page()],[page(),page('Folder')],[weak,page()],[page(),shifted]])assert.equal(merge(before,{reads},primary),before)
})
test('repairs preserve amounts, quantities, original quote and source box; confident source words remain protected',()=>{
 const before=[existing],snapshot=JSON.stringify({before,primary}),result=merge(before,{reads:[page(),page()]},primary)
 assert.equal(result[0].description,'Paper');assert.equal(result[0].lineTotal,7);assert.equal(result[0].quantity,1);assert.equal(result[0].evidence.bbox,existing.evidence.bbox);assert.equal(result[0].evidence.priorDescription,'Poper');assert.equal(result[0].evidence.priorText,existing.evidence.text);assert.equal(JSON.stringify({before,primary}),snapshot)
 assert.equal(merge(before,{reads:[page(),page()]},page('Poper')),before)
})
test('row order and existing references remain stable when a recovery is inserted',()=>{
 const first={...existing,description:'Kept',evidence:{...existing.evidence,bbox:{x0:0,y0:5,x1:350,y1:20}}},last={...existing,description:'Last',evidence:{...existing.evidence,bbox:{x0:0,y0:80,x1:350,y1:100}}},before=[first,last],after=merge(before,{reads:[page(),page()]},primary)
 assert.deepEqual(after.filter(r=>before.includes(r)),before);assert.equal(after[1].description,'Paper')
})
test('item bands stay inside the normalized frame and native evidence wins overlapping primary bands',()=>{
 const result=bands(primary,page());assert.equal(result.length,1);assert(result[0].x0>=0&&result[0].x1<=400&&result[0].y0>=0&&result[0].y1<=150)
})
test('primary OCR rejection cannot be rescued or hidden by a strip pass',async()=>{await assert.rejects(recognize(Buffer.alloc(0),null),/Baseline OCR rejection preserved/)})
const live=process.env.RUN_NATIVE_OCR_TESTS==='1'?test:test.skip
live('real noisy and quarter-turn crop recognition maps words back to their source frame',async()=>{
 const sharp=require('../../server/node_modules/sharp'),{variants}=require('../real-v8/variants'),svg='<svg xmlns="http://www.w3.org/2000/svg" width="600" height="180"><rect width="600" height="180" fill="white"/><g font-family="sans-serif" font-size="36"><text x="20" y="80">1</text><text x="100" y="80">Paper</text><text x="350" y="80">7.00</text></g></svg>',image=await sharp(Buffer.from(svg)).png().toBuffer()
 for(const v of (await variants(image)).filter(v=>['noise','rotated90'].includes(v.name))){
  const originalDimensions={width:v.width,height:v.height},normalizedDimensions={width:600,height:180},p={...primary,originalDimensions,preparedDimensions:originalDimensions,normalizedDimensions,rotationDegrees:v.name==='rotated90'?270:0,crop:{left:0,top:0,...originalDimensions},preprocessing:'denoised',regions:[word('1',20,48,95,24),word('Poper',100,48,55,100),word('7.00',350,48,95,90)].map(w=>({...w,bbox:{...w.bbox,y1:84}}))},old={...existing,evidence:{...existing.evidence,bbox:{x0:20,y0:48,x1:440,y1:84}}},snapshot=JSON.stringify(p),output=await recognize(v.bytes,p,null),after=merge([old],output,p)
  assert.equal(output.reads.length,2);for(const read of output.reads){assert.match(read.text,/Paper/);for(const w of read.regions)assert(w.bbox.x0>=0&&w.bbox.y0>=0&&w.bbox.x1<=600&&w.bbox.y1<=180);const name=read.regions.find(w=>w.text==='Paper');assert(name.bbox.x0>=90&&name.bbox.x1<=220&&name.bbox.y0>=45&&name.bbox.y1<=90)}
  assert.equal(after[0].description,'Paper');assert.equal(JSON.stringify(p),snapshot)
 }
})
