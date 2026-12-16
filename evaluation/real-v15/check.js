const fs=require('fs'),path=require('path'),crypto=require('crypto'),assert=require('assert/strict'),{report}=require('./report'),{verify}=require('./run')
verify()
const old=JSON.parse(fs.readFileSync(path.join(__dirname,'results.json')));assert.deepEqual(report(),old);assert.equal(old.accepted,false)
const held=require('./heldOut.json').samples;assert.deepEqual(held.map(s=>s.id),Array.from({length:16},(_,i)=>764+i))
const dev=[...require('../real-v8/development.json').samples,...require('../real-v14/heldOut.json').samples];assert(held.every(h=>!dev.some(d=>h.id===d.id&&h.split===d.split)))
for(const [file,digest]of Object.entries(require('./artifacts.json')))assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname,file))).digest('hex'),digest,file)
for(const split of ['development','heldOut']){const rows=require('./'+split+'-results.json').results;assert.equal(rows.length,split==='development'?360:64);for(const r of rows){assert.equal(r.baseline.table.expectedRows,r.candidate.table.expectedRows);assert.equal(r.baseline.ocr.characters,r.candidate.ocr.characters);assert.equal(r.baseline.ocr.words,r.candidate.ocr.words);assert.equal(r.candidateError,r.baselineError)}}
console.log('Frozen v15 native candidate verified as rejected')
