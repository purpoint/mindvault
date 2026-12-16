import result from '../data/real-v19-results.json'
const pct=value=>`${(value*100).toFixed(1)}%`
const rows=[['development','all'],['heldOut','all'],['heldOut','noise'],['heldOut','rotated90'],['heldOut','skew7']]
export default function NeuralReceiptEvaluation(){
 return <section className="glass-card p-5 overflow-x-auto">
  <h2 className="font-semibold">Optional neural receipt recovery</h2>
  <p className="text-sm text-zinc-400 my-2">190 development receipts and 64 fresh held-out receipts, each with four correlated variants. The comparator includes accepted native OCR recovery. Two neural recognizers corroborate selected table content; original OCR text and fields are retained.</p>
  <table className="text-sm w-full"><thead><tr>{['Partition','Variant','Exact rows / predictions','Precision','Recall','Exact description/total cells','Primary OCR rejections'].map(h=><th key={h} className="text-left p-2">{h}</th>)}</tr></thead><tbody>
   {rows.map(([split,variant])=>{const {baseline:b,candidate:a}=result.partitions[split][variant];return <tr key={`${split}-${variant}`} className="border-t border-zinc-800"><td className="p-2">{split}</td><td className="p-2">{variant}</td><td className="p-2">{b.exactRows}/{b.predictedRows} → {a.exactRows}/{a.predictedRows}</td><td className="p-2">{pct(b.precision)} → {pct(a.precision)}</td><td className="p-2">{pct(b.recall)} → {pct(a.recall)}</td><td className="p-2">{b.exactCells}/{b.expectedCells} → {a.exactCells}/{a.expectedCells}</td><td className="p-2">{b.rejections}/{b.cases} → {a.rejections}/{a.cases}</td></tr>})}
  </tbody></table>
  <p className="text-xs text-amber-200 mt-3">Fresh noisy exact rows increase 10 → 13; 90° rows 44 → 58; skewed rows 38 → 55. No individual case or variant loses measured table precision, recall or cells. Primary rejections remain 44/256; rejected pages are not rescued. Recall remains limited, especially on noise.</p>
  <p className="text-xs text-zinc-400 mt-2">Receipt type is supplied; classification, quantity, unit-price and modifier accuracy are unmeasured. The recognizers share a detector, and upstream pretraining overlap is unknown. The preceding crop-only experiment failed its noisy/90° goals and was rejected. This small cohort does not establish accuracy across all receipts. Review recovered values against the source image.</p>
 </section>
}
