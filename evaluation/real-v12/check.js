const fs=require('fs'),path=require('path'),crypto=require('crypto'),assert=require('assert/strict'),{report}=require('./report'),{verify}=require('./run')
verify()
const prior=JSON.parse(fs.readFileSync(path.join(__dirname,'results.json')));assert.deepEqual(report(),prior)
const manifest=require('./heldOut.json');assert.deepEqual(manifest.samples.map(s=>s.id),Array.from({length:16},(_,i)=>708+i))
for(const [name,digest]of Object.entries(require('./artifacts.json')))assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname,name))).digest('hex'),digest,name)
for(const split of ['development','heldOut']){const rows=require('./'+split+'-results.json').results;assert.equal(new Set(rows.map(r=>`${r.split}:${r.id}:${r.variant}`)).size,rows.length)}
assert.equal(prior.accepted,false);assert.deepEqual(prior.regressions,[])
console.log('Recall experiment integrity verified; fresh gain not demonstrated')
