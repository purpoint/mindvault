const fs=require('fs'),path=require('path'),crypto=require('crypto'),{referenceItems,tableScore}=require('../real-v8/metrics')
const {filterFinancial}=require('./financial')
const hash=b=>crypto.createHash('sha256').update(b).digest('hex')
function checkFreeze(){const freeze=require('./freeze.json');for(const [name,digest]of Object.entries(freeze.hashes))if(hash(fs.readFileSync(path.join(__dirname,'../..',name)))!==digest)throw Error('Frozen code changed: '+name)}
function run(){checkFreeze()
 const all=[]
 for(const prior of ['development','heldOut']){
  const input=require(`../real-v9/${prior}-results.json`).results
  const manifest=prior==='development'?[...require('../real-v8/development.json').samples,...require('../real-v8/heldOut.json').samples]:require('../real-v9/heldOut.json').samples
  for(const r of input){const sample=manifest.find(s=>s.id===r.id&&s.split===r.split)
   if(!sample)throw Error('Missing development annotation')
   const filtered=filterFinancial(r.candidate.predicted)
   all.push({...r,candidate:{table:tableScore(referenceItems(sample.annotation),filtered.lineItems),predicted:filtered.lineItems,excludedRows:filtered.excludedRows}})
  }
 }
 fs.writeFileSync(path.join(__dirname,'development-results.json'),JSON.stringify({partition:'development',independentReceipts:122,results:all},null,2)+'\n')
 console.log('Development cases',all.length,'noisy predicted',all.filter(r=>r.variant==='noise').reduce((n,r)=>n+r.candidate.table.predictedRows,0))
}
if(require.main===module)run()
module.exports={run,checkFreeze}
