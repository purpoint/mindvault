import result from '../data/real-v17-results.json'
const pct=value=>`${(value*100).toFixed(1)}%`
const comparisons=[['development','all'],['heldOut','all'],['heldOut','noise'],['heldOut','rotated90'],['heldOut','skew7']]
export default function NativeReceiptEvaluation(){
 return <section className="glass-card p-5 overflow-x-auto">
  <h2 className="font-semibold">Optional native OCR table recovery</h2>
  <p className="text-sm text-zinc-400 my-2">106 development receipts and 20 fresh held-out receipts, with four correlated variants each. Receipt type is supplied. The larger English and Indonesian recognition models recover selected table content while existing full-text OCR and fields are retained.</p>
  <table className="text-sm w-full"><thead><tr>{['Partition','Variant','Exact rows / predictions','Precision','Recall','Exact cells','OCR rejections'].map(h=><th key={h} className="text-left p-2">{h}</th>)}</tr></thead><tbody>
   {comparisons.map(([split,variant])=>{const {baseline:b,candidate:a}=result.partitions[split][variant];return <tr key={`${split}-${variant}`} className="border-t border-zinc-800">
    <td className="p-2">{split}</td><td className="p-2">{variant}</td><td className="p-2">{b.exactRows}/{b.predictedRows} → {a.exactRows}/{a.predictedRows}</td><td className="p-2">{pct(b.precision)} → {pct(a.precision)}</td><td className="p-2">{pct(b.recall)} → {pct(a.recall)}</td><td className="p-2">{b.exactCells}/{b.expectedCells} → {a.exactCells}/{a.expectedCells}</td><td className="p-2">{b.rejections}/{b.cases} → {a.rejections}/{a.cases}</td>
   </tr>})}
  </tbody></table>
  <p className="text-xs text-amber-200 mt-3">One additional held-out row is exact. No individual table case or variant loses precision, recall or description/total cells. Noisy and rotated recall are unchanged; overall recall remains low. Raw alternative-engine word error rate worsens on held-out data (61.7% → 66.7%), so full-text OCR is retained. Earlier Apple Vision candidates failed precision safeguards and were rejected.</p>
  <p className="text-xs text-zinc-400 mt-2">Available only on servers configured for native recovery. Primary rejected pages stay rejected. Classification, quantity, unit price and modifier accuracy are unmeasured. This small public CORD cohort does not establish performance across all receipts. Review recovered content against its source image.</p>
 </section>
}
