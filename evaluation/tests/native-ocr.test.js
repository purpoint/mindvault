const {test}=require('node:test'),assert=require('node:assert/strict'),{parseTsv,merge,recognize}=require('../real-v17/candidate')
const word=(text,x,y,confidence=99)=>({text,confidence,bbox:{x0:x,y0:y,x1:x+35,y1:y+20}})
const row=(name,y)=>[word('1',0,y),word(name,70,y),word('7.00',250,y)]
const page={number:1,method:'ocr',segmentationMode:11,coordinateSpace:'normalized-image',regions:[...row('Paper',20),...row('Folders',90)]}
const existing={description:'Paper',quantity:1,unitPrice:null,lineTotal:7,evidence:{page:1,bbox:{x0:0,y0:20,x1:285,y1:40},text:'1 Paper 7.00'}}
test('native TSV preserves line identity, fractional confidence and bounded pixel geometry',()=>{
 const header='level\tpage_num\tblock_num\tpar_num\tline_num\tword_num\tleft\ttop\twidth\theight\tconf\ttext\n',line=(x,w,c,t,level=5)=>`${level}\t1\t1\t1\t1\t1\t${x}\t10\t${w}\t20\t${c}\t${t}\n`
 const result=parseTsv(header+line(5,30,87.125,'hello')+line(40,40,95,'world')+line(-1,20,99,'negative')+line(90,20,99,'outside')+line(1,20,-1,'bad')+line(1,20,101,'bad')+line(1,0,99,'zero')+line('NaN',20,99,'bad')+line(1,20,99,'parent',4),{width:100,height:60})
 assert.equal(result.text,'hello world');assert.equal(result.regions.length,2);assert.equal(result.regions[0].confidence,87.125);assert.equal(result.regions[0].lineId,result.regions[1].lineId)
})
test('native additions retain existing evidence objects and relative order',()=>{
 const before=[existing],snapshot=JSON.stringify(page),after=merge(before,page)
 assert.equal(after.length,2);assert.equal(after[0],existing);assert.equal(after[1].description,'Folders');assert.equal(JSON.stringify(page),snapshot)
 assert.equal(merge(before,{...page,regions:page.regions.map(w=>w.text==='Folders'?{...w,confidence:84}:w)}),before)
})
test('weak source word repair requires a unique confident spatial match and compatible total',()=>{
 const old={...existing,description:'Poper',evidence:{...existing.evidence,text:'1 Poper 7.00'}},baseline={...page,regions:[word('1',0,20),word('Poper',70,20,30),word('7.00',250,20)]},native={...page,regions:row('Paper',20)}
 const snapshot=JSON.stringify({old,baseline,native}),result=merge([old],native,baseline)
 assert.equal(result[0].description,'Paper');assert.equal(result[0].lineTotal,old.lineTotal);assert.equal(result[0].evidence.bbox,old.evidence.bbox);assert.equal(result[0].evidence.priorDescription,'Poper');assert.equal(result[0].evidence.repairs[0].recognized,'Paper');assert.equal(JSON.stringify({old,baseline,native}),snapshot)
 for(const changed of [{...native,regions:row('Paper',20).map(w=>w.text==='7.00'?{...w,text:'8.00'}:w)},{...native,regions:[...row('Paper',20),word('Paper',70,20)]},{...native,regions:row('Paper',20).map(w=>w.text==='Paper'?{...w,confidence:84}:w)}])assert.equal(merge([old],changed,baseline)[0],old)
 assert.equal(merge([old],native,{...baseline,regions:baseline.regions.map(w=>({...w,confidence:90}))})[0],old)
})
test('native candidate cannot rescue a baseline rejection',async()=>{await assert.rejects(recognize(Buffer.alloc(0),null),/Baseline OCR rejection preserved/)})
const live=process.env.RUN_NATIVE_OCR_TESTS==='1'?test:test.skip
live('full-precision native engine recognizes real fixture with bounded source boxes',async()=>{
 const path=require('path'),sharp=require('../../server/node_modules/sharp'),file=path.join(__dirname,'../../server/tests/fixtures/invoice-scan.png'),m=await sharp(file).metadata(),dimensions={width:m.width,height:m.height}
 const before={number:1,method:'ocr',rotationDegrees:0,coordinateSpace:'normalized-image',originalDimensions:dimensions,preparedDimensions:dimensions,normalizedDimensions:dimensions,crop:{left:0,top:0,...dimensions}}
 const output=await recognize(file,before);assert.match(output.text,/INV-123/);assert.match(output.recognitionEngine,/Tesseract best/)
 for(const w of output.regions)assert(w.bbox.x0>=0&&w.bbox.y0>=0&&w.bbox.x1<=m.width&&w.bbox.y1<=m.height)
})
test('production recovery algorithm matches the frozen inference source exactly',()=>{
 const fs=require('fs'),path=require('path');let expected=fs.readFileSync(path.join(__dirname,'../real-v17/candidate.js'),'utf8')
 expected=expected.replace("require('../../server/node_modules/sharp')","require('sharp')").replace("require('../../server/services/preview.service')","require('./preview.service')").replace("require('../real-v11/baseline/tables.service')","require('./tables.service')").replace("'/opt/homebrew/bin/tesseract'","'tesseract'").replace("path.resolve(__dirname,'../.cache/ocr-best')","path.resolve(__dirname,'../ocr-models')")
 assert.equal(fs.readFileSync(path.join(__dirname,'../../server/services/native-ocr-engine.service.js'),'utf8'),expected)
 assert.deepEqual(require('../../server/config/native-ocr-models.json'),require('../real-v17/models.json'))
})
