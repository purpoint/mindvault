const fs=require('fs'),path=require('path'),{performance}=require('perf_hooks')
const {extractDocument}=require('../server/services/intelligence.service'),{extractTables}=require('../server/services/tables.service')
const dir=path.join(__dirname,'../server/tests/fixtures/tables'),manifest=require('../server/tests/fixtures/tables/manifest.json')
async function main(){const results=[]
 for(const sample of manifest){const start=performance.now();try{
 const document=await extractDocument(path.join(dir,sample.file)),out=extractTables(document.pages)
 const expected=sample.items,actual=out.lineItems
 let correctCells=0,correctRows=0
 for(let i=0;i<expected.length;i++){let n=0;for(const key of ['description','quantity','unitPrice','lineTotal'])n+=Number(expected[i][key]===actual[i]?.[key]);correctCells+=n;correctRows+=Number(n===4)}
 results.push({...sample,actual,warnings:out.warnings,correctCells,correctRows,expectedRows:expected.length,predictedRows:actual.length,wordRegions:document.pages[0].regions.length,latencyMs:performance.now()-start,error:null})
 }catch(e){results.push({...sample,error:e.message,correctCells:0,correctRows:0,expectedRows:sample.items.length,predictedRows:0,latencyMs:performance.now()-start})}}
 const report={method:'Tesseract.js 7 English + word-coordinate columns; six synthetic PNGs, 3 development and 3 held-out fixtures; no public table accuracy claim',alignment:'Page reading order and row index, exact description and numeric cell comparison. Missing rows score zero, extra rows count as false positives.',partitions:{},results}
 for(const split of ['development','heldOut']){const rows=results.filter(r=>r.split===split),expected=rows.reduce((n,r)=>n+r.expectedRows,0),predicted=rows.reduce((n,r)=>n+r.predictedRows,0),correct=rows.reduce((n,r)=>n+r.correctRows,0);report.partitions[split]={documents:rows.length,expectedRows:expected,predictedRows:predicted,rowRecall:correct/expected,rowPrecision:correct/(predicted||1),cellAccuracy:rows.reduce((n,r)=>n+r.correctCells,0)/(expected*4),failures:rows.filter(r=>r.error).length}}
 fs.writeFileSync(path.join(__dirname,'../client/src/data/table-results.json'),JSON.stringify({method:report.method,partitions:report.partitions},null,2)+'\n')
 fs.writeFileSync(path.join(__dirname,'table-results.json'),JSON.stringify(report,null,2)+'\n')
 fs.writeFileSync(path.join(__dirname,'TABLE_RESULTS.md'),`# Synthetic OCR table evaluation\n\n${report.method}. ${report.alignment}\n\n| Split | Documents | Rows | Row precision | Row recall | Cell accuracy | Processing failures |\n|---|---:|---:|---:|---:|---:|---:|\n${Object.entries(report.partitions).map(([k,v])=>`| ${k} | ${v.documents} | ${v.expectedRows} | ${v.rowPrecision.toFixed(3)} | ${v.rowRecall.toFixed(3)} | ${v.cellAccuracy.toFixed(3)} | ${v.failures} |`).join('\n')}\n\nThese six clean images vary descriptions and numeric values but share one layout. No claim is made for noisy, rotated, merged-cell or real receipt tables. All predictions, warnings, word-region counts and latencies are in table-results.json. Regenerate images with node evaluation/generate-table-fixtures.js (requires Poppler).\n`)
 console.log(report.partitions);if(results.some(r=>r.error))process.exitCode=1
}
main().catch(e=>{console.error(e);process.exitCode=1})
