const fs=require('fs/promises'),path=require('path'),crypto=require('crypto'),{promisify}=require('util'),execFile=promisify(require('child_process').execFile)
async function check(){
 const {stdout}=await execFile(process.env.NATIVE_TESSERACT_PATH||'tesseract',['--version'],{timeout:2000,maxBuffer:16384})
 if(!/^tesseract 5\.5\.5(?:\s|$)/.test(stdout))throw Error('Native recovery requires validated Tesseract 5.5.5')
 for(const [name,model]of Object.entries(require('../config/native-ocr-models.json').models)){
  const bytes=await fs.readFile(path.join(process.env.NATIVE_TESSDATA_DIR||path.join(__dirname,'../ocr-models'),name+'.traineddata'))
  if(bytes.length!==model.bytes||crypto.createHash('sha256').update(bytes).digest('hex')!==model.sha256)throw Error('Pinned native OCR model mismatch')
 }
}
async function recoverReceiptTables({type,extraction,pages,file,mimeType},{enabled=process.env.ENABLE_NATIVE_RECEIPT_OCR==='true'||process.env.ENABLE_NEURAL_RECEIPT_OCR==='true',engine,clock=Date.now,budgetMs=30000}={}){
 if(!enabled||type!=='receipt')return extraction
 engine=engine||{...require('./native-ocr-engine.service'),check}
 const deadline=clock()+Math.min(30000,Math.max(0,budgetMs)),stats={engine:'Native Tesseract best eng+ind',status:'completed',pagesAttempted:0,rowsAdded:0,rowsRefined:0,failures:0,skipped:0}
 let items=extraction.lineItems;const warnings=[...extraction.warnings]
 try{if(engine.check)await engine.check()}catch{stats.status='unavailable';warnings.push('Native receipt OCR is unavailable; baseline table retained');return {...extraction,nativeOcr:stats,warnings}}
 for(const page of pages){
  if(page.method!=='ocr')continue
  if(deadline-clock()<25000){stats.skipped++;stats.status='partial';continue}
  stats.pagesAttempted++
  try{
   const source=await engine.recognize(file,page,mimeType),next=engine.merge(items,source,page),changed=next.filter(item=>!items.includes(item)),added=next.length-items.length
   stats.rowsAdded+=added;stats.rowsRefined+=changed.length-added
   items=next.map(item=>changed.includes(item)?{...item,evidence:{...item.evidence,recognitionEngine:stats.engine}}:item)
  }catch{stats.failures++;stats.status='partial'}
 }
 if(stats.failures)warnings.push('Native receipt OCR failed on a page; its baseline table retained')
 if(stats.skipped)warnings.push('Native receipt OCR budget reached; remaining baseline tables retained')
 if(stats.rowsAdded||stats.rowsRefined)warnings.push('Native OCR recovered table content; verify it against the source image')
 return {...extraction,lineItems:items,nativeOcr:stats,warnings}
}
module.exports={recoverReceiptTables,check}
