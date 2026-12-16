const fs=require('fs'),path=require('path'),crypto=require('crypto'),{insertStable}=require('./candidate'),{referenceItems,tableScore}=require('../real-v8/metrics')
const hash=b=>crypto.createHash('sha256').update(b).digest('hex')
function verify(){for(const [f,h]of Object.entries(require('./freeze.json').hashes))if(hash(fs.readFileSync(path.join(__dirname,'../..',f)))!==h)throw Error('Frozen file changed '+f)}
function run(){verify();const results=[]
 for(const split of ['development','heldOut']){
 const file=path.join(__dirname,'../real-v14',split+'-results.json'),source=JSON.parse(fs.readFileSync(file)),samples=split==='development'?require('../real-v8/development.json').samples:require('../real-v14/heldOut.json').samples
 for(const r of source.results){const sample=samples.find(s=>s.id===r.id&&s.split===r.split);if(!sample)throw Error('Missing source reference');const additions=r.added.filter(i=>i.quantity>0&&i.quantity<=99),items=insertStable(r.baseline.predicted,additions)
 results.push({...r,candidate:{...r.candidate,table:tableScore(referenceItems(sample.annotation),items),predicted:items},added:additions,ocrProvenance:{kind:'unchanged-native-and-baseline-recognition',source:'evaluation/real-v14/'+split+'-results.json',sha256:hash(fs.readFileSync(file)),change:'Only stable insertion and quantity <=99 eligibility; raw OCR and other filters unchanged'}})
 }}
 fs.writeFileSync(path.join(__dirname,'development-results.json'),JSON.stringify({partition:'development',results},null,2)+'\n');console.log('Replayed',results.length,'development cases')
}
if(require.main===module)run();module.exports={verify,run}
