function distance(a,b){let row=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){const next=[i];for(let j=1;j<=b.length;j++)next[j]=Math.min(next[j-1]+1,row[j]+1,row[j-1]+Number(a[i-1]!==b[j-1]));row=next}return row[b.length]}
const text=s=>String(s||'').toLowerCase().replace(/\s+/g,' ').trim()
function ocrScore(annotation,regions,scaleX,scaleY){
 // Score only annotated text: assign recognized words to the reference line with greatest box overlap.
 // Unannotated headers/footers are excluded rather than counted as recognition insertions.
 const lines=annotation.valid_line.map(l=>({truth:text(l.words.map(w=>w.text).join(' ')),box:{x0:Math.min(...l.words.flatMap(w=>[w.quad.x1,w.quad.x2,w.quad.x3,w.quad.x4]))*scaleX,y0:Math.min(...l.words.flatMap(w=>[w.quad.y1,w.quad.y2,w.quad.y3,w.quad.y4]))*scaleY,x1:Math.max(...l.words.flatMap(w=>[w.quad.x1,w.quad.x2,w.quad.x3,w.quad.x4]))*scaleX,y1:Math.max(...l.words.flatMap(w=>[w.quad.y1,w.quad.y2,w.quad.y3,w.quad.y4]))*scaleY},words:[]}))
 for(const word of regions){const b=word.bbox;let best=null,score=0;for(const l of lines){const q=l.box,overlap=Math.max(0,Math.min(b.x1,q.x1)-Math.max(b.x0,q.x0))*Math.max(0,Math.min(b.y1,q.y1)-Math.max(b.y0,q.y0));const ratio=overlap/Math.max(1,(b.x1-b.x0)*(b.y1-b.y0));if(ratio>score&&ratio>=.25){best=l;score=ratio}}if(best)best.words.push(word)}
 let characters=0,words=0,charErrors=0,wordErrors=0
 for(const l of lines){const actual=text(l.words.sort((a,b)=>a.bbox.x0-b.bbox.x0).map(w=>w.text).join(' '));characters+=l.truth.length;words+=l.truth.split(' ').length;charErrors+=distance(l.truth,actual);wordErrors+=distance(l.truth.split(' '),actual?actual.split(' '):[])}
 return {characters,words,charErrors,wordErrors,cer:charErrors/characters,wer:wordErrors/words}
}
function referenceItems(a){const menu=a.gt_parse.menu;return (Array.isArray(menu)?menu:menu?[menu]:[]).filter(r=>r.nm&&r.price!=null).map(r=>({description:text(r.nm),lineTotal:money(r.price)})).filter(r=>Number.isFinite(r.lineTotal))}
function money(v){const s=String(v).replace(/[^\d,.\-]/g,'');return /^-?\d{1,3}([.,]\d{3})+$/.test(s)?Number(s.replace(/[.,]/g,'')):Number(s.replace(',','.'))}
function tableScore(truth,predicted){
 // Ordered dynamic-programming alignment minimizes description edit distance plus a total mismatch penalty.
 const n=truth.length,m=predicted.length,dp=Array.from({length:n+1},()=>Array(m+1).fill(0)),back=Array.from({length:n+1},()=>[])
 for(let i=1;i<=n;i++)dp[i][0]=i;for(let j=1;j<=m;j++)dp[0][j]=j
 for(let i=1;i<=n;i++)for(let j=1;j<=m;j++){const a=truth[i-1],b=predicted[j-1],d=distance(a.description,text(b.description))/Math.max(1,a.description.length,text(b.description).length),cost=d+Number(a.lineTotal!==b.lineTotal)*.5;const choices=[dp[i-1][j-1]+cost,dp[i-1][j]+1,dp[i][j-1]+1];dp[i][j]=Math.min(...choices);back[i][j]=choices.indexOf(dp[i][j])}
 let i=n,j=m,exactRows=0,exactCells=0
 while(i&&j){const move=back[i][j];if(move===0){const a=truth[--i],b=predicted[--j],desc=a.description===text(b.description),amount=a.lineTotal===b.lineTotal;exactRows+=Number(desc&&amount);exactCells+=Number(desc)+Number(amount)}else if(move===1)i--;else j--}
 return {expectedRows:n,predictedRows:m,exactRows,exactCells,expectedCells:n*2,rowPrecision:exactRows/(m||1),rowRecall:exactRows/(n||1),cellAccuracy:exactCells/(n*2||1)}
}
module.exports={ocrScore,referenceItems,tableScore,text}
