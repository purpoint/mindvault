const fs=require('fs'),path=require('path'),crypto=require('crypto')
const freeze=require('./freeze.json')
for(const [file,hash]of Object.entries({...freeze.inferenceHashes,...freeze.baselineHashes}))if(crypto.createHash('sha256').update(fs.readFileSync((file.startsWith('server/')||file==='evaluation/real-v3/run.js'?path.join(__dirname,'frozen-code',file):path.join(__dirname,'../..',file)))).digest('hex')!==hash)throw new Error('Frozen image experiment changed: '+file)
const dev=require('./development.json'),held=require('./heldOut.json')
if(dev.samples.length!==8||held.samples.length!==8)throw new Error('Incomplete image split')
const keys=new Set(dev.samples.map(s=>s.split+':'+s.id)),imageHashes=new Set(dev.samples.map(s=>s.sha256));for(const s of held.samples){if(imageHashes.has(s.sha256)||keys.has(s.split+':'+s.id)||s.split!=='test'||s.id<76||s.id>83)throw new Error('Split leakage')}
const results=require('./results.json');if(results.independentReceipts!==16)throw new Error('Invalid report')
for(const split of ['development','heldOut'])for(const method of ['baseline','improved']){
 const r=require('./'+split+'-'+method+'.json');if(r.results.length!==32)throw new Error('Missing cases')
 for(const row of r.results){if(!(row.ocr.characters>0)||!Number.isFinite(row.latencyMs)||row.table.expectedCells!==row.table.expectedRows*2)throw new Error('Missing denominators');for(const key of ['charErrors','wordErrors','characters','words'])if(!Number.isFinite(row.ocr[key]))throw new Error('Invalid OCR metrics')}
}
console.log('Real-image experiment: split isolation, frozen code, paired inputs and denominators verified')

for(const split of ['development','heldOut']){
 const a=require('./'+split+'-baseline.json').results,b=require('./'+split+'-improved.json').results
 for(let i=0;i<a.length;i++){
  if(a[i].id!==b[i].id||a[i].variant!==b[i].variant||a[i].imageSha256!==b[i].imageSha256||a[i].ocrSha256!==b[i].ocrSha256||JSON.stringify(a[i].ocr)!==JSON.stringify(b[i].ocr)||a[i].error!==b[i].error)throw new Error('OCR or pairing changed')
  if(b[i].table.exactRows<a[i].table.exactRows)throw new Error('Per-case recall regression')
 }
 const m=results.partitions[split];if(m.improved.overall.rowPrecision<m.baseline.overall.rowPrecision||m.improved.overall.failures>m.baseline.overall.failures)throw new Error('Acceptance regression')
}
for(const name of ['ocr.service.js','ocr-rows.service.js','receipt-table.service.js','layout.service.js','money.service.js'])if(!fs.readFileSync(path.join(__dirname,'frozen-code/server/services',name)).equals(fs.readFileSync(path.join(__dirname,'../baselines/image-v3',name))))throw new Error('OCR dependencies changed')
console.log('Precision, per-case recall and unchanged OCR acceptance verified')

for(const [manifest,split,start]of [[dev,'validation',50],[held,'test',76]]){
 if(new Set(manifest.samples.map(s=>s.sha256)).size!==8||new Set(manifest.samples.map(s=>s.id)).size!==8||manifest.samples.some(s=>s.split!==split||s.id<start||s.id>start+7))throw new Error('Invalid partition membership')
}
for(const split of ['development','heldOut'])for(const method of ['baseline','improved']){
 const r=require('./'+split+'-'+method+'.json').results
 const {aggregate}=require('./report'),overall=aggregate(r)
 if(JSON.stringify(overall)!==JSON.stringify(results.partitions[split][method].overall))throw new Error('Stale aggregate')
 const samples=split==='development'?dev.samples:held.samples
 if(new Set(r.map(x=>x.id+':'+x.variant)).size!==32||r.some(x=>!samples.some(s=>s.id===x.id)||!['original','noise','rotated90','skew7'].includes(x.variant)))throw new Error('Invalid case membership')
}
for(const split of ['development','heldOut'])for(const method of ['baseline','improved']){
 const manifest=split==='development'?dev:held,{referenceItems,tableScore}=require('./metrics')
 for(const row of require('./'+split+'-'+method+'.json').results){
  const truth=referenceItems(manifest.samples.find(s=>s.id===row.id).annotation)
  if(JSON.stringify(tableScore(truth,row.predicted))!==JSON.stringify(row.table))throw new Error('Prediction/scoring mismatch')
 }
}
