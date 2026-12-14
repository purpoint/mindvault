const fs=require('fs/promises'),path=require('path'),crypto=require('crypto'),os=require('os'),{performance}=require('perf_hooks')
const {createWorker}=require('../../server/node_modules/tesseract.js'),{variants,unrotateBox}=require('./variants'),{ocrScore,referenceItems,tableScore}=require('./metrics'),{dir}=require('./acquire')
const hash=b=>crypto.createHash('sha256').update(b).digest('hex')
async function run(partition='development'){
 const freeze=require('fs').existsSync(path.join(__dirname,'freeze.json'))?require('./freeze.json'):(partition==='development'?{inferenceHashes:{},baselineHashes:{}}:(()=>{throw Error('Freeze before held-out evaluation')})());for(const [file,digest]of Object.entries({...freeze.inferenceHashes,...freeze.baselineHashes}))if(hash(await fs.readFile((file.startsWith('server/')||file==='evaluation/real-v7/run.js'?path.join(__dirname,'frozen-code',file):path.join(__dirname,'../..',file))))!==digest)throw new Error('Frozen experiment changed: '+file)
 const manifest=require('./'+partition+'.json'),results={baseline:[],improved:[]},worker=await createWorker('eng',1,{cachePath:os.tmpdir()})
 const reuse=partition==='development'&&process.argv.includes('--reuse-development');const inputFile=path.join(__dirname,'development-ocr-inputs.json');const prior=reuse?require(inputFile).results:[]
 if(reuse)for(const name of ['ocr.service.js','ocr-rows.service.js','receipt-table.service.js','layout.service.js','money.service.js'])if(!Buffer.from(await fs.readFile(path.join(__dirname,'frozen-code/server/services',name))).equals(await fs.readFile(path.join(__dirname,'../baselines/image-v7',name))))throw Error('Reused OCR dependencies differ')
 const methods={baseline:require('../load-snapshot').loadSnapshot(path.join(__dirname,'../baselines/image-v7/tables.service.js')),improved:require('../load-snapshot').loadSnapshot(path.join(__dirname,'frozen-code/server/services/tables.service.js'))}
 try{for(const sample of manifest.samples){const bytes=await fs.readFile(path.join(dir,sample.file));if(hash(bytes)!==sample.sha256)throw new Error('Image hash mismatch')
 for(const variant of await variants(bytes)){
 const reused=prior.find(r=>r.id===sample.id&&r.sampleSplit===sample.split&&r.variant===variant.name);if(reused&&reused.imageSha256!==hash(variant.bytes))throw Error('Reused OCR input differs')
 const start=performance.now();let common={id:sample.id,sampleSplit:sample.split,variant:variant.name,partition,imageSha256:hash(variant.bytes)},page
 try{
 // One shared OCR pass isolates table inference. Raw OCR recovery dependencies are frozen
 // byte-identically to the baseline; annotations are only passed to the scorers below.
 if(reused?.error)throw Error(reused.error)
 page=reused?JSON.parse(await fs.readFile(path.join(dir,reused.traceFile))):await require('../load-snapshot').loadSnapshot(path.join(__dirname,'frozen-code/server/services/ocr.service.js')).recognize(worker,variant.bytes,Date.now()+120000)
 if(reused&&hash(JSON.stringify(page))!==reused.ocrSha256)throw Error('Reused OCR trace differs')
 if(!page.text.trim())throw new Error('OCR found no readable text')
 const meta=page.normalizedDimensions||{width:variant.width,height:variant.height}
 const canonical=page.regions.map(w=>{const prepared=page.preparedDimensions||{width:variant.width,height:variant.height},crop=page.crop||{left:0,top:0,width:variant.width,height:variant.height};const b=unrotateBox(w.bbox,page.rotationDegrees||0,meta.width,meta.height,prepared.width,prepared.height);const source={x0:b.x0*crop.width/prepared.width+crop.left,y0:b.y0*crop.height/prepared.height+crop.top,x1:b.x1*crop.width/prepared.width+crop.left,y1:b.y1*crop.height/prepared.height+crop.top};return {...w,bbox:unrotateBox(source,variant.angle,variant.width,variant.height,variant.baseWidth,variant.baseHeight)}})
 const imageSize=sample.annotation.meta.image_size
 common={...common,ocr:ocrScore(sample.annotation,canonical,variant.baseWidth/imageSize.width,variant.baseHeight/imageSize.height),ocrSha256:hash(JSON.stringify(page)),rotationDegrees:page.rotationDegrees||0,confidence:page.confidence,error:null}
 await fs.writeFile(path.join(dir,`v7-${partition}-${sample.split}-${sample.id}-${variant.name}-trace.json`),JSON.stringify(page,null,2))
 }catch(e){common={...common,error:e.message,ocr:ocrScore(sample.annotation,[],1,1),ocrSha256:null}}
 if(reused&&JSON.stringify(common.ocr)!==JSON.stringify(reused.ocr))throw Error('Reused OCR scoring differs')
 common.ocrProvenance=reused?{kind:'reused-unchanged-ocr',source:'evaluation/real-v7/development-ocr-inputs.json',sourceSha256:hash(await fs.readFile(inputFile)),id:sample.id,variant:variant.name}:{kind:'fresh-ocr'}
 const ocrLatencyMs=reused?reused.ocrLatencyMs:performance.now()-start
 for(const [mode,method]of Object.entries(methods)){
 const tableStart=performance.now(),table=page&&!common.error?method.extractTables([page],{receipt:true}):{lineItems:[],warnings:[]}
 const tableLatencyMs=performance.now()-tableStart
 results[mode].push({...common,mode,table:tableScore(referenceItems(sample.annotation),table.lineItems),predicted:table.lineItems,excludedRows:table.excludedRows||[],warnings:table.warnings,ocrLatencyMs,tableLatencyMs,latencyMs:ocrLatencyMs+tableLatencyMs})
 }
 console.log(partition,sample.id,variant.name,common.error||`${results.baseline.at(-1).table.predictedRows} → ${results.improved.at(-1).table.predictedRows} rows`)
 }} }finally{await worker.terminate()}
 for(const mode of Object.keys(methods))await fs.writeFile(path.join(__dirname,`${partition}-${mode}.json`),JSON.stringify({partition,mode,sharedOcr:true,model:'Tesseract.js '+require('../../server/node_modules/tesseract.js/package.json').version+', eng',sharp:require('../../server/node_modules/sharp').versions,runtime:{node:process.version,platform:process.platform,arch:process.arch,cpus:os.cpus().length},results:results[mode]},null,2)+'\n')
}
if(require.main===module)run(process.argv[2]).catch(e=>{console.error(e);process.exitCode=1})
module.exports={run}
