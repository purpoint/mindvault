const fs=require('fs'),path=require('path'),crypto=require('crypto'),assert=require('assert/strict'),{report}=require('./report'),{verify}=require('./run')
verify()
const prior=JSON.parse(fs.readFileSync(path.join(__dirname,'results.json')));assert.deepEqual(report(),prior)
const held=require('./heldOut.json');assert.deepEqual(held.samples.map(s=>s.id),Array.from({length:24},(_,i)=>724+i));assert(held.samples.every(s=>s.split==='train'))
const dev=require('../real-v8/development.json').samples;assert(held.samples.every(h=>!dev.some(d=>d.split===h.split&&d.id===h.id)))
for(const [name,digest]of Object.entries(require('./artifacts.json')))assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname,name))).digest('hex'),digest,name)
for(const split of ['development','heldOut']){const rows=require('./'+split+'-results.json').results;assert.equal(new Set(rows.map(r=>`${r.split}:${r.id}:${r.variant}`)).size,rows.length);for(const r of rows){assert.equal(r.baseline.table.expectedRows,r.candidate.table.expectedRows);assert.equal(r.baseline.ocr.characters,r.candidate.ocr.characters);assert.equal(r.baseline.ocr.words,r.candidate.ocr.words);assert.equal(r.candidateError,r.baselineError)}}
assert.equal(prior.accepted,false);assert.deepEqual(prior.regressions,[]);assert.deepEqual(prior.ocrRegressions,[])
console.log('Frozen OCR experiment verified: no fresh recall improvement; candidate rejected')
