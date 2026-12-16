const fs=require('fs'),path=require('path'),crypto=require('crypto'),assert=require('assert/strict'),{report}=require('./report'),{verify}=require('./verify'),{referenceItems,tableScore}=require('../real-v8/metrics')
verify()
const prior=JSON.parse(fs.readFileSync(path.join(__dirname,'results.json')));assert.deepEqual(report(),prior)
const dev=[...require('../real-v8/development.json').samples,...require('../real-v14/heldOut.json').samples,...require('../real-v15/heldOut.json').samples],held=require('./heldOut.json').samples
assert.equal(dev.length,106);assert.deepEqual(held.map(s=>s.id),Array.from({length:20},(_,i)=>780+i));assert(held.every(h=>h.split==='train'&&!dev.some(d=>d.split===h.split&&d.id===h.id)))
for(const [file,digest]of Object.entries(require('./artifacts.json')))assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname,file))).digest('hex'),digest,file)
for(const split of ['development','heldOut']){const rows=require('./'+split+'-results.json').results,samples=split==='development'?dev:held;assert.equal(rows.length,samples.length*4)
 for(const s of samples)assert.deepEqual(rows.filter(r=>r.split===s.split&&r.id===s.id).map(r=>r.variant).sort(),['noise','original','rotated90','skew7'])
 for(const r of rows){const s=samples.find(s=>s.id===r.id&&s.split===r.split);assert(s);for(const mode of ['baseline','candidate'])assert.deepEqual(tableScore(referenceItems(s.annotation),r[mode].predicted),r[mode].table);assert.equal(r.baseline.ocr.characters,r.candidate.ocr.characters);assert.equal(r.baseline.ocr.words,r.candidate.ocr.words);assert.equal(r.candidateError,r.baselineError);if(r.baselineError)assert.deepEqual(r.candidate.predicted,r.baseline.predicted)}
}
console.log('Frozen native best-model paired results and strict decision verified:',prior.accepted)
