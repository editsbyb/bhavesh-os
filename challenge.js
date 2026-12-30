// A day belongs to the local calendar, regardless of DST or how long the app was closed.
const challenges = (() => {
  const dayMs = 86400000;
  const serial = date => Date.parse(date+'T00:00:00Z') / dayMs;
  const dateAt = (c,i) => new Date((serial(c.start)+i)*dayMs).toISOString().slice(0,10);
  const runs = () => state.challenges || [];
  const flag = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V4c5-5 9 4 15 0v10c-6 4-10-5-15 0"/></svg>';
  const done = (c,i) => c.log[i]?.length === c.tasks.length;
  function streak(c,i){
    let n=0;
    while(i>=0 && done(c,i--)) n++;
    return n;
  }
  function bestStreak(c){
    let best=0,current=0;
    for(let i=0;i<c.days;i++){
      current=done(c,i)?current+1:0;
      best=Math.max(best,current);
    }
    return best;
  }
  function status(c) {
    const index = serial(todayISO())-serial(c.start);
    const count = Object.keys(c.log).filter(i=>done(c,i)).length;
    const locked = done(c,index);
    const ended = !!c.stopped || index>=c.days || count===c.days || (index===c.days-1 && locked);
    return {index,count,locked,ended,day:Math.min(c.days,Math.max(1,index+1))};
  }
  const stampFormat = new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short'});
  const stamp = iso => stampFormat.format(new Date(iso+'T12:00:00'));
  const weekday = new Intl.DateTimeFormat('en-GB',{weekday:'short'});
  function banner() {
    const c = runs()[0];
    const s = c && status(c);
    const green = c && (s.ended ? s.count===c.days : s.locked);
    const badge = !c ? 'Daily challenge' : s.ended ? (green?'Challenge complete':'Challenge ended') :
      'Day '+s.day+' of '+c.days+(s.locked?' · Done':'');
    const progress = !c ? 'Set your own rules' : s.ended ? s.count+' of '+c.days+(c.days===1?' day done':' days done') :
      s.locked ? 'Next day opens tomorrow' : (c.log[s.index]?.length || 0)+' of '+c.tasks.length+(c.tasks.length===1?' task done':' tasks done');
    const pct=c?Math.round(100*s.count/c.days):0;
    return `<button class="run-banner ${green?'achieved':''}" onclick="challenges.open()">
      <span class="run-copy"><span class="run-tag">${green?ICONS.check:flag} ${badge}</span>
      <strong>${c?esc(c.name):'Create your<br>own challenge'}</strong>
      ${c?`<span class="run-progress"><i><b style="width:${pct}%"></b></i>${pct}%</span>`:''}</span>
      ${s?.ended && green ? '<span class="date-art champion">'+trophy(true)+'</span>' : calendarArt()}
      <span class="run-action"><span>${progress}</span><b>${!c?'Get started':s.ended?'Results':s.locked?'View day':'Open day'} ${glassIcons.arrow}</b></span>
    </button>`;
  }
  function heading(label,back='closeModal()') {
    return `<header class="cx-between"><h2>${label}</h2><button type="button" class="dismiss" aria-label="Close" onclick="${back}">×</button></header>`;
  }
  function create() {
    if(runs()[0] && !status(runs()[0]).ended) return open();
    openModal(`<form class="cx-form run-form" onsubmit="challenges.start(event)">
      ${heading('New challenge')}
      <label>Challenge name<input name="title" class="input" required maxlength="72" placeholder="My editing comeback"></label>
      <div class="run-fields">
        <label>My role (optional)<input name="roleName" class="input" maxlength="70" placeholder="Video editor"></label>
        <label>Days<input name="duration" oninput="challenges.plan(this.form)" type="number" class="input" inputmode="numeric" min="1" max="3650" required placeholder="30"></label>
      </div>
      <div class="lengths">${[7,14,21,30].map(n=>`<button type="button" aria-pressed="false" onclick="challenges.plan(this.form,${n})">${n} days</button>`).join('')}</div>
      <label>Daily tasks · one per line<textarea class="input" name="tasks" required rows="3" maxlength="3000" placeholder="Edit one reel&#10;Post it before 8 pm"></textarea></label>
      <label>Rules (optional)<textarea class="input" name="rules" rows="2" maxlength="1600" placeholder="No scrolling until the edit is done."></textarea></label>
      <div class="start-note">${flag}<div><strong id="run-dates" aria-live="polite">Starts today</strong><small>The last tick locks the day. At midnight, unfinished days close and the next list opens.</small></div></div>
      <button class="cx-primary">Start challenge</button>
    </form>`);
  }
  function plan(form,days){
    const input=form.elements.duration;
    if(days) input.value=days;
    const n=input.valueAsNumber;
    form.querySelectorAll('.lengths button').forEach(b=>b.setAttribute('aria-pressed',parseInt(b.textContent,10)===n));
    document.getElementById('run-dates').textContent=input.validity.valid?
      'Today → '+formatDateShort(offsetDateISO(n-1)) : 'Starts today';
  }
  function commit(next,partial=false,award=null) {
    const previous=state.challenges;
    state.challenges=next;
    if(!saveState(award)) {
      state.challenges=previous;
      toast('Could not save. Check device storage.');
      return false;
    }
    refreshBanner(partial);
    return true;
  }
  function start(event) {
    event.preventDefault();
    if(runs()[0] && !status(runs()[0]).ended) return open();
    const values=new FormData(event.target);
    const name=values.get('title').trim();
    const tasks=values.get('tasks').split(/\r?\n/).map(t=>t.trim()).filter(Boolean);
    const days=Number(values.get('duration'));
    if(!name || !tasks.length) return toast('Enter a name and at least one task.');
    if(!Number.isInteger(days)||days<1||days>3650) return toast('Choose 1 to 3,650 days.');
    const c={id:uid(),name,days,tasks,start:todayISO(),role:values.get('roleName').trim(),rules:values.get('rules').trim(),log:{}};
    if(commit([c,...runs()])) open();
  }
  function open(pos=0,requested,expanded=false,page) {
    const c=runs()[pos];
    if(!c) return create();
    const s=status(c);
    const current=c.stopped ? c.last : s.day-1;
    const i=requested??current;
    const checked=c.log[i]||[];
    const finished=done(c,i);
    const live=pos===0 && !s.ended && i===s.index && !finished;
    const range=c.stopped?current+1:c.days;
    const chunk=35;
    const from=expanded?(page??Math.floor(i/chunk))*chunk:Math.max(0,Math.min(i-3,range-7));
    const until=Math.min(range,from+(expanded?chunk:7));
    const stampDate=dateAt(c,i);
    const strip=Array.from({length:until-from},(_,k)=>{
      const j=from+k;
      const completed=done(c,j);
      const missed=!completed && (j<s.index || s.ended);
      const dayText=weekday.format(new Date(dateAt(c,j)+'T12:00:00'));
      const label=completed?'complete':missed?'incomplete':j===s.index?'today':'upcoming';
      return `<button class="${completed?'won':missed?'missed':''}" aria-label="Day ${j+1}, ${label}" aria-pressed="${j===i}" ${j>current?'disabled':''} onclick="challenges.open(${pos},${j},${expanded})">
        ${expanded?'':`<small>${dayText}</small>`}<span>${j+1}</span></button>`;
    }).join('');
    const level=Math.round(100*s.count/c.days);
    const best=s.ended?bestStreak(c):streak(c,s.locked?s.index:s.index-1);
    const outcome=s.count===c.days?'Challenge complete':c.stopped?'Ended early':'Challenge ended';
    const dayLabel=finished?'Day complete':live?checked.length+' / '+c.tasks.length+' done':i>s.index?'Upcoming':'Incomplete';
    openModal(`<div class="run-detail" data-pos="${pos}">
      ${heading(s.ended?outcome:'Daily challenge')}
      <section class="run-summary">
        <div><small>${esc(c.role || 'Daily challenge')} · ${stamp(c.start)} – ${stamp(dateAt(c,c.stopped?current:c.days-1))}</small>
        <h3>${esc(c.name)}</h3></div>
        <div class="journey-ring" style="--value:${level}%"><b>${level}%</b></div>
        <div class="run-stats"><strong>${ICONS.check} ${s.count}/${c.days} ${c.days===1?'day':'days'}</strong><strong>${flag} ${best}-day ${s.ended?'best':'streak'}</strong></div>
      </section>
      <div class="day-browser">
        <div class="cx-between"><strong>${expanded?'Days '+(from+1)+'–'+until:'Daily progress'}</strong>
          ${range>7?`<button class="expand-days" aria-expanded="${expanded}" onclick="challenges.open(${pos},${i},${!expanded})">${expanded?'Show week':'All days'} ${glassIcons.right}</button>`:''}
        </div>
        <div class="day-strip ${expanded?'full-grid':''}">${strip}</div>
        ${expanded&&range>chunk?`<div class="cx-between"><button class="expand-days" ${from===0?'disabled':''} onclick="challenges.open(${pos},${i},true,${from/chunk-1})">Previous</button><button class="expand-days" ${until===range?'disabled':''} onclick="challenges.open(${pos},${i},true,${from/chunk+1})">Next</button></div>`:''}
      </div>
      <div class="day-heading cx-between"><strong>Day ${i+1} · ${stamp(stampDate)}</strong><small class="${finished?'day-success':''}" aria-live="polite">${dayLabel}</small></div>
      <div class="day-items">${c.tasks.map((text,n)=>{
        const ok=checked.includes(n);
        return `<button class="cx-check" ${live?'':'disabled'} aria-pressed="${ok}" onclick="challenges.tick(${n},'${stampDate}')"><b>${ok?ICONS.check:''}</b><span>${esc(text)}</span></button>`;
      }).join('')}</div>
      ${live?'<small>The last tick locks today’s list.</small>':finished&&!s.ended&&i===current?'<p class="day-success">Locked for today. The next list opens at midnight.</p>':''}
      ${c.rules?`<div class="rule-note"><strong>Rules</strong><p>${esc(c.rules)}</p></div>`:''}
      ${s.ended && s.count===c.days && pos===0?'<button class="replay-win" onclick="challenges.replay()">Replay celebration '+ICONS.play+'</button>':''}
      ${s.ended&&pos===0?'<button class="cx-primary" onclick="challenges.create()">New challenge</button>':''}
      ${!s.ended&&i!==current?'<button class="cx-primary" onclick="challenges.open()">Back to today</button>':''}
      <div class="cx-between run-links">${runs().length>1?'<button onclick="challenges.history()">All challenges</button>':''}
      ${!s.ended?'<button onclick="challenges.stop()">End early</button>':''}</div>
    </div>`);
    if(expanded && from<=i && i<until) {
      const grid=document.querySelector('.day-strip');
      const selected=grid.querySelector('[aria-pressed=true]');
      grid.scrollTop=selected.offsetTop-grid.clientHeight/2+selected.offsetHeight/2;
    }
  }
  function replay(){
    const c=runs()[0],s=status(c);
    if(s.count===c.days) motion.award(c,s,bestStreak(c));
  }
  function tick(n,date) {
    const c=runs()[0], s=status(c);
    if(date!==todayISO() || s.locked || s.ended || s.index<0 || !c.tasks[n]) return open();
    const old=c.log[s.index]||[];
    const row=old.includes(n)?old.filter(item=>item!==n):[...old,n];
    const updated={...c,log:{...c.log,[s.index]:row}};
    if(!commit([updated,...runs().slice(1)],true,row.includes(n)?ForestModel.step(c,s.index,n):null)) return;
    if(row.includes(n))retro.progress();
    const item=document.querySelectorAll('.day-items button')[n];
    if(item) {
      const checked=row.includes(n);
      item.setAttribute('aria-pressed',checked);
      item.querySelector('b').innerHTML=checked?ICONS.check:'';
      motion.task(item,checked);
      const count=document.querySelector('.day-heading small');
      count.textContent=row.length+' / '+c.tasks.length+' done';
      motion.pop(count);
    }
    if(done(updated,s.index)){
      const panel=document.querySelector('.run-detail');
      panel?.querySelectorAll('button').forEach(b=>b.disabled=true);
      const show=()=>{
        if(!panel?.isConnected || panel.closest('.leaving'))return;
        const final=status(updated);
        motion.award(updated,final,final.ended?bestStreak(updated):streak(updated,s.index));
      };
      if(motion.enabled())setTimeout(show,240);
      else show();
    }
  }
  function stop(){
    openModal(`<div class="cx-form">${heading('End this challenge?','challenges.open()')}
      <p>You’ll keep your progress, but won’t be able to tick more tasks.</p>
      <button class="btn btn-danger" onclick="challenges.finish()">End challenge</button>
      <button class="cx-link" onclick="challenges.open()">Keep going</button></div>`);
  }
  function finish(){
    const c=runs()[0];
    if(!status(c).ended && commit([{...c,stopped:true,last:status(c).day-1},...runs().slice(1)])) open();
  }
  function history(){
    openModal(`<div class="cx-form">${heading('All challenges')}${runs().map((c,i)=>`<button class="project-row" onclick="challenges.open(${i})"><span>${esc(c.name)}<small>${esc(c.start)} · ${status(c).count}/${c.days} days</small></span>${glassIcons.right}</button>`).join('')}</div>`);
  }
  function refreshBanner(partial){
    const node=document.querySelector('.run-banner');
    if(node) {
      const next=runs()[0];
      const result=status(next);
      if(partial && !result.locked && !result.ended && node.querySelector('.run-progress')){
        const n=next.log[result.index]?.length||0;
        node.querySelector('.run-action span').textContent=n+' of '+next.tasks.length+(next.tasks.length===1?' task done':' tasks done');
      } else {
        node.outerHTML=banner();
      }
    }
  }
  let date='', timer;
  function rollover(){
    const today=todayISO();
    if(date && date!==today){
      if(currentRoute==='home'){
        const draft=document.getElementById('todo-input')?.value;
        render();
        if(draft) document.getElementById('todo-input').value=draft;
      }
      const panel=document.querySelector('.run-detail');
      if(panel) open(Number(panel.dataset.pos));
    }
    date=today;
    clearTimeout(timer);
    const midnight=new Date();
    midnight.setHours(24,0,0,100);
    timer=setTimeout(rollover,Math.max(100,midnight-Date.now()));
  }
  window.addEventListener('pageshow',rollover);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)rollover();});
  return {status,banner,open,start,tick,plan,replay,stop,finish,create,history,flag};
})();


