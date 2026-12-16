const fs=require('fs/promises'),path=require('path'),crypto=require('crypto')
async function acquire(){const directory=process.env.NATIVE_TESSDATA_DIR||path.join(__dirname,'../ocr-models');await fs.mkdir(directory,{recursive:true})
 for(const [name,model]of Object.entries(require('../config/native-ocr-models.json').models)){
  const target=path.join(directory,name+'.traineddata'),valid=b=>b.length===model.bytes&&crypto.createHash('sha256').update(b).digest('hex')===model.sha256
  try{if(valid(await fs.readFile(target)))continue}catch(error){if(error.code!=='ENOENT')throw error}
  const response=await fetch(model.url,{signal:AbortSignal.timeout(60000)});if(!response.ok)throw Error('Model download failed: '+response.status)
  const bytes=Buffer.from(await response.arrayBuffer());if(!valid(bytes))throw Error('Model size/hash mismatch: '+name)
  const temporary=target+'.'+process.pid+'.tmp';try{await fs.writeFile(temporary,bytes,{flag:'wx'});await fs.rename(temporary,target)}finally{await fs.rm(temporary,{force:true})}
  console.log('Verified model',name)
 }
}
if(require.main===module)acquire().catch(e=>{console.error(e);process.exitCode=1});module.exports={acquire}
