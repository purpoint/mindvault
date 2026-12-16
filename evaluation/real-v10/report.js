const fs=require('fs'),path=require('path')
const {checkFreeze}=require('./development')
function aggregate(rows,mode){const sum=k=>rows.reduce((n,r)=>n+r[mode].table[k],0),exact=sum('exactRows'),predicted=sum('predictedRows'),expected=sum('expectedRows'),cells=sum('exactCells'),expectedCells=sum('expectedCells');return {cases:rows.length,failures:rows.filter(r=>r.error).length,exactRows:exact,predictedRows:predicted,expectedRows:expected,rowPrecision:exact/(predicted||1),rowRecall:exact/(expected||1),exactCells:cells,expectedCells,cellAccuracy:cells/(expectedCells||1)}}
function report(){checkFreeze()
 const partitions={},regressions=[],caseChanges={}
 for(const split of ['development','heldOut']){
  const results=require(`./${split}-results.json`).results
  const expectedReceipts=split==='development'?122:32
  if(results.length!==expectedReceipts*4)throw Error('Incomplete '+split+' evaluation')
  const keys=new Set(results.map(r=>`${r.split}:${r.id}:${r.variant}`))
  if(keys.size!==results.length)throw Error('Duplicate evaluation case')
  if(results.some(r=>r.baseline.table.expectedRows!==r.candidate.table.expectedRows||r.baseline.table.expectedCells!==r.candidate.table.expectedCells))throw Error('Paired reference counts changed')
  caseChanges[split]=results.map(r=>({id:r.id,split:r.split,variant:r.variant,exactRowDelta:r.candidate.table.exactRows-r.baseline.table.exactRows,exactCellDelta:r.candidate.table.exactCells-r.baseline.table.exactCells,predictedRowDelta:r.candidate.table.predictedRows-r.baseline.table.predictedRows,rejected:Boolean(r.error)}))
  const variants={}
  for(const variant of ['all','original','noise','rotated90','skew7']){
   const rows=variant==='all'?results:results.filter(r=>r.variant===variant)
   variants[variant]={baseline:aggregate(rows,'baseline'),candidate:aggregate(rows,'candidate')}
   for(const key of ['rowPrecision','rowRecall','cellAccuracy'])if(variants[variant].candidate[key]+1e-12<variants[variant].baseline[key])regressions.push(`${split} ${variant} ${key}`)
  }
  for(const r of results)if(r.candidate.table.exactRows<r.baseline.table.exactRows||r.candidate.table.exactCells<r.baseline.table.exactCells)regressions.push(`${split} ${r.id} ${r.variant} exact rows/cells`)
  partitions[split]={independentReceipts:results.length/4,variants}
 }
 const primary=Object.values(partitions).every(p=>p.variants.noise.candidate.rowPrecision>p.variants.noise.baseline.rowPrecision)
 const accepted=primary&&!regressions.length
 const result={decision:accepted?'accepted':'rejected',primary,regressions,caseChanges,partitions,freeze:require('./freeze.json'),source:require('./parquet-source.json')}
 fs.writeFileSync(path.join(__dirname,'results.json'),JSON.stringify(result,null,2)+'\n')
 console.log('Decision',result.decision,'primary',primary,'regressions',regressions.length)
 for(const [split,p]of Object.entries(partitions))for(const v of ['noise','all'])console.log(split,v,p.variants[v])
 return result
}
if(require.main===module)report()
module.exports={aggregate,report}
