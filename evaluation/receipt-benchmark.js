const {groupWords}=require('../server/services/layout.service')
const {extractFields}=require('../server/services/intelligence.service')
const baseline=require('./baselines/receipt-v1')
function pagesOf(a){
 const regions=a.valid_line.flatMap(l=>l.words.map(w=>({text:w.text,slope:(w.quad.y2-w.quad.y1)/(w.quad.x2-w.quad.x1),bbox:{x0:Math.min(w.quad.x1,w.quad.x2,w.quad.x3,w.quad.x4),y0:Math.min(w.quad.y1,w.quad.y2,w.quad.y3,w.quad.y4),x1:Math.max(w.quad.x1,w.quad.x2,w.quad.x3,w.quad.x4),y1:Math.max(w.quad.y1,w.quad.y2,w.quad.y3,w.quad.y4)}})))
 return [{number:1,method:'ocr',text:groupWords(regions).map(r=>r.text).join('\n'),regions}]
}
// CORD monetary labels use three-digit separators for thousands. Independent reference normalization.
function truthNumber(v){if(v==null)return null;const s=String(v).replace(/^(?:Rp\.?|IDR)\s*/i,'').replace(/[^\d,.-]/g,'');return /^-?\d{1,3}([.,]\d{3})+$/.test(s)?Number(s.replace(/[.,]/g,'')):Number(s.replace(',','.'))}
function evaluate(samples){return samples.map(({id,annotation:a})=>{
 const pages=pagesOf(a),truth={total:truthNumber(a.gt_parse.total?.total_price),tax:truthNumber(a.gt_parse.sub_total?.tax_price)}
 const before=baseline.extract('receipt',pages),after=extractFields('receipt',pages)
 return {id,truth,baseline:{total:before.total,tax:before.tax},predicted:{total:after.fields.total,tax:after.fields.tax},evidence:after.evidence,warnings:after.warnings}
})}
function metrics(rows,key){
 let correct=0,tp=0,fp=0,fn=0,missing=0,missingCorrect=0,evidence=0,cited=0
 for(const r of rows)for(const f of ['total','tax']){const t=r.truth[f],v=r[key][f];correct+=Number(t===v);if(t===null){missing++;missingCorrect+=Number(v===null)}if(v!==null){if(t===v)tp++;else fp++;if(key==='predicted'){cited++;evidence+=Number(Boolean(r.evidence[f]?.text))}}if(t!==null&&t!==v)fn++}
 return {documents:rows.length,comparisons:rows.length*2,accuracy:correct/(rows.length*2),precision:tp/(tp+fp||1),recall:tp/(tp+fn||1),f1:2*tp/(2*tp+fp+fn||1),missingComparisons:missing,missingCorrect,evidencePresent:evidence,evidenceDenominator:cited}
}
module.exports={pagesOf,evaluate,metrics}
