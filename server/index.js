const express = require('express')
const cors = require('cors')
const dotenv = require('dotenv')
const mongoose = require('mongoose')
const connectDB = require('./config/db')

dotenv.config()

const app = express()
app.set('trust proxy', 1)

const fs = require('fs')
const path = require('path')
fs.mkdirSync(path.join(__dirname, 'uploads'), { recursive:true })

const rateLimit = require('express-rate-limit')

// Rate limiting — prevent API spam
const apiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 20, // max 20 requests per minute per IP
  message: { message: 'Too many requests. Please wait a minute.' },
  standardHeaders: true,
  legacyHeaders: false,
})

// Strict limit for AI queries (expensive)
const queryLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 10, // max 10 AI queries per minute
  message: { message: 'Too many AI queries. Please wait a minute.' },
})

const PORT = process.env.PORT || 5000

// Connect to MongoDB
connectDB()
mongoose.connection.once('open', () => require('./services/queue.service').startQueue())

// Middleware
app.use(cors({
  origin: [
    'http://localhost:5173',
    'https://mindvault-pink.vercel.app'
  ],
  credentials: true
}))
app.use(express.json())

// Routes (we'll fill these in later phases)
app.use('/api/auth', apiLimiter, require('./routes/auth.routes'))
app.use('/api/upload', apiLimiter, require('./routes/upload.routes'))
app.use('/api/query', queryLimiter, require('./routes/query.routes'))
app.get('/health', (req,res) => res.json({ status:'ok' }))
app.get('/ready', (req,res) => res.status(mongoose.connection.readyState === 1 ? 200 : 503).json({ database:mongoose.connection.readyState === 1 ? 'connected' : 'unavailable' }))
app.use((error,req,res,next) => {
  if (error.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ code:'FILE_TOO_LARGE', message:'File exceeds upload limit' })
  if (error.name === 'MulterError') return res.status(400).json({ code:'UPLOAD_ERROR', message:'Invalid upload' })
  console.error('Request failed:', error.message)
  res.status(500).json({ code:'SERVER_ERROR', message:'Request failed' })
})

// Health check route
app.get('/', (req, res) => {
  res.json({ 
    status: 'MindVault API is running ✅',
    version: '1.0.0'
  })
})

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`)

  // Warm the local embedding model in the background so the first user
  // request doesn't pay the load cost. Failure here is non-fatal: the
  // model is retried lazily on the next request that needs it.
  require('./services/embeddings.service')
    .getExtractor()
    .catch(err => console.error('⚠️  Embedding model warm-up failed:', err.message))
})
