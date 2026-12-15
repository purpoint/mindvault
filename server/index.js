require('dotenv').config()
const mongoose=require('mongoose'),connectDB=require('./config/db'),{createApp}=require('./app')
const app=createApp(),PORT=process.env.PORT||5000
connectDB()
mongoose.connection.once('open',()=>require('./services/queue.service').startQueue())
app.listen(PORT,()=>{
 console.log(`Server running on http://localhost:${PORT}`)
 require('./services/embeddings.service').getExtractor().catch(err=>console.error('Embedding warm-up failed:',err.message))
})
