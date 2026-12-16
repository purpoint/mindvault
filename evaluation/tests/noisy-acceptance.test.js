const test=require('node:test'),assert=require('node:assert/strict'),{spawnSync}=require('child_process'),path=require('path'),fs=require('fs')
test('strict improvement gate remains failed for the neutral candidate',()=>{
 const r=spawnSync(process.execPath,[path.join(__dirname,'../real-v8/acceptance.js')],{encoding:'utf8'})
 assert.equal(r.status,1);assert.match(r.stderr,/Primary noisy precision did not improve: heldOut/)
})
test('OCR and core extraction remain byte-identical to the starting baseline',()=>{
 for(const name of fs.readdirSync(path.join(__dirname,'../baselines/image-v8'))){if(name==='tables.service.js')continue;assert.deepEqual(fs.readFileSync(path.join(__dirname,'../../server/services',name)),fs.readFileSync(path.join(__dirname,'../baselines/image-v8',name)),name)}
})
test('production table pipeline matches the accepted frozen v10 composition',()=>{
 const pairs={
  'tables.service.js':'real-v10/production/tables.service.js',
  'receipt-columns.service.js':'real-v8/frozen-code/server/services/receipt-columns.service.js',
  'receipt-continuation.service.js':'real-v8/frozen-code/server/services/receipt-continuation.service.js',
  'receipt-punctuation.service.js':'real-v8/frozen-code/server/services/receipt-punctuation.service.js',
  'receipt-wordjoin.service.js':'real-v10/production/receipt-wordjoin.service.js',
  'receipt-final-filter.service.js':'real-v10/production/receipt-final-filter.service.js'
 }
 for(const [name,source]of Object.entries(pairs))assert.deepEqual(fs.readFileSync(path.join(__dirname,'../../server/services',name)),fs.readFileSync(path.join(__dirname,'..',source)),name)
 assert.equal(require('../real-v10/results.json').decision,'accepted')
})
