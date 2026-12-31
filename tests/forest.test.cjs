const {test}=require('node:test');
const assert=require('node:assert/strict');
const M=require('node:vm').runInNewContext(require('node:fs').readFileSync(require.resolve('../forest-model.js'),'utf8')+'\nForestModel');
const start='2025-01-01', T=i=>M.local(M.shift(start,i))+3600000;
function challenge(days){return {name:'Read',start,days,tasks:['Open','Read'],log:{}}}
test('Only completed challenge dates, including old logs and overlapping dates',()=>{
 const c=challenge(7);c.log={0:[0,1],1:[1],2:[1,1],3:[0,1],5:[0,1]}
 const f=M.migrate({challenges:[c,c],forest:{version:1,log:[{type:'task',xp:100000}]}},T(4))
 assert.equal(f.log.length,2)
 for(const type of ['task','focus','workout','reading'])assert.equal(M.append(f,{type,id:type},T(4)),null)
 assert.equal(M.snapshot(f,T(8)).days,2)
 assert.equal(M.snapshot(f,T(2)).days,1)
 assert.equal(M.challengeDay(c,1),null)
 assert.equal(M.challengeDay(c,2),null)
 assert.equal(M.migrate({forest:f},T(8)),f)
})
for(const days of [2,7,20,30,365])test(days+' day challenge, no repeat awards',()=>{
 const c=challenge(days), f=M.migrate({},T(0))
 for(let i=0;i<days;i++){
   c.log[i]=[0];assert.equal(M.challengeDay(c,i),null)
   c.log[i].push(1);const e=M.challengeDay(c,i)
   assert.ok(M.append(f,e,T(i)))
   assert.equal(M.append(f,e,T(i)),null)
   assert.equal(M.snapshot(f,T(i)).days,i+1)
 }
 const saved=JSON.parse(JSON.stringify(f))
 assert.equal(M.snapshot(saved,T(days+30)).days,days)
 assert.equal(M.snapshot(saved,T(days-1)).stage===50000,days===365)
 assert.equal(M.preview(M.snapshot(saved,T(days-1))).trees,64)
 assert.equal(M.journey(f,T(days),true).events.length,days)
})
