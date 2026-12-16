if(process.env.NODE_ENV!=='test') require('dotenv').config({path:require('path').join(__dirname,'../.env')})
const mongoose=require('mongoose')
setTimeout(()=>process.exit(1),Number(process.env.JOB_TIMEOUT_MS||300000)).unref()
async function main(){
  await mongoose.connect(process.env.MONGO_URI)
  await require('../services/processor.service').processDocument(process.argv[2])
}
main().then(()=>process.exit(0)).catch(()=>process.exit(1))
