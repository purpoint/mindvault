const fs=require('fs'),path=require('path'),os=require('os'),{execFileSync}=require('child_process')
const out=path.join(__dirname,'../server/tests/fixtures/tables');fs.mkdirSync(out,{recursive:true})
function pdf(text){const objs=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',`<< /Length ${Buffer.byteLength(text)} >>\nstream\n${text}\nendstream`,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];let s='%PDF-1.4\n',offsets=[];objs.forEach((o,i)=>{offsets.push(Buffer.byteLength(s));s+=`${i+1} 0 obj\n${o}\nendobj\n`});const x=Buffer.byteLength(s);s+=`xref\n0 6\n0000000000 65535 f \n${offsets.map(o=>`${String(o).padStart(10,'0')} 00000 n \n`).join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`;return s}
const manifest=[]
for(let i=0;i<6;i++){
 const split=i<3?'development':'heldOut',items=[{description:i%2?'Blue pens':'Office paper',quantity:i+1,unitPrice:3.5,lineTotal:(i+1)*3.5},{description:'Folders',quantity:2,unitPrice:4,lineTotal:8}]
 let stream='';const draw=(text,x,y)=>{stream+=`BT /F1 15 Tf ${x} ${y} Td (${text}) Tj ET\n`}
 const xs=[40,300,390,500];['Description','Qty','Price','Amount'].forEach((s,j)=>draw(s,xs[j],700))
 items.forEach((r,k)=>[r.description,String(r.quantity),r.unitPrice.toFixed(2),r.lineTotal.toFixed(2)].forEach((s,j)=>draw(s,xs[j],660-k*40)))
 draw('Subtotal',40,530);draw((items.reduce((n,r)=>n+r.lineTotal,0)).toFixed(2),500,530)
 const file=`table-${i}`,temp=path.join(os.tmpdir(),file+'.pdf');fs.writeFileSync(temp,pdf(stream));execFileSync('pdftoppm',['-q','-singlefile','-scale-to','1650','-png',temp,path.join(out,file)],{env:{...process.env,XDG_CACHE_HOME:os.tmpdir()},stdio:'ignore'});fs.unlinkSync(temp)
 manifest.push({file:file+'.png',split,items})
}
fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n')
