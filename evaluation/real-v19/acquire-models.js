const fs=require('fs/promises'),path=require('path'),crypto=require('crypto'),{promisify}=require('util'),execFile=promisify(require('child_process').execFile)
async function acquire(){const manifest=require('./models.json'),directory=process.env.NEURAL_OCR_MODEL_DIR||path.resolve(__dirname,'../.cache/neural-models'),python=process.env.NEURAL_OCR_PYTHON||'/private/tmp/mindvault-neural-ocr-env/bin/python';await fs.mkdir(directory,{recursive:true})
 const {stdout}=await execFile(python,['-c','import rapidocr,pathlib; print(pathlib.Path(rapidocr.__file__).parent / "models")'],{timeout:10000,maxBuffer:16384}),bundled=stdout.trim()
 for(const model of manifest.models){const target=path.join(directory,model.file),valid=b=>b.length===model.bytes&&crypto.createHash('sha256').update(b).digest('hex')===model.sha256
  try{if(valid(await fs.readFile(target)))continue}catch(e){if(e.code!=='ENOENT')throw e}
  let bytes;try{const b=await fs.readFile(path.join(bundled,model.file));if(valid(b))bytes=b}catch(e){if(e.code!=='ENOENT')throw e}
  const temporary=target+'.'+process.pid+'.tmp'
  try{if(bytes)await fs.writeFile(temporary,bytes,{flag:'wx'});else await execFile('curl',['--fail','--location','--connect-timeout','10','--max-time','60',model.url,'--output',temporary],{timeout:65000,maxBuffer:16384})
   if(!valid(await fs.readFile(temporary)))throw Error('Neural model hash/size mismatch: '+model.file);await fs.rename(temporary,target)
  }finally{await fs.rm(temporary,{force:true})}
  console.log('Verified neural model',model.file)
 }
}
if(require.main===module)acquire().catch(e=>{console.error(e);process.exitCode=1});module.exports={acquire}
