const fs=require('fs'),path=require('path'),crypto=require('crypto')
const freeze=require('./freeze.json')
for(const [file,hash]of Object.entries({...freeze.inferenceHashes,...freeze.baselineHashes}))if(crypto.createHash('sha256').update(fs.readFileSync((file.startsWith('evaluation/')?path.join(__dirname,'../..',file):path.join(__dirname,'frozen-code',file)))).digest('hex')!==hash)throw new Error('Frozen image experiment changed: '+file)
const dev=require('./development.json'),held=require('./heldOut.json')
if(dev.samples.length!==8||held.samples.length!==8)throw new Error('Incomplete image split')
const keys=new Set(dev.samples.map(s=>s.split+':'+s.id)),imageHashes=new Set(dev.samples.map(s=>s.sha256));for(const s of held.samples){if(imageHashes.has(s.sha256)||keys.has(s.split+':'+s.id)||s.split!=='test'||s.id<68||s.id>75)throw new Error('Split leakage')}
const results=require('./results.json');if(results.independentReceipts!==16)throw new Error('Invalid report')
for(const split of ['development','heldOut'])for(const method of ['baseline','improved']){
 const r=require('./'+split+'-'+method+'.json');if(r.results.length!==32)throw new Error('Missing cases')
 for(const row of r.results){if(!(row.ocr.characters>0)||!Number.isFinite(row.latencyMs)||row.table.expectedCells!==row.table.expectedRows*2)throw new Error('Missing denominators');for(const key of ['charErrors','wordErrors','characters','words'])if(!Number.isFinite(row.ocr[key]))throw new Error('Invalid OCR metrics')}
}
console.log('Real-image experiment: split isolation, frozen code, paired inputs and denominators verified')
