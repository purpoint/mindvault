const { fork } = require('child_process')
const path = require('path')
const crypto = require('crypto')
const Document = require('../models/Document.model')
const MAX_ATTEMPTS = 3
// One worker owns each MongoDB lease. A killed process cannot keep writing after recovery.
async function tick({ model=Document, spawn=fork, now=new Date() }={}) {
  await model.updateMany({attempts:{$exists:false}},{$set:{attempts:0}})
  await model.updateMany({ status:'processing', $or:[{leaseUntil:{$lt:now}},{leaseUntil:null}] }, { $set:{status:'uploaded',leaseToken:null} })
  await model.updateMany({status:'uploaded',attempts:{$gte:MAX_ATTEMPTS}},{$set:{status:'failed',failureReason:'Processing retry limit reached'}})
  const token=crypto.randomUUID(), timeout=Number(process.env.JOB_TIMEOUT_MS||300000)
  const doc=await model.findOneAndUpdate({status:'uploaded',attempts:{$lt:MAX_ATTEMPTS}},{$set:{status:'processing',leaseToken:token,leaseUntil:new Date(now.getTime()+timeout+30000)},$inc:{attempts:1}},{returnDocument:'after',sort:{createdAt:1}})
  if(!doc) return false
  await new Promise(resolve=>{
    const child=spawn(path.join(__dirname,'../workers/process.js'),[String(doc._id)],{stdio:'ignore'})
    const timer=setTimeout(()=>child.kill('SIGKILL'),timeout)
    child.once('error',()=>finish(false))
    child.once('exit',code=>finish(code===0))
    let finished=false
    async function finish(ok) {
      if(finished)return; finished=true;clearTimeout(timer)
      try {
        if(!ok) await model.updateOne({_id:doc._id,leaseToken:token,$or:[{failureReason:''},{failureReason:null}]},{$set:{failureReason:'Worker failed or exceeded execution limit'}})
        await model.updateOne({_id:doc._id,leaseToken:token},{$set:{status:ok?'completed':doc.attempts>=MAX_ATTEMPTS?'failed':'uploaded',leaseToken:null,leaseUntil:null}})
      } catch { console.error('Queue completion write failed; lease will recover') } finally {resolve()}
    }
  })
  return true
}
function startQueue() {
  let stopped=false
  const workers=Array.from({length:Math.max(1,Math.min(4,Number(process.env.MAX_CONCURRENT_JOBS||2)))},async()=>{
    while(!stopped) {try{await tick()}catch{console.error('Queue database operation failed')} await new Promise(r=>setTimeout(r,2000))}
  })
  return ()=>{stopped=true;return Promise.all(workers)}
}
module.exports={tick,startQueue}
