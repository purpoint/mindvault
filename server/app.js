const express = require('express')
const cors = require('cors')
const mongoose = require('mongoose')
const fs = require('fs')
const rateLimit = require('express-rate-limit')

// Application factory lets integration tests run the real routes without loading .env.
function createApp() {
  const app = express()
  app.set('trust proxy', 1)
  fs.mkdirSync(require('./config/storage').uploadDir, { recursive:true })
  const options = { windowMs:60000, standardHeaders:true, legacyHeaders:false,
    message:{ message:'Too many requests. Please wait a minute.' } }
  const writes = rateLimit({ ...options, max:Number(process.env.API_WRITE_LIMIT || 20) })
  const reads = rateLimit({ ...options, max:Number(process.env.API_READ_LIMIT || 120) })
  const limiter = (req,res,next) => (req.method === 'GET' ? reads : writes)(req,res,next)
  const queryLimiter = rateLimit({ ...options, max:Number(process.env.QUERY_LIMIT || 10),
    message:{ message:'Too many AI queries. Please wait a minute.' } })

  app.use(cors({ origin:[
    'http://localhost:5173', 'http://127.0.0.1:5173',
    ...(process.env.CLIENT_ORIGIN ? [process.env.CLIENT_ORIGIN] : []),
    'https://mindvault-pink.vercel.app'
  ], credentials:true }))
  app.use(express.json())
  app.use('/api', (req,res,next) => { res.set('Cache-Control','private, no-store'); next() })
  app.use('/api/auth', limiter, require('./routes/auth.routes'))
  app.use('/api/upload', limiter, require('./routes/upload.routes'))
  app.use('/api/query', queryLimiter, require('./routes/query.routes'))
  app.get('/health', (req,res) => res.json({ status:'ok' }))
  app.get('/ready', (req,res) => res.status(mongoose.connection.readyState === 1 ? 200 : 503)
    .json({ database:mongoose.connection.readyState === 1 ? 'connected' : 'unavailable' }))
  app.use((error,req,res,next) => {
    if (error.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ code:'FILE_TOO_LARGE', message:'File exceeds upload limit' })
    if (error.name === 'MulterError') return res.status(400).json({ code:'UPLOAD_ERROR', message:'Invalid upload' })
    console.error('Request failed:', error.message)
    res.status(500).json({ code:'SERVER_ERROR', message:'Request failed' })
  })
  app.get('/', (req,res) => res.json({ status:'MindVault API is running ✅', version:'1.0.0' }))
  return app
}
module.exports = { createApp }
