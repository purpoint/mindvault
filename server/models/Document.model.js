const mongoose = require('mongoose')
const documentSchema = new mongoose.Schema({
  userId:{ type:mongoose.Schema.Types.ObjectId, ref:'User', required:true, index:true },
  filename:{ type:String, required:true },
  originalName:{ type:String, required:true },
  fileSize:{ type:Number, required:true },
  mimeType:{ type:String, default:'' },
  status:{ type:String, enum:['uploaded','processing','completed','failed'], default:'uploaded' },
  attempts:{type:Number,default:0},
  leaseToken:{type:String,default:null},
  leaseUntil:{type:Date,default:null},
  extractionMode:{type:String,enum:['offline','groq'],default:'offline'},
  pageCount:{ type:Number, default:0 },
  pages:{ type:[mongoose.Schema.Types.Mixed], default:[] },
  metadata:{ type:mongoose.Schema.Types.Mixed, default:{} },
  classification:{ type:mongoose.Schema.Types.Mixed, default:null },
  extraction:{ type:mongoose.Schema.Types.Mixed, default:null },
  corrections:{ type:mongoose.Schema.Types.Mixed, default:{} },
  reviewStatus:{ type:String, enum:['unreviewed','in_review','reviewed'], default:'unreviewed' },
  chunkCount:{ type:Number, default:0 },
  ragStatus:{ type:String, enum:['unavailable','ready','failed'], default:'unavailable' },
  ragFailureReason:{ type:String, default:'' },
  summary:{ type:String, default:'' },
  failureReason:{ type:String, default:'' }
}, { timestamps:true })
documentSchema.index({status:1,createdAt:1})
documentSchema.index({status:1,leaseUntil:1})
module.exports = mongoose.model('Document', documentSchema)
