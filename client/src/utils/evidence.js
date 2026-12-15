const normalize = text => String(text || '').normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim()
export function validBox(box, size) {
  return box && size && [box.x0,box.y0,box.x1,box.y1,size.width,size.height].every(Number.isFinite) && box.x0>=0 && box.y0>=0 && box.x1>box.x0 && box.y1>box.y0 && box.x1<=size.width && box.y1<=size.height
}
export function evidenceBoxes(page, evidence) {
  if (page?.method!=='ocr'||page.coordinateSpace!=='normalized-image'||!evidence||evidence.page!==page.number) return []
  const size=page.normalizedDimensions
  if (evidence.bbox) return validBox(evidence.bbox,size)?[evidence.bbox]:[]
  const regions=page.regions || [], words=regions.map(r=>normalize(r.text))
  const text=words.join(' '), citation=normalize(evidence.text)
  if (!citation) return []
  const matches=[]
  for(let at=text.indexOf(citation);at!==-1;at=text.indexOf(citation,at+1)) {
    const end=at+citation.length
    if((at===0||!/[\p{L}\p{N}]/u.test(text[at-1]))&&(end===text.length||!/[\p{L}\p{N}]/u.test(text[end]))) matches.push([at,end])
  }
  if(matches.length!==1) return []
  let offset=0
  const boxes=[]
  for(let i=0;i<words.length;i++) {
    const end=offset+words[i].length
    if(offset<matches[0][1]&&end>matches[0][0]) {
      if(!validBox(regions[i].bbox,size)) return []
      boxes.push(regions[i].bbox)
    }
    offset=end+1
  }
  return boxes
}