// Compact vector illustration. No external images or animation loop.
function calendarArt(){
  return `<svg class="date-art" viewBox="0 0 190 156" aria-hidden="true">
  <defs>
    <linearGradient id="sheets" x2=".6" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#ffe9ce"/></linearGradient>
    <linearGradient id="binding" x2=".4" y2="1"><stop stop-color="#ffcf82"/><stop offset=".48" stop-color="#ff8a25"/><stop offset="1" stop-color="#ff6314"/></linearGradient>
    <linearGradient id="metal" x2="1" y2=".35"><stop stop-color="#b85a28"/><stop offset=".26" stop-color="#fff5dd"/><stop offset=".55" stop-color="#fff"/><stop offset=".9" stop-color="#ab5227"/><stop offset="1" stop-color="#7a3515"/></linearGradient>
    <linearGradient id="token" x2=".3" y2="1"><stop stop-color="#fff4cf"/><stop offset=".14" stop-color="#ffc361"/><stop offset=".6" stop-color="#ff8116"/><stop offset="1" stop-color="#ff5a00"/></linearGradient>
    <radialGradient id="cast"><stop stop-color="#9c3000" stop-opacity=".38"/><stop offset="1" stop-color="#9c3000" stop-opacity="0"/></radialGradient>
  </defs>
  <ellipse cx="99" cy="132" rx="86" ry="19" fill="url(#cast)"/>
  <g transform="rotate(10 96 80) skewX(-5)">
    <rect x="46" y="31" width="116" height="99" rx="18" fill="#d45616"/>
    <rect x="42" y="31" width="116" height="97" rx="16" fill="#ffae67"/>
    <rect x="40" y="28" width="116" height="97" rx="16" fill="#ffe2ba" stroke="#ffeedd"/>
    <rect x="38" y="26" width="116" height="95" rx="16" fill="url(#sheets)" stroke="#fff"/>
    <path d="M38 57V42Q38 26 54 26H138Q154 26 154 42V57Z" fill="url(#binding)" stroke="#ffbe78"/>
    ${[65,128].map(x=>`<circle cx="${x}" cy="40" r="7" fill="#b64009"/><path d="M${x} 40v-14q0-14 10-14q10 0 10 14" fill="none" stroke="url(#metal)" stroke-width="9" stroke-linecap="round"/>`).join('')}
    ${Array.from({length:12},(_,i)=>`<rect x="${53+(i%4)*23}" y="${66+Math.floor(i/4)*16}" width="16" height="10" rx="3.6" fill="${[0,1,5,6].includes(i)?'#ff9961':'#f4d8c4'}"/>`).join('')}
    <path d="m77 86 5 4 9-11" stroke="#ff6000" stroke-width="4" fill="none" stroke-linecap="round"/>
  </g>
  <circle cx="141" cy="110" r="31" fill="#d95815"/>
  <circle cx="139" cy="107" r="31" fill="url(#token)" stroke="#ffcc88" stroke-width="2"/>
  <path d="m126 107 10 10 17-20" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  <path fill="#fff5d8" d="M25 38q0 11 10 12-10 1-10 12-1-11-11-12 10-1 11-12M166 14q1 9 9 10-8 1-9 10-1-9-9-10 8-1 9-10M15 91q0 6 6 7-6 0-6 7-1-7-7-7 6-1 7-7"/>
  <path d="m167 60 10-6m-8 14 13 2M29 76l-12-6" stroke="#fff1d9" stroke-width="4" stroke-linecap="round"/>
  </svg>`;
}
