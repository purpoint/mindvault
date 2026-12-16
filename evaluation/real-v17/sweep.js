const fs=require('fs'),path=require('path'),Module=require('module'),{referenceItems,tableScore}=require('../real-v8/metrics'),{extractTables}=require('../real-v11/baseline/tables.service')
const samples=[...require('../real-v8/development.json').samples,...require('../real-v14/heldOut.json').samples,...require('../real-v15/heldOut.json').samples],file=path.join(__dirname,'candidate.js'),source=fs.readFileSync(file,'utf8'),results=[]
for(const confidence of [75,80,85,90]){
 const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(__dirname);m._compile(source.replace(/i===0&&Number\(w.text\)===item.quantity\?60:\d+/,`i===0&&Number(w.text)===item.quantity?60:${confidence}`),file)
 const cases=[]
 for(const sample of samples)for(const variant of ['original','noise','rotated90','skew7']){
  const trace=path.join(__dirname,'../.cache/receipts',`v17-development-${sample.split}-${sample.id}-${variant}-trace.json`);if(!fs.existsSync(trace))continue
  const r=JSON.parse(fs.readFileSync(trace));if(!r.vision||r.vision.segmentationMode!==11)continue
  const before=extractTables([r.baseline],{receipt:true}).lineItems,after=m.exports.merge(before,r.vision,r.baseline),truth=referenceItems(sample.annotation)
  cases.push({id:sample.id,split:sample.split,variant,baseline:tableScore(truth,before),candidate:tableScore(truth,after)})
 }
 const sum=(mode,k)=>cases.reduce((n,r)=>n+r[mode][k],0),losses=cases.filter(r=>r.candidate.exactRows<r.baseline.exactRows||r.candidate.exactCells<r.baseline.exactCells||r.candidate.rowPrecision<r.baseline.rowPrecision).map(r=>`${r.split}:${r.id}:${r.variant}`)
 const result={confidence,cases:cases.length,baselineRows:sum('baseline','exactRows'),candidateRows:sum('candidate','exactRows'),baselinePredictions:sum('baseline','predictedRows'),candidatePredictions:sum('candidate','predictedRows'),baselineCells:sum('baseline','exactCells'),candidateCells:sum('candidate','exactCells'),losses};results.push(result);console.log(result)
}
fs.writeFileSync(path.join(__dirname,'confidence-sweep.json'),JSON.stringify({phase:'development only; available PSM11 native traces; no fresh data',results},null,2)+'\n')
