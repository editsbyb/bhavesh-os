// The log is append-only. Geometry, health and history are derived, never stored as screenshots.
const ForestModel=(()=>{
  const DAY=86400000, MAX=50000, YEAR=365;
  const kinds={task:['Task'],skill:['Skill learning'],client:['Client work'],upload:['Content upload']};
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
  const themes=['Evergreen','Cherry blossom','Tropical forest','Autumn woods','Snow peaks','Bamboo forest'];
  const relics=['Sunstone','Moon quartz','Sea glass','Amethyst','Rose crystal','Jade'];
  const day=t=>{const d=new Date(t);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
  const serial=d=>Math.round(Date.parse(d+'T00:00:00Z')/DAY);
  const shift=(d,n)=>new Date((serial(d)+n)*DAY).toISOString().slice(0,10);
  const local=d=>Date.parse(d+'T00:00:00');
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

  function complete(c,i){
    const checked=new Set(c.log[i]||[]);
    return c.tasks.length>0 && c.tasks.every((_,n)=>checked.has(n));
  }
  function challengeDay(c,i){
    if(!Number.isInteger(i)||i<0||i>=c.days||!complete(c,i))return null;
    const date=shift(c.start,i);
    return {id:'day:'+date,date,type:'challenge',name:c.name+' · Day '+(i+1)};
  }
  function append(f,e,now){
    if(!e||e.type!=='challenge'||e.date!==day(now)||e.id!=='day:'+e.date)return null;
    const last=f.log.at(-1);
    if(last&&last.date>=e.date)return null;
    const streak=last&&continuation(f,last.date,e.date)?last.streak+1:1;
    const week=Math.floor((serial(e.date)+3)/7);
    const relic=last&&last.week!==week?Math.floor((Math.sin(week*71+f.seed)+1)*2971)%relics.length:-1;
    const before=last?health(f,now,last):100;
    const record={...e,at:now,streak,week,relic,weekly:streak%7===0,health:Math.min(100,before+20),healed:before<100};
    f.log.push(record);
    return record;
  }
  function migrate(state,now){
    const old=state.forest;
    if(old?.version===2)return old;
    if(old&&(old.version!==1||!Array.isArray(old.log)))throw Error('Unsupported forest backup');
    const f={version:2,since:old?.since??now,log:[],breaks:old?.breaks||[],quality:old?.quality??1,battery:old?.battery||false,warnings:old?.warnings??false,seed:old?.seed??Math.floor(Math.random()*1e6)};
    const dates=[];
    for(const c of state.challenges||[])for(const i of Object.keys(c.log||{})){
      const e=challengeDay(c,Number(i));
      if(e&&e.date<=day(now))dates.push(e);
    }
    for(const e of dates.sort((a,b)=>a.date.localeCompare(b.date))){
      const at=Math.min(now,local(e.date)+12*3600000);
      f.since=Math.min(f.since,at);
      append(f,e,at);
    }
    return f;
  }
  function lastAt(f,at){
    let lo=0,hi=f.log.length;
    while(lo<hi){const m=(lo+hi)>>1;if(f.log[m].at<=at)lo=m+1;else hi=m;}
    return f.log[lo-1];
  }
  const theme=i=>i?1+(i-1)%(themes.length-1):0;
  function count(stage){
    if(stage<500)return 0;
    return Math.min(64,1+Math.floor((stage-500)/250),9+Math.floor(stage/500),30+Math.floor(stage/1500));
  }

  function journey(f,at,history=false,find=null){
    const events=[],relicsSeen=new Set();
    let days=0,gold=0,amount=1,stage=0;
    for(const a of f.log){
      if(a.at>at)break;
      const from=days++;
      stage=growth(days);
      amount=1+Math.floor(days/YEAR);
      if(history)events.push({at:a.at,from,to:days,kind:'growth',name:a.name});
      if(find&&find.island<amount&&(find.i<0?stage>=100:(stage>=MAX?64:count(stage))>find.i))return a;
      if(a.weekly)gold++;
      if(a.relic>=0)relicsSeen.add(a.relic);
    }
    if(find)return;
    return {days:Math.min(days,YEAR),completed:days,stage,amount,gold,relicsSeen,events};
  }
  function snapshot(f,at=Date.now()){
    const last=lastAt(f,at),date=day(at);
    const streak=last&&(date===last.date||continuation(f,last.date,date))?last.streak:0;
    const {days,completed,stage,amount,gold,relicsSeen}=journey(f,at);
    const next=milestones.find(([,,threshold])=>threshold>stage);
    const vitality=last?health(f,at,last):100,damage=100-vitality;
    const trees=stage>=MAX?64:count(stage),dead=damage>=62?Math.ceil(trees*Math.min(.92,.22+(damage-62)*.02)):0;
    return {at,streak,amount,next,days,completed,stage,health:Math.round(vitality),damage,
      total:trees*amount,trees,dead,living:(trees-dead)*amount,gold,relics:[...relicsSeen],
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
  return {DAY,YEAR,journey,preview,kinds,milestones,themes,relics,day,serial,shift,local,plan,append,migrate,challengeDay,snapshot,origin,due,theme};
})();
