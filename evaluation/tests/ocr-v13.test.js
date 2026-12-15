const {test}=require('node:test'),assert=require('node:assert/strict'),sharp=require('../../server/node_modules/sharp'),{improve}=require('../real-v13/candidate')
const word=(text,x0,x1,confidence)=>({text,bbox:{x0,y0:10,x1,y1:40},confidence,lineId:0})
function page(text){return {number:1,method:'ocr',coordinateSpace:'normalized-image',text:`1 ${text} 8.000`,confidence:70,rotationDegrees:0,originalDimensions:{width:400,height:100},preparedDimensions:{width:400,height:100},normalizedDimensions:{width:400,height:100},crop:{left:0,top:0,width:400,height:100},regions:[word('1',0,10,95),word(text,30,130,40),word('8.000',230,300,95)]}}
const input=()=>sharp({create:{width:400,height:100,channels:3,background:'white'}}).png().toBuffer()
function worker(reads){let i=0;const parameters=[];return {parameters,setParameters:async p=>parameters.push(p),recognize:async()=>({data:{text:reads[i++],confidence:95}})}}
test('two agreeing reads restore missing letters, keep source geometry, and reset worker parameters',async()=>{
 const original=page('MANS'),before=JSON.stringify(original),w=worker(['MANIS','MANIS']),result=await improve(w,await input(),original)
 assert.equal(result.regions[1].text,'MANIS');assert.equal(result.regions[1].originalText,'MANS');assert.deepEqual(result.regions[1].bbox,original.regions[1].bbox);assert.equal(JSON.stringify(original),before);assert.equal(w.parameters.at(-1).tessedit_pageseg_mode,'6')
})
test('substitutions and conflicting reads abstain',async()=>{
 for(const [text,reads]of [['THAI',['THAT','THAT']],['MANS',['MANIS','MANTIS']]]){const p=page(text);assert.equal(await improve(worker(reads),await input(),p),p)}
})
test('the strict fresh OCR recall gate rejects the neutral candidate',()=>{
 const {spawnSync}=require('child_process'),path=require('path'),r=spawnSync(process.execPath,[path.join(__dirname,'../real-v13/acceptance.js')],{encoding:'utf8'})
 assert.equal(r.status,1);assert.match(r.stderr,/OCR receipt recall did not improve/)
})
