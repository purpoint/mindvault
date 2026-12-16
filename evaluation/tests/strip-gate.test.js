const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
function evaluate(devVariants,heldVariants,{cellLoss=false,version=18}={}){
 const make=(count,split,variants)=>({results:Array.from({length:count},(_,id)=>['original','noise','rotated90','skew7'].map(variant=>{
  const gain=variants.includes(variant),ocr={characters:10,charErrors:1,words:2,wordErrors:1},baseline={exactRows:0,predictedRows:1,expectedRows:1,exactCells:1,expectedCells:2,rowPrecision:0,rowRecall:0,cellAccuracy:.5},candidate={...baseline,exactRows:Number(gain),exactCells:gain?2:1,rowPrecision:Number(gain),rowRecall:Number(gain),cellAccuracy:gain?1:.5}
  if(cellLoss&&id===0&&variant==='original')candidate.exactCells=0
  return {id,split,variant,baselineError:null,candidateError:null,baseline:{ocr,table:baseline},candidate:{ocr,table:candidate}}
 })).flat()})
 const data={development:make(version===19?190:126,'development',devVariants),heldOut:make(64,'heldOut',heldVariants)},module={exports:{}},customRequire=name=>{
  if(name==='fs')return {writeFileSync(){}}
  if(name==='./verify')return {verify(){}}
  if(name==='./development-results.json')return data.development
  if(name==='./heldOut-results.json')return data.heldOut
  return require(name)
 }
 const file=path.join(__dirname,`../real-v${version}/report.js`);vm.runInNewContext(fs.readFileSync(file,'utf8'),{require:customRequire,module,__dirname:path.dirname(file),console:{log(){}}},{filename:file});return module.exports.report()
}
test('strict strip gate requires separate noisy and quarter-turn recall gains in both partitions',()=>{
 assert.equal(evaluate(['original'],['original']).accepted,false)
 assert.equal(evaluate(['noise','rotated90'],['noise']).accepted,false)
 assert.equal(evaluate(['noise'],['noise','rotated90']).accepted,false)
 assert.equal(evaluate(['noise','rotated90'],['noise','rotated90']).accepted,true)
})
test('aggregate gains cannot hide an individual cell regression',()=>{
 const result=evaluate(['noise','rotated90'],['noise','rotated90'],{cellLoss:true});assert.equal(result.accepted,false);assert(result.regressions.some(r=>r.endsWith(':exactCells')))
})

test('neural gate also requires both noisy and quarter-turn gains and rejects a cell loss',()=>{
 assert.equal(evaluate(['original'],['original'],{version:19}).accepted,false)
 assert.equal(evaluate(['noise','rotated90'],['noise'],{version:19}).accepted,false)
 assert.equal(evaluate(['noise','rotated90'],['noise','rotated90'],{version:19}).accepted,true)
 assert.equal(evaluate(['noise','rotated90'],['noise','rotated90'],{version:19,cellLoss:true}).accepted,false)
})
