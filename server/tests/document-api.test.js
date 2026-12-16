const test=require('node:test')
const assert=require('node:assert/strict')
const Document=require('../models/Document.model')
const controller=require('../controllers/upload.controller')
function response() {
  return { statusCode:200, body:null, headers:{}, status(n){this.statusCode=n;return this},json(v){this.body=v;return this},type(v){this.headers.type=v;return this},set(k,v){this.headers[k]=v;return this},send(v){this.body=v;return this} }
}
test('document detail does not return another user document',async()=>{
  const old=Document.findOne
  Document.findOne=async query=>{ assert.equal(query.userId,'owner-a'); return null }
  try {const res=response();await controller.getDocument({params:{id:'doc-b'},user:{id:'owner-a'}},res);assert.equal(res.statusCode,404)}
  finally {Document.findOne=old}
})
test('review rejects fields outside the extraction schema',async()=>{
  const old=Document.findOne
  Document.findOne=async()=>({status:'completed',extraction:{fields:{invoiceNumber:'A1'}}})
  try {const res=response();await controller.reviewDocument({params:{id:'doc'},user:{id:'owner'},body:{key:'admin',value:'true'}},res);assert.equal(res.statusCode,400)}
  finally {Document.findOne=old}
})
test('CSV export includes reviewed fields and line items safely',async()=>{
  const old=Document.findOne
  Document.findOne=async()=>({ _id:'doc',classification:{type:'invoice'},reviewStatus:'reviewed',extraction:{fields:{vendorName:'Acme'},lineItems:[{description:'Paper',quantity:1,unitPrice:4,lineTotal:4,evidence:{page:2}}]},corrections:{vendorName:'=SUM(1,1)'} })
  try {const res=response();await controller.exportDocument({params:{id:'doc',format:'csv'},user:{id:'owner'}},res);assert.equal(res.statusCode,200);assert.match(res.body,/"'=SUM\(1,1\)"/);assert.match(res.body,/"Paper","1","4","4","2"/)}
  finally {Document.findOne=old}
})
