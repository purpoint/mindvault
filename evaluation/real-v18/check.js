const fs=require('fs'),path=require('path'),assert=require('assert/strict'),{verify,hash}=require('./verify'),{report}=require('./report'),{referenceItems,tableScore}=require('../real-v8/metrics')
verify()
const previous=JSON.parse(fs.readFileSync(path.join(__dirname,'results.json')));assert.deepEqual(report(),previous)
const dev=[...require('../real-v8/development.json').samples,...require('../real-v14/heldOut.json').samples,...require('../real-v15/heldOut.json').samples,...require('../real-v17/heldOut.json').samples],held=require('./heldOut.json').samples
assert.equal(dev.length,126);assert.deepEqual(held.map(s=>s.id),Array.from({length:64},(_,i)=>432+i));assert(held.every(h=>h.split==='train'&&!dev.some(d=>d.sha256===h.sha256||(d.id===h.id&&d.split===h.split))))
assert.equal(new Set(held.map(s=>s.sha256)).size,64)
for(const dir of fs.readdirSync(path.join(__dirname,'..')).filter(d=>d==='real'||(/^real-v\d+$/.test(d)&&Number(d.slice(6))<18)))for(const name of ['development.json','heldOut.json']){const f=path.join(__dirname,'..',dir,name);if(!fs.existsSync(f))continue;const rows=JSON.parse(fs.readFileSync(f)).samples||[];assert(held.every(h=>!rows.some(s=>s.sha256===h.sha256||(s.id===h.id&&s.split===h.split))),f)}
for(const [file,digest]of Object.entries(require('./artifacts.json')))assert.equal(hash(fs.readFileSync(path.join(__dirname,file))),digest,file)
for(const split of ['development','heldOut']){const rows=require('./'+split+'-results.json').results,samples=split==='development'?dev:held;assert.equal(rows.length,samples.length*4);assert.equal(new Set(rows.map(r=>`${r.split}:${r.id}:${r.variant}`)).size,rows.length)
 for(const sample of samples)assert.deepEqual(rows.filter(r=>r.split===sample.split&&r.id===sample.id).map(r=>r.variant).sort(),['noise','original','rotated90','skew7'])
 for(const r of rows){const s=samples.find(s=>s.id===r.id&&s.split===r.split);for(const mode of ['baseline','candidate'])assert.deepEqual(tableScore(referenceItems(s.annotation),r[mode].predicted),r[mode].table);assert.deepEqual(r.candidate.ocr,r.baseline.ocr);assert.equal(r.candidateError,r.baselineError);if(r.baselineError)assert.deepEqual(r.candidate.predicted,r.baseline.predicted)}
}
console.log('Frozen v18 noisy/rotated receipt decision verified:',previous.accepted)
