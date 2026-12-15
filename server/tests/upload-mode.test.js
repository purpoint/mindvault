const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('fs/promises'),os=require('os'),path=require('path')
const Document=require('../models/Document.model'),{uploadDocument}=require('../controllers/upload.controller')
test('optional Groq upload fails before queueing when its API key is absent',async t=>{
 const oldFlag=process.env.ENABLE_GROQ_EXTRACTION,oldKey=process.env.GROQ_API_KEY
 process.env.ENABLE_GROQ_EXTRACTION='true';delete process.env.GROQ_API_KEY
 const directory=await fs.mkdtemp(path.join(os.tmpdir(),'mindvault-mode-test-')),file=path.join(directory,'scan.png')
 await fs.copyFile(path.join(__dirname,'fixtures/invoice-scan.png'),file)
 const create=t.mock.method(Document,'create',async()=>{throw Error('must not enqueue')})
 const res={status(code){this.code=code;return this},json(body){this.body=body;return this}}
 try{
  await uploadDocument({file:{path:file,mimetype:'image/png',filename:'scan.png',originalname:'scan.png',size:100},body:{extractionMode:'groq'},user:{id:'test'}},res)
  assert.equal(res.code,400);assert.equal(res.body.code,'UNAVAILABLE_MODE');assert.match(res.body.message,/unavailable/);assert.equal(create.mock.calls.length,0)
  await assert.rejects(fs.access(file))
 }finally{
  await fs.rm(directory,{recursive:true,force:true})
  if(oldFlag===undefined)delete process.env.ENABLE_GROQ_EXTRACTION;else process.env.ENABLE_GROQ_EXTRACTION=oldFlag
  if(oldKey===undefined)delete process.env.GROQ_API_KEY;else process.env.GROQ_API_KEY=oldKey
 }
})
