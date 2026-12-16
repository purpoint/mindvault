const fs=require('fs'),path=require('path'),crypto=require('crypto'),{referenceItems,tableScore}=require('../real-v8/metrics'),{merge}=require('./candidate')
const hash=b=>crypto.createHash('sha256').update(b).digest('hex'),samples=[...require('../real-v8/development.json').samples,...require('../real-v14/heldOut.json').samples,...require('../real-v15/heldOut.json').samples]
const files=[0,1].map(i=>path.join(__dirname,`../.cache/receipts/v17-development-shard${i}.json`))
const source=files.every(f=>fs.existsSync(f))?files.flatMap(f=>JSON.parse(fs.readFileSync(f))):[]
const output=[],changes=[]
for(const r of source){const file=path.join(__dirname,'../.cache/receipts',r.traceFile),bytes=fs.readFileSync(file);if(hash(bytes)!==r.traceSha256)throw Error('Trace changed');const trace=JSON.parse(bytes),sample=samples.find(s=>s.id===r.id&&s.split===r.split),truth=referenceItems(sample.annotation),predicted=trace.vision?merge(r.baseline.predicted,trace.vision,trace.baseline):r.baseline.predicted
 const table=tableScore(truth,predicted)
 output.push({...r,added:predicted.filter(p=>!p.evidence.priorDescription&&!r.baseline.predicted.includes(p)),refined:predicted.filter(p=>p.evidence.priorDescription),candidate:{...r.candidate,table,predicted},selectionProvenance:'Final source-only table selection replayed on recorded unchanged native recognition'})
 if(table.exactRows!==r.baseline.table.exactRows||table.exactCells!==r.baseline.table.exactCells)changes.push([r.split,r.id,r.variant,table.exactRows-r.baseline.table.exactRows,table.exactCells-r.baseline.table.exactCells])
}
if(output.length!==424)throw Error('Need both completed development shards; found '+output.length)
const order={original:0,noise:1,rotated90:2,skew7:3};output.sort((a,b)=>a.index-b.index||order[a.variant]-order[b.variant])
fs.writeFileSync(path.join(__dirname,'development-results.json'),JSON.stringify({partition:'development',results:output},null,2)+'\n')
console.log('Rows',output.reduce((n,r)=>n+r.candidate.table.exactRows-r.baseline.table.exactRows,0),'cells',output.reduce((n,r)=>n+r.candidate.table.exactCells-r.baseline.table.exactCells,0));console.log('Case losses',output.filter(r=>r.candidate.table.exactRows<r.baseline.table.exactRows||r.candidate.table.exactCells<r.baseline.table.exactCells||r.candidate.table.rowPrecision<r.baseline.table.rowPrecision).map(r=>[r.split,r.id,r.variant]));console.log(changes)
