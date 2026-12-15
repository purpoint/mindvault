const fs=require('fs'),path=require('path'),crypto=require('crypto'),{referenceItems,tableScore}=require('../real-v8/metrics')
const {joinSplitWords}=require('./wordjoin')
const hash=b=>crypto.createHash('sha256').update(b).digest('hex')
function checkFreeze(){const freeze=require('./freeze.json');for(const [name,digest]of Object.entries(freeze.hashes))if(hash(fs.readFileSync(path.join(__dirname,'../..',name)))!==digest)throw Error('Frozen code changed: '+name)}
function run(){checkFreeze()
 const all=[]
 for(const prior of ['development','heldOut']){
  const base=require(`../real-v8/${prior}-baseline.json`).results,after=require(`../real-v8/${prior}-improved.json`).results,manifest=require(`../real-v8/${prior}.json`).samples
  for(let i=0;i<base.length;i++){
   const b=base[i],a=after[i],sample=manifest.find(s=>s.id===b.id&&s.split===b.sampleSplit)
   if(!sample||b.imageSha256!==a.imageSha256||b.ocrSha256!==a.ocrSha256||b.error!==a.error)throw Error('Paired source changed')
   const trace=path.join(__dirname,'../.cache/receipts',`v8-${prior}-${b.sampleSplit}-${b.id}-${b.variant}-trace.json`)
   const joined=a.error?{lineItems:[],warnings:[]}:joinSplitWords(a.predicted,JSON.parse(fs.readFileSync(trace)))
   all.push({id:b.id,split:b.sampleSplit,variant:b.variant,imageSha256:b.imageSha256,ocrSha256:b.ocrSha256,error:b.error,ocr:b.ocr,baseline:{table:b.table,predicted:b.predicted},candidate:{table:tableScore(referenceItems(sample.annotation),joined.lineItems),predicted:joined.lineItems,warnings:joined.warnings}})
  }
 }
 fs.writeFileSync(path.join(__dirname,'development-results.json'),JSON.stringify({partition:'development',independentReceipts:90,results:all},null,2)+'\n')
 console.log('Development',all.length,'cases; row delta',all.reduce((n,r)=>n+r.candidate.table.exactRows-r.baseline.table.exactRows,0),'cell delta',all.reduce((n,r)=>n+r.candidate.table.exactCells-r.baseline.table.exactCells,0))
}
if(require.main===module)run()
module.exports={run,checkFreeze}
