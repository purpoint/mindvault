import { useEffect, useState } from 'react'
import api from '../services/api'
import { evidenceBoxes } from '../utils/evidence'

// Image and rectangles share the exact OCR frame at every viewport size.
export default function EvidencePreview({ documentId, page, evidence }) {
  const [image,setImage]=useState('')
  const [state,setState]=useState('loading')
  useEffect(()=>{
    const controller=new AbortController()
    let url=''
    api.get(`/api/upload/${documentId}/pages/${page.number}/preview`,{responseType:'blob',signal:controller.signal}).then(({data})=>{
      if(controller.signal.aborted) return
      url=URL.createObjectURL(data)
      const probe=new Image()
      probe.onload=()=>{
        if(controller.signal.aborted) return
        if(probe.naturalWidth!==page.normalizedDimensions?.width||probe.naturalHeight!==page.normalizedDimensions?.height) { setState('unavailable'); return }
        setImage(url); setState('ready')
      }
      probe.onerror=()=>{if(!controller.signal.aborted) setState('unavailable')}
      probe.src=url
    }).catch(()=>{if(!controller.signal.aborted) setState('unavailable')})
    return ()=>{controller.abort();if(url) URL.revokeObjectURL(url)}
  },[documentId,page])
  const boxes=evidenceBoxes(page,evidence)
  if(state!=='ready') return <p role="status" className="text-sm text-zinc-400">{state==='loading'?'Loading aligned OCR preview…':'Aligned preview unavailable. Use the original source and page text.'}</p>
  const {width,height}=page.normalizedDimensions
  return <div>
    <svg role="img" aria-label="Aligned OCR evidence preview" viewBox={`0 0 ${width} ${height}`} className="w-full max-h-[600px] bg-white" data-testid="evidence-preview">
      <image href={image} width={width} height={height}/>
      {boxes.map((b,i)=><rect key={i} data-testid="evidence-box" x={b.x0} y={b.y0} width={b.x1-b.x0} height={b.y1-b.y0} fill="rgba(250,204,21,0.3)" stroke="#b45309" strokeWidth="2"/>)}
    </svg>
    <p role="status" className="text-xs text-zinc-400 mt-2">{evidence?(boxes.length?'Selected evidence highlighted in the aligned OCR page.':'Exact location unavailable or ambiguous. Use the page text to verify this citation.'):'Select a field or line item citation to highlight its evidence.'}</p>
  </div>
}
