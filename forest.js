const forest=(()=>{
  const M=ForestModel, el=id=>document.getElementById(id), data=()=>state.forest;
  const num=x=>Number(x).toLocaleString('en-US');
  const dates=d=>new Date(d+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
  const paths={
    spark:'M10 3c0 6-2 8-8 9 6 1 8 3 8 9 1-6 3-8 8-9-5-1-7-3-8-9ZM19 2v6m-3-3h6M19 16v5m-2.5-2.5h5',
    expand:'M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5',
    share:'M12 15V3m-5 5 5-5 5 5M5 12H3v9h18v-9h-2',
    sound:'M2 9h4l5-5v16l-5-5H2zM15 8q4 4 0 8m3-11q7 7 0 14',
    silent:'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6',
    tune:'M4 7h10m4 0h2M4 17h2m4 0h10M14 4v6M9 14v6',
    back:'M6 6l12 12M6 18 18 6', leaf:'M20 3Q21 21 6 18Q-1 5 20 3ZM3 21l12-12',
    graph:'M4 20v-6m8 6V5m8 15V9',play:'M5 3v18l15-9z', clock:'M4 5v5h5M4 10a9 9 0 1 1 1 7m7-10v5l3 2',
    target:'M3 12h4m10 0h4M12 3v4m0 10v4M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0'
  };
  const icon=k=>'<svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>';
  const button=(name,key,action,id='')=>`<button ${id?'id="'+id+'"':''} aria-label="${name}" title="${name}" onclick="forest.${action}">${icon(key)}</button>`;
  let canvas,engine,loading,stats,entry,index=0,full=false,seen=false,observer,timer,playhead,frames,audio,alarmKey;
  const PREVIEW_MS=10000;
  let previewUntil=0,previewTimer;
  let prevXP,flashUntil=0,displayTime,modeLive=true;
  function prepare(s){
    for(const c of s.challenges||[])c.id ||= uid();
    if(!s.forest)s.forest=M.migrate(s,Date.now());
    const f=s.forest;
    if(f.version!==1||!Number.isFinite(f.since)||!Array.isArray(f.log)||!Array.isArray(f.breaks)||
       f.log.some(a=>!a||typeof a.id!=='string'||!Number.isFinite(a.xp)||!Number.isFinite(a.at)||!Number.isFinite(a.health)||!Number.isFinite(M.serial(a.date)))||
       f.breaks.some(b=>!b||!Number.isFinite(b.from)||!Number.isFinite(b.to)))throw Error('Invalid forest data');
    M.upgrade(f);
    if(![0,1,2].includes(f.quality))f.quality=1;
    return s;
  }
  function schedule(){
    if(!window.AndroidBridge?.forestWarnings||!data())return;
    const f=data(),times=f.warnings?[M.due(f,1),M.due(f,2)]:[0,0];
    if(alarmKey===times.join())return;
    AndroidBridge.forestWarnings(...times);alarmKey=times.join();
  }
  function earn(e){
    if(!e)return null;
    const now=e.at||Date.now();
    return M.append(data(),e,now,['task','client','skill','upload','challenge'].includes(e.type)&&M.goals(state,todayISO()));
  }
  function celebration(e){
    if(!e)return;
    entry=e;flashUntil=Date.now()+300000;
    schedule();
    const motivated=moments.reward(e);
    // Wait until the existing task/workout view has finished updating.
    requestAnimationFrame(()=>{
      if(entry!==e)return;
      el('forest-earned')?.remove();
      if(motivated){if(el('forest-stage')&&modeLive)refresh();return}
      const box=document.createElement('div');box.id='forest-earned';box.role='status';
      const note=e.weekly?'7-day streak +300':e.relic>=0?M.relics[e.relic]+' found':e.daily?'Daily goals +100':e.healed?'Forest recovering':'My Life Forest';
      box.innerHTML=icon('leaf')+'<span>'+note+'</span><strong>+'+e.reward+' XP</strong>';
      document.body.appendChild(box);
      if(motion.enabled()){
        motion.pop(box.lastElementChild);
        box.firstElementChild.animate([{transform:'translateY(6px) scale(.15) rotate(-32deg)'},{transform:'translateY(-1px) scale(1.3)'},{transform:'none'}],{duration:850,easing:'ease-out'});
        for(let n=0;n<13;n++){
          const dot=document.createElement('i');box.appendChild(dot);
          const a=n*2.4;
          dot.animate([{transform:'scale(.4)'},{opacity:.98,offset:.2},{opacity:0,transform:'translate('+Math.cos(a)*87+'px,'+(Math.sin(a)*48-25)+'px) scale(0)'}],{duration:1300,fill:'forwards'});
        }
      }
      setTimeout(()=>box.remove(),2600);
      if(el('forest-stage')&&modeLive)refresh();
    });
  }
  function choices(id,kind='task'){
    return `<select aria-label="Activity type" class="select forest-kind" id="${id}">${Object.entries(M.kinds).map(([key,[label,xp]])=>`<option value="${key}" ${kind===key?'selected':''}>${label} · ${xp} XP</option>`).join('')}</select>`;
  }
  function card(){
    return `<div id="forest-home"><section class="life" id="life">
      <header><div class="forest-name"><h2>My Life Forest</h2><div class="life-meta" id="life-meta"></div></div>
       <div class="forest-tools">${button('Forest journal','graph','journal()')}${button('Forest settings','tune','settings()')}${button('Close explore','back','expand(false)','life-close')}</div></header>
      <div class="life-vitals">
        <div id="life-progress"></div>
        <button id="life-health" onclick="forest.journal()"></button>
        <button id="life-preview" onclick="forest.preview()" aria-label="Preview full forest on day 365" disabled>${icon('spark')} Preview</button>
      </div>
      <div id="forest-stage">
        <div id="life-future" hidden>
          <div class="future-caption" role="status"><span>${icon('spark')} FOREST PREVIEW</span><strong>Day 365</strong></div>
          <button id="life-return" onclick="forest.returnLive()">${icon('back')} Back now <span id="life-countdown"></span></button>
        </div>
        <div id="life-loading">Growing your island…</div>
        <div id="life-top">
         <button class="explore-life" onclick="forest.expand(true)">${icon('expand')} Explore</button>
         <button id="life-world" onclick="forest.islands()"></button>
         <div class="forest-tools">${button('Nature sounds','silent','sound()','life-sound')}${button('Share forest','share','share()')}</div>
        </div>
        <div id="life-zoom"><button aria-label="Zoom in" onclick="forest.zoom(1)">+</button>${button('Center island','target','zoom(0)')}<button aria-label="Zoom out" onclick="forest.zoom(-1)">−</button></div>
        <button id="life-card" hidden onclick="this.hidden=true"></button>
        <div id="timeline" hidden>
          <div><span id="life-date"></span><button onclick="forest.live()">Back to live</button></div>
          <div><button id="life-play" onclick="forest.play()">Play</button><input aria-label="Forest history" type="range" min="0" value="0" step="1" oninput="forest.scrub(+this.value)"></div>
        </div>
      </div>
      <footer><button id="life-next" onclick="forest.journal()"></button>
       <button id="life-history" onclick="forest.changes()">${icon('clock')} History</button>
       <button id="life-time" aria-label="Timelapse" onclick="forest.history()">${icon('play')}<span>Timelapse</span></button>
      </footer>
    </section></div>`;
  }
  function fill(){
    const s=stats;
    const label=M.themes[M.theme(index)];
    el('life-meta').innerHTML=`Level ${s.level} · <strong id="life-xp">${num(s.xp)}</strong> XP · ${s.streak} day streak${s.rest?' · Resting':''}`;
    el('life-world').textContent=label+'  ·  '+(index+1)+'/'+s.amount+'  ›';
    el('life-progress').innerHTML=`<div class="life-score"><strong>Day ${s.days}</strong><span> / ${M.YEAR}</span></div>
       <div class="life-track" role="progressbar" aria-label="Productive days" aria-valuenow="${s.days}" aria-valuemin="0" aria-valuemax="${M.YEAR}"><i style="width:${s.days/M.YEAR*100}%"></i></div>`;
    el('life-health').setAttribute('aria-label','Forest health '+s.health+'%');
    el('life-health').innerHTML=icon('leaf')+' '+s.health+'%';
    el('life-preview').disabled=!engine||!modeLive;
    const left=(s.next?.[0]??M.YEAR)-s.days;
    const ahead=left>0?'Next · '+left+' active day'+(left>1?'s':'')+' left':num(s.islandTarget-s.xp)+' XP left'+(s.eta?' · ~'+num(s.eta)+'d':'');
    el('life-next').innerHTML=`<small>${ahead}</small><strong>${s.next?.[1]||(left?'365 active days':'Island '+(s.amount+1)+' · '+M.themes[M.theme(s.amount)])}</strong>`;
    if(s.dormant)el('life-next').innerHTML='<small>No activity · Day 0</small><strong>Tree dried out</strong>';
    if(prevXP!=null&&prevXP<s.xp&&modeLive&&motion.enabled()){
      const before=prevXP,span=s.xp-before,element=el('life-xp'),start=performance.now();
      requestAnimationFrame(function count(now){
        if(!element.isConnected)return;
        const p=Math.min(1,(now-start)/820);
        element.textContent=num(before+Math.round(span*(1-(1-p)**3)));
        if(p<1)requestAnimationFrame(count);
      });
    }
    prevXP=s.xp;
    const title='Forest sound · '+track(s.stage)[1];
    el('life-sound').title=title;
    el('life-sound').setAttribute('aria-label',title);
    el('life-sound').innerHTML=icon(audio&&!audio.paused?'sound':'silent');
    el('life-sound').setAttribute('aria-pressed',String(!!audio&&!audio.paused));
    el('life-sound').disabled=!modeLive;
    el('life-time').disabled=!modeLive;
  }
  function refresh(){
    if(!el('forest-stage')||previewUntil)return;
    const f=data();
    stats=M.snapshot(f,modeLive?Date.now():displayTime);
    index=Math.max(0,Math.min(index,stats.amount-1));
    fill();
    el('life-card').hidden=true;
    if(engine){
      const burst=modeLive&&entry&&Date.now()<=flashUntil;
      engine.show(stats,{quality:f.quality,battery:f.battery,reduced:!motion.enabled()},index,!!burst);
      if(burst&&(seen||full))entry=null;
    }
  }
  function preview(){
    if(!full||!engine||!modeLive||previewUntil||document.hidden)return;
    el('life-card').hidden=true;
    el('life').classList.add('previewing');
    el('life-future').hidden=false;
    const f=data();
    try{
      engine.show(M.preview(stats),{quality:f.quality,battery:f.battery,reduced:!motion.enabled()},index);
    }catch(e){
      el('life').classList.remove('previewing');el('life-future').hidden=true;
      refresh();toast('Unable to show preview. Try Low graphics.');return;
    }
    previewUntil=Date.now()+PREVIEW_MS;
    el('life-return').focus({preventScroll:true});
    countdown();
  }
  function countdown(){
    const left=previewUntil-Date.now();
    if(left<=0)return returnLive();
    const seconds=Math.ceil(left/1000);
    el('life-countdown').textContent=seconds+'s';
    previewTimer=setTimeout(countdown,left-(seconds-1)*1000);
  }
  function returnLive(){
    if(!previewUntil)return;
    clearTimeout(previewTimer);previewUntil=0;
    if(!el('life'))return;
    el('life').classList.remove('previewing');
    el('life-future').hidden=true;
    refresh();
    el('life-preview').focus({preventScroll:true});
  }
  function pick(t){
    const spot=el('life-card');if(!spot||!stats||previewUntil)return;
    if(stats.dormant){
      spot.innerHTML='<strong>Tree dried out</strong><span>Growth reached zero after inactivity. Finish a task or focus for at least 15 minutes to grow a new shoot.</span>';
      spot.hidden=false;return;
    }
    const e=M.origin(data(),t.i,index);
    const title=t.i<0?stats.stage>=100?'Green shoot':'Golden seed':(t.alive?'':'Dormant · ')+(t.i<stats.gold||stats.stage>=50000&&t.i%17===0?'Golden tree ':'Tree ')+(t.i+1);
    spot.innerHTML='<strong>'+title+'</strong><span>'+(e?esc(e.name)+' · '+dates(e.date)+' · +'+e.reward+' XP':'Complete a task to begin growing.')+'</span>';
    spot.hidden=false;
  }
  function activate(){
    const on=!!(el('forest-stage')&&(seen||full)&&!document.hidden);
    engine?.active(on);
    if(!on&&audio&&!audio.paused){audio.pause();if(el('life-sound')){el('life-sound').innerHTML=icon('silent');el('life-sound').setAttribute('aria-pressed','false')}}
  }
  function mount(){
    const stage=el('forest-stage');
    if(!stage){
      seen=false;observer?.disconnect();activate();prevXP=null;
      return;
    }
    if(!canvas){
      canvas=document.createElement('canvas');canvas.setAttribute('aria-label','Interactive 3D island. Drag to orbit, pinch to zoom, tap a tree for its origin.');
      observer=new IntersectionObserver(([obs])=>{
        seen=obs.isIntersecting;
        activate();
        if(seen&&entry&&modeLive){
          if(Date.now()<=flashUntil)refresh();
          else entry=null;
        }
      });
    }
    if(canvas.parentElement!==stage){
      stage.prepend(canvas);observer.disconnect();observer.observe(canvas);
    }
    if(engine)el('life-loading').hidden=true;
    refresh();
    if(!engine&&!loading){
      loading=import('./island/world.mjs?v=31').then(mod=>{
        engine=mod.createWorld(canvas,pick);
        if(!el('forest-stage'))return;
        el('life-loading').hidden=true;
        refresh();activate();
      }).catch(e=>{
        console.error('Life Forest',e);
        loading=null;
        if(el('life-loading'))el('life-loading').textContent='3D needs WebGL 2. Update Android System WebView and reopen.';
      });
    }
    activate();
  }
  function explore(){
    if(!el('life')){
      const host=document.createElement('div');
      host.id='forest-overlay-host';
      host.hidden=true;
      host.innerHTML=card();
      document.body.append(host);
      expand(true);
      mount();
      if(data().ambience&&!busy())sound();
    }
  }
  function expand(on){
    if(on===full)return;
    const section=el('life');if(!section)return;
    full=on;
    if(on){
      el('forest-home').style.height=section.offsetHeight+'px';
      document.body.append(section);
    }else{
      returnLive();
      if(!modeLive)live();
      el('forest-home')?.append(section);
      if(el('forest-home'))el('forest-home').style.height='';
    }
    document.body.classList.toggle('life-open',on);
    section.classList.toggle('exploring',on);
    if(!on&&el('forest-overlay-host')){
      el('forest-overlay-host').remove();
      mount();
      return;
    }
    engine?.resize();activate();
  }
  function close(){
    if(!full)return false;
    if(previewUntil){returnLive();return true}
    if(!modeLive)live();else expand(false);
    return true;
  }
  // Pre-mixed, crossfaded loops keep playback to one decoder even on a large island.
  function track(stage){
    if(stage>=20000)return ['fauna','Woodland wildlife'];
    if(stage>=5000)return ['river','Birds & stream'];
    if(stage>=2500)return ['grove','Forest breeze'];
    if(stage>=500)return ['canopy','Rustling leaves'];
    if(stage>=100)return ['sprout','First leaves'];
    return ['orbit','Deep space'];
  }
  function busy(){return activeTicker==='meditation'||!!document.querySelector('#phase.breathe')}
  function sound(){
    if(!modeLive||!full)return;
    if(audio&&!audio.paused){audio.pause();data().ambience=false;saveState();fill();return;}
    if(busy())return toast('Close Sleep or meditation before starting forest sounds.');
    const [key,name]=track(stats.stage);
    if(audio?.dataset.scene!==key){
      audio=new Audio('waves/'+key+'.mp3');
      audio.dataset.scene=key;
      audio.loop=true;
    }
    const playing=audio;
    playing.volume=.02;
    playing.play().then(()=>{
      if(playing!==audio||!full||document.hidden||playing.paused){playing.pause();return}
      if(!data().ambience){data().ambience=true;saveState()}
      fill();toast(name);
      const start=performance.now();
      requestAnimationFrame(function fade(now){
        if(playing.paused||playing!==audio)return;
        const p=Math.min(1,(now-start)/950);
        playing.volume=.02+.38*p;
        if(p<1)requestAnimationFrame(fade);
      });
    }).catch(e=>{if(e.name!=='AbortError')toast('Sound unavailable. Try again.')});
  }
  function history(){
    if(!engine||previewUntil)return;
    expand(true);
    audio?.pause();
    const f=data(),today=todayISO(),start=M.day(f.since),n=Math.max(0,M.serial(today)-M.serial(start));
    const times=new Set([f.since-1,Date.now()]);
    for(let i=0;i<n;i++)times.add(M.local(M.shift(start,i+1))-1);
    for(const a of f.log)times.add(a.at);
    frames=[...times].sort((a,b)=>a-b);
    const box=el('timeline');box.hidden=false;
    box.querySelector('input').max=frames.length-1;
    modeLive=false;el('life').classList.add('replay');
    plot(0);play();
  }
  function plot(n){
    playhead=n;displayTime=frames[n];refresh();
    el('timeline').querySelector('input').value=n;
    el('life-date').textContent='Day '+Math.max(1,1+M.serial(M.day(displayTime))-M.serial(M.day(data().since)))+' · '+dates(M.day(displayTime));
  }
  function stop(){
    clearInterval(timer);timer=null;
    if(el('life-play'))el('life-play').textContent='Play';
  }
  function play(){
    if(timer)return stop();
    if(playhead===frames.length-1)plot(0);
    el('life-play').textContent='Pause';
    timer=setInterval(()=>{
      if(document.hidden||!el('timeline')||el('modal-root').firstChild)return stop();
      plot(Math.min(frames.length-1,playhead+Math.ceil(frames.length/100)));
      if(playhead===frames.length-1)stop();
    },Math.max(300,Math.min(1900,18000/frames.length)));
  }
  function live(){
    stop();frames=null;modeLive=true;prevXP=null;
    el('timeline').hidden=true;el('life').classList.remove('replay');refresh();
  }
  async function share(){
    if(!engine)return;
    try{
      const url=engine.capture();
      if(window.AndroidBridge?.shareForest){AndroidBridge.shareForest(url.split(',')[1]);return}
      const blob=await (await fetch(url)).blob(),file=new File([blob],'my-life-forest.jpg',{type:'image/jpeg'});
      if(navigator.canShare?.({files:[file]}))return await navigator.share({title:'My Life Forest',files:[file]});
      const a=document.createElement('a');a.href=url;a.download=file.name;a.click();
    }catch(e){if(e.name!=='AbortError')toast('Could not share the forest. Try again.')}
  }
  function islands(){
    stop();
    const s=stats;
    openModal(`<div class="forest-sheet"><h2>My islands</h2>
      ${Array.from({length:s.amount},(_,i)=>`<button class="life-island theme${M.theme(i)}" onclick="forest.visit(${i})" aria-pressed="${i===index}"><i></i><span>${M.themes[M.theme(i)]}<small>Island ${i+1} · ${s.trees} trees</small></span>${i===index?'Here':'Visit'}</button>`).join('')}
      <p>Next island · ${M.themes[M.theme(s.amount)]} at ${num(50000+10000*s.amount)} XP</p>
      <p>After 365 productive days, every 10,000 XP above 50,000 opens a new island. All XP from your first year counts.</p>
      <button class="btn btn-secondary" onclick="closeModal()">Close</button></div>`);
  }
  function visit(n){closeModal();index=n;engine?.zoom(0);refresh()}
  function changes(page=0){
    stop();
    const s=stats,events=M.journey(data(),s.at,true).events.reverse();
    const limit=20,rows=events.slice(page*limit,(page+1)*limit);
    const status=s.dormant?'Your tree dried out':events[0]?.kind==='loss'?'Growth slowed':s.days<s.peak?'Growing back':'Forest growth';
    openModal(`<div class="forest-sheet day-log">
      <div class="eyebrow">My Life Forest</div><h2>Growth history</h2>
      <div class="life-numbers"><div><strong>${s.days}</strong>Day now</div><div><strong>${s.peak}</strong>Best day</div><div><strong>${s.lost}</strong>Days lost</div></div>
      <h3>${status}</h3>
      <p>${s.dormant?'Complete one task to grow a new shoot. Your XP and history are safe. ':''}Each 24 hours without completed work costs one day. Rest and vacation pause the clock. Finish work on consecutive dates to keep both days.</p>
      <div>${rows.map(e=>{
        const down=e.to<e.from;
        const title=({dried:'Tree dried out',loss:'Growth slowed',recovery:'Growing back',restored:'Day restored',growth:'Productive day'})[e.kind];
        const time=new Date(e.at).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
        return `<div class="life-line ${down?'lost':'gained'}"><span><small>${dates(M.day(e.at))} · ${time}</small><strong>${title}</strong><small>${down?'24h without completed work':esc(e.name)}</small></span><b>Day ${e.from} → ${e.to}</b></div>`;
      }).join('')||'<p>Complete your first task to start your history.</p>'}</div>
      ${page?`<button class="btn btn-secondary" onclick="forest.changes(${page-1})">Newer</button>`:''}
      ${events.length>(page+1)*limit?`<button class="btn btn-secondary" onclick="forest.changes(${page+1})">Older</button>`:''}
      <button class="btn btn-primary" onclick="closeModal()">Done</button>
    </div>`);
  }
  function journal(){
    stop();
    const s=stats,f=data(),n=s.next;
    const last=s.last,weekGift=f.log.filter(e=>e.at<=s.at&&e.relic>=0).at(-1);
    openModal(`<div class="forest-sheet"><div class="eyebrow">My Life Forest</div><h2>Forest journal</h2>
      <div class="life-numbers">${[['Trees',s.total],['Living',s.living],['Dead',s.total-s.living]].map(([l,k])=>`<div><strong>${num(k)}</strong>${l}</div>`).join('')}</div>
      <p>Health ${s.health}% · ${s.streak} day streak · ${s.amount} island${s.amount>1?'s':''}</p>
      <h3>Day ${s.days} of ${M.YEAR}</h3>
      <p>Each day you complete a task, challenge step, workout or 15+ minute focus session counts once. More activities earn XP. Each 24 hours without completed work costs one growth day. Rest days and vacations pause the clock.</p>
      ${s.days<M.YEAR?`<p>${n?`${n[1]} · Day ${n[0]}. `:''}${M.YEAR-s.days} productive days to complete your year.</p>`:
        `<p>Year complete · ${num(s.islandTarget-s.xp)} XP until ${M.themes[M.theme(s.amount)]}${s.eta?' · ~'+num(s.eta)+' days at your recent pace':''}.</p>`}
      <button class="btn btn-secondary" onclick="forest.changes()">Growth history</button>
      <button class="btn btn-secondary" onclick="forest.islands()">Explore islands</button>
      <p>Drag to orbit. Pinch to zoom and move two fingers to pan. Tap a tree to see what grew it.</p>
      <h3>Weekly mystery</h3>
      <p>${weekGift?'Latest find · '+M.relics[weekGift.relic]+' · '+dates(weekGift.date):'Your first gem arrives on your first productive day next week.'} Find a crystal on the first activity of each new week. Every 7 productive days in a streak turns a tree gold.</p>
      <h3>Activity</h3><p>${last?'Last contribution · '+dates(last.date):'Add a task, pick its type and tick it when finished.'}</p>
      ${f.log.filter(a=>a.at<=s.at).slice(-20).reverse().map(a=>`<div class="life-line"><span>${esc(a.name)}<small>${dates(a.date)}${a.daily?' · Goals +100':''}${a.weekly?' · Streak +300':''}${a.relic>=0?' · '+M.relics[a.relic]:''}</small></span><b>+${a.reward}</b></div>`).join('')}
      <details><summary>Growth milestones</summary>${M.milestones.map(([x,k,stage])=>`<div class="life-line"><span>${s.stage>=stage?'✓ ':''}${k}</span><b>Day ${x}</b></div>`).join('')}</details>
      <details><summary>How XP works</summary><p>Task or challenge step +20. Skill or completed workout +40. Client delivery +60. Upload +80. Focus earns 1 XP per full minute from a minimum session of 15 minutes. Finish all today’s tasks and challenge steps for +100 once. Every 7 streak days earn +300. Undoing a tick never awards it twice.</p></details>
      <button class="btn btn-primary" onclick="closeModal()">Done</button></div>`);
  }
  function settings(){
    stop();
    const f=data(),today=todayISO(),now=Date.now();
    openModal(`<div class="forest-sheet">
      <div class="eyebrow">My Life Forest</div><h2>Forest settings</h2>
      <label>Graphics<select class="input" aria-label="Graphics" onchange="forest.option('quality',+this.value)">
        ${['Low','Medium','High'].map((k,i)=>`<option value="${i}" ${i===f.quality?'selected':''}>${k}</option>`).join('')}
      </select></label>
      <label class="life-check"><input type=checkbox ${f.battery?'checked':''} onchange="forest.option('battery',this.checked)"> Battery saver</label>
      <p>Uses low detail and 10 frames per second while idle. Rendering pauses off screen.</p>
      ${window.AndroidBridge?.forestWarnings?`<label class="life-check"><input type=checkbox ${f.warnings?'checked':''} onchange="forest.option('warnings',this.checked)"> Inactivity warnings</label>`:''}
      <h3>Rest & vacation</h3>
      <p>Pause drying and protect your streak without earning XP. The break starts now or on a future date. Previous damage stays until you finish productive work.</p>
      ${f.breaks.map((b,i)=>b.to>now?`<div class="life-line"><span>${b.kind==='rest'?'Rest day':'Vacation'}<small>${dates(M.day(b.from))} – ${dates(M.day(b.to-1))}</small></span><button class="btn btn-sm btn-secondary" onclick="forest.end(${i})">${b.from>now?'Cancel':'End'}</button></div>`:'').join('')}
      <label>Start<input id="life-from" type="date" class="input" min="${today}" value="${today}"></label>
      <button class="btn btn-secondary" onclick="forest.plan('rest')">Plan one rest day</button>
      <label>Last day of vacation<input type="date" class="input" id="life-to" min="${today}" value="${offsetDateISO(6)}"></label>
      <button class="btn btn-secondary" onclick="forest.plan('vacation')">Plan vacation</button>
      <div id="life-error" role="status"></div>
      <button class="btn btn-primary" onclick="closeModal()">Done</button>
    </div>`);
  }
  function persist(){
    if(!saveState()){toast('Low storage. Could not save.');return false}
    schedule();refresh();return true;
  }
  function plan(kind){
    const start=el('life-from').value,end=kind==='rest'?start:el('life-to').value;
    if(!start||start<todayISO()||!end||end<start||!M.plan(data(),start,end,kind,Date.now())){
      el('life-error').textContent='Choose available dates within a 366-day period.';return;
    }
    persist();settings();
  }
  function end(i){
    const f=data(),b=f.breaks[i];
    if(b.from>=Date.now())f.breaks.splice(i,1);else b.to=Date.now();
    persist();settings();
  }
  function option(k,v){data()[k]=v;persist()}
  function launch(){
    if('scrollRestoration' in window.history)window.history.scrollRestoration='manual';
    prepare(state);
    let recovered;
    const session=state.studio.focus.inProgress;
    if(session?.end>0&&typeof session.id==='string'){
      const cfg=state.studio.focus;
      if(session.end<=Date.now()){
        const record={id:session.id,mode:'focus',minutes:cfg.duration,label:cfg.label||'Deep work',date:M.day(session.end),time:timeFormat.format(session.end)};
        if(!state.studio.sessions.some(s=>s.id===record.id)){
          state.studio.sessions.unshift(record);
          recovered=record;
        }
        cfg.remainingSec=cfg.duration*60;
        delete cfg.inProgress;
      }else{
        cfg.remainingSec=Math.min(cfg.duration*60,Math.ceil((session.end-Date.now())/1000));
        setTimeout(()=>{if(state.studio.focus.inProgress===session&&!activeTicker)toggleStudioTicker('focus',session)},0);
      }
    }
    const award=recovered&&M.focus(recovered);
    if(award)award.at=session.end;
    if(saveState(award)&&recovered&&!award)moments.show('focus',moments.focusSummary(recovered.minutes,recovered.date));
    schedule();
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden){stop();returnLive()}
      else if(modeLive&&el('forest-stage'))refresh();
      activate();
    });
    window.addEventListener('pagehide',returnLive);
    setInterval(()=>{if(!document.hidden&&(seen||full)&&modeLive&&el('forest-stage'))refresh()},60000);
    window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!el('modal-root').firstChild)close()});
  }
  return {explore,changes,preview,returnLive,launch,card,prepare,choices,mount,refresh,schedule,earn,celebration,expand,close,journal,settings,sound,history,play,live,share,visit,islands,plan,end,option,
    scrub(n){stop();plot(n)},zoom(d){engine?.zoom(d)},info:()=>engine?.info()};
})();
