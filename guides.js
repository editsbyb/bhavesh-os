const guides=(()=>{
 const el=id=>document.getElementById(id)
 let data,loading,active,serial=0
 const counts=gitaIndex.map(row=>row[1])
 const total=counts.reduce((a,b)=>a+b,0)
 function address(i){
   let c=0,n=i
   while(n>=counts[c])n-=counts[c++]
   return [c,n]
 }
 const key=i=>'read:bhagavad-gita:'+i
 function progress(){
   const log=state.forest.log.filter(x=>x.type==='reading')
   const done=new Set(log.map(x=>x.id)),days=new Set(log.map(x=>x.date))
   let date=todayISO(),streak=0
   if(!days.has(date))date=ForestModel.shift(date,-1)
   while(days.has(date)){streak++;date=ForestModel.shift(date,-1)}
   const count=Array.from({length:total},(_,i)=>done.has(key(i))).filter(Boolean).length
   return {done,count,streak}
 }
 function resume(){
   const i=state.gitaPage
   return Number.isInteger(i)&&i>=0&&i<total?i:0
 }
 function art(c){
   const k=c%9
   return `<span aria-hidden="true" class="gita-art" style="background-image:url('./reader/gita${c<9?1:2}.png');background-position:${k%3*50}% ${Math.floor(k/3)*50}%"></span>`
 }
 function shelf(){
   const {done,count,streak}=progress(),i=resume(),[c,n]=address(i)
   return `<section class="gr-shelf">
    <button class="gita-cover" onclick="guides.open(${i})">${art(0)}<span><small>18 adhyay · 700 shlok</small><b>Bhagavad Gita</b>
    <strong>${i||count?'Aage padho · '+(c+1)+'.'+(n+1):'Padhna shuru karo'} ↗</strong></span></button>
    <div class="gita-count"><span>${count} / 700 padhe</span><button onclick="guides.index()">Adhyay aur khoj ›</button></div>
    <progress value="${count}" max="700" aria-label="Padhe hue shlok"></progress>
    <div class="gr-score"><span><b>${streak}</b>Din ka silsila</span><span><b>${done.size*10}</b>Reading XP</span><span><b>${done.size*5}</b>Coins</span></div>
    <small id="gr-error" role="alert"></small></section>`
 }
 function close(){
   serial++
   if(!active)return false
   active=null
   el('gr-reader')?.remove()
   document.body.classList.remove('gr-open')
   return true
 }
 function back(){
   if(active?.index&&Number.isInteger(active.from)){open(active.from);return true}
   if(!close())return false
   const box=document.querySelector('.gr-shelf')
   if(box)box.outerHTML=shelf()
   return true
 }
 async function load(){
   const request=++serial
   if(!data){
     const status=el('gr-error')
     if(status)status.textContent='Gita khul rahi hai…'
     try{
       loading ||= fetch('./reader/gita.json').then(r=>{
         if(!r.ok)throw Error('Missing data')
         return r.json()
       }).then(d=>{
         if(!counts.every((n,c)=>d.chapters[c].length===n))throw Error('Incomplete book')
         return d
       })
       data=await loading
       if(status)status.textContent=''
     }catch{
       loading=null
       if(status)status.textContent='Gita ki file nahi mili. Dobara koshish karo.'
       return false
     }
   }
   return request===serial&&currentRoute==='books'
 }
 function dialog(){
   const root=el('gr-reader')||document.createElement('section')
   if(!root.isConnected){
     root.id='gr-reader'
     root.role='dialog'
     root.setAttribute('aria-modal','true')
     root.setAttribute('aria-label','Bhagavad Gita')
     document.body.append(root)
     document.body.classList.add('gr-open')
   }
   return root
 }
 async function index(){
   if(!await load())return
   const root=dialog()
   active={index:true,from:active?.i}
   root.innerHTML=`<header><button onclick="guides.back()">‹ Waapas</button><b>Bhagavad Gita</b></header>
   <article id="gr-index"><div><h2>Adhyay aur khoj</h2>
   <input type="search" placeholder="Shlok khojo · 2.47 ya karm" aria-label="Shlok khojo" oninput="guides.search(this.value)">
   <div id="gr-results"></div>
   <small>Sanskrit paath · gita/gita, verse.json. Roman lipi uchchaaran mein madad ke liye hai. Hinglish arth sankshipt hain. Misaalein samjhaane ke liye hain. Adhyay 13 ka atirikt sawaal alag diya hai.</small></div></article>
   <footer><div><button id="gr-done" onclick="guides.open(${resume()})">Padho ›</button></div></footer>`
   search('')
 }
 function search(q){
   const simplify=s=>s.toLowerCase().replace(/aa/g,'a').replace(/ee/g,'i').replace(/oo/g,'u').replace(/[^a-z0-9ऀ-ॿ]/g,'')
   const number=q.trim().match(/^(\d+)(?:[.: ](\d+))?$/)
   let offset=0,out=''
   const {done}=progress()
   gitaIndex.forEach(([title,count],c)=>{
     const rows=data.chapters[c]
     if(!q.trim()){
       const read=rows.filter((_,n)=>done.has(key(offset+n))).length
       out+=`<button onclick="guides.open(${offset})">${art(c)}<span>${c+1}. ${title}<small>${read} / ${count} padhe</small></span></button>`
     }else rows.forEach(([original,roman,meaning],n)=>{
       if(number?+number[1]===c+1&&(!number[2]||+number[2]===n+1):simplify(original+roman+meaning).includes(simplify(q)))
         out+=`<button onclick="guides.open(${offset+n})"><b>${c+1}.${n+1}</b><span>${esc(meaning)}</span></button>`
     })
     offset+=count
   })
   el('gr-results').innerHTML=out||'<p>Koi shlok nahi mila.</p>'
 }
 async function open(i){
   if(!Number.isInteger(i)||i<0||i>=total||!await load())return
   const root=dialog(),[c,n]=address(i), [title,count,examples]=gitaIndex[c]
   const [original,roman,meaning]=data.chapters[c][n]
   const start=Object.keys(examples).filter(k=>+k<=n+1).at(-1)
   const read=progress().done.has(key(i))
   const token=active={i}
   state.gitaPage=i
   saveState()
   root.innerHTML=`<header><button onclick="guides.back()">‹ Kitaabein</button><button onclick="guides.index()">Shlok ${c+1}.${n+1} ⌄</button></header>
   <article tabindex="0" lang="hi-Latn"><div>${art(c)}
   <small>Adhyay ${c+1} · ${n+1} / ${count}</small><h2>${title}</h2>
   ${c===12&&!n?`<details><summary>Pehle Arjun ka sawaal</summary><p>${esc(data.intro[1])}</p>Arjun prakriti, purush, kshetra, uske jaankaar, gyaan aur jaanne yogya ka arth poochte hain. Kuch sanskaranon mein yeh 13.1 hai.</details>`:''}
   <p class="gita-shlok">${esc(roman)}</p>
   <details><summary>Sanskrit mein dekho</summary><p lang="sa">${esc(original)}</p></details>
   <h3>Aasaan arth</h3><p>${esc(meaning)}</p>
   <aside><b>Is prasang ki misaal</b><p>${esc(examples[start])}</p></aside>
   <small>Bhagavad Gita · Shlok ${c+1}.${n+1}</small></div></article>
   <footer><small role="status">${read?'Pehle hi padh liya':'Poora shlok padhkar neeche aao'}</small>
   <div>${i?`<button onclick="guides.open(${i-1})">‹ Pichhla</button>`:''}<button id="gr-done" ${read?'':'disabled'}>${read?(i===total-1?'Waapas':'Agla ›'):'Padh liya'}</button></div></footer>`
   const page=root.querySelector('article'),btn=el('gr-done'),status=root.querySelector('footer small')
   function check(){
     if(active===token&&!read&&page.clientHeight&&page.scrollTop+page.clientHeight>=page.scrollHeight-2){
       btn.disabled=false
       status.textContent='Padh liya? +10 XP · +5 coins'
     }
   }
   page.addEventListener('scroll',check,{passive:true})
   page.focus({preventScroll:true})
   requestAnimationFrame(check)
   btn.onclick=()=>{
     if(active!==token||btn.disabled)return
     btn.disabled=true
     if(!read&&!saveState({id:key(i),name:'Gita · Shlok '+(c+1)+'.'+(n+1),points:10,type:'reading'})){
       status.textContent='Save nahi hua. Storage check karke phir try karo.'
       btn.disabled=false
       return
     }
     if(i<total-1)open(i+1)
     else{back();toast('Antim shlok · '+progress().count+' / 700 padhe')}
   }
 }
 window.addEventListener('resize',()=>{if(active)el('gr-reader')?.querySelector('article').dispatchEvent(new Event('scroll'))})
 document.addEventListener('keydown',e=>{if(active&&e.key==='Escape')back()})
 return {shelf,open,back,close,index,search}
})()
