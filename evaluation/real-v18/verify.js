const fs=require('fs'),path=require('path'),crypto=require('crypto'),hash=b=>crypto.createHash('sha256').update(b).digest('hex')
function verify(){for(const [file,digest]of Object.entries(require('./freeze.json').hashes))if(hash(fs.readFileSync(path.join(__dirname,'../..',file)))!==digest)throw Error('Frozen source changed '+file)}
module.exports={verify,hash}
