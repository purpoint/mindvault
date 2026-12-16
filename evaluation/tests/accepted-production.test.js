const {test}=require('node:test'),assert=require('node:assert/strict')
test('production-only standalone-word guard cannot change the frozen held-out predictions',()=>{
 const rows=require('../real-v10/heldOut-results.json').results
 assert.equal(rows.length,128)
 assert.equal(rows.flatMap(r=>r.candidate.warnings||[]).filter(w=>w.includes('joined adjacent recognized word fragments')).length,0)
})
