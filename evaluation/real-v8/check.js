const fs=require('fs'),path=require('path'),crypto=require('crypto'),{tableScore,referenceItems}=require('./metrics'),{aggregate}=require('./report')
const hash=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'),freeze=require('./freeze.json'),results=require('./results.json')
for(const [file,digest]of Object.entries({...freeze.inferenceHashes,...freeze.baselineHashes}))if(hash((file.startsWith('server/')||file==='evaluation/real-v8/run.js'?path.join(__dirname,'frozen-code',file):path.join(__dirname,'../..',file)))!==digest)throw Error('Frozen source changed: '+file)
const manifests={development:require('./development.json'),heldOut:require('./heldOut.json')},allHashes=new Set()
for(const [split,manifest]of Object.entries(manifests)){
 const expected=split==='development'?74:16,start=split==='development'?50:82,keys=new Set()
 if(manifest.samples.length!==expected)throw Error('Partition count differs')
 for(const s of manifest.samples){
  const valid=split==='development'?(s.split==='validation'&&s.id>=50&&s.id<=65)||(s.split==='test'&&s.id>=76&&s.id<=99)||(s.split==='validation'&&s.id>=82&&s.id<=99)||(s.split==='train'&&s.id>=0&&s.id<=15):s.split==='train'&&s.id>=200&&s.id<=215
  if(!valid||keys.has(s.split+':'+s.id)||allHashes.has(s.sha256))throw Error('Split leakage or duplicate receipt')
  keys.add(s.split+':'+s.id);allHashes.add(s.sha256)
 }
 const before=require('./'+split+'-baseline.json'),after=require('./'+split+'-improved.json')
 for(const [method,data]of [['baseline',before],['improved',after]]){
  if(data.results.length!==expected*4||new Set(data.results.map(r=>r.sampleSplit+':'+r.id+':'+r.variant)).size!==expected*4)throw Error('Missing or duplicate cases')
  for(const r of data.results){
   const sample=manifest.samples.find(s=>s.id===r.id&&s.split===r.sampleSplit)
   if(!sample||!['original','noise','rotated90','skew7'].includes(r.variant)||r.partition!==split)throw Error('Invalid case')
   if(JSON.stringify(tableScore(referenceItems(sample.annotation),r.predicted))!==JSON.stringify(r.table))throw Error('Stale table scoring')
   for(const n of ['characters','words','charErrors','wordErrors'])if(!Number.isFinite(r.ocr[n])||r.ocr[n]<0)throw Error('Missing OCR denominator')
   if(!(r.ocr.characters>0)||!Number.isFinite(r.latencyMs)||!Number.isFinite(r.tableLatencyMs))throw Error('Invalid timing/denominator')
   if(split==='heldOut'&&r.ocrProvenance.kind!=='fresh-ocr')throw Error('Held-out OCR reused')
  }
  if(JSON.stringify(aggregate(data.results))!==JSON.stringify(results.partitions[split][method].overall))throw Error('Stale aggregate')
 }
 for(let i=0;i<before.results.length;i++){
  const a=before.results[i],b=after.results[i]
  if(a.id!==b.id||a.sampleSplit!==b.sampleSplit||a.variant!==b.variant||a.imageSha256!==b.imageSha256||a.ocrSha256!==b.ocrSha256||JSON.stringify(a.ocr)!==JSON.stringify(b.ocr)||a.error!==b.error)throw Error('OCR or paired input differs')
  if(b.table.exactRows<a.table.exactRows||b.table.exactCells<a.table.exactCells)throw Error('Per-case recall/cell regression: '+split+':'+a.id+':'+a.variant)
 }
 const m=results.partitions[split]
 for(const metric of ['rowPrecision','rowRecall','cellAccuracy'])if(m.improved.overall[metric]<m.baseline.overall[metric])throw Error('Aggregate regression: '+metric)
 if(m.improved.overall.failures>m.baseline.overall.failures)throw Error('More OCR rejections')
}
for(const name of ['ocr.service.js','ocr-rows.service.js','receipt-table.service.js','layout.service.js','money.service.js'])if(!fs.readFileSync(path.join(__dirname,'frozen-code/server/services',name)).equals(fs.readFileSync(path.join(__dirname,'../baselines/image-v8',name))))throw Error('OCR dependency changed')
const original=require('./development-improved.json').results.filter(r=>r.id>=50&&r.id<=57),cells=original.reduce((n,r)=>n+r.table.exactCells,0)
for(const method of ['baseline','improved']){
 const previous=require('../real-v3/development-'+method+'.json').results.reduce((n,r)=>n+r.table.exactCells,0)
 if(cells<previous)throw Error('Original development aggregate cell regression not recovered')
}
const inputs=require('./development-ocr-inputs.json')
for(const [file,digest]of Object.entries(inputs.ocrDependencyHashes))if(hash((file.startsWith('server/')||file==='evaluation/real-v8/run.js'?path.join(__dirname,'frozen-code',file):path.join(__dirname,'../..',file)))!==digest)throw Error('Cached development OCR source differs')
if(inputs.results.length!==296||results.independentReceipts!==90)throw Error('Invalid independent sample counts')
console.log('Iteration 8: frozen source, separate fresh data, per-case recall/cells, fixed OCR acceptance and original aggregate cell recovery verified')
for(const file of ['metrics.js','variants.js'])if(!fs.readFileSync(path.join(__dirname,file)).equals(fs.readFileSync(path.join(__dirname,'../real-v3',file))))throw Error('Historical scorer or perturbations changed')
for(const r of require('./development-baseline.json').results)if(r.ocrProvenance.kind==='reused-unchanged-ocr'){
 if(r.ocrProvenance.source!=='evaluation/real-v8/development-ocr-inputs.json'||r.ocrProvenance.sourceSha256!==hash(path.join(__dirname,'development-ocr-inputs.json')))throw Error('OCR reuse provenance differs')
 const input=inputs.results.find(x=>x.id===r.id&&x.sampleSplit===r.sampleSplit&&x.variant===r.variant)
 if(!input||input.imageSha256!==r.imageSha256||input.ocrSha256!==r.ocrSha256||input.error!==r.error||JSON.stringify(input.ocr)!==JSON.stringify(r.ocr))throw Error('Reused development OCR differs')
}

if(results.partitions.heldOut.improved.variants.noise.rowPrecision!==results.partitions.heldOut.baseline.variants.noise.rowPrecision||require('./decision.json').status!=='not-accepted')throw Error('Recorded neutral result changed')
console.log('Iteration8 not accepted: neutral noisy precision preserved; production remains unchanged')
const parquet=require('./parquet-source.json');if(require('./heldOut.json').parquetSha256!==parquet.sha256)throw Error('Parquet provenance differs')
