// Deliberately never loads .env or production credentials. Worker inherits this environment.
process.env.NODE_ENV='test'
process.env.JWT_SECRET='mindvault-disposable-e2e-secret-never-use-in-production'
for(const key of ['PINECONE_API_KEY','PINECONE_INDEX','PINECONE_INDEX_NAME','GROQ_API_KEY','OPENAI_API_KEY','ENABLE_GROQ_EXTRACTION','ENABLE_NATIVE_RECEIPT_OCR','ENABLE_NEURAL_RECEIPT_OCR']) process.env[key]=''
if(process.env.E2E_NEURAL_OCR==='1')process.env.ENABLE_NEURAL_RECEIPT_OCR='true'
process.env.API_WRITE_LIMIT='500';process.env.API_READ_LIMIT='1000';process.env.QUERY_LIMIT='500'
process.env.CLIENT_ORIGIN='http://127.0.0.1:5188'
const fs=require('fs/promises'),os=require('os'),path=require('path'),mongoose=require('mongoose')
const uri=process.env.E2E_MONGO_URI||'mongodb://127.0.0.1:27028/mindvault_e2e_local'
// Drop only this explicitly disposable local namespace, never a production database.
if(!/^mongodb:\/\/(127\.0\.0\.1|localhost):\d+\/mindvault_e2e_[a-z0-9_]+$/.test(uri)) throw new Error('E2E requires a disposable local mindvault_e2e_* database')
async function main(){
 process.env.MONGO_URI=uri
 process.env.UPLOAD_DIR=await fs.mkdtemp(path.join(os.tmpdir(),'mindvault-e2e-'))
 await mongoose.connect(uri)
 await mongoose.connection.dropDatabase()
 const app=require('../app').createApp()
 const stop=require('../services/queue.service').startQueue()
 const server=app.listen(5051,'127.0.0.1')
 let closing=false
 async function close(){if(closing)return;closing=true;server.close();await stop();await mongoose.connection.dropDatabase();await mongoose.disconnect();await fs.rm(process.env.UPLOAD_DIR,{recursive:true,force:true});process.exit(0)}
 process.on('SIGTERM',close);process.on('SIGINT',close)
}
main().catch(error=>{console.error(error.message);process.exit(1)})
