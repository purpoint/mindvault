const multer = require('multer')
const path = require('path')
const crypto = require('crypto')
const { detectType } = require('../services/intelligence.service')
const storage = multer.diskStorage({
  destination: require('../config/storage').uploadDir,
  filename: (req, file, cb) => cb(null, crypto.randomUUID() + path.extname(file.originalname).toLowerCase())
})
const allowed = new Set(['application/pdf','image/png','image/jpeg'])
const upload = multer({ storage, limits:{ fileSize:Number(process.env.MAX_UPLOAD_MB || 10)*1024*1024 },
  fileFilter:(req,file,cb) => cb(null, allowed.has(file.mimetype)) })
module.exports = { upload, detectType }
