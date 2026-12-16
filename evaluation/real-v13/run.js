const fs=require('fs'),path=require('path'),crypto=require('crypto'),os=require('os')
const {createWorker}=require('../../server/node_modules/tesseract.js'),{loadSnapshot}=require('../load-snapshot'),{variants,unrotateBox}=require('../real-v8/variants'),{referenceItems,tableScore,ocrScore}=require('../real-v8/metrics'),{improve}=require('./candidate')
const hash=b=>crypto.createHash('sha256').update(b).digest('hex')
function verify(){for(const [f,h]of Object.entries(require('./freeze.json').hashes))if(hash(fs.readFileSync(path.join(__dirname,(f.startsWith('server/')||f==='evaluation/real-v13/run.js')?'frozen-code':'../..',f)))!==h)throw Error('Frozen file changed '+f)}
function scoreOcr(page,sample,variant){
 const regions=page?page.regions.map(w=>{const n=page.normalizedDimensions,p=page.preparedDimensions,c=page.crop,b=unrotateBox(w.bbox,page.rotationDegrees,n.width,n.height,p.width,p.height),source={x0:b.x0*c.width/p.width+c.left,y0:b.y0*c.height/p.height+c.top,x1:b.x1*c.width/p.width+c.left,y1:b.y1*c.height/p.height+c.top};return {...w,bbox:unrotateBox(source,variant.angle,variant.width,variant.height,variant.baseWidth,variant.baseHeight)}}):[]
 const size=sample.annotation.meta.image_size;return ocrScore(sample.annotation,regions,variant.baseWidth/size.width,variant.baseHeight/size.height)
}
async function run(split){verify();const tables=loadSnapshot(path.join(__dirname,'../real-v11/baseline/tables.service.js')),ocr=loadSnapshot(path.join(__dirname,'../real-v11/baseline/ocr.service.js')),worker=await createWorker('eng',1,{cachePath:os.tmpdir()}),results=[]
 const samples=split==='development'?require('../real-v8/development.json').samples:require('./heldOut.json').samples
 try{for(const sample of samples){const source=fs.readFileSync(path.join(__dirname,'../.cache/receipts',sample.file));if(hash(source)!==sample.sha256)throw Error('Source hash changed')
 for(const variant of await variants(source)){
 const record={id:sample.id,split:sample.split,variant:variant.name,imageSha256:hash(variant.bytes),baselineError:null,candidateError:null,recoveryError:null};let before,after
 if(split==='development'){
 const trace=path.join(__dirname,'../.cache/receipts',`v8-development-${sample.split}-${sample.id}-${variant.name}-trace.json`)
 const prior=require('../real-v8/development-baseline.json').results.find(r=>r.id===sample.id&&r.sampleSplit===sample.split&&r.variant===variant.name)
 if(!prior||prior.imageSha256!==record.imageSha256)throw Error('Cached input hash changed')
 record.baselineError=prior.error
 if(!prior.error){before=JSON.parse(fs.readFileSync(trace));if(hash(JSON.stringify(before))!==prior.ocrSha256)throw Error('Cached OCR changed')}
 }else{try{before=await ocr.recognize(worker,variant.bytes,Date.now()+120000)}catch(error){record.baselineError=error.message}}
 record.candidateError=record.baselineError
 if(before){try{after=await improve(worker,variant.bytes,before)}catch(error){record.recoveryError=error.message;after=before}}
 const truth=referenceItems(sample.annotation)
 for(const [mode,page]of [['baseline',before],['candidate',after]]){const items=page?tables.extractTables([page],{receipt:true}).lineItems:[];record[mode]={ocrSha256:page?hash(JSON.stringify(page)):null,ocr:scoreOcr(page,sample,variant),table:tableScore(truth,items),predicted:items}}
 record.repairs=after?.recognitionRepairs||[];results.push(record);console.log(split,sample.id,variant.name,'rows',record.candidate.table.exactRows-record.baseline.table.exactRows,'cells',record.candidate.table.exactCells-record.baseline.table.exactCells,'repairs',record.repairs.length)
 }} }finally{await worker.terminate()}
 fs.writeFileSync(path.join(__dirname,split+'-results.json'),JSON.stringify({partition:split,results},null,2)+'\n')
}
if(require.main===module)run(process.argv[2]).catch(e=>{console.error(e);process.exitCode=1});module.exports={verify,scoreOcr}
