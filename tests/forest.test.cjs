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
 assert.equal(M.snapshot(reboot,T+D).health,0);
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
 delete f.legacyXP;M.upgrade(f); // Previously matured v28 forest.
 assert.equal(M.origin(f,0,0).id,'t:1');assert.equal(M.origin(f,1,0).id,'t:2');
 for(let i=1;i<=24;i++)M.append(f,work('prev'+i),T+i*D);
 const finish=T+24*D;
 for(const [days,h] of [[.99,100],[1,94],[2,83],[3,72],[5,55],[7,38],[15,4]]){
  const snap=M.snapshot(f,finish+D*days);assert.equal(snap.health,h);
  assert.equal(snap.dead>0,days>=7);
  assert.equal(snap.xp,f.log.at(-1).xp);
 }
 const saved=JSON.parse(JSON.stringify(f));
 for(let n=0;n<8;n++)M.append(saved,work(n+3),finish+16*D+n);
 assert.equal(M.snapshot(saved,finish+16*D+7).health,100);
 assert.equal(M.snapshot(saved,finish+16*D+7).dead,0);
 assert.ok(M.snapshot(saved,finish+16*D).rain);
 assert.equal(M.snapshot(saved,T).xp,50000);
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
test('A new forest takes 365 productive local dates regardless of XP or idle time',()=>{
 const f=newForest();
 assert.equal(M.snapshot(f,T).days,0);
 const first=M.append(f,work(0,60000),T);
 M.append(f,work('extra'),T+1);
 assert.equal(M.snapshot(f,T+D*100).days,0);
 assert.equal(M.snapshot(f,T+D*100).amount,1);
 assert.equal(M.snapshot(f,T+D*100).dead,1);
 assert.equal(M.origin(f,-1,0),first);
 const midnight=M.local(M.shift(M.day(T),1));
 assert.equal(M.snapshot(f,midnight-1).days,1);
 M.append(f,work(1),midnight);
 assert.equal(M.snapshot(f,midnight).days,2);
 for(let n=2;n<365;n++)M.append(f,work(n),T+n*D);
 for(const [days,,stage] of M.milestones.slice(1)){
  const s=M.snapshot(f,T+(days-1)*D);
  assert.equal(s.days,days);
  assert.equal(s.stage,stage);
  assert.equal(s.amount,days<365?1:1+Math.floor((s.xp-50000)/10000));
 }
 assert.ok(M.snapshot(f,T+363*D).stage<50000);
 assert.equal(M.snapshot(f,T+364*D).next,undefined);
 const reboot=JSON.parse(JSON.stringify(f));
 M.upgrade(reboot);
 assert.equal(M.snapshot(reboot,T+364*D).trees,64);
 assert.equal(M.snapshot(reboot,T+364*D).days,365);
 M.append(reboot,work(365,25000),T+365*D);
 assert.equal(M.snapshot(reboot,T+365*D).days,365);
 assert.ok(M.snapshot(reboot,T+365*D).amount>M.snapshot(f,T+364*D).amount);
});
test('Low XP still reaches full growth, with tree provenance and island estimates',()=>{
 const f=newForest();
 let total=0;
 for(let n=0;n<365;n++){
  const entry=M.append(f,work(n),T+n*D);
  const s=M.snapshot(f,T+n*D);
  assert.ok(s.trees>=total);
  if(n<364)assert.ok(s.trees<64);
  for(let k=total;k<s.trees;k++)assert.equal(M.origin(f,k,0),entry);
  total=s.trees;
 }
 const mature=M.snapshot(f,T+364*D);
 assert.ok(mature.xp<50000);assert.equal(total,64);
 assert.ok(mature.eta>0);
 assert.equal(M.snapshot(f,T+375*D).eta,null);
 const extra=M.append(f,work('next',60000-mature.xp),T+376*D);
 assert.equal(M.snapshot(f,T+376*D).amount,2);
 assert.equal(M.origin(f,0,1),extra);
});
test('Preview does not grant activity, heal, or change XP, history or camera preferences',()=>{
 const f=newForest();M.append(f,work(1),T);
 const s=M.snapshot(f,T+15*D),before=JSON.stringify([f,s]);
 const full=M.preview(s);
 assert.equal(full.days,365);assert.equal(full.health,100);assert.equal(full.dead,0);
 assert.equal(full.xp,s.xp);assert.equal(full.trees,64);
 assert.equal(JSON.stringify([f,s]),before);
 assert.equal(M.snapshot(f,T+15*D).health,0);
});
test('Older saves retain XP unlocks and timestamps, extra tasks cannot raise their migration floor',()=>{
 const f=newForest();delete f.legacyXP;
 M.append(f,work(1,5000),T);
 M.upgrade(f);
 assert.equal(M.snapshot(f,T).stage,5000);
 M.append(f,work(2,46000),T+1);M.upgrade(f);
 assert.equal(M.snapshot(f,T+1).stage,5000);
 assert.equal(M.snapshot(f,T+1).xp,51000);
 const old=newForest();delete old.legacyXP;
 M.append(old,work(1,80000),T);M.upgrade(old);
 assert.equal(M.snapshot(old,T).amount,4);
 assert.equal(M.origin(old,0,3).id,'t:1');
});

test('Missed days, death, recovery and a restart leave an exact history',()=>{
 const f=newForest();
 M.append(f,work('a'),T);
 M.append(f,work('b'),T+D);
 assert.equal(M.snapshot(f,T+2*D-1).days,2);
 assert.equal(M.snapshot(f,T+2*D).days,1);
 const dead=M.snapshot(f,T+3*D);
 assert.equal(dead.days,0);assert.ok(dead.dormant);assert.equal(dead.health,0);
 assert.equal(dead.dead,1);assert.equal(dead.xp,40);
 assert.equal(M.preview(dead).dormant,false);
 const copy=JSON.parse(JSON.stringify(f));
 M.upgrade(copy);
 assert.equal(M.append(copy,work('b'),T+5*D),null);
 assert.equal(M.snapshot(copy,T+5*D).days,0);
 M.append(copy,work('c'),T+5*D);
 const alive=M.snapshot(copy,T+5*D);
 assert.equal(alive.days,1);assert.equal(alive.dormant,false);assert.ok(alive.health>0);
 assert.equal(M.journey(copy,T+5*D,true).events.map(e=>e.kind).join(),'growth,growth,loss,dried,recovery');
 assert.equal(M.journey(copy,T+5*D,true).events[3].at,T+3*D);
});
test('A late next-day completion restores yesterday; old gaps are grandfathered',()=>{
 const f=newForest();
 M.append(f,work('a'),T);M.append(f,work('b'),T+D+3600000);
 assert.equal(M.snapshot(f,T+D+3600000).days,2);
 assert.equal(M.journey(f,T+D+3600000,true).events[2].kind,'restored');
 M.append(f,work('c'),T+10*D);
 delete f.decayStart;M.upgrade(f);
 assert.equal(M.snapshot(f,T+10*D).days,3);
 assert.equal(M.snapshot(f,T+11*D).days,2);
});
