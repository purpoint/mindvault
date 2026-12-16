const {test}=require('node:test'),assert=require('node:assert/strict'),{merge,recognize}=require('../real-v15/candidate')
const word=(text,x,y,confidence=99)=>({text,confidence,bbox:{x0:x,y0:y,x1:x+35,y1:y+20}})
const row=(name,y)=>[word('1',0,y),word(name,70,y),word('7.00',250,y)]
const page={number:1,method:'ocr',segmentationMode:11,coordinateSpace:'normalized-image',regions:[...row('Paper',20),...row('Folders',90)]}
const existing={description:'Paper',quantity:1,unitPrice:null,lineTotal:7,evidence:{page:1,bbox:{x0:0,y0:20,x1:285,y1:40},text:'1 Paper 7.00'}}
test('Vision recovery retains baseline items and adds only missing non-overlapping rows',()=>{
 const before=[existing],snapshot=JSON.stringify(page),result=merge(before,page)
 assert.equal(result.length,2);assert.equal(result[0],existing);assert.equal(result[1].description,'Folders');assert.equal(JSON.stringify(page),snapshot)
})
test('weak recognized rows are not added and original rows remain untouched',()=>{
 const p={...page,regions:page.regions.map(w=>w.text==='Folders'?{...w,confidence:80}:w)}
 const before=[existing];assert.equal(merge(before,p),before)
})
test('a rejected baseline cannot be converted to a successful page by this candidate',async()=>{
 await assert.rejects(recognize(Buffer.alloc(0),null),/Baseline OCR rejection preserved/)
})
const native=process.platform==='darwin'&&process.env.RUN_VISION_TESTS==='1'?test:test.skip
native('native Vision recognizes a real fixture and emits bounded top-left word coordinates',async()=>{
 const path=require('path'),sharp=require('../../server/node_modules/sharp'),file=path.join(__dirname,'../../server/tests/fixtures/invoice-scan.png'),m=await sharp(file).metadata(),dimensions={width:m.width,height:m.height}
 const before={number:1,method:'ocr',rotationDegrees:0,coordinateSpace:'normalized-image',originalDimensions:dimensions,preparedDimensions:dimensions,normalizedDimensions:dimensions,crop:{left:0,top:0,...dimensions}}
 const result=await recognize(file,before)
 assert.match(result.text,/INV-123/);assert.match(result.recognitionEngine,/revision 3/)
 for(const w of result.regions){assert(w.bbox.x0>=0&&w.bbox.y0>=0&&w.bbox.x1<=m.width&&w.bbox.y1<=m.height)}
})
