const test=require('node:test'),assert=require('node:assert/strict'),mongoose=require('mongoose'),{EventEmitter}=require('events')
const Document=require('../models/Document.model'),{tick}=require('../services/queue.service')
const integration=process.env.QUEUE_TEST_URI?test:test.skip
integration('real MongoDB claims once under contention and recovers expired leases',async()=>{
 await mongoose.connect(process.env.QUEUE_TEST_URI,{serverSelectionTimeoutMS:5000})
 const userId=new mongoose.Types.ObjectId(),doc=await Document.create({userId,filename:'synthetic.pdf',originalName:'synthetic.pdf',fileSize:20})
 let spawned=0
 const spawn=()=>{spawned++;const child=new EventEmitter();setTimeout(()=>child.emit('exit',0),50);return child}
 try{
 await Promise.all([tick({spawn}),tick({spawn})]);assert.equal(spawned,1)
 let saved=await Document.findById(doc._id);assert.equal(saved.status,'completed');assert.equal(saved.attempts,1)
 await Document.updateOne({_id:doc._id},{$set:{status:'processing',leaseToken:'dead-owner',leaseUntil:new Date(0)}})
 await tick({spawn});saved=await Document.findById(doc._id);assert.equal(saved.status,'completed');assert.equal(saved.attempts,2)
 await Document.updateOne({_id:doc._id},{$set:{status:'uploaded',attempts:2,failureReason:''}})
 await tick({spawn:()=>{const child=new EventEmitter();Document.updateOne({_id:doc._id},{$set:{failureReason:'OCR quality below minimum'}}).then(()=>child.emit('exit',1));return child}})
 saved=await Document.findById(doc._id);assert.equal(saved.status,'failed');assert.equal(saved.failureReason,'OCR quality below minimum')
 await Document.updateOne({_id:doc._id},{$set:{status:'uploaded',attempts:3}})
 await tick({spawn});saved=await Document.findById(doc._id);assert.equal(saved.status,'failed');assert.equal(spawned,2)
 }finally{await Document.deleteOne({_id:doc._id});await mongoose.disconnect()}
})

integration('durable worker processes an uploaded native PDF through MongoDB',async()=>{
 const fs=require('fs/promises'),path=require('path'),{fork}=require('child_process')
 await mongoose.connect(process.env.QUEUE_TEST_URI,{serverSelectionTimeoutMS:5000})
 const filename=`queue-test-${Date.now()}.pdf`,file=path.join(__dirname,'../uploads',filename)
 await fs.mkdir(path.dirname(file),{recursive:true})
 await fs.copyFile(path.join(__dirname,'../../client/public/samples/atlas-workshop.pdf'),file)
 const doc=await Document.create({userId:new mongoose.Types.ObjectId(),filename,originalName:'synthetic.pdf',fileSize:500})
 try {
 await tick({spawn:(module,args,options)=>fork(module,args,{...options,env:{...process.env,MONGO_URI:process.env.QUEUE_TEST_URI,PINECONE_API_KEY:'',PINECONE_INDEX:'',GROQ_API_KEY:''}})})
 const saved=await Document.findById(doc._id)
 assert.equal(saved.status,'completed');assert.equal(saved.pageCount,1);assert.match(saved.pages[0].text,/Atlas workshop/)
 }finally{await Document.deleteOne({_id:doc._id});await fs.rm(file,{force:true});await mongoose.disconnect()}
})
