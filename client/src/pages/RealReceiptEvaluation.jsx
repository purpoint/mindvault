import { useState } from 'react'
import historicalReport from '../data/real-results.json'
const fixed=value=>value.toFixed(3)
export default function RealReceiptEvaluation({report=historicalReport,title='Real public receipt images',focusNoise=false}){
 const [split,setSplit]=useState('heldOut'),methods=report.partitions[split]
 const independent=report.receiptsPerPartition?.[split]||8
 const noiseBefore=methods.baseline.variants.noise,noiseAfter=methods.improved.variants.noise
 const before=methods.baseline.overall,after=methods.improved.overall
 return <section className="glass-card p-5 space-y-3">
  <div className="flex flex-wrap gap-3 justify-between items-center"><h2 className="font-semibold">{title}</h2><label className="text-sm">Partition <select value={split} onChange={e=>setSplit(e.target.value)} className="bg-zinc-900 border border-zinc-700 rounded p-1"><option value="heldOut">Held out</option><option value="development">Development</option></select></label></div>
  <p className="text-sm text-zinc-400">{independent} independent CORD receipts in this partition, each tested in four correlated versions. OCR is scored in annotated regions; receipt type is supplied to table extraction. Tables compare exact descriptions and line totals.</p>
  {focusNoise&&<p className="text-sm text-violet-200">Primary noisy variants: row precision {(noiseBefore.rowPrecision*100).toFixed(1)}% → {(noiseAfter.rowPrecision*100).toFixed(1)}%, recall {(noiseBefore.rowRecall*100).toFixed(1)}% → {(noiseAfter.rowRecall*100).toFixed(1)}%, cell accuracy {(noiseBefore.cellAccuracy*100).toFixed(1)}% → {(noiseAfter.cellAccuracy*100).toFixed(1)}%. Rejected/failed {noiseBefore.failures}/{noiseBefore.cases} → {noiseAfter.failures}/{noiseAfter.cases}.</p>}
  <div className="overflow-x-auto"><table className="text-sm w-full"><thead><tr>{['Input','CER: baseline → candidate','WER: baseline → candidate','Exact rows: baseline → candidate','Rejected/failed: baseline → candidate'].map(h=><th className="text-left p-2" key={h}>{h}</th>)}</tr></thead><tbody>{Object.entries(methods.improved.variants).map(([name,v])=>{const b=methods.baseline.variants[name];return <tr key={name} className="border-t border-zinc-800"><td className="p-2">{name}</td><td className="p-2">{fixed(b.cer)} → {fixed(v.cer)}</td><td className="p-2">{fixed(b.wer)} → {fixed(v.wer)}</td><td className="p-2">{b.exactRows}/{b.expectedRows} → {v.exactRows}/{v.expectedRows}</td><td className="p-2">{b.failures}/{b.cases} → {v.failures}/{v.cases}</td></tr>})}</tbody></table></div>
  <p className="text-sm text-zinc-300">All variants: CER {fixed(before.cer)} → {fixed(after.cer)}; WER {fixed(before.wer)} → {fixed(after.wer)}. Exact row precision {(before.rowPrecision*100).toFixed(1)}% → {(after.rowPrecision*100).toFixed(1)}%, recall {(before.rowRecall*100).toFixed(1)}% → {(after.rowRecall*100).toFixed(1)}%, cell accuracy {(before.cellAccuracy*100).toFixed(1)}% → {(after.cellAccuracy*100).toFixed(1)}%. Top-level predictions {before.predictedRows} → {after.predictedRows}.</p>
  <p className="text-sm text-amber-200">Missing and extra rows still need source review. All failed cases remain in metric denominators; inspect per-variant regressions and rejected cases. These small, perturbed photo subsets do not establish production scan accuracy.</p>
  <p className="text-xs text-zinc-400">Recorded benchmark, CC BY 4.0, NAVER Clova. CER/WER can exceed 1 because insertions count. Every source image and its variants remain in one partition.</p>
 </section>
}
