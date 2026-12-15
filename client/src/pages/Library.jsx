import { useEffect, useState, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/auth-context'
import api from '../services/api'
import EvidencePreview from '../components/EvidencePreview'

const label = key => key.replace(/([A-Z])/g, ' $1').replace(/^./, c => c.toUpperCase())
export default function Library() {
  const { user, loading } = useAuth()
  const navigate = useNavigate()
  const [documents,setDocuments] = useState([])
  const [selected,setSelected] = useState(null)
  const [page,setPage] = useState(1)
  const [evidence,setEvidence] = useState(null)
  const [aligned,setAligned] = useState(false)
  const opening=useRef(null)
  const [preview,setPreview] = useState(null)
  const [error,setError] = useState('')
  const [busy,setBusy] = useState(false)
  const selectedId=selected?._id
  useEffect(() => { if (!loading && !user) navigate('/login') }, [loading,user,navigate])
  useEffect(() => {
    if (!user) return
    const controller=new AbortController()
    let timer
    const refresh=async()=>{
      try {
        const {data}=await api.get('/api/upload',{signal:controller.signal})
        if(controller.signal.aborted) return
        setDocuments(data.documents)
        if(data.documents.some(doc=>['uploaded','processing'].includes(doc.status))) timer=setTimeout(refresh,3000)
      } catch { if(!controller.signal.aborted) setError('Could not load documents') }
    }
    refresh()
    return ()=>{controller.abort();clearTimeout(timer)}
  },[user])
  useEffect(()=>{
    if(!selectedId||!['uploaded','processing'].includes(selected.status)) return
    const controller=new AbortController()
    const timer=setInterval(async()=>{
      try {
        const {data}=await api.get(`/api/upload/${selectedId}`,{signal:controller.signal})
        if(!controller.signal.aborted) setSelected(data.document)
      } catch { /* Next polling interval can retry. */ }
    },3000)
    return ()=>{controller.abort();clearInterval(timer)}
  },[selectedId,selected?.status])
  useEffect(() => {
    if (!selectedId) return
    const controller=new AbortController()
    let oldUrl = ''
    api.get(`/api/upload/${selectedId}/file`,{responseType:'blob',signal:controller.signal}).then(({data}) => { if(controller.signal.aborted) return; oldUrl=URL.createObjectURL(data); setPreview({id:selectedId,url:oldUrl}) }).catch(() => {if(!controller.signal.aborted) setError('Preview unavailable')})
    return () => { controller.abort(); if (oldUrl) URL.revokeObjectURL(oldUrl); setPreview(null) }
  },[selectedId])
  async function open(doc) {
    opening.current?.abort()
    const controller=new AbortController(); opening.current=controller
    setError(''); setPage(1); setEvidence(null); setAligned(false)
    try { const {data}=await api.get(`/api/upload/${doc._id}`,{signal:controller.signal}); if(!controller.signal.aborted) setSelected(data.document) }
    catch { if(!controller.signal.aborted) setError('Could not open document') }
  }
  useEffect(()=>()=>opening.current?.abort(),[])
  function focusEvidence(citation) { setPage(citation.page); setEvidence(citation); setAligned(true) }
  async function correct(key,value) {
    if (!selected) return
    try { const {data}=await api.patch(`/api/upload/${selected._id}/review`,{key,value:value===''?null:value}); setSelected(data.document) }
    catch { setError('Could not save correction') }
  }
  async function correctItem(itemIndex,itemField,value) {
    try { const {data}=await api.patch(`/api/upload/${selected._id}/review`,{itemIndex,itemField,value:value===''?null:value}); setSelected(data.document) }
    catch { setError('Could not save line item correction') }
  }
  async function completeReview() {
    try { const {data}=await api.patch(`/api/upload/${selected._id}/review`,{reviewStatus:'reviewed'}); setSelected(data.document) }
    catch { setError('Could not complete review') }
  }
  async function exportFile(format) {
    try {
      const {data}=await api.get(`/api/upload/${selected._id}/export/${format}`,{responseType:'blob'})
      const url=URL.createObjectURL(data), a=document.createElement('a'); a.href=url; a.download=`${selected.originalName}.${format}`; a.click(); URL.revokeObjectURL(url)
    } catch { setError('Export failed') }
  }
  async function remove() {
    if (!selected || busy) return
    setBusy(true)
    try { await api.delete(`/api/upload/${selected._id}`); setDocuments(items=>items.filter(d=>d._id!==selected._id)); setSelected(null) }
    catch { setError('Delete failed. Please retry.') }
    finally { setBusy(false) }
  }
  const source=selected?.pages?.find(p=>p.number===page)
  const fields=selected?.extraction?.fields || {}
  return <main className="min-h-screen px-4 py-6 md:px-8 bg-[#0a0a0f] text-zinc-100">
    <nav className="flex flex-wrap gap-4 items-center mb-8 text-sm"><Link to="/dashboard" className="text-violet-300">← Dashboard</Link><h1 className="text-2xl font-bold mr-auto">Document intelligence</h1><Link to="/upload" className="rounded-lg bg-violet-700 px-4 py-2">Upload document</Link><Link to="/chat">Chat</Link></nav>
    {error && <p role="alert" className="mb-4 rounded-lg bg-red-950 p-3 text-red-200">{error}</p>}
    <div className="grid lg:grid-cols-[280px_minmax(0,1fr)] gap-5">
      <aside className="glass-card p-4 h-fit"><h2 className="font-semibold mb-3">Documents ({documents.length})</h2>
        {documents.length===0 ? <p className="text-zinc-400 text-sm">No documents yet. Upload a PDF or image to begin.</p> : documents.map(doc=><button key={doc._id} onClick={()=>open(doc)} className={`w-full text-left rounded-lg p-3 mb-2 border ${selected?._id===doc._id?'border-violet-500':'border-zinc-800'} hover:border-violet-500`}>
          <span className="block truncate font-medium">{doc.originalName}</span><span className="block text-xs text-zinc-400 mt-1">{doc.classification?.type?.replace('_',' ') || 'Pending'} · {doc.status} · {doc.pageCount || '—'} pages</span><span className="block text-xs text-zinc-500 mt-1">Review: {doc.reviewStatus}{doc.failureReason?` · ${doc.failureReason}`:''}</span>
        </button>)}
      </aside>
      <section className="min-w-0">{!selected ? <div className="glass-card p-10 text-center text-zinc-400">Select a document to inspect its source and extracted fields.</div> : <div className="space-y-5">
        <header className="glass-card p-5 flex flex-wrap gap-3 items-start justify-between"><div><h2 className="text-xl font-semibold break-all">{selected.originalName}</h2><p className="text-sm text-zinc-400 mt-1">{selected.classification?.type?.replace('_',' ') || 'Unclassified'} · {selected.status} · {selected.pageCount} pages · {selected.reviewStatus}</p>{selected.ragStatus==='failed'&&<p className="text-amber-300 text-sm">Chat indexing failed: {selected.ragFailureReason}</p>}</div><div className="flex flex-wrap gap-2"><button onClick={()=>exportFile('json')} className="pill">JSON</button><button onClick={()=>exportFile('csv')} className="pill">CSV</button><button onClick={remove} disabled={busy||selected.status==='processing'} className="pill text-red-300">Delete</button></div></header>
        {selected.status==='failed' ? <p className="glass-card p-4 text-red-200">{selected.failureReason}</p> : <div className="grid xl:grid-cols-2 gap-5">
          <div className="space-y-4"><div className="glass-card p-4"><div className="flex justify-between items-center mb-3"><h3 className="font-semibold">Source document</h3><label className="text-sm">Page <select aria-label="Source page" value={page} onChange={e=>{setPage(Number(e.target.value));setEvidence(null)}} className="bg-zinc-900 p-1 rounded ml-1">{selected.pages?.map(p=><option key={p.number} value={p.number}>{p.number}</option>)}</select></label></div><div className="flex gap-3 mb-3 text-sm"><button className="pill" onClick={()=>setAligned(false)}>Original source</button><button className="pill" onClick={()=>setAligned(true)}>Aligned OCR preview</button></div>{aligned ? (source?.method==='ocr'?<EvidencePreview key={`${selected._id}-${page}`} documentId={selected._id} page={source} evidence={evidence}/>:<p role="status">This page uses embedded text. Verify the citation in the page text or original source.</p>) : preview?.id===selected._id && (selected.mimeType==='application/pdf'?<iframe title="Document preview" src={`${preview.url}#page=${page}`} className="w-full h-96 rounded bg-white"/>:<img src={preview.url} alt="Uploaded document" className="max-h-96 mx-auto"/>)}<p className="text-xs text-zinc-500 mt-2">{source?.method==='ocr'?'OCR text':'Embedded text'}</p></div><div className="glass-card p-4"><h3 className="font-semibold mb-2">Extracted source text · page {page}</h3><pre className="whitespace-pre-wrap break-words text-sm text-zinc-300 max-h-80 overflow-auto">{source?.text || 'No text available'}</pre></div></div>
          <div className="space-y-4"><div className="glass-card p-4"><h3 className="font-semibold mb-3">Structured fields</h3>{Object.keys(fields).length===0?<p className="text-zinc-400 text-sm">No schema for this document type.</p>:Object.entries(fields).map(([key,value])=><div key={key} className="border-t border-zinc-800 py-3"><label className="block text-sm font-medium mb-1" htmlFor={`field-${key}`}>{label(key)} {value==null&&<span className="text-amber-300 text-xs">Missing</span>}</label><input id={`field-${key}`} key={`${selected._id}-${key}-${selected.corrections?.[key]}`} defaultValue={selected.corrections?.[key]??value??''} onBlur={e=>{if(e.target.value!==String(selected.corrections?.[key]??value??'')) correct(key,e.target.value)}} className="w-full rounded bg-zinc-900 border border-zinc-700 p-2 text-sm"/><p className="text-xs text-zinc-500 mt-1">Original: {value??'missing'}{selected.extraction?.evidence?.[key]&&<> · <button className="text-violet-300" aria-label={`Show ${label(key)} evidence`} onClick={()=>focusEvidence(selected.extraction.evidence[key])}>Page {selected.extraction.evidence[key].page}: {selected.extraction.evidence[key].text}</button></>}</p></div>)}<button onClick={completeReview} className="mt-3 rounded bg-violet-700 px-4 py-2 text-sm">Mark reviewed</button></div>
            <div className="glass-card p-4"><h3 className="font-semibold mb-2">Validation and classification</h3><p className="text-xs text-zinc-400 mb-2">Evidence: {selected.classification?.evidence?.join(', ')||'None'}</p>{selected.extraction?.warnings?.length?selected.extraction.warnings.map((w,i)=><p key={i} className="text-amber-300 text-sm">{w}</p>):<p className="text-zinc-400 text-sm">No validation warnings</p>}</div>
            <div className="glass-card p-4 overflow-x-auto"><h3 className="font-semibold mb-2">Line items</h3>{selected.extraction?.lineItems?.length?<table className="text-sm w-full"><thead><tr>{['Description','Qty','Unit price','Total','Page'].map(h=><th key={h} className="text-left p-2">{h}</th>)}</tr></thead><tbody>{selected.extraction.lineItems.map((item,i)=><tr key={i} className="border-t border-zinc-800">{['description','quantity','unitPrice','lineTotal'].map(key=><td key={key} className="p-1"><input aria-label={`${key} for row ${i+1}`} className="w-24 bg-zinc-900 p-1 rounded border border-zinc-700" defaultValue={selected.corrections?.lineItems?.[i]?.[key]??item[key]??''} onBlur={e=>{if(e.target.value!==String(selected.corrections?.lineItems?.[i]?.[key]??item[key]??'')) correctItem(i,key,e.target.value)}}/></td>)}<td><button className="text-violet-300" aria-label={`Show row ${i+1} evidence`} onClick={()=>focusEvidence(item.evidence)}>Page {item.evidence.page}</button></td></tr>)}</tbody></table>:<p className="text-zinc-400 text-sm">No supported line-item table detected.</p>}</div></div></div>}
      </div>}</section>
    </div>
  </main>
}
