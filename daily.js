// Rules live in the same daily backup as tasks. Only the appearance clock is device-local.
const boundaries = (() => {
  const examples = ['No Reels before 8 PM', 'No junk food', 'No phone in bed'];
  const validDay = day => /^\d{4,}-\d\d-\d\d$/.test(day) && Number.isFinite(Date.parse(day));
  const rules = day => state.noRules?.[day] || [];
  function normalize(raw) {
    const days = {};
    for (const [day, entries] of Object.entries(raw || {})) {
      if (!validDay(day) || !Array.isArray(entries) || !entries.length) continue;
      if (entries.every(e => typeof e?.text === 'string' && e.text.trim())) {
        days[day] = entries.map(e => ({text:e.text.trim().slice(0,100), kept:e.kept===true}));
      }
    }
    return days;
  }
  function card(day) {
    if (!validDay(day)) return '';
    const list = rules(day), count = list.filter(r=>r.kept).length;
    const future = day > todayISO();
    const icon = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M6 6L18 18"/></svg>';
    return `<section class="card boundaries ${list.length&&count===list.length?'kept-all':''}" data-day="${day}">
      <div class="rule-head"><span class="no-sign">${icon}</span><h2>Anti-To-Do</h2>
      ${list.length?`<button onclick="boundaries.edit()">Edit</button>`:''}</div>
      ${list.length?`
        <div class="rule-progress"><span aria-live="polite">${list.length&&count===list.length?'All '+count+' kept':count+' of '+list.length+' kept'}</span>
          <span aria-hidden="true">${list.slice(0,6).map((r,i)=>`<i class="${i<Math.floor(count*Math.min(6,list.length)/list.length)?'filled':''}"></i>`).join('')}</span></div>
        ${list.map((r,i)=>`<button class="rule-row" aria-pressed="${r.kept}" onclick="boundaries.tick(${i})" ${future?'disabled':''}>
          <span>${esc(r.text)}</span><b>${r.kept?ICONS.check:''}</b></button>`).join('')}
        ${future?'<small>Check these on the day.</small>':''}`:`
        <p>What will you avoid today?</p>`}
      <form class="rule-add" onsubmit="event.preventDefault();boundaries.add(this)">
        <input aria-label="New Anti-To-Do rule" class="input" maxlength="100" required placeholder="No Reels before 8 PM">
        <button type="submit" class="cx-primary add-entry">${ICONS.plus}<span>Add</span></button>
      </form>
      ${list.length?'':'<button class="rule-batch" onclick="boundaries.edit()">Set 3 rules together</button>'}
    </section>`;
  }
  function replace(day) {
    const box=document.querySelector('.boundaries');
    if(box?.dataset.day===day)box.outerHTML=card(day);
    const log=document.getElementById('rule-log-'+day);
    if(log)log.textContent=summary(day);
  }
  function summary(day) {
    const list=rules(day);
    return list.length?'Anti-To-Do · '+list.filter(r=>r.kept).length+'/'+list.length+' kept':'';
  }
  function add(form){
    const day=form.closest('.boundaries').dataset.day;
    const input=form.querySelector('input'), text=input.value.trim();
    const old=rules(day);
    if(!text||old.some(r=>r.text.toLowerCase()===text.toLowerCase())){
      input.focus();return toast(text?'Rule already added':'Write a rule first');
    }
    commit(day,[...old,{text,kept:false}]);
  }
  function edit() {
    const day=document.querySelector('.boundaries').dataset.day;
    const list=rules(day);
    const yesterday=rules(offsetDateISO(-1));
    const reuse=day===todayISO() && yesterday.length && !list.length;
    openModal(`<form id="rule-form" class="stack" data-day="${day}" onsubmit="event.preventDefault();boundaries.submit(this)">
      <div class="eyebrow">${esc(formatDateNice(day))}</div>
      <h2 class="section-title">Your rules</h2>
      ${list.length?'<small>Clear a field to remove that rule.</small>':''}
      ${Array.from({length:list.length||Math.max(3,reuse?yesterday.length:0)},(_,i)=>`<label><span class="field-label">Rule ${i+1}</span>
        <input class="input" placeholder="${examples[i]||'Rule'}" maxlength="100" value="${esc(list[i]?.text)}" enterkeyhint="${i===(list.length||3)-1?'done':'next'}"></label>`).join('')}
      <div class="rule-hint" role="status"></div>
      ${!list.length?`<button type="button" class="rule-copy" onclick="boundaries.fill(${!!reuse})">${reuse?'Use yesterday’s rules':'Use these examples'}</button>`:''}
      <div class="rule-buttons"><button class="btn btn-secondary" type="button" onclick="closeModal()">Cancel</button>
      <button class="btn btn-primary" type="submit">Save rules</button></div>
      ${list.length?'<button type="button" class="rule-copy" onclick="boundaries.clearDay()">Clear this day</button>':''}
    </form>`);
  }
  function clearDay(){
    const day=document.getElementById('rule-form').dataset.day;
    openModal(`<div class="stack"><h2 class="section-title">Clear this day’s rules?</h2>
      <p style="margin:0">This removes the rules and ticks for ${esc(formatDateNice(day))} only.</p>
      <div class="rule-buttons"><button class="btn btn-secondary" onclick="boundaries.edit()">Cancel</button>
      <button class="btn btn-danger" onclick="boundaries.remove('${day}')">Clear rules</button></div></div>`);
  }
  function fill(reuse){
    const values=reuse?rules(offsetDateISO(-1)).map(r=>r.text):examples;
    document.querySelectorAll('#rule-form input').forEach((input,i)=>input.value=values[i]||'');
  }
  function submit(form){
    const day=form.dataset.day, old=rules(day);
    const texts=[...form.querySelectorAll('input')].map(input=>input.value.trim()).filter(Boolean);
    if(!texts.length||new Set(texts.map(t=>t.toLowerCase())).size!==texts.length){
      form.querySelector('.rule-hint').textContent='Enter at least one rule and avoid duplicates.';
      return;
    }
    commit(day,texts.map(text=>({text,kept:old.some(r=>r.text===text && r.kept)})));
  }
  function store(day,list) {
    const old=state.noRules;
    state.noRules={...old};
    if(list.length)state.noRules[day]=list;
    else delete state.noRules[day];
    if(saveState())return true;
    state.noRules=old;
    toast('Storage full. Rules could not be saved.');
    return false;
  }
  function commit(day,list){
    if(!store(day,list))return;
    closeModal();
    replace(day);
    if(currentRoute==='todo')refreshTasks();
    rollover();
  }
  function tick(i){
    const day=document.querySelector('.boundaries').dataset.day;
    if(day>todayISO()||!rules(day)[i])return;
    const next=rules(day).map((r,n)=>n===i?{...r,kept:!r.kept}:r);
    if(!store(day,next))return;
    if(next[i].kept && day===todayISO()){
      retro.progress();
      moments.show('rule','Rule kept · '+next[i].text);
    }
    replace(day);
    motion.task(document.querySelectorAll('.rule-row')[i],next[i].kept);
    if(!moments.active()&&next.every(r=>r.kept))toast(next.length+' of '+next.length+' · Promises kept!');
  }
  function refreshTasks(){
    const draft=document.getElementById('todo-input')?.value;
    const tag=document.getElementById('todo-tag')?.value;
    const kind=document.querySelector('#todo-kind,#home-kind')?.value;
    render();
    if(draft)document.getElementById('todo-input').value=draft;
    if(tag)document.getElementById('todo-tag').value=tag;
    if(kind)document.querySelector('#todo-kind,#home-kind').value=kind;
  }
  let lastDay;
  function rollover(){
    const day=todayISO();
    if(!lastDay){lastDay=day;return;}
    if(day===lastDay||document.getElementById('rule-form'))return;
    const follow=todoSelectedDate===lastDay;
    if(follow)todoSelectedDate=day;
    lastDay=day;
    if(currentRoute==='home'||(currentRoute==='todo'&&follow))refreshTasks();
  }
  return {normalize,card,add,edit,submit,fill,clearDay,remove:day=>commit(day,[]),tick,summary,rollover};
})();

