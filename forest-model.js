// The log is append-only. Geometry, health and history are derived, never stored as screenshots.
const ForestModel=(()=>{
  const DAY=86400000, UNIT=10000, MAX=50000, YEAR=365;
  const kinds={task:['Task',20],skill:['Skill learning',40],client:['Client work',60],upload:['Content upload',80]};
  // Productive days, label and renderer stage. Stages reuse the existing mesh thresholds.
  const milestones=[[0,'Golden seed',0],[1,'Green shoot',100],[14,'First tree',500],
    [30,'Wildflower meadow',1000],[60,'Butterfly grove',2500],[100,'River & wooden bridge',5000],
    [160,'Peaks & waterfall',10000],[240,'Wildlife & dense forest',20000],[YEAR,'Magical ecosystem',MAX]];
  function growth(days){
    if(days>=YEAR)return MAX;
    const i=milestones.findIndex(([d])=>d>days);
    const [a,,lo]=milestones[i-1],[b,,hi]=milestones[i];
    return lo+Math.floor((days-a)*(hi-lo)/(b-a));
  }
  // v28 islands already earned stay available. Capture the floor once, never on preview.
  function upgrade(f){
    // Keep historical v29 growth. Only the current gap and future gaps can cost days.
    if(f.decayStart===undefined)f.decayStart=f.log.length;
    if(!Number.isInteger(f.decayStart)||f.decayStart<0||f.decayStart>f.log.length)throw Error('Invalid growth history');
    if(f.legacyXP===undefined)f.legacyXP=f.log.at(-1)?.xp||0;
    if(!Number.isFinite(f.legacyXP)||f.legacyXP<0||f.legacyXP>(f.log.at(-1)?.xp||0))throw Error('Invalid legacy XP');
  }
  const themes=['Evergreen','Cherry blossom','Tropical forest','Autumn woods','Snow peaks','Bamboo forest'];
  const relics=['Sunstone','Moon quartz','Sea glass','Amethyst','Rose crystal','Jade'];
  const day=t=>{const d=new Date(t);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
  const serial=d=>Math.round(Date.parse(d+'T00:00:00Z')/DAY);
  const shift=(d,n)=>new Date((serial(d)+n)*DAY).toISOString().slice(0,10);
  const local=d=>Date.parse(d+'T00:00:00');
  const fresh=now=>({version:1,decayStart:0,legacyXP:0,since:now,log:[],breaks:[],quality:1,battery:false,warnings:true,seed:Math.floor(Math.random()*1e6)});
  function task(t){return {id:'t:'+t.id,name:t.text,points:kinds[t.kind]?.[1]||20,type:t.kind||'task'};}
  function focus(s){return s.mode==='focus'&&s.minutes>=15?{id:'f:'+s.id,name:s.label+' · '+s.minutes+' min',points:Math.floor(s.minutes),type:'focus'}:null}
  const workout=w=>({id:'w:'+w.id,name:'Home workout · '+w.minutes+' min',points:40,type:'workout'});
  const step=(c,i,n)=>({id:'c:'+c.id+':'+i+':'+n,name:c.tasks[n],points:20,type:'challenge'});
  function goals(state,date){
    const list=state.todos.filter(t=>t.date===date);
    let total=list.length;
    if(list.some(t=>!t.done))return false;
    for(const c of state.challenges||[]){
      const i=serial(date)-serial(c.start);
      if(i<0||i>=c.days||(c.stopped&&i>c.last))continue;
      total+=c.tasks.length;
      if(c.log[i]?.length!==c.tasks.length)return false;
    }
    return total>0;
  }
  function protectedDay(f,date){
    const t=local(date),end=local(shift(date,1));
    return f.breaks.some(b=>b.from<end&&b.to>t);
  }
  function continuation(f,a,b){
    const diff=serial(b)-serial(a);
    if(diff===1)return true;
    if(diff<1||!f.breaks.length||diff>3660)return false;
    for(let n=1;n<diff;n++)if(!protectedDay(f,shift(a,n)))return false;
    return true;
  }
  function elapsed(f,a,b){
    let t=b-a;
    for(const r of f.breaks)t-=Math.max(0,Math.min(b,r.to)-Math.max(a,r.from));
    return Math.max(0,t);
  }
  // Loss after 1, 2, 3, 5, 7, 15 unprotected days. Recovery never wipes prior damage in one tap.
  function loss(ms){
    const d=ms/DAY,curve=[[1,6],[2,17],[3,28],[5,45],[7,62],[15,96]];
    if(d<1)return 0;
    for(let i=1;i<curve.length;i++){
      const [a,x]=curve[i-1],[b,y]=curve[i];
      if(d<=b)return x+(y-x)*(d-a)/(b-a);
    }
    return 96;
  }
  function health(f,at,last){
    const base=last?.health??100,age=elapsed(f,last?.at??f.since,at);
    return Math.max(4,base*(1-loss(age)/100));
  }
  function due(f,days,at=f.log.at(-1)?.at??f.since){
    let target=at+days*DAY;
    for(const r of f.breaks)if(r.to>at&&r.from<target)target+=r.to-Math.max(at,r.from);
    return target;
  }
  function plan(f,start,end,kind,now){
    const from=Math.max(now,local(start)),to=local(shift(end,1));
    if(!Number.isFinite(from+to)||from>=to||to-from>366*DAY||f.breaks.some(b=>b.from<to&&b.to>from))return false;
    f.breaks.push({from,to,kind});f.breaks.sort((a,b)=>a.from-b.from);
    return true;
  }
  function append(f,e,now,all=false,known){
    if(!e||!e.id||!Number.isFinite(now)||!Number.isFinite(e.points)||e.points<=0)return null;
    if(known?known.has(e.id):f.log.some(a=>a.id===e.id))return null;
    const last=f.log.at(-1);
    // Preserve event ordering even if the user changes the system clock.
    now=Math.max(now,last?.at||0);
    const date=day(now),same=last?.date===date;
    const streak=same?last.streak:last&&continuation(f,last.date,date)?last.streak+1:1;
    const weekly=!same&&streak%7===0;
    const daily=all&&!f.log.some(a=>a.date===date&&a.daily);
    const dormant=last&&now-last.at>=DAY&&!continuation(f,last.date,date)&&snapshot(f,now).dormant;
    const before=dormant?0:health(f,now,last);
    const reward=e.points+(daily?100:0)+(weekly?300:0);
    const week=Math.floor((serial(date)+3)/7);
    const relic=last&&last.week!==week?Math.floor((Math.sin(week*71+f.seed)+1)*2971)%relics.length:-1;
    const entry={id:e.id,name:String(e.name).slice(0,140),type:e.type,at:now,date,points:e.points,reward,
      xp:(last?.xp||0)+reward,daily,weekly,week,streak,relic,healed:before<100,health:dormant?36:Math.min(100,before+12)};
    f.log.push(entry);known?.add(e.id);
    return entry;
  }
  // One-time v22 migration. Date-only records use local noon, capped at the migration time.
  function migrate(state,now){
    const f=fresh(now),records=[],known=new Set();
    function push(e,date,time=''){
      if(!e||!date)return;
      const m=String(time).match(/(\d{1,2}):(\d\d)\s*(AM|PM)/i);
      const d=new Date(date+'T12:00:00');
      if(m)d.setHours(+m[1]%12+(/pm/i.test(m[3])?12:0),+m[2]);
      if(Number.isFinite(+d)&&date<=day(now))records.push({e,at:Math.min(now,+d)});
    }
    for(const t of state.todos)if(t.done)push(task(t),t.date,t.completedAt);
    for(const w of state.personal?.workouts||[])push(workout(w),w.day);
    for(const s of state.studio.sessions)push(focus(s),s.date,s.time);
    for(const c of state.challenges||[])for(const [i,items] of Object.entries(c.log)){
      if(Array.isArray(items)&&+i>=0&&+i<c.days)for(const n of items)if(c.tasks[n])push(step(c,i,n),shift(c.start,+i));
    }
    records.sort((a,b)=>a.at-b.at);
    f.since=records[0]?.at??now;
    const final=new Map();
    for(const r of records)if(!['workout','focus'].includes(r.e.type))final.set(day(r.at),r);
    for(const r of records)append(f,r.e,r.at,final.get(day(r.at))===r&&goals(state,day(r.at)),known);
    return f;
  }
  function lastAt(f,at){
    let lo=0,hi=f.log.length;
    while(lo<hi){const m=(lo+hi)>>1;if(f.log[m].at<=at)lo=m+1;else hi=m;}
    return f.log[lo-1];
  }
  const islands=xp=>1+Math.max(0,Math.floor((xp-MAX)/UNIT));
  const theme=i=>i?1+(i-1)%(themes.length-1):0;
  function count(xp){
    if(xp<500)return 0;
    return Math.min(64,1+Math.floor((xp-500)/250),9+Math.floor(xp/500),30+Math.floor(xp/1500));
  }
  // Replay the durable award ledger and protected intervals. Viewing the forest
  // never writes penalties, so restarts cannot double-charge the same gap.
  function journey(f,at,history=false,find=null){
    const seen=new Set(),events=[],relicsSeen=new Set();
    let days=0,peak=0,previous=null,gold=0,lost=0,legacy=f.legacyXP||0,amount=1,stage=0;
    function gap(end,next){
      if(!previous||!days||end-previous.at<DAY)return;
      let n=Math.min(days,Math.floor(elapsed(f,previous.at,end)/DAY));
      // Working on consecutive dates still grows the forest if today's session
      // finishes later in the day than yesterday's session.
      if(n&&next&&continuation(f,previous.date,next.date)){
        if(elapsed(f,previous.at,end)>DAY){
          if(history){
            for(let i=1;i<=n;i++)events.push({at:due(f,i,previous.at),from:days-i+1,to:days-i,kind:days===i?'dried':'loss'});
            events.push({at:end,from:days-n,to:days,kind:'restored',name:'Consecutive dates · '+next.name});
          }
          lost+=n;
        }
        return;
      }
      if(!n)return;
      if(history)for(let i=1;i<=n;i++)events.push({at:due(f,i,previous.at),from:days-i+1,to:days-i,kind:days===i?'dried':'loss'});
      legacy=Math.floor(legacy*(days-n)/days);
      days-=n;lost+=n;
      stage=Math.max(growth(days),Math.min(legacy,previous.xp));
    }
    for(let i=0;i<f.log.length;i++){
      const a=f.log[i];
      if(a.at>at)break;
      if(i>=(f.decayStart||0))gap(a.at,a);
      if(!seen.has(a.date)){
        seen.add(a.date);
        if(days<YEAR){
          if(history)events.push({at:a.at,from:days,to:days+1,kind:lost&&days<peak?'recovery':'growth',name:a.name});
          days++;peak=Math.max(peak,days);
        }
      }
      stage=Math.max(growth(days),Math.min(legacy,a.xp));
      amount=Math.max(amount,islands(peak===YEAR?a.xp:Math.min(a.xp,f.legacyXP||0)));
      if(find&&find.island<amount&&(find.i<0?stage>=100:(stage>=MAX?64:count(stage))>find.i))return a;
      if(a.weekly)gold++;
      if(a.relic>=0)relicsSeen.add(a.relic);
      previous=a;
    }
    if(find)return;
    gap(at);
    return {days,stage,peak,amount,lost,gold,relicsSeen,events,dormant:!!previous&&!days};
  }
  function snapshot(f,at=Date.now()){
    const last=lastAt(f,at),xp=last?.xp||0,date=day(at);
    const streak=last&&(date===last.date||continuation(f,last.date,date))?last.streak:0;
    const {days,stage,amount,gold,relicsSeen,peak,lost,dormant}=journey(f,at);
    const next=milestones.find(([,,threshold])=>threshold>stage);
    const islandTarget=MAX+UNIT*amount;
    const windowStart=Math.max(serial(day(f.since)),serial(date)-6);
    const start=local(shift(date,windowStart-serial(date)));
    const pace=(xp-(lastAt(f,start-1)?.xp||0))/Math.max(1,serial(date)-windowStart+1);
    const eta=pace>0?Math.ceil(Math.max(0,islandTarget-xp)/pace):null;
    const vitality=dormant?0:health(f,at,last);
    const fading=last?Math.max(0,Math.min(1,elapsed(f,last.at,at)/DAY*2-1)):0;
    const damage=Math.max(100-vitality,fading*(days<=1?65:15));
    const trees=dormant?1:stage>=MAX?64:count(stage),dead=damage>=62?Math.ceil(trees*Math.min(.92,.22+(damage-62)*.02)):0;
    const total=trees*amount;
    return {at,xp,level:1+Math.floor(Math.sqrt(xp/25)),streak,amount,next,days,stage,peak,lost,dormant,islandTarget,eta,
      health:Math.round(vitality),damage,
      total,trees,dead,living:total-dead*amount,gold,relics:[...relicsSeen],
      rest:f.breaks.find(r=>r.from<=at&&r.to>at),rain:!!(last?.healed&&at-last.at<120000),last};
  }
  // Read-only projection. Never add an activity, earn a reward or change the saved weather.
  function preview(s){
    return {...s,preview:true,dormant:false,stage:MAX,days:YEAR,trees:64,dead:0,damage:0,health:100,
      living:64*s.amount,total:64*s.amount,rain:false,next:undefined};
  }
  function origin(f,i,island){
    // First unlock stays in the journal even after a tree dries and regrows.
    return journey(f,Infinity,false,{i,island});
  }
  return {DAY,YEAR,journey,upgrade,preview,kinds,milestones,themes,relics,day,serial,shift,local,plan,append,migrate,task,focus,step,workout,goals,snapshot,origin,due,theme};
})();
