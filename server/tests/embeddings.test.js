const test=require('node:test')
const assert=require('node:assert/strict')
const { generateEmbedding }=require('../services/embeddings.service')
const modelTest=process.env.RUN_EMBEDDING_TESTS==='1'?test:test.skip
modelTest('MiniLM still produces normalized 384-dimensional vectors',async()=>{
  const vector=await generateEmbedding('Invoice total due')
  assert.equal(vector.length,384)
  assert.ok(vector.every(Number.isFinite))
  assert.ok(Math.abs(Math.hypot(...vector)-1)<0.001)
})
