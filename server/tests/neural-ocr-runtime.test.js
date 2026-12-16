const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs/promises'),path=require('path'),os=require('os'),{promisify}=require('util'),execFile=promisify(require('child_process').execFile),{createReader}=require('../services/neural-ocr-reader.service')
test('a missing interpreter exits during preview preparation and fails immediately',async()=>{
 const file=path.join(__dirname,'fixtures/invoice-scan.png'),m=await require('sharp')(file).metadata(),d={width:m.width,height:m.height},p={number:1,method:'ocr',coordinateSpace:'normalized-image',rotationDegrees:0,originalDimensions:d,preparedDimensions:d,normalizedDimensions:d,crop:{left:0,top:0,...d}},previous=process.env.NEURAL_OCR_PYTHON
 process.env.NEURAL_OCR_PYTHON=path.join(os.tmpdir(),'mindvault-missing-python-'+require('crypto').randomUUID())
 const reader=createReader()
 try{await assert.rejects(reader.recognize(file,p,'image/png',Date.now()+1000),/helper (?:unavailable|exited)/)}finally{reader.close();if(previous===undefined)delete process.env.NEURAL_OCR_PYTHON;else process.env.NEURAL_OCR_PYTHON=previous}
})
const live=process.env.RUN_NEURAL_OCR_TESTS==='1'?test:test.skip
live('production preflight validates exact neural runtime and model bytes',async()=>{
 const {stdout}=await execFile(process.env.NEURAL_OCR_PYTHON||'python3',[path.join(__dirname,'../native/neural-ocr.py'),'--check'],{timeout:10000,maxBuffer:16384});assert.equal(JSON.parse(stdout).ok,true)
})
live('a modified neural model is rejected before image inference',async()=>{
 const source=process.env.NEURAL_OCR_MODEL_DIR||path.join(__dirname,'../ocr-models/neural'),directory=await fs.mkdtemp(path.join(os.tmpdir(),'mindvault-neural-invalid-')),models=require('../native/models.json').models
 try{for(const [index,entry]of models.entries()){if(index===0){const bytes=await fs.readFile(path.join(source,entry.file));bytes[0]^=1;await fs.writeFile(path.join(directory,entry.file),bytes)}else await fs.symlink(path.join(source,entry.file),path.join(directory,entry.file))}
  await assert.rejects(execFile(process.env.NEURAL_OCR_PYTHON||'python3',[path.join(__dirname,'../native/neural-ocr.py'),'--check'],{env:{...process.env,NEURAL_OCR_MODEL_DIR:directory},timeout:10000,maxBuffer:16384}),error=>/model hash\/size mismatch/.test(error.stderr))
 }finally{await fs.rm(directory,{recursive:true,force:true})}
})
