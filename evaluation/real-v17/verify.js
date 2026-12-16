const fs=require('fs'),path=require('path'),crypto=require('crypto')
const hash=b=>crypto.createHash('sha256').update(b).digest('hex')
function verify(){for(const [file,digest]of Object.entries(require('./freeze.json').hashes))if(hash(fs.readFileSync(path.join(__dirname,'../..',file)))!==digest)throw Error('Frozen source changed: '+file)}
function verifyModels(){verify();for(const [name,entry]of Object.entries(require('./models.json').models)){const bytes=fs.readFileSync(path.join(process.env.NATIVE_TESSDATA_DIR||path.join(__dirname,'../.cache/ocr-best'),name+'.traineddata'));if(bytes.length!==entry.bytes||hash(bytes)!==entry.sha256)throw Error('Wrong native model '+name)}}
module.exports={verify,verifyModels}
