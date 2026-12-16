import { Link } from 'react-router-dom'
import report from '../data/benchmark.json'
import RealReceiptEvaluation from './RealReceiptEvaluation'
import AcceptedReceiptEvaluation from './AcceptedReceiptEvaluation'
import NativeReceiptEvaluation from './NativeReceiptEvaluation'
import NeuralReceiptEvaluation from './NeuralReceiptEvaluation'
import recoveryReport from '../data/real-v2-results.json'
import precisionReport from '../data/real-v3-results.json'
import evidenceReport from '../data/real-v5-results.json'
import noisyReport from '../data/real-v6-results.json'
import punctuationReport from '../data/real-v7-results.json'
import wrappingReport from '../data/real-v8-results.json'
import rejectedReport from '../data/real-v4-results.json'
import tables from '../data/table-results.json'
import publicReport from '../data/public-results.json'
import ocr from '../data/ocr-results.json'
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
    <div className="glass-card p-5 text-sm text-amber-200">The classification and extraction numbers come from generated text with supported label patterns. The OCR check uses one synthetic image through three paths. Neither benchmark estimates production accuracy. A separate public annotation benchmark is shown below.</div>
    <div className="glass-card p-4 overflow-x-auto"><table className="w-full text-sm"><thead><tr><th className="text-left p-3">Metric</th><th className="text-right p-3">Development ({report.development.documents})</th><th className="text-right p-3">Held out ({report.heldOut.documents})</th></tr></thead><tbody>{rows.map(([name,key,format])=><tr key={key} className="border-t border-zinc-800"><td className="p-3">{name}</td><td className="p-3 text-right">{format(report.development[key])}</td><td className="p-3 text-right">{format(report.heldOut[key])}</td></tr>)}</tbody></table></div>
    <div className="glass-card p-5"><h2 className="font-semibold">Public CORD annotated-text benchmark</h2><p className="text-sm text-zinc-400 mb-3">50 development receipts and 50 held-out receipts. Annotated words and geometry, supplied receipt type; OCR recognition unmeasured. CC BY 4.0, NAVER Clova.</p><table className="text-sm w-full"><thead><tr><th className="text-left">Split</th><th>Baseline</th><th>Improved</th><th>Comparisons</th></tr></thead><tbody>{Object.entries(publicReport.partitions).map(([name,p])=><tr key={name}><td>{name}</td><td className="text-center">{pct(p.baseline.accuracy)}</td><td className="text-center">{pct(p.improved.accuracy)}</td><td className="text-center">{p.improved.comparisons}</td></tr>)}</tbody></table><p className="text-xs text-zinc-400 mt-2">Total and tax only. Both methods use the same inputs and corrected reference normalization. Previously inspected test receipts are excluded.</p></div>
    <AcceptedReceiptEvaluation />
    <NativeReceiptEvaluation />
    <NeuralReceiptEvaluation />
    <details className="glass-card p-3"><summary className="cursor-pointer text-sm text-zinc-400">Rejected word-join candidate — neutral noisy held-out result</summary><p className="text-sm text-amber-200">The previous train400–431 cohort stayed at 4/51 exact noisy rows for both methods. It was promoted to development only after rejection.</p></details>
    <details className="glass-card p-3"><summary className="cursor-pointer text-sm text-zinc-400">Earlier wrapped-name candidate — neutral noisy held-out result</summary><RealReceiptEvaluation report={wrappingReport} focusNoise title="Noisy receipt candidate — not accepted" /><p className="text-sm text-amber-200">The earlier train200–215 cohort stayed at 0/33 exact noisy rows for both methods.</p></details>
    <details className="glass-card p-3"><summary className="cursor-pointer text-sm text-zinc-400">Punctuation candidate — neutral noisy held-out result</summary><RealReceiptEvaluation report={punctuationReport} focusNoise title="Neutral punctuation candidate — not accepted" /><p className="text-sm text-amber-200">Noisy precision remained 2/14. These train0–15 receipts were then promoted to development.</p></details>
    <details className="glass-card p-3"><summary className="cursor-pointer text-sm text-zinc-400">Previous noisy candidate — no held-out gain</summary><RealReceiptEvaluation report={noisyReport} focusNoise title="Neutral candidate — not accepted" /><p className="text-sm text-amber-200">Both methods found zero exact noisy rows. These receipts were promoted to development before the next fresh evaluation.</p></details>
    <details className="glass-card p-3"><summary className="cursor-pointer text-sm text-zinc-400">Previous table repair experiment — different held-out receipts</summary><RealReceiptEvaluation report={evidenceReport} title="Receipt table repair" /><p className="text-sm text-zinc-400">The original development cell score recovered from 50.0% to 52.3%, exceeding the pre-regression 50.8%.</p></details>
    <details className="glass-card p-3"><summary className="cursor-pointer text-sm text-zinc-400">Rejected confidence-filter experiment</summary><RealReceiptEvaluation report={rejectedReport} title="Rejected candidate — not shipped" /><p className="text-sm text-amber-200">Two cases lost amount-only cells despite aggregate gains. The final method retains uncertain names.</p></details>
    <details className="glass-card p-3"><summary className="cursor-pointer text-sm text-zinc-400">Previous precision experiment — different held-out receipts</summary><RealReceiptEvaluation report={precisionReport} title="Receipt precision" /><p className="text-sm text-amber-200">That experiment improved development precision, showed no held-out gain and regressed development cell accuracy from 50.8% to 50.0%.</p></details>
    <details className="glass-card p-3"><summary className="cursor-pointer text-sm text-zinc-400">Previous receipt recovery experiment — different held-out receipts</summary><RealReceiptEvaluation report={recoveryReport} title="Receipt recovery" /><p className="text-sm text-amber-200">Recovery reduced rejections but increased false-positive rows on that held-out subset.</p></details>
    <details className="glass-card p-3"><summary className="cursor-pointer text-sm text-zinc-400">Previous real-image experiment — different held-out receipts</summary><RealReceiptEvaluation /></details>
    <div className="glass-card p-4 overflow-x-auto"><h2 className="font-semibold p-2">Synthetic OCR check</h2><table className="w-full text-sm"><thead><tr>{['Input','CER','WER','Latency'].map(h=><th key={h} className="text-left p-2">{h}</th>)}</tr></thead><tbody>{ocr.results.map(r=><tr key={r.file} className="border-t border-zinc-800"><td className="p-2">{r.file}, page {r.page+1}</td><td className="p-2">{r.cer?.toFixed(3)??'Failed'}</td><td className="p-2">{r.wer?.toFixed(3)??'Failed'}</td><td className="p-2">{r.latencyMs.toFixed(1)} ms</td></tr>)}</tbody></table><p className="text-xs text-zinc-400 p-2">All three paths reuse one generated invoice image; language assets were cached. CER and WER use edit distance over the 43-character, 6-word reference.</p></div>
    <div className="glass-card p-5"><h2 className="font-semibold">Synthetic OCR tables</h2><p className="text-sm text-zinc-400">Six clean generated images sharing one four-column layout; three development and three held out. Each split contains six rows (24 cells).</p>{Object.entries(tables.partitions).map(([name,p])=><p className="text-sm mt-2" key={name}>{name}: row precision {pct(p.rowPrecision)}, row recall {pct(p.rowRecall)}, cell accuracy {pct(p.cellAccuracy)}, processing failures {p.failures}.</p>)}<p className="text-xs text-zinc-400 mt-2">Real-image results are reported separately; these synthetic fixtures cover a clean layout only.</p></div>
    <div className="glass-card p-5 text-sm text-zinc-400"><h2 className="font-semibold text-zinc-100 mb-2">Denominators and limitations</h2><p>Held-out field comparisons: {report.heldOut.fieldDenominator}. Evidence comparisons: {report.heldOut.evidenceDenominator}. Line-item count comparisons: {report.heldOut.lineItemDenominator}. The annotated-text benchmark excludes OCR; real-image metrics are shown separately above.</p></div>
  </div></main>
}
