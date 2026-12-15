const path=require('path')
module.exports={uploadDir:path.resolve(process.env.UPLOAD_DIR||path.join(__dirname,'../uploads'))}
