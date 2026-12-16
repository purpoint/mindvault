const fs=require('fs')
const path=require('path')
const { performance }=require('perf_hooks')
const { extractDocument }=require('../server/services/intelligence.service')
const samples=[
  {file:'invoice-scan.png',page:0},
  {file:'invoice-scan.pdf',page:0},
  {file:'mixed.pdf',page:1}
]
const truth='Invoice number: INV-123\nTotal amount: 42.00'
function distance(a,b) {
  const prev=Array.from({length:b.length+1},(_,i)=>i)
  for(let i=1;i<=a.length;i++) { const row=[i];for(let j=1;j<=b.length;j++)row[j]=Math.min(prev[j]+1,row[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));for(let j=0;j<row.length;j++)prev[j]=row[j] }
  return prev[b.length]
}
async function main() {
  const results=[]
  for(const sample of samples) {
    const start=performance.now()
    try { const result=await extractDocument(path.join(__dirname,'../server/tests/fixtures',sample.file)), actual=result.pages[sample.page].text
      const expectedWords=truth.split(/\s+/),actualWords=actual.split(/\s+/)
      results.push({ ...sample, method:result.pages[sample.page].method, cer:distance(truth,actual)/truth.length, wer:distance(expectedWords,actualWords)/expectedWords.length, latencyMs:performance.now()-start, expectedCharacters:truth.length, expectedWords:expectedWords.length, error:null })
    } catch(error) { results.push({...sample,error:error.message,latencyMs:performance.now()-start}) }
  }
  const report={generatedAt:new Date().toISOString(), dataset:'Three synthetic raster paths derived from the same invoice image; not independent documents',results}
  fs.writeFileSync(path.join(__dirname,'ocr-results.json'),JSON.stringify(report,null,2)+'\n')
  fs.writeFileSync(path.join(__dirname,'../client/src/data/ocr-results.json'),JSON.stringify(report,null,2)+'\n')
  fs.writeFileSync(path.join(__dirname,'OCR_RESULTS.md'),`# Synthetic OCR check\n\nGenerated ${report.generatedAt}. These three paths reuse one synthetic invoice image. CER and WER are edit distance divided by the reference character and word count. They do not estimate real-world OCR quality.\n\n| Input | OCR method | CER | WER | Latency (ms) | Error |\n|---|---|---:|---:|---:|---|\n${results.map(r=>`| ${r.file} page ${r.page+1} | ${r.method||'failed'} | ${r.cer?.toFixed(3)??'—'} | ${r.wer?.toFixed(3)??'—'} | ${r.latencyMs.toFixed(1)} | ${r.error||'none'} |`).join('\n')}\n\nReference: ${truth.length} characters, ${truth.split(/\s+/).length} words per sample. Run \`node evaluation/run-ocr.js\` with Poppler and Tesseract.js English language assets.\n`)
  console.log(`OCR check: ${results.filter(r=>r.error).length} failures across ${results.length} paths`)
  if(results.some(r=>r.error)) process.exitCode=1
}
main()
