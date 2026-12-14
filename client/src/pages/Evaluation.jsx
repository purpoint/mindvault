import { Link } from 'react-router-dom'
import report from '../data/benchmark.json'
const pct = value => `${(value*100).toFixed(1)}%`
const rows = [
  ['Classification accuracy','classificationAccuracy',pct],
  ['Classification macro F1','classificationMacroF1',pct],
  ['Field exact match','fieldExactMatch',pct],
  ['Extraction precision','extractionPrecision',pct],
  ['Extraction recall','extractionRecall',pct],
  ['Evidence reference accuracy','evidenceAccuracy',pct],
  ['Line-item count accuracy','lineItemCountAccuracy',pct],
  ['Mean processing time for text only','meanLatencyMs',v=>`${v.toFixed(3)} ms`],
  ['Failures','failures',String]
]
export default function Evaluation() {
  return <main className="min-h-screen bg-[#0a0a0f] text-zinc-100 px-5 py-8"><div className="max-w-4xl mx-auto space-y-6">
    <nav className="flex gap-4 text-sm"><Link to="/dashboard" className="text-violet-300">← Dashboard</Link><Link to="/library">Documents</Link></nav>
    <div><h1 className="text-3xl font-bold">Evaluation</h1><p className="text-zinc-400 mt-2">Recorded synthetic text benchmark · {new Date(report.generatedAt).toLocaleDateString()} · {report.runtime.platform}/{report.runtime.arch}, Node {report.runtime.node}</p></div>
    <div className="glass-card p-5 text-sm text-amber-200">These numbers come from generated text with supported label patterns. They do not measure OCR, real receipts, end-to-end PDF processing, or production accuracy. Public dataset evaluation has not been run.</div>
    <div className="glass-card p-4 overflow-x-auto"><table className="w-full text-sm"><thead><tr><th className="text-left p-3">Metric</th><th className="text-right p-3">Development ({report.development.documents})</th><th className="text-right p-3">Held out ({report.heldOut.documents})</th></tr></thead><tbody>{rows.map(([name,key,format])=><tr key={key} className="border-t border-zinc-800"><td className="p-3">{name}</td><td className="p-3 text-right">{format(report.development[key])}</td><td className="p-3 text-right">{format(report.heldOut[key])}</td></tr>)}</tbody></table></div>
    <div className="glass-card p-5 text-sm text-zinc-400"><h2 className="font-semibold text-zinc-100 mb-2">Denominators and limitations</h2><p>Held-out field comparisons: {report.heldOut.fieldDenominator}. Evidence comparisons: {report.heldOut.evidenceDenominator}. Line-item count comparisons: {report.heldOut.lineItemDenominator}. OCR CER and WER: unmeasured. Public benchmark: unavailable in this run.</p></div>
  </div></main>
}
