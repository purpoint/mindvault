const fs=require('fs'),path=require('path'),crypto=require('crypto')
const {extractFields}=require('../server/services/intelligence.service')
const file=path.join(__dirname,'public/cord-test-10.json'),bytes=fs.readFileSync(file),samples=JSON.parse(bytes)
// Reconstruct reading order using annotation geometry only; semantic labels are used solely as truth.
const rows=samples.map(({id,annotation:a})=>{
 const lines=a.valid_line.map(l=>({text:l.words.map(w=>w.text).join(' '),y:Math.min(...l.words.map(w=>w.quad.y1)),x:Math.min(...l.words.map(w=>w.quad.x1))})).sort((a,b)=>a.y-b.y||a.x-b.x)
 const text=lines.map(l=>l.text).join('\n'),actual=extractFields('receipt',[{number:1,text,method:'native'}]).fields
 const total=a.gt_parse.total?.total_price, tax=a.gt_parse.sub_total?.tax_price
 // Indonesian separators: dots group thousands and commas separate decimals.
 const number=v=>v==null?null:Number(String(v).replace(/[^\d,.-]/g,'').replace(/\./g,'').replace(',','.'))
 const truth={total:number(total),tax:number(tax)}
 return {id,truth,predicted:{total:actual.total,tax:actual.tax},correct:Object.keys(truth).filter(k=>truth[k]===actual[k]).length,comparisons:2}
})
const report={dataset:'CORD v2',license:'CC BY 4.0',source:'https://huggingface.co/datasets/naver-clova-ix/cord-v2',subset:'test rows 0–9, fixed before evaluation; no tuning',sha256:crypto.createHash('sha256').update(bytes).digest('hex'),method:'Deterministic receipt extractor on annotated text, oracle receipt type; OCR unmeasured',documents:rows.length,fieldComparisons:rows.length*2,fieldAccuracy:rows.reduce((s,r)=>s+r.correct,0)/(rows.length*2),rows}
fs.writeFileSync(path.join(__dirname,'public-results.json'),JSON.stringify(report,null,2)+'\n')
fs.writeFileSync(path.join(__dirname,'../client/src/data/public-results.json'),JSON.stringify(report,null,2)+'\n')
fs.writeFileSync(path.join(__dirname,'PUBLIC_RESULTS.md'),`# Public CORD extraction benchmark\n\nCORD v2 test rows 0–9, fixed subset, CC BY 4.0. Credit: NAVER Clova and Park et al., CORD: A Consolidated Receipt Dataset for Post-OCR Parsing. [Source](${report.source}).\n\n${report.documents} receipts; ${report.fieldComparisons} total/tax comparisons; exact normalized numeric accuracy ${report.fieldAccuracy}. Receipt type is supplied. Annotated text is reconstructed using geometry without semantic labels; semantic labels provide the reference. Indonesian monetary normalization applies to reference values only. No parameters were tuned on these cases. OCR, classification, other fields and table accuracy are unmeasured. These results are separate from synthetic results.\n\nFailures and per-field predictions are retained in public-results.json. Snapshot SHA256: ${report.sha256}.\n`)
console.log(JSON.stringify({documents:report.documents,comparisons:report.fieldComparisons,accuracy:report.fieldAccuracy}))
