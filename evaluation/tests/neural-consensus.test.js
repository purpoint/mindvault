const {test}=require('node:test'),assert=require('node:assert/strict'),{layoutPage}=require('../real-v19/layout'),{merge,createReader}=require('../real-v19/candidate')
const word=(text,x,y,confidence=95,width=50,lineId=0,height=24)=>({text,confidence,lineId,bbox:{x0:x,y0:y,x1:x+width,y1:y+height}})
const page=(name='Paper',price='7.00')=>({number:1,method:'ocr',coordinateSpace:'normalized-image',segmentationMode:11,normalizedDimensions:{width:500,height:200},recognitionEngine:'test recognizer',regions:[word('1',20,40),word(name,100,40),word(price,350,40)]})
const old={description:'Poper',quantity:1,unitPrice:null,lineTotal:7,evidence:{page:1,text:'1 Poper 7.00',bbox:{x0:20,y0:40,x1:400,y1:64},coordinateSpace:'normalized-image'}},primary={...page('Poper'),regions:page('Poper').regions.map(w=>w.text==='Poper'?{...w,confidence:55}:w)}
test('neural consensus repairs only weak source names and retains both recognizer citations',()=>{
 const input={reads:[page(),{...page(),recognitionEngine:'second recognizer'}]},before=[old],snapshot=JSON.stringify({input,primary,before}),after=merge(before,input,primary)
 assert.equal(after[0].description,'Paper');assert.equal(after[0].lineTotal,7);assert.equal(after[0].quantity,1);assert.equal(after[0].evidence.bbox,old.evidence.bbox);assert.equal(after[0].evidence.priorText,old.evidence.text);assert.equal(after[0].evidence.corroboration.length,2);assert.equal(after[0].evidence.corroboration[1].engine,'second recognizer');assert.equal(JSON.stringify({input,primary,before}),snapshot)
 assert.equal(merge(before,input,page('Poper')),before)
})
test('uncertain price repairs require identical names, a weak original price and full spatial coverage',()=>{
 const original={...old,description:'Paper',lineTotal:8,evidence:{...old.evidence,text:'1 Paper 8.00'}},p={...page('Paper','8.00'),regions:page('Paper','8.00').regions.map(w=>w.text==='8.00'?{...w,confidence:60}:w)},before=[original],input={reads:[page(),page()]},after=merge(before,input,p)
 assert.equal(after[0].lineTotal,7);assert.equal(after[0].description,'Paper');assert.equal(after[0].evidence.priorLineTotal,8);assert.equal(after[0].evidence.bbox,original.evidence.bbox)
 assert.equal(merge(before,input,page('Paper','8.00')),before)
 assert.equal(merge(before,{reads:[page(),page('Folder')]},p),before)
 assert.equal(merge([{...original,lineTotal:null}],input,p)[0].lineTotal,null)
})
test('tall boxes from an adjacent line cannot authorize a source name replacement',()=>{
 const source={...primary,regions:primary.regions.map(w=>({...w,bbox:{...w.bbox,y0:30,y1:70}}))},existing={...old,evidence:{...old.evidence,bbox:{x0:20,y0:30,x1:400,y1:100}}},wrong={...page('Folder'),regions:[word('1',20,50,95,30,0,60),word('Folder',100,50,95,100,0,60),word('7.00',350,40,95,50,0,60)]}
 const before=[existing];assert.equal(merge(before,{reads:[wrong,wrong]},source),before)
})
test('detector blocks and deskew associate prices with their own rows without shrinking source boxes',()=>{
 const regions=[word('5.00',600,45,95,80,0,60),word('1',10,68,95,30,1,60),word('Paper',100,70,95,100,1,60),word('Pack',230,74,95,80,1,60),word('7.00',600,85,95,80,2,60),word('1',10,108,95,30,3,60),word('Folder',100,110,95,100,3,60),word('Box',230,114,95,80,3,60),word('9.00',600,125,95,80,4,60)],input={...page(),regions},snapshot=JSON.stringify(input),result=layoutPage(input),byText=text=>result.regions.find(w=>w.text===text)
 assert.equal(byText('Paper').lineId,byText('7.00').lineId);assert.equal(byText('Folder').lineId,byText('9.00').lineId);assert.notEqual(byText('Paper').lineId,byText('5.00').lineId);assert.equal(JSON.stringify(input),snapshot)
 for(const original of regions)assert(result.regions.some(w=>w.bbox===original.bbox))
})
test('missing agreement and quantity-free financial additions retain baseline',()=>{
 const before=[old];assert.equal(merge(before,{reads:[page(),page('Folder')]},primary),before)
 const noQuantity={...page(),regions:[word('Saving',100,100),word('1.00',350,100)]};assert.equal(merge([],{reads:[noQuantity,noQuantity]},primary).length,0)
})
const live=process.env.RUN_NEURAL_OCR_TESTS==='1'?test:test.skip
live('dual neural recognition repairs noisy and rotated pixels in the original normalized evidence frame',async()=>{
 const sharp=require('../../server/node_modules/sharp'),{variants}=require('../real-v8/variants'),image=await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="180"><rect width="600" height="180" fill="white"/><g font-family="sans-serif" font-size="36"><text x="20" y="80">1</text><text x="100" y="80">Paper</text><text x="350" y="80">7.00</text></g></svg>')).png().toBuffer(),reader=createReader()
 try{for(const v of (await variants(image)).filter(v=>['noise','rotated90'].includes(v.name))){const originalDimensions={width:v.width,height:v.height},dimensions={width:600,height:180},p={...primary,originalDimensions,preparedDimensions:originalDimensions,normalizedDimensions:dimensions,rotationDegrees:v.name==='rotated90'?270:0,crop:{left:0,top:0,...originalDimensions},regions:[word('1',20,48,95,24),word('Poper',100,48,55,100),word('7.00',350,48,95,90)].map(w=>({...w,bbox:{...w.bbox,y1:84}}))},existing={...old,evidence:{...old.evidence,bbox:{x0:20,y0:48,x1:440,y1:84}}},snapshot=JSON.stringify(p),output=await reader.recognize(v.bytes,p),after=merge([existing],output,p)
  assert.equal(output.reads.length,2);for(const read of output.reads){assert.match(read.text,/Paper/);for(const w of read.regions)assert(w.bbox.x0>=0&&w.bbox.y0>=0&&w.bbox.x1<=600&&w.bbox.y1<=180)}assert.equal(after[0].description,'Paper');assert.equal(JSON.stringify(p),snapshot)
 }}finally{reader.close()}
})
