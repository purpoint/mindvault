import result from '../data/real-v10-results.json'
const pct=value=>`${(value*100).toFixed(1)}%`
export default function AcceptedReceiptEvaluation(){
  return <section className="glass-card p-5 overflow-x-auto">
    <h2 className="font-semibold">Accepted real-receipt table evaluation</h2>
    <p className="text-sm text-zinc-400 my-2">122 development receipts and 32 fresh held-out train600–631 receipts. Baseline and accepted method share OCR. Receipt type is supplied. Four variants per receipt; the noise variant is the primary test.</p>
    <table className="text-sm w-full"><thead><tr>{['Partition','Variant','Exact rows / predictions','Precision','Recall','Exact cells','OCR failures'].map(h=><th key={h} className="text-left p-2">{h}</th>)}</tr></thead><tbody>
      {Object.entries(result.partitions).flatMap(([name,partition])=>['noise','all'].map(variant=>{
        const {baseline,candidate}=partition.variants[variant]
        return <tr key={`${name}-${variant}`} className="border-t border-zinc-800">
          <td className="p-2">{name}</td><td className="p-2">{variant}</td>
          <td className="p-2">{baseline.exactRows}/{baseline.predictedRows} → {candidate.exactRows}/{candidate.predictedRows}</td>
          <td className="p-2">{pct(baseline.rowPrecision)} → {pct(candidate.rowPrecision)}</td>
          <td className="p-2">{pct(baseline.rowRecall)} → {pct(candidate.rowRecall)}</td>
          <td className="p-2">{baseline.exactCells}/{baseline.expectedCells} → {candidate.exactCells}/{candidate.expectedCells}</td>
          <td className="p-2">{baseline.failures}/{baseline.cases} → {candidate.failures}/{candidate.cases}</td>
        </tr>
      }))}
    </tbody></table>
    <p className="text-xs text-amber-200 mt-3">Fresh noisy precision gains one fewer false row, with exact-row recall, cells and OCR failures unchanged. This small cohort does not establish performance across all receipts; check extracted rows against the source.</p>
  </section>
}
