const {test}=require('node:test'),assert=require('node:assert/strict'),{insertStable}=require('../real-v15/candidate')
const item=(name,y)=>({description:name,evidence:{page:1,bbox:{x0:0,y0:y,x1:100,y1:y+10}}})
test('no recovered rows preserves original object and baseline order even with overlapping wrapped evidence',()=>{
 const before=[item('first',50),item('wrapped',40)]
 assert.equal(insertStable(before,[]),before)
})
test('adding recovery rows never changes the relative order of baseline items',()=>{
 const before=[item('first',50),item('wrapped',40),item('last',100)],extra=[item('new',60)]
 const after=insertStable(before,extra)
 assert.deepEqual(after.filter(i=>before.includes(i)),before)
 assert.equal(after.length,4);assert.equal(before.length,3)
})
