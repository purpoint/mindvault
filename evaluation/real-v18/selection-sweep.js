const fs=require('fs'),path=require('path'),Module=require('module'),{referenceItems,tableScore}=require('../real-v8/metrics')
const samples=[...require('../real-v8/development.json').samples,...require('../real-v14/heldOut.json').samples,...require('../real-v15/heldOut.json').samples,...require('../real-v17/heldOut.json').samples],sources=['development','heldOut'].flatMap(s=>require('../real-v17/'+s+'-results.json').results),file=path.join(__dirname,'candidate.js'),source=fs.readFileSync(file,'utf8'),records=require('./development-results.json').results,results=[]
for(const min of [60,70])for(const strong of [85,90])for(const weak of [45,70]){
 const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(__dirname);m._compile(source.replace(/MIN_CONFIDENCE=\d+,STRONG_CONFIDENCE=\d+,WEAK_CONFIDENCE=\d+/,`MIN_CONFIDENCE=${min},STRONG_CONFIDENCE=${strong},WEAK_CONFIDENCE=${weak}`),file)
 const variants={},losses=[]
 for(const row of records){const bytes=fs.readFileSync(path.join(__dirname,'../.cache/receipts',row.traceFile)),trace=JSON.parse(bytes),s=samples.find(s=>s.id===row.id&&s.split===row.split),before=row.baseline.predicted,after=trace.recognition?m.exports.merge(before,trace.recognition,trace.primary):before,a=tableScore(referenceItems(s.annotation),after),b=row.baseline.table
  const v=variants[row.variant]||={rows:0,cells:0,added:0};v.rows+=a.exactRows-b.exactRows;v.cells+=a.exactCells-b.exactCells;v.added+=a.predictedRows-b.predictedRows
  if(a.exactRows<b.exactRows||a.exactCells<b.exactCells||a.rowPrecision<b.rowPrecision)losses.push(`${row.split}:${row.id}:${row.variant}`)
 }
 results.push({minimum:min,strong,weak,variants,losses})
}
fs.writeFileSync(path.join(__dirname,'selection-sweep.json'),JSON.stringify({phase:'development only; eight source-only confidence configurations on unchanged recorded recognition',results},null,2)+'\n');console.log(results)
