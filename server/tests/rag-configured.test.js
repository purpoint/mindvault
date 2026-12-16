const {test}=require('node:test'),assert=require('node:assert/strict')
const {runRAG}=require('../ai/ragPipeline')
test('configured search filters both provider query and returned matches by owner and document',async()=>{
 const keys=['PINECONE_API_KEY','PINECONE_INDEX','GROQ_API_KEY'],old=keys.map(k=>process.env[k]);keys.forEach(k=>process.env[k]='test-only')
 try{
  let filter,prompt,completions=0
  const owned={score:.9,metadata:{userId:'alice',documentId:'doc1',filename:'invoice.pdf',page:2,text:'Total amount is 42.'}}
  const foreign={score:.99,metadata:{userId:'bob',documentId:'doc1',filename:'private.pdf',page:1,text:'Secret from Bob'}}
  const otherDoc={score:.95,metadata:{userId:'alice',documentId:'doc2',filename:'other.pdf',page:1,text:'Other document'}}
  const adapters={generateEmbedding:async()=>Array(384).fill(0),querySimilar:async(_vector,topK,f)=>{assert.equal(topK,5);filter=f;return [foreign,otherDoc,owned]},complete:async p=>{completions++;prompt=p;return 'The total is 42.'}}
  const result=await runRAG('What is the total?','alice','doc1',adapters)
  assert.deepEqual(filter,{userId:'alice',documentId:'doc1'})
  assert.deepEqual(result.sources,['invoice.pdf · page 2'])
  assert.equal(result.answer,'The total is 42.');assert.equal(completions,1)
  assert.match(prompt,/Total amount is 42/);assert.doesNotMatch(prompt,/Secret from Bob|Other document/)
  const unrelated=await runRAG('What is the total?','alice','doc1',{...adapters,querySimilar:async()=>[foreign,otherDoc]})
  assert.deepEqual(unrelated.sources,[]);assert.equal(completions,1)
 }finally{keys.forEach((k,i)=>{if(old[i]===undefined)delete process.env[k];else process.env[k]=old[i]})}
})
