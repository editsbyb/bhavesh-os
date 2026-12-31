const guides=(()=>{
  const el=id=>document.getElementById(id)
  let active=null
  function progress(){
    const log=state.forest.log.filter(x=>x.type==='reading')
    const done=new Set(log.map(x=>x.id)), days=new Set(log.map(x=>x.date))
    let streak=0, date=todayISO()
    if(!days.has(date))date=ForestModel.shift(date,-1)
    while(days.has(date)){streak++;date=ForestModel.shift(date,-1)}
    return {done,streak,last:log.at(-1)?.id.split(':')[1]}
  }
  const key=(id,n)=>'read:'+id+':'+n
  function art(i){
    return `<span aria-hidden="true" class="gr-art" style="background-position:${i%3*50}% ${Math.floor(i/3)*100/3}%"></span>`
  }
  function shelf(){
    const {done,streak,last}=progress()
    const rows=readingList.map(([id,title,author,scene])=>{
      const n=Number(done.has(key(id,0)))+Number(done.has(key(id,1)))
      return `<button onclick="guides.open('${id}',${n===1?1:0})">${art(+scene)}<span><b>${esc(title)}</b><small>${esc(author)}</small></span><strong>${n===2?'✓':id===last?'Resume':n+'/2'}</strong></button>`
    })
    const recent=readingList.findIndex(([id])=>id===last)
    if(recent>0)rows.unshift(...rows.splice(recent,1))
    return `<section class="gr-shelf"><h2>Hinglish guides</h2>
      <p>47 original mini guides · 2 pages each<br>For full books, import your own PDF above.</p>
      <div class="gr-score"><span><b>${streak}</b>Day streak</span><span><b>${done.size*10}</b>Reading XP</span><span><b>${done.size*5}</b>Coins</span></div>
      <input type="search" aria-label="Search guides" placeholder="Search by title or author" oninput="guides.search(this.value)">
      <div id="gr-list">${rows.join('')}</div><p id="gr-empty" hidden>No matches. Try another title or author.</p></section>`
  }
  function search(value){
    const query=value.trim().toLowerCase().replaceAll("'","’")
    let count=0
    for(const b of el('gr-list').children){
      b.hidden=!b.textContent.toLowerCase().includes(query)
      if(!b.hidden)count++
    }
    el('gr-empty').hidden=count>0
  }
  function close(){
    if(!active)return false
    active=null
    el('gr-reader')?.remove()
    document.body.classList.remove('gr-open')
    return true
  }
  function back(){
    if(!close())return false
    const shelf=document.querySelector('.gr-shelf')
    if(shelf)shelf.outerHTML=guides.shelf()
    return true
  }
  function open(id,n,notice=''){
    const [,title,author,a,b,heading,idea,exercise,prompt]=readingList.find(row=>row[0]===id)
    const {done}=progress(), read=done.has(key(id,n))
    const root=el('gr-reader')||document.createElement('section')
    if(!root.isConnected){
      root.id='gr-reader'
      root.role='dialog'
      root.setAttribute('aria-modal','true')
      root.setAttribute('aria-label','Hinglish reader')
      document.body.append(root)
      document.body.classList.add('gr-open')
    }
    const token=active={id,n}
    root.innerHTML=`<header><button onclick="guides.back()">‹ Books</button><b>Guide · ${n+1} / 2</b></header>
    <article tabindex="0" lang="hi-Latn"><div>${art(+(n?b:a))}
    <small>${esc(title)} · ${esc(author)}</small>
    <h2>${n?'Aaj try karo':esc(heading)}</h2><p>${esc(n?exercise:idea)}</p>
    <aside><b>${n?'Khud se poochho':'Ek pal ruko'}</b><p>${esc(n?prompt:'Apne pichhle hafte ka ek aisa moment yaad karo jahan ye idea kaam aa sakta tha. Us waqt tumne kya kiya tha?')}</p></aside>
    <small>Bhavesh · Original Hinglish guide</small></div></article>
    <footer><small role="status">${notice|| (read?'Already read · Rewards saved':'Read to the end · +10 XP · +5 coins')}</small>
    <div>${n?'<button onclick="guides.open(\''+id+'\',0)">‹ Previous</button>':''}<button id="gr-done" ${read?'':'disabled'}>${read?n?'Library':'Next page':'Done'}</button></div></footer>`
    const page=root.querySelector('article'), btn=el('gr-done'), status=root.querySelector('footer small')
    function check(){
      if(active!==token||read||!page.clientHeight)return
      if(page.scrollTop+page.clientHeight>=page.scrollHeight-2){
        btn.disabled=false
        if(!notice)status.textContent='Page complete? +10 XP · +5 coins'
      }
    }
    page.addEventListener('scroll',check,{passive:true})
    page.focus({preventScroll:true})
    requestAnimationFrame(check)
    btn.onclick=()=>{
      if(active!==token||btn.disabled)return
      btn.disabled=true
      if(!read&&!saveState({id:key(id,n),name:title+' · Page '+(n+1),points:10,type:'reading'})){
        status.textContent='Not saved. Check storage and try again.'
        btn.disabled=false
        return
      }
      if(!n)open(id,1,read?'':'+10 XP · +5 coins saved')
      else {
        back()
        if(!read)toast('Guide complete · +10 XP · +5 coins')
      }
    }
  }
  window.addEventListener('resize',()=>{if(active)el('gr-reader')?.querySelector('article').dispatchEvent(new Event('scroll'))})
  document.addEventListener('keydown',e=>{if(active&&e.key==='Escape')back()})
  return {shelf,search,open,back,close}
})()