// Wall-clock time survives Android process death. A return starts one recovery,
// never restarts it on tab changes or on each consecutive completion.
const retro = (() => {
  const span=48*60*60*1000, key='bhavesh-display-v1';
  const fresh=now=>({seen:now,baseline:now,healing:0,initial:0});
  const severity=age=>age<span?0:Math.min(1,.4+.6*(age-span)/span);
  function advance(previous,now,event) {
    let s={...previous};
    if(![s.baseline,s.seen,s.initial,s.healing].every(Number.isFinite) ||
       s.seen>now || s.healing>now || s.baseline>now)s=fresh(now);
    const away=severity(now-s.seen);
    if(s.healing && now-s.healing>=span){
      s.baseline=Math.max(s.baseline,s.healing+span);
      s.healing=0;
      s.initial=0;
    }
    let damage=s.healing?s.initial*(1-(now-s.healing)/span):severity(now-s.baseline);
    damage=Math.max(damage,away);
    if(damage && !s.healing && (event==='progress'||event==='return')){
      s.healing=now;
      s.initial=damage;
    }
    if(event==='progress')s.baseline=now;
    s.seen=now;
    return {clock:s,damage};
  }
  let clock,damage=0,previewTimer;
  const enabled=()=>state.prefs.retro!==false;
  function persist(){
    try{localStorage.setItem(key,JSON.stringify(clock));}catch{}
  }
  function paint(){
    const value=previewTimer?1:enabled()?damage:0;
    const root=document.documentElement;
    root.classList.toggle('retro-on',enabled());
    root.classList.toggle('worn',value>0);
    root.classList.toggle('restoring',!!(enabled()&&clock.healing&&!previewTimer));
    root.style.setProperty('--wear',String(value));
    const status=document.getElementById('retro-status');
    if(!status)return;
    status.textContent=previewTimer?'Preview · 8 sec':!enabled()?'Off':clock.healing?
       'Restoring · '+Math.ceil((clock.healing+span-Date.now())/3600000)+'h left':damage?'Worn':'Clean';
    const btn=document.getElementById('retro-preview');
    btn.textContent=previewTimer?'End preview':'Preview';
    btn.disabled=!enabled();
  }
  function update(event){
    const result=advance(clock,Date.now(),event);
    clock=result.clock;damage=result.damage;
    persist();paint();
  }
  function finishPreview(){
    clearTimeout(previewTimer);previewTimer=null;paint();
  }
  function preview(){
    if(previewTimer)return finishPreview();
    previewTimer=setTimeout(finishPreview,8000);
    paint();
  }
  function reset(announce=true){
    clock=fresh(Date.now());damage=0;
    persist();finishPreview();
    if(announce)toast('Look restored · Your data is unchanged');
  }
  function toggle(on){
    state.prefs.retro=on;
    saveState();reset(false);
  }
  function panel(){
    return `<section class="card stack retro-card">
      <div class="row-between">
        <h2 class="section-title" id="retro-name">Retro glass</h2>
        <label class="retro-switch"><input type="checkbox" role="switch" aria-labelledby="retro-name" onchange="retro.toggle(this.checked)" ${enabled()?'checked':''}><span></span></label>
      </div>
      <div class="retro-strip"><span class="retro-light"></span><span id="retro-status" aria-live="polite"></span>
        <span class="retro-bars" aria-hidden="true"></span></div>
      <p class="small muted">After 48 hours away or without a completion, the screen fades and cracks. Come back or finish something to restore it over 2 days.</p>
      <div class="rule-buttons"><button class="btn btn-secondary" id="retro-preview" onclick="retro.preview()">Preview</button>
        <button class="btn btn-primary" onclick="retro.reset()">Reset look</button></div>
      <small class="muted">Only the look resets. Your progress stays saved.</small>
    </section>`;
  }
  function start(){
    try{clock=JSON.parse(localStorage.getItem(key));}catch{}
    if(!clock)clock=fresh(Date.now());
    update('return');
    boundaries.rollover();
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden){finishPreview();update('hide');}
      else {update('return');boundaries.rollover();}
    });
    window.addEventListener('pagehide',()=>update('hide'));
    const pulse=()=>{
      if(document.hidden)return;
      boundaries.rollover();
      if(Date.now()-clock.seen>=60000)update('pulse');
    };
    setInterval(pulse,60000);
    document.addEventListener('pointerdown',pulse,{passive:true});
  }
  return {start,paint,reset,toggle,panel,preview,advance,progress:()=>update('progress')};
})();
