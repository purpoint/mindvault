const fs=require('fs'),path=require('path'),assert=require('assert/strict')
const {extractTables}=require('../../server/services/tables.service')
const {checkFreeze}=require('./development')
checkFreeze()
const rows=require('./development-results.json').results
let cases=0
for(const r of rows){
 if(r.id>=200&&r.split==='train')continue // v9 runner did not persist its OCR traces.
 if(r.error)continue
 const trace=path.join(__dirname,'../.cache/receipts',`v8-development-${r.split}-${r.id}-${r.variant}-trace.json`)
 if(!fs.existsSync(trace))continue
 const page=JSON.parse(fs.readFileSync(trace)),actual=extractTables([page],{receipt:true})
 assert.deepEqual(actual.lineItems,r.candidate.predicted,`${r.split} ${r.id} ${r.variant}`)
 cases++
}
assert(cases>200)
console.log('Production table pipeline matches accepted frozen candidate on',cases,'development OCR traces')
