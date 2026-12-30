const {test}=require('node:test');
const assert=require('node:assert/strict');
const M=require('node:vm').runInNewContext(require('node:fs').readFileSync(require.resolve('../forest-model.js'),'utf8')+'\nForestModel');
const T=M.local('2026-01-05')+9*3600000,D=M.DAY;
const empty=()=>({todos:[],challenges:[],studio:{sessions:[]}});
const newForest=()=>M.migrate(empty(),T);
const work=(id,points=20)=>({id:'t:'+id,name:'Work '+id,type:'task',points});
test('No XP on add, no re-earning even after undo, reload or deletion',()=>{
 const state=empty();
 state.todos.push({id:1,date:M.day(T),done:false,text:'test'});
 const f=M.migrate(state,T);
 assert.equal(M.snapshot(f,T).xp,0);
 const e=M.task(state.todos[0]);
 assert.equal(M.append(f,e,T).xp,20);
 const reboot=JSON.parse(JSON.stringify(f));
 assert.equal(M.append(reboot,e,T+D),null);
 assert.equal(M.snapshot(reboot,T+D).health,94);
 assert.equal(M.snapshot(reboot,T+D).xp,20);
});
test('Categories, focus minimum, workout, challenge, daily and streak bonuses',()=>{
 assert.deepEqual(Object.keys(M.kinds).map(kind=>M.task({kind}).points),[20,40,60,80]);
 assert.equal(M.focus({mode:'meditation',minutes:30}),null);
 assert.equal(M.focus({mode:'focus',minutes:14}),null);
 assert.equal(M.focus({mode:'focus',minutes:30}).points,30);
 assert.equal(M.workout({}).points,40);
 const f=newForest();
 for(let n=0;n<7;n++){
  const e=M.append(f,work(n),T+n*D,true);
  assert.equal(e.reward,n===6?420:120);
  assert.equal(M.append(f,work('2-'+n),T+n*D+1,true).reward,20);
 }
 const s=M.snapshot(f,T+7*D);
 assert.equal(s.streak,7);assert.equal(s.gold,1);assert.equal(s.xp,1280);
 assert.ok(M.append(f,work(7),T+7*D).relic>=0);
 assert.equal(M.snapshot(f,T+9*D).streak,0);
});
test('Migration uses saved dates and waits for the last eligible daily goal',()=>{
 const a=empty();
 a.challenges.push({start:M.day(T),days:2,log:{0:[]},id:'c1',tasks:['Run']});
 a.todos.push({id:1,text:'Edit',date:M.day(T),done:true});
 assert.equal(M.goals(a,M.day(T)),false);
 a.challenges[0].log[0].push(0);
 a.personal={workouts:[{day:M.day(T),id:'w',minutes:10}]};
 a.studio.sessions=[{date:M.day(T),mode:'focus',minutes:25,id:'s'}];
 const f=M.migrate(a,T+D);
 assert.equal(f.log.length,4);
 assert.equal(M.snapshot(f,T+D).xp,205);
 assert.equal(M.append(f,M.step(a.challenges[0],0,0),T+D),null);
});
test('24h through 15d decay, tree provenance and recovery after restarting',()=>{
 const f=newForest();
 M.append(f,work(1,500),T);
 M.append(f,work(2,49500),T);
 assert.equal(M.origin(f,0,0).id,'t:1');assert.equal(M.origin(f,1,0).id,'t:2');
 for(const [days,h] of [[.99,100],[1,94],[2,83],[3,72],[5,55],[7,38],[15,4]]){
  const snap=M.snapshot(f,T+D*days);assert.equal(snap.health,h);
  assert.equal(snap.dead>0,days>=7);
  assert.equal(snap.xp,50000);
 }
 const saved=JSON.parse(JSON.stringify(f));
 for(let n=0;n<8;n++)M.append(saved,work(n+3),T+16*D+n);
 assert.equal(M.snapshot(saved,T+16*D+7).health,100);
 assert.equal(M.snapshot(saved,T+16*D+7).dead,0);
 assert.ok(M.snapshot(saved,T+16*D).rain);
 assert.equal(M.snapshot(saved,T+D).xp,50000);
});
test('Planned rest and vacation protect health and streak, expire and never add XP',()=>{
 const f=newForest();
 M.append(f,work(1),T);
 assert.ok(M.plan(f,'2026-01-06','2026-01-06','rest',T));
 assert.ok(M.plan(f,'2026-01-07','2026-01-09','vacation',T));
 assert.equal(M.plan(f,'2026-01-06','2026-01-09','vacation',T),false);
 assert.equal(M.due(f,1),T+5*D);
 const s=M.snapshot(f,T+4*D);
 assert.equal(s.xp,20);assert.equal(s.health,100);assert.equal(s.streak,1);
 assert.equal(M.append(f,work(2),T+5*D).streak,2);
 assert.equal(M.snapshot(f,T+6*D).health,94);
});
test('Milestones, estimates and recurring islands',()=>{
 const f=newForest();let sum=0;
 assert.equal(M.snapshot(f,T).eta,null);
 for(const [n,xp] of [20,100,500,1000,2500,5000,10000,20000,50000,60000,110000,350000].entries()){
  M.append(f,work(n,xp-sum),T+n);sum=xp;
  const s=M.snapshot(f,T+n);
  assert.ok(s.next[0]>xp);assert.equal(s.amount,Math.max(1,1+Math.floor((xp-50000)/10000)));
  if(xp===20)assert.equal(s.eta,4);
  if(xp>=500)assert.ok(M.origin(f,s.trees-1,s.amount-1));
 }
 assert.equal(M.snapshot(f,T+10*D).eta,null);
});
test('Every tree points to the exact activity that first grew it at every growth rate',()=>{
 const f=newForest();
 let total=0;
 for(let n=1;n<=600;n++){
  const entry=M.append(f,work(n,100),T+n);
  const s=M.snapshot(f,T+n);
  for(let k=total;k<s.total;k++){
   const island=Math.floor(k/64),tree=k%64;
   assert.equal(M.origin(f,tree,island),entry,'tree '+tree+' on island '+island);
  }
  total=s.total;
 }
 assert.equal(total,128);
});
