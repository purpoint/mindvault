const {test}=require('node:test'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process'),path=require('node:path')
for(const v of [14,15])test(`rejected Vision v${v} cannot pass the strict acceptance command`,()=>{
 const result=spawnSync(process.execPath,[path.join(__dirname,`../real-v${v}/acceptance.js`)],{encoding:'utf8',env:{...process.env,VISION_OCR_BINARY:''}})
 assert.equal(result.status,1);assert.match(result.stderr,/fails required receipt safeguards/)
})
test('accepted native v17 passes its frozen strict command and public data matches exactly',()=>{
 const result=spawnSync(process.execPath,[path.join(__dirname,'../real-v17/acceptance.js')],{encoding:'utf8'})
 assert.equal(result.status,0,result.stderr);assert.match(result.stdout,/"accepted": true/)
 const frozen=require('../real-v17/results.json');assert.deepEqual(require('../../client/src/data/real-v17-results.json'),{accepted:frozen.accepted,regressions:frozen.regressions,partitions:frozen.partitions})
})

test('crop-only v18 stays rejected while neural v19 passes and public numbers match',()=>{
 const rejected=spawnSync(process.execPath,[path.join(__dirname,'../real-v18/acceptance.js')],{encoding:'utf8'});assert.equal(rejected.status,1);assert.match(rejected.stderr,/did not improve/)
 const accepted=spawnSync(process.execPath,[path.join(__dirname,'../real-v19/acceptance.js')],{encoding:'utf8'});assert.equal(accepted.status,0,accepted.stderr)
 const frozen=require('../real-v19/results.json');assert.deepEqual(require('../../client/src/data/real-v19-results.json'),{accepted:frozen.accepted,regressions:frozen.regressions,partitions:frozen.partitions})
})
