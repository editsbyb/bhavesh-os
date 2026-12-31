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
    const pct=c?Math.floor(100*s.count/c.days):0;
    return `<button class="run-banner ${green?'achieved':''}" onclick="selectDock('challenge')" >
      <span class="run-copy"><span class="run-tag">${green?ICONS.check:flag} ${badge}</span>
      <strong>${c?esc(c.name):'Create your<br>own challenge'}</strong>
      ${c?`<span class="run-progress"><i><b style="width:${pct}%"></b></i>${pct}%</span>`:''}</span>
      <span class="date-art champion">${trophy(true)}</span>
      <span class="run-action"><span>${progress}</span><b>${!c?'Get started':s.ended?'Results':s.locked?'View day':'Open day'} ${glassIcons.arrow}</b></span>
    </button>`;
  }
  function show(html){
    if(document.querySelector('#modal-root .modal-sheet'))closeModal();
    document.getElementById('app').innerHTML=html;
  }
  function dailyScore(count,total){
    const pct=count===total?100:Math.min(99,Math.round(count*100/total));
    const slots=Math.min(10,total);
    const dots=Array.from({length:slots},(_,n)=>`<i class="${n<Math.floor(count*slots/total)?'filled':''}"></i>`).join('');
    return `<div class="score-top"><span>Tasks complete</span><strong>${count} / ${total}</strong></div>
      <div class="score-main"><strong>${pct}<em>%</em></strong><div class="score-dots" style="--cols:${slots<=5?slots:Math.ceil(slots/2)}" aria-hidden="true">${dots}</div></div>`;
  }
  function heading(label,back='closeModal()') {
    return `<header class="cx-between"><h2>${label}</h2><button type="button" class="dismiss" aria-label="Close" onclick="${back}">×</button></header>`;
  }
  function create() {
    if(runs()[0] && !status(runs()[0]).ended) return open();
    window.scrollTo(0,0);
    show(`<form class="cx-form run-form" onsubmit="challenges.start(event)">
      <div class="challenge-title"><small>${stamp(todayISO())} · Day 1</small>
      <div class="cx-between"><h2>New challenge</h2>${runs().length?'<button type="button" class="cx-link" onclick="challenges.open()">Back</button>':flag}</div></div>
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
  function commit(next,award=null) {
    const previous=state.challenges;
    state.challenges=next;
    if(!saveState(award)) {
      state.challenges=previous;
      toast('Could not save. Check device storage.');
      return false;
    }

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
    if(commit([c,...runs()])) {open();window.scrollTo(0,0);}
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
    const strip=Array.from({length:expanded?until-from:7},(_,k)=>{
      const j=from+k;
      const dayDate=new Date(dateAt(c,j)+'T12:00:00');
      if(j>=range)return `<button disabled class="outside"><small>${weekday.format(dayDate)}</small><span>${dayDate.getDate()}</span></button>`;
      const completed=done(c,j);
      const missed=!completed && (j<s.index || s.ended);
      const dayText=weekday.format(new Date(dateAt(c,j)+'T12:00:00'));
      const label=completed?'complete':missed?'incomplete':j===s.index?'today':'upcoming';
      return `<button class="${completed?'won':missed?'missed':''}" aria-label="Day ${j+1}, ${label}" aria-pressed="${j===i}" ${j>current?'disabled':''} onclick="challenges.open(${pos},${j},${expanded})">
        ${expanded?'':`<small>${dayText}</small>`}<span>${expanded?j+1:dayDate.getDate()}</span></button>`;
    }).join('');
    const level=s.count===c.days?100:Math.floor(100*s.count/c.days);
    const best=s.ended?bestStreak(c):streak(c,s.locked?s.index:s.index-1);
    const outcome=s.count===c.days?'Challenge complete':c.stopped?'Ended early':'Challenge ended';
    const month=new Date(stampDate+'T12:00:00').toLocaleDateString('en-GB',{month:'long',year:'numeric'});
    show(`<div class="run-detail" data-pos="${pos}">
      <header class="challenge-title">
        <div class="cx-between"><small>${s.ended?outcome:'Challenge'}${c.role?' · '+esc(c.role):''}</small>
        <button class="cx-link manage-runs" onclick="challenges.history()">Manage ${glassIcons.right}</button></div>
        <h2>${esc(c.name)}</h2>
        <div class="run-meta"><span>${s.count} / ${c.days} days</span><span>${level}% overall</span><span>${best}-day ${s.ended?'best':'streak'}</span></div>
      </header>
      <div class="day-browser">
        <div class="cx-between"><strong>${expanded?'Days '+(from+1)+'–'+until:month}</strong>
          ${range>7?`<button class="expand-days" aria-expanded="${expanded}" onclick="challenges.open(${pos},${i},${!expanded})">${expanded?'Show week':'All days'} ${glassIcons.right}</button>`:''}
        </div>
        <div class="day-strip ${expanded?'full-grid':''}">${strip}</div>
        ${expanded&&range>chunk?`<div class="cx-between"><button class="expand-days" ${from===0?'disabled':''} onclick="challenges.open(${pos},${i},true,${from/chunk-1})">Previous</button><button class="expand-days" ${until===range?'disabled':''} onclick="challenges.open(${pos},${i},true,${from/chunk+1})">Next</button></div>`:''}
      </div>
      <section class="day-score" aria-live="polite">${dailyScore(checked.length,c.tasks.length)}</section>
      <div class="day-heading cx-between"><strong>${i===s.index?'Today':stamp(stampDate)} · Day ${i+1}</strong>
      <small class="${finished?'day-success':''}">${finished?'Complete':live?'Tick to finish':'Incomplete'}</small></div>
      <div class="day-items">${c.tasks.map((text,n)=>{
        const ok=checked.includes(n);
        return `<button class="cx-check" ${live?'':'disabled'} aria-pressed="${ok}" onclick="challenges.tick(${n},'${stampDate}')"><span><small>Task ${String(n+1).padStart(2,'0')}</small>${esc(text)}</span><b>${ICONS.check}</b></button>`;
      }).join('')}</div>
      ${live?'<small>The last tick locks today’s list.</small>':finished&&!s.ended&&i===current?'<p class="day-success">Locked for today. The next list opens at midnight.</p>':''}
      ${c.rules?`<div class="rule-note"><strong>Rules</strong><p>${esc(c.rules)}</p></div>`:''}
      ${s.ended && s.count===c.days && pos===0?'<button class="replay-win" onclick="challenges.replay()">Replay celebration '+ICONS.play+'</button>':''}
      ${s.ended&&pos===0?'<button class="cx-primary" onclick="challenges.create()">New challenge</button>':''}
      ${!s.ended&&i!==current?'<button class="cx-primary" onclick="challenges.open()">Back to today</button>':''}
      <div class="cx-between run-links">${pos?'<button onclick="challenges.open()">Back to latest</button>':''}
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
    if(!commit([updated,...runs().slice(1)],ForestModel.challengeDay(updated,s.index))) return;
    if(row.includes(n))retro.progress();
    const item=document.querySelectorAll('.day-items button')[n];
    if(item) {
      const checked=row.includes(n);
      item.setAttribute('aria-pressed',checked);
      motion.task(item,checked);
      document.querySelector('.day-score').innerHTML=dailyScore(row.length,c.tasks.length);
    }
    if(done(updated,s.index)){
      const panel=document.querySelector('.run-detail');
      panel?.querySelectorAll('button').forEach(b=>b.disabled=true);
      const show=()=>{
        if(!panel?.isConnected || panel.closest('.leaving'))return;
        const final=status(updated);
        open();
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
    openModal(`<div class="cx-form manage-list">${heading('All challenges')}
      ${runs().map((c,i)=>`<div class="manage-row">
        <button onclick="challenges.open(${i})"><strong>${esc(c.name)}</strong><small>${stamp(c.start)} · ${status(c).count}/${c.days} days</small></button>
        <button class="delete-run" onclick="challenges.confirmDelete(${i})">Delete</button>
      </div>`).join('')}
      <button class="btn btn-danger" onclick="challenges.confirmDelete(-1)">Delete all challenges</button></div>`);
  }
  let pendingRemoval;
  function confirmDelete(pos){
    const list=runs(), all=pos===-1;
    if(!list.length||(!all&&!list[pos]))return;
    pendingRemoval={list,pos};
    openModal(`<div class="cx-form">
      <h2>${all?'Delete all challenges?':'Delete challenge?'}</h2>
      <p>${all?'All challenges and their daily logs':esc(list[pos].name)+' and its daily log'} will be removed permanently. Your completed forest days and regular tasks will stay.</p>
      <button class="btn btn-danger" onclick="challenges.erase()">${all?'Delete all':'Delete challenge'}</button>
      <button class="btn btn-secondary" onclick="challenges.history()">Cancel</button>
    </div>`);
  }
  function erase(){
    if(!pendingRemoval||runs()!==pendingRemoval.list)return;
    const {list,pos}=pendingRemoval;
    if(!commit(pos===-1?[]:list.filter((_,i)=>i!==pos)))return;
    pendingRemoval=null;
    closeModal();
    open();
    window.scrollTo(0,0);
    toast(pos===-1?'All challenges deleted':'Challenge deleted');
  }
  let date='', timer;
  function rollover(){
    const today=todayISO();
    if(date && date!==today){
      if(currentRoute==='focus')render();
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
  return {status,banner,confirmDelete,erase,open,start,tick,plan,replay,stop,finish,create,history,flag};
})();
