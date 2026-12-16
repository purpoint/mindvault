const fs=require('fs/promises'),path=require('path'),{execFileSync}=require('child_process')
const {checkFreeze}=require('./development')
const dir=path.join(__dirname,'../.cache/receipts')
async function acquire(){
 checkFreeze()
 await fs.mkdir(dir,{recursive:true})
 const source=path.join(dir,'cord-train-2.parquet'),spec=require('./parquet-source.json')
 try{await fs.access(source)}catch{execFileSync('curl',['--location','--fail','--retry','2','--output',source,spec.url],{stdio:'inherit'})}
 execFileSync(process.env.MINDVAULT_EVAL_PYTHON||'python3',[path.join(__dirname,'acquire-parquet.py')],{stdio:'inherit'})
}
if(require.main===module)acquire().catch(e=>{console.error(e);process.exitCode=1})
module.exports={acquire,dir}
