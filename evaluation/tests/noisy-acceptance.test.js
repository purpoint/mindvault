const test=require('node:test'),assert=require('node:assert/strict'),{spawnSync}=require('child_process'),path=require('path'),fs=require('fs')
test('strict improvement gate remains failed for the neutral candidate',()=>{
 const r=spawnSync(process.execPath,[path.join(__dirname,'../real-v8/acceptance.js')],{encoding:'utf8'})
 assert.equal(r.status,1);assert.match(r.stderr,/Primary noisy precision did not improve: heldOut/)
})
test('production extraction remains byte-identical to the starting baseline',()=>{
 for(const name of fs.readdirSync(path.join(__dirname,'../baselines/image-v8'))){assert.deepEqual(fs.readFileSync(path.join(__dirname,'../../server/services',name)),fs.readFileSync(path.join(__dirname,'../baselines/image-v8',name)),name)}
})
