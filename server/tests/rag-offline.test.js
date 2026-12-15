const {test}=require('node:test'),assert=require('node:assert/strict')
test('unconfigured chat returns explicit unavailability without invented sources',async()=>{
 const keys=['PINECONE_API_KEY','PINECONE_INDEX','GROQ_API_KEY'],old=keys.map(k=>process.env[k])
 try {
  keys.forEach(k=>delete process.env[k])
  const result=await require('../ai/ragPipeline').runRAG('What is the total?','unused-user')
  assert.equal(result.availability,'unavailable');assert.deepEqual(result.sources,[]);assert.match(result.answer,/unavailable/)
 } finally {keys.forEach((k,i)=>{if(old[i]===undefined)delete process.env[k];else process.env[k]=old[i]})}
})
