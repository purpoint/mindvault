const fs=require('fs/promises'),path=require('path'),crypto=require('crypto'),os=require('os'),{performance}=require('perf_hooks')
const {createWorker}=require('../../server/node_modules/tesseract.js'),{variants,unrotateBox}=require('./variants'),{ocrScore,referenceItems,tableScore}=require('./metrics'),{dir}=require('./acquire')
async function run(partition='development',mode='baseline'){
 const exists=require('fs').existsSync(path.join(__dirname,'freeze.json'));if(!exists&&partition!=='development')throw new Error('Freeze inference before held-out evaluation');const freeze=exists?require('./freeze.json'):{inferenceHashes:{},baselineHashes:{}};for(const [file,hash]of Object.entries({...freeze.inferenceHashes,...freeze.baselineHashes}))if(crypto.createHash('sha256').update(await fs.readFile((file.startsWith('evaluation/')?path.join(__dirname,'../..',file):path.join(__dirname,'frozen-code',file)))).digest('hex')!==hash)throw new Error('Frozen experiment changed: '+file)
 const manifest=require('./'+partition+'.json'),results=[],worker=await createWorker('eng',1,{cachePath:os.tmpdir()})
 try{for(const sample of manifest.samples){const bytes=await fs.readFile(path.join(dir,sample.file));if(crypto.createHash('sha256').update(bytes).digest('hex')!==sample.sha256)throw new Error('Image hash mismatch')
 for(const variant of await variants(bytes)){
 const start=performance.now();let entry={id:sample.id,variant:variant.name,partition,mode,imageSha256:crypto.createHash('sha256').update(variant.bytes).digest('hex')}
 try{
 const page=mode==='baseline'?await require('../load-snapshot').loadSnapshot(path.join(__dirname,'../baselines/image-v2/ocr.service.js')).recognize(worker,variant.bytes):await require('../load-snapshot').loadSnapshot(path.join(__dirname,'frozen-code/server/services/ocr.service.js')).recognize(worker,variant.bytes,Date.now()+120000)
 if(!page.text.trim())throw new Error('OCR found no readable text')
 const table=mode==='baseline'?require('../load-snapshot').loadSnapshot(path.join(__dirname,'../baselines/image-v2/tables.service.js')).extractTables([page],{receipt:true}):require('../load-snapshot').loadSnapshot(path.join(__dirname,'frozen-code/server/services/tables.service.js')).extractTables([page],{receipt:true})
 const meta=page.normalizedDimensions||{width:variant.width,height:variant.height}
 const canonical=page.regions.map(w=>{const prepared=page.preparedDimensions||{width:variant.width,height:variant.height},crop=page.crop||{left:0,top:0,width:variant.width,height:variant.height};const b=unrotateBox(w.bbox,page.rotationDegrees||0,meta.width,meta.height,prepared.width,prepared.height);const source={x0:b.x0*crop.width/prepared.width+crop.left,y0:b.y0*crop.height/prepared.height+crop.top,x1:b.x1*crop.width/prepared.width+crop.left,y1:b.y1*crop.height/prepared.height+crop.top};return {...w,bbox:unrotateBox(source,variant.angle,variant.width,variant.height,variant.baseWidth,variant.baseHeight)}})
 const imageSize=sample.annotation.meta.image_size
 entry={...entry,ocr:ocrScore(sample.annotation,canonical,variant.baseWidth/imageSize.width,variant.baseHeight/imageSize.height),table:tableScore(referenceItems(sample.annotation),table.lineItems),predicted:table.lineItems,warnings:table.warnings,rotationDegrees:page.rotationDegrees||0,confidence:page.confidence,error:null}
 await fs.writeFile(path.join(dir,`${partition}-${sample.id}-${variant.name}-${mode}-trace.json`),JSON.stringify(page,null,2))
 }catch(e){entry.error=e.message;entry.ocr=ocrScore(sample.annotation,[],1,1);entry.table={expectedRows:referenceItems(sample.annotation).length,predictedRows:0,exactRows:0,exactCells:0,expectedCells:referenceItems(sample.annotation).length*2}}
 entry.latencyMs=performance.now()-start;results.push(entry);console.log(partition,mode,sample.id,variant.name,entry.error||`CER ${entry.ocr.cer.toFixed(3)}, rows ${entry.table.exactRows}/${entry.table.expectedRows}`)
 }} }finally{await worker.terminate()}
 const report={partition,mode,model:'Tesseract.js '+require('../../server/node_modules/tesseract.js/package.json').version+', eng',sharp:require('../../server/node_modules/sharp').versions,runtime:{node:process.version,platform:process.platform,arch:process.arch,cpus:os.cpus().length},results}
 await fs.writeFile(path.join(__dirname,`${partition}-${mode}.json`),JSON.stringify(report,null,2)+'\n');return report
}
if(require.main===module)run(process.argv[2],process.argv[3]).catch(e=>{console.error(e);process.exitCode=1})
module.exports={run}
