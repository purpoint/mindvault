const {createReader,merge}=require('./neural-ocr-selection.service')
function remainingBudget(startedAt,{clock=Date.now,jobTimeoutMs=Number(process.env.JOB_TIMEOUT_MS||300000)}={}){
 if(!Number.isFinite(jobTimeoutMs)||jobTimeoutMs<=0)return 0
 return Math.max(0,Math.min(20000,jobTimeoutMs-(clock()-startedAt)-30000))
}
async function recoverNeuralReceiptTables({type,extraction,pages,file,mimeType},{enabled=process.env.ENABLE_NEURAL_RECEIPT_OCR==='true',readerFactory=createReader,select=merge,clock=Date.now,budgetMs=20000}={}){
 if(!enabled||type!=='receipt')return extraction
 const stats={engine:'RapidOCR PP-OCRv6 + PP-OCRv5 Latin consensus',status:'completed',pagesAttempted:0,rowsAdded:0,rowsRefined:0,failures:0,skipped:0},warnings=[...extraction.warnings],deadline=clock()+Math.max(0,Math.min(20000,budgetMs));let reader,items=extraction.lineItems
 if(extraction.nativeOcr?.status==='unavailable')return {...extraction,neuralOcr:{...stats,status:'unavailable'},warnings:[...warnings,'Neural recovery requires the native baseline; retained available tables']}
 try{for(const page of pages){
  if(page.method!=='ocr')continue
  if(deadline-clock()<3000){stats.skipped++;stats.status='partial';continue}
  stats.pagesAttempted++
  try{if(!reader)reader=readerFactory();const recognition=await reader.recognize(file,page,mimeType,deadline),next=select(items,recognition,page),changed=next.filter(item=>!items.includes(item)),added=next.length-items.length;stats.rowsAdded+=added;stats.rowsRefined+=changed.length-added;items=next}catch{stats.failures++;stats.status='partial'}
 }}finally{try{reader?.close()}catch{}}
 if(stats.failures&&!stats.rowsAdded&&!stats.rowsRefined)stats.status='unavailable'
 if(stats.failures)warnings.push('Neural OCR could not complete a recovery pass; retained available tables')
 if(stats.skipped)warnings.push('Neural OCR budget reached; remaining tables retained')
 if(stats.rowsAdded||stats.rowsRefined)warnings.push('Neural OCR recovered table content; verify it against the source image')
 return {...extraction,lineItems:items,warnings,neuralOcr:stats}
}
module.exports={recoverNeuralReceiptTables,remainingBudget}
