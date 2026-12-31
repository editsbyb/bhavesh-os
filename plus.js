const xicons=["<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-sparkles\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z\" />\n  <path d=\"M20 2v4\" />\n  <path d=\"M22 4h-4\" />\n  <circle cx=\"4\" cy=\"20\" r=\"2\" />\n</svg>\n", "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-dumbbell\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M17.596 12.768a2 2 0 1 0 2.829-2.829l-1.768-1.767a2 2 0 0 0 2.828-2.829l-2.828-2.828a2 2 0 0 0-2.829 2.828l-1.767-1.768a2 2 0 1 0-2.829 2.829z\" />\n  <path d=\"m2.5 21.5 1.4-1.4\" />\n  <path d=\"m20.1 3.9 1.4-1.4\" />\n  <path d=\"M5.343 21.485a2 2 0 1 0 2.829-2.828l1.767 1.768a2 2 0 1 0 2.829-2.829l-6.364-6.364a2 2 0 1 0-2.829 2.829l1.768 1.767a2 2 0 0 0-2.828 2.829z\" />\n  <path d=\"m9.6 14.4 4.8-4.8\" />\n</svg>\n", "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-moon-star\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M18 5h4\" />\n  <path d=\"M20 3v4\" />\n  <path d=\"M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401\" />\n</svg>\n", "<!-- @license lucide-static v1.96.0 - ISC -->\n<svg\n  class=\"lucide lucide-book-open\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M12 5v16\" />\n  <path d=\"M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z\" />\n</svg>\n"];

const xel=id=>document.getElementById(id)
const xbtn=(title,action,hot=false)=>`<button class="${hot?'hot':''}" onclick="${action}">${title}</button>`
const xrow=(...items)=>'<div class="xrow">'+items.join('')+'</div>'
const xselect=(id,list,selected,change='')=>`<select aria-label="${id}" id="${id}" onchange="${change}">${list.map(v=>`<option ${String(v)===String(selected)?'selected':''}>${esc(v)}</option>`).join('')}</select>`
const xchoices=(list,value,fn)=>xrow(...list.map((x,i)=>`<button aria-pressed="${value===x}" onclick="${fn}(${i})">${x}</button>`))
const xconfirm=(msg,action)=>openModal(`<h3>${esc(msg)}</h3><div class="x14">${xrow(xbtn('Cancel','closeModal()'),xbtn('Confirm','closeModal();'+action,true))}</div>`)
let xdb
async function vault(op,key,value){
 if(!xdb)xdb=new Promise((ok,no)=>{
  const req=indexedDB.open('bhavesh-media',1)
  req.onupgradeneeded=()=>req.result.createObjectStore('data')
  req.onsuccess=()=>ok(req.result);req.onerror=()=>no(req.error)
 })
 const db=await xdb
 return new Promise((ok,no)=>{
  const tx=db.transaction('data',op==='get'?'readonly':'readwrite')
  const store=tx.objectStore('data')
  const req=op==='clear'?store.clear():op==='put'?store.put(value,key):store[op](key)
  tx.oncomplete=()=>ok(req.result);tx.onabort=()=>no(tx.error)
 })
}
const plus14=(()=>{
 const modules=['focus','body','sleep','books'],labels=['Focus','Workout','Sleep','Kitaabein']
 const levels=['Beginner','Intermediate','Advanced'],mins=[10,15,20,30,40]
 const data=()=>state.personal ||= {habits:[],workouts:[]}
 const shortcuts=()=>`<div class="xlinks">${modules.map((m,i)=>`<button onclick="navigate('${m}')">${i===0?ICONS.focus:xicons[i]}${labels[i]}</button>`).join('')}</div>`
 function page(route){
  const i=modules.indexOf(route)
  return `<section class="x14"><h1>${['Focus','Home workout','Guided sleep','Kitaabein'][i]}</h1>${[null,workout,sleep,books.page][i]()}</section>`
 }
 const drills=[
 ['March','Stand tall. Lift one knee, lower it, then switch sides.', 'M80 44V86L60 138M80 86L104 138M51 78L80 55L110 79','M80 44V86L60 138M80 86L112 86L112 120M52 40L80 55L107 81'],
 ['Squat','Feet shoulder width apart. Sit back as if reaching a chair, then stand.','M80 44V88L90 138M80 88L65 138M80 55L95 93','M80 61L60 96L102 96L102 138M80 70H130',17],
 ['Wall press','Hands at shoulder height on a stable wall. Bend elbows, then push back.','M78 44L52 138M75 58L135 58M135 20V142','M108 44L52 138M103 58L112 80L135 58M135 20V142',0,108],
 ['Calf raise','Hold a stable support. Lift heels slowly, then lower.', 'M80 44V132H102M80 55L110 87','M80 33V120L100 133M80 44L110 76',-11],
 ['Side reach','Stand comfortably. Reach overhead to one side. Switch gently.','M80 44V87L55 136M80 87L107 136M50 80L80 55L110 80','M60 44L80 87L55 136M80 87L107 136M37 85L65 56L92 26L48 10',0,60],
 ['Shoulder rolls','Relax your neck. Slowly roll both shoulders up, back and down. Reverse halfway.', 'M80 44V86L60 138M80 86L104 138M48 95L62 55H98L112 95','M80 44V86L60 138M80 86L104 138M48 82L62 43H98L112 82'],
 ['Side steps','Step lightly to one side. Bring your feet together and repeat the other way.','M80 44V86L67 138M80 86L94 138M52 80L80 55L108 80','M80 44V86L36 138M80 86L124 138M30 65L80 55L130 65'],
 ['Heel taps','Hold a chair. Touch one heel forward gently, return, then switch feet.','M80 44V86L60 138M80 86L104 138M54 79L80 55L112 83','M80 44V86L62 138M80 86L126 137L132 125M54 79L80 55L112 83'],
 ['Standing knee lifts','Hold a steady surface. Lift a knee as far as comfortable, lower and alternate.', 'M80 44V86L68 138M80 86L94 138M45 68L80 55L110 72','M80 44V86L68 138M80 86L119 82L119 119M45 68L80 55L110 72'],
 ['Shoulder squeezes','Bring elbows close to your sides. Draw shoulder blades together gently, then release.','M80 44V86L60 138M80 86L104 138M29 51L49 75L80 55L111 75L131 51','M80 44V86L60 138M80 86L104 138M53 49L61 75L80 55L99 75L107 49'],
 ['Easy rear curls','Hold a wall and slowly bend one knee, bringing your heel back. Alternate sides.', 'M80 44V86L68 138M80 86L97 138M80 55L125 60M130 30V144','M80 44V86L80 138M80 86L75 113L40 88M80 55L125 60M130 30V144'],
 ['Toe raises','Hold a sturdy support. Keep heels down and gently lift your toes, then lower.', 'M80 44V132H104M80 55L120 65M125 30V144','M80 44V132L104 119M80 55L120 65M125 30V144']
 ]
 let run=null,album=false,frames=[],unlocked=false,seq=0,movie,waiting=false
 function pose([name,desc,a,b,y=0,x=80]){
  return `<svg class="pose" viewBox="0 0 160 154" role="img" aria-label="${name} demo" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M25 145H145" opacity=".2"/><g><circle cx="80" cy="29" r="11"/><path d="${a}"/></g><g><circle cx="${x}" cy="${29+y}" r="11"/><path d="${b}"/></g></svg>`
 }

 const routines={
  10:[[0,2],[1,3],[2,3],[4,2]],
  15:[[0,3],[5,2],[1,3],[2,3],[3,2],[4,2]],
  20:[[0,3],[6,3],[1,3],[5,2],[2,3],[7,2],[3,2],[4,2]],
  30:[[0,4],[5,3],[6,4],[1,3],[7,3],[2,3],[3,3],[8,3],[9,2],[4,2]],
  40:[[0,4],[5,3],[6,4],[1,3],[7,3],[2,4],[3,3],[8,4],[9,3],[10,3],[11,3],[4,3]]
 }
 const plans=['Quick reset','Easy mobility','Full body','Balance & strength','Gentle endurance']
 const legacy=p=>[[0,.2],[1,.3],[2,.3],[4,.2]].map(([k,f])=>[k,Math.round(p.minutes*f)])
 const steps=p=>p.v===16?routines[p.minutes]:legacy(p)
 function plan(){
  const d=data(),day=todayISO()
  if(d.plan?.day!==day){
   const w=d.workouts.find(w=>w.day===day)
   d.plan=w?{day,id:w.id,minutes:w.minutes,checks:[0,1,2,3],level:0}:{day,minutes:10,checks:[],level:0,v:16}
  }
  const p=d.plan
  if(!p.id&&!p.checks.length&&mins.includes(p.minutes))p.v=16
  return p
 }
 let previews=[],photoGen=0,photoLocked=true
 function releasePreviews(){
  ++photoGen
  closeViewer()
  for(const u of previews)URL.revokeObjectURL(u)
  previews=[]
 }
 function closeViewer(){xel('full16')?.remove()}
 function view(src){
  if(!previews.includes(src))return
  closeViewer()
  const v=document.createElement('dialog')
  v.id='full16'
  v.innerHTML='<button aria-label="Close photo">×</button><img alt="Workout progress">'
  v.querySelector('img').src=src
  v.onclick=e=>{if(e.target!==v.querySelector('img'))closeViewer()}
  v.oncancel=closeViewer
  document.body.append(v)
  if(v.showModal)v.showModal();else v.setAttribute('open','')
 }
 async function showPhotos(){
  releasePreviews()
  const gen=photoGen
  if(album||currentRoute!=='body')return
  const [list,lock]=await Promise.all([vault('get','album'),vault('get','pin')])
  if(gen!==photoGen||currentRoute!=='body'||album)return
  photoLocked=Boolean(lock&&!unlocked)
  const records=list||[]
  for(const div of document.querySelectorAll('[data-photos]')){
   const w=data().workouts.find(w=>w.id===div.dataset.photos)
   if(!w)continue
   const items=records.filter(a=>a.id===w.id||(!a.id&&a.day===w.day&&a.minutes===w.minutes)).reverse()
   const details=div.closest('details')
   const small=details?.querySelector('.mini16')
   div.replaceChildren()
   if(!items.length)continue
   if(small)small.textContent=items.length+' '+(items.length===1?'photo':'photos')
   if(photoLocked){div.innerHTML=xbtn('Unlock photos','plus14.album()');continue}
   if(small&&items[0].thumb){
    const thumb=await vault('get','thumb'+items[0].key)
    if(gen!==photoGen)return
    if(thumb){
     const img=new Image();img.alt='';img.loading='lazy';img.src=URL.createObjectURL(thumb)
     previews.push(img.src);small.prepend(img)
    }
   }
   if(details&&!details.open)continue
   for(const item of items){
    const blob=await vault('get','photo'+item.key)
    if(gen!==photoGen)return
    if(!blob)continue
    const url=URL.createObjectURL(blob);previews.push(url)
    const btn=document.createElement('button'),img=new Image()
    img.alt='View progress photo for '+w.day;img.src=url
    btn.append(img);btn.onclick=()=>view(url);div.append(btn)
   }
  }
 }
 function updatePhotos(){showPhotos().catch(()=>toast('Cannot load photos. Check phone storage.'))}
 const prettyDay=day=>new Date(day+'T12:00:00').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric'})
 function workout(){
  if(album)return gallery()
  const p=plan(),d=data(),done=d.workouts.find(w=>w.id===p.id)
  const count=p.checks.length,routine=steps(p)
  setTimeout(updatePhotos,0)
  const history=d.workouts.filter(w=>w.id!==done?.id)
  return `<article class="hero14 training"><small>${todayLabel()}</small><h2>${done?'Workout complete ✓':plans[mins.indexOf(p.minutes)]}</h2>
  ${done?`<b>${done.minutes} min · ${done.exercises?.length||count} exercises</b>`:xchoices(mins.map(n=>n+' min'),p.minutes+' min','plus14.lengthSet')}
  <div class="bars15">${routine.map((_,i)=>`<i class="${p.checks.includes(i)?'hit':''}"></i>`).join('')}</div>
  ${done?'':`<small>${count} of ${routine.length} done · Tap the circle after each exercise</small>`}</article>
  ${done?`<article><h2>Today’s workout</h2>${exerciseLog(done)}${photoControls(done.id)}</article>`:`<article><details><summary>${levels[p.level]} pace</summary>${xchoices(levels,levels[p.level],'plus14.level')}</details>
  ${routine.map(([k,m],i)=>{
   const ex=drills[k],on=p.checks.includes(i)
   return `<div class="exercise"><button class="check15" aria-pressed="${on}" aria-label="Complete ${ex[0]}" onclick="plus14.check(${i})">${on?'✓':''}</button>
   <details ${run?.index===i?'open':''}><summary>${ex[0]} <small>${m} min · ${m} sets</small></summary>
   ${pose(ex)}<p>${ex[1]}</p><p>${[30,35,40][p.level]} seconds at an easy pace, then ${[30,25,20][p.level]} seconds of rest each minute.</p>
   ${!on?(run?.index===i?`<strong id=xtime></strong>${xrow(xbtn(run.paused?'Resume':'Pause','plus14.pause()'),xbtn('Stop','plus14.cancel()'))}`:xbtn('Start '+m+' min timer','plus14.start('+i+')',true)):''}</details></div>`
  }).join('')}
  <small>Tap for a demo. Use support for balance and stop if you feel pain.</small></article>`}
  ${xrow(xbtn('Progress gallery','plus14.album()'),xbtn('History · '+history.length,"plus14.history()"))}
  <article id="whistory"><h2>Past workouts</h2>${history.map(w=>`<details class="entry old16" ontoggle="plus14.updatePhotos()"><summary>${esc(prettyDay(w.day))}<small>${Number(w.minutes)} min · ${w.exercises?.length||4} exercises <span class=mini16></span></small></summary>${exerciseLog(w)}${photoControls(w.id)}</details>`).join('')||'<p>Previous days will appear here.</p>'}</article>`
 }
 function exerciseLog(w){
  return `<div class=log16>${(w.exercises||['Full body']).map((v,i)=>`<div><span>✓</span>${esc(v)}<small>${w.durations?.[i]?Number(w.durations[i])+' min':''}</small></div>`).join('')}</div>`
 }

 function check(i){
  const p=plan(),d=data(),routine=steps(p)
  if(p.id||!Number.isInteger(i)||i<0||i>=routine.length)return
  if(run?.index===i){run=null;workoutAlarm()}
  const before=[...p.checks]
  if(before.includes(i))p.checks=before.filter(n=>n!==i)
  else p.checks.push(i)
  if(p.checks.length===routine.length){
   run=null;workoutAlarm()
   p.id=uid()
   d.workouts.unshift({id:p.id,minutes:p.minutes,level:levels[p.level],day:p.day,exercises:routine.map(([k])=>drills[k][0]),durations:routine.map(([,m])=>m)})
  }
  if(!saveState(p.id?ForestModel.workout(d.workouts[0]):null)){p.checks=before;if(p.id){d.workouts.shift();delete p.id}return toast('Storage full. Could not save.')}
  if(p.checks.includes(i))retro.progress()
  render();tick()
  if(p.id){window.scrollTo(0,0);if(!moments.active())toast('Workout saved ✓')}
 }
 function changePlan(index,levelOnly=false,confirmed=false){
  const p=plan()
  if(p.id)return
  if(!confirmed&&(p.checks.length||run))return xconfirm('Switch plan and reset today’s ticks?','plus14.changePlan('+index+','+levelOnly+',true)')
  p.v=16;p.checks=[];run=null;workoutAlarm()
  if(levelOnly)p.level=index;else p.minutes=mins[index]
  saveState();render()
 }

 function photoControls(id){
  if(!/^[a-z0-9]+$/.test(id))return ''
  const picker=(label,camera)=>`<label class="file14">${label}<input type=file hidden accept="image/*" ${camera?'capture="environment"':''} onchange="plus14.photo(this.files[0],'${id}');this.value=''"></label>`
  const onPhone=!!window.AndroidBridge?.workoutImage
  return `<h3>Progress photo</h3><div class=photos16 data-photos="${id}"></div>
  <small role=status id="photo-${id}"></small>
  ${onPhone?xrow(xbtn('Camera',"plus14.pick('"+id+"',true)"),xbtn('Upload',"plus14.pick('"+id+"',false)",true))+`<details><summary>Choose from Files</summary>${picker('Browse files',false)}</details>`:xrow(picker('Camera',true),picker('Upload',false))}`
 }
 function photoStatus(id,msg){
  const label=xel('photo-'+id)
  if(label)label.textContent=msg
  else if(msg)toast(msg)
 }
 async function pick(id,camera){
  if(waiting)return
  waiting=true
  photoStatus(id,'Choose a photo…')
  try{
   const path=await books.native('workoutImage',camera)
   if(!path)return photoStatus(id,'')
   if(!/^\/chosen\/[a-f0-9-]+\.jpg$/.test(path))throw Error('Cannot open that photo.')
   const local=await fetch(path,{cache:'no-store'})
   if(!local.ok)throw Error('Photo unavailable.')
   await saveImage(await local.blob(),id)
  }catch(e){photoStatus(id,e.message+' Try Choose from Files.')}
  finally{waiting=false}
 }
 async function photo(file,id){
  if(!file||waiting)return
  waiting=true
  photoStatus(id,'Saving photo…')
  const url=URL.createObjectURL(file)
  try{
   const image=new Image()
   image.src=url;await image.decode()
   const scale=Math.min(1,1440/Math.max(image.naturalWidth,image.naturalHeight))
   const c=document.createElement('canvas')
   c.width=Math.max(1,Math.round(image.naturalWidth*scale));c.height=Math.max(1,Math.round(image.naturalHeight*scale))
   c.getContext('2d').drawImage(image,0,0,c.width,c.height)
   const blob=await new Promise(ok=>c.toBlob(ok,'image/jpeg',.85))
   c.width=c.height=0
   if(!blob)throw Error()
   await saveImage(blob,id)
  }catch(e){photoStatus(id,'Could not save. Choose a JPG or PNG and check free space.')}
  finally{URL.revokeObjectURL(url);waiting=false}
 }
 async function saveImage(blob,id){
  if(!blob.size)throw Error('Empty image.')
  const key=uid(),w=data().workouts.find(w=>w.id===id)
  if(!w)throw Error('Workout not found.')
  photoStatus(id,'Saving photo…')
  let thumb
  try{
   const bitmap=await createImageBitmap(blob,{resizeWidth:100,resizeQuality:'low'})
   const c=document.createElement('canvas');c.width=c.height=96
   const a=Math.min(bitmap.width,bitmap.height)
   c.getContext('2d').drawImage(bitmap,(bitmap.width-a)/2,(bitmap.height-a)/2,a,a,0,0,96,96)
   bitmap.close();thumb=await new Promise(ok=>c.toBlob(ok,'image/jpeg',.75))
  }catch{}
  await vault('get','album')
  const db=await xdb
  await new Promise((resolve,reject)=>{
   const tx=db.transaction('data','readwrite'),store=tx.objectStore('data')
   tx.oncomplete=resolve;tx.onabort=()=>reject(Error('Could not save. Check storage.'))
   const req=store.get('album')
   req.onsuccess=()=>{
    const list=req.result||[]
    if(thumb)store.put(thumb,'thumb'+key)
    list.push({...w,key,thumb:!!thumb,stamp:Date.now()})
    store.put(blob,'photo'+key);store.put(list,'album')
   }
  })
  await showPhotos()
  const picture=document.querySelector('[data-photos="'+id+'"] img')
  if(picture)picture.scrollIntoView({block:'center'})
  photoStatus(id,photoLocked?'✓ Photo saved · Unlock to view':'✓ Photo saved · Tap to enlarge')
 }

 function workoutAlarm(){
  window.AndroidBridge?.alarm?.(2,run&&!run.paused?run.base+run.seconds*1000:0,'Workout')
 }
 function start(index){
  const p=plan()
  run={index,day:p.day,seconds:steps(p)[index][1]*60,elapsed:0,base:Date.now(),paused:false}
  workoutAlarm();render();tick()
 }
 function tick(){
  if(currentRoute==='body'&&!album&&(data().plan?.day!==todayISO()||(run&&run.day!==todayISO()))){run=null;workoutAlarm();render()}
  if(run&&currentRoute==='body'){
   if(!run.paused)run.elapsed=Math.floor((Date.now()-run.base)/1000)
   if(run.elapsed>=run.seconds){run=null;workoutAlarm();render();toast('Timer done. Tick the exercise when finished.');return}
   if(xel('xtime'))xel('xtime').textContent=(run.elapsed%60<[30,35,40][plan().level]?'Move ':'Rest ')+formatMMSS(run.seconds-run.elapsed)
  }
  if(sleepEnd){
   const n=Math.ceil((sleepEnd-Date.now())/1000)
   if(n<=0)return endSleep()
   if(sleepEnd)fadeSleep()
   if(xel('resttime')){xel('resttime').textContent=formatMMSS(n);xel('phase').textContent=(sleepMinutes*60-n)%10<4?'Breathe in':'Breathe out'}
  }
 }
 function pause(){run.paused=!run.paused;run.base=Date.now()-run.elapsed*1000;workoutAlarm();render();tick()}
 function cleanup(keep=false){releasePreviews();if(!keep)window.AndroidBridge?.secure(false);seq++;clearInterval(movie);if(!keep)unlocked=false;album=false;for(const u of frames)URL.revokeObjectURL(u);frames=[]}
 let photos=[],month=''
 function gallery(){
  setTimeout(showAlbum,0)
  return xbtn('‹ Workout','plus14.closeAlbum()')+'<article id="album14">Opening gallery…</article>'
 }
 async function pinHash(pin,salt){
  const enc=new TextEncoder(),k=await crypto.subtle.importKey('raw',enc.encode(pin),'PBKDF2',false,['deriveBits'])
  return Array.from(new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode(salt),iterations:150000,hash:'SHA-256'},k,256))).join('.')
 }
 async function pin(){
  const input=xel('pin14').value
  if(!/^\d{4,10}$/.test(input))return toast('Enter 4–10 digits')
  const lock=await vault('get','pin'),salt=lock?.salt||uid()+uid(),hash=await pinHash(input,salt)
  if(lock&&lock.hash!==hash)return toast('Incorrect PIN')
  if(!lock)await vault('put','pin',{hash,salt})
  unlocked=true;showAlbum()
 }
 async function showAlbum(){
  const box=xel('album14'),token=++seq
  if(!box)return
  clearInterval(movie)
  const lock=await vault('get','pin'),field='<input type=password inputmode=numeric id=pin14 placeholder="Gallery PIN">'
  if(lock&&!unlocked){box.innerHTML=xrow(field,xbtn('Unlock','plus14.pin()',true));return}
  const list=await vault('get','album')||[]
  if(token!==seq)return
  photos=list.filter(p=>!month||p.day.startsWith(month))
  const n=photos.length
  box.innerHTML=`<h2>Progress photos</h2><p>On this device only. A PIN locks the gallery screen, not the files themselves.</p>
  ${lock?xbtn('Remove PIN','plus14.noPin()'):xrow(field,xbtn('Set PIN','plus14.pin()'))}
  ${xselect('Month',['All months',...new Set(list.map(p=>p.day.slice(0,7)))],month,'plus14.month(this.value)')}
  ${n?`<div class="compare"><img id=first14><img id=last14 style="clip-path:inset(0 0 0 50%)"></div><input aria-label="Before and after" type=range value=50 oninput="xel('last14').style.clipPath='inset(0 0 0 '+this.value+'%)'">
   ${xrow(...['Before','After'].map((id,i)=>xselect(id,photos.map((p,k)=>(k+1)+' · '+p.day+' · '+p.minutes+' min'),(i?n:1)+' · '+photos[i?n-1:0].day+' · '+photos[i?n-1:0].minutes+' min','plus14.compare()')))}
   ${xrow(xbtn('Play timelapse','plus14.movie()',true),xbtn('Stop','plus14.compare()'),xbtn('Delete after photo',`xconfirm('Delete selected after photo?','plus14.delPhoto()')`))}<small id=frametime></small>`:'<p>Save a photo from a completed session to begin.</p>'}`
  if(n)compare()
 }
 async function compare(auto=-1){
  const token=++seq
  if(auto<0)clearInterval(movie)
  const a=auto<0?xel('Before').selectedIndex:auto,b=auto<0?xel('After').selectedIndex:auto
  const blobs=await Promise.all([a,b].map(i=>vault('get','photo'+photos[i].key)))
  if(token!==seq)return
  frames.forEach(u=>URL.revokeObjectURL(u));frames=blobs.map(x=>URL.createObjectURL(x))
  xel('first14').src=frames[0];xel('last14').src=frames[1];xel('frametime').textContent=auto<0?'Slide to compare':photos[a].day
 }
 const durations=[5,15,30,60]
 let sleepMinutes=15,sleepEnd=0
 function sleep(){
  const chosen=data().sleepScene||'rain',beats=!!data().sleepBeats
  return `<article class="xsleep"><div class="orb ${sleepEnd?'breathe':''}" id=phase>${sleepEnd?'Breathe in':'Unwind'}</div><div id=resttime class=xclock>${formatMMSS(sleepEnd?Math.max(0,Math.ceil((sleepEnd-Date.now())/1000)):sleepMinutes*60)}</div>${xbtn(sleepEnd?'Stop':'Start sleep timer','plus14.sleepToggle()')}</article>
  <article class=sleep16>${sleepEnd?'<small>Sound stops when you leave or the timer ends.</small>':xchoices(durations.map(n=>n+' min'),sleepMinutes+' min','plus14.duration')}
  <h2>Night sounds</h2><div class=sounds>${wavePlayer.scenes.map(([id,name,path],i)=>`<button onclick="plus14.sound(${i})" aria-pressed="${chosen===id}"><svg viewBox="0 0 24 24" class=ico aria-hidden=true><path d="${path}"/></svg>${name}</button>`).join('')}</div>
  <button class=beat-switch aria-pressed="${beats}" onclick="plus14.sleepBeats()"><span>Binaural beats · 6 Hz<small>Use stereo headphones at low volume</small></span><i></i></button>
  <label>Volume<input type=range min=0 max=100 value="${data().volume??30}" oninput="plus14.volume(this.value)" onchange="saveState()"></label></article>`
 }
 function fadeSleep(){
  const rest=Math.max(0,(sleepEnd-Date.now())/1000)
  wavePlayer.sleepVolume((data().volume??30)*Math.min(1,rest/12))
 }
 function endSleep(){
  if(!sleepEnd)return
  sleepEnd=0;window.AndroidBridge?.alarm?.(3,0,'');wavePlayer.stop()
  window.AndroidBridge?.sleepTimer(0)
  if(currentRoute==='sleep')render()
 }
 async function playNight(){
  const ok=await wavePlayer.sleepPlay(data().sleepScene||'rain',!!data().sleepBeats,data().volume??30)
  if(ok===false&&sleepEnd){endSleep();toast('Could not play. Choose another sound.')}
 }
 function sleepToggle(){
  if(sleepEnd)return endSleep()
  stopAllTickers();wavePlayer.stop()
  sleepEnd=Date.now()+sleepMinutes*60000
  window.AndroidBridge?.alarm?.(3,sleepEnd,'Sleep')
  window.AndroidBridge?.sleepTimer(sleepMinutes*60)
  playNight();render();tick()
 }
 setInterval(()=>{if(run||sleepEnd||currentRoute==="body")tick()},1000)
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&(album||unlocked)){cleanup();render()}else tick()})
 return {page,shortcuts,photo,pick,updatePhotos,start,pause,check,changePlan,pin,compare,endSleep,sleepToggle,
  level(i){changePlan(i,true)},lengthSet(i){changePlan(i)},history(){xel("whistory").scrollIntoView({block:"center"})},cancel(){run=null;workoutAlarm();render()},
  album(){releasePreviews();if(waiting)return toast('Saving photo…');if(run&&!run.paused)pause();window.AndroidBridge?.secure(true);album=true;month='';render()},closeAlbum(){cleanup(unlocked);render()},
  month(v){month=v==='All months'?'':v;showAlbum()},
  async noPin(){if(unlocked){await vault('delete','pin');showAlbum()}},
  async delPhoto(){const p=photos[xel('After').selectedIndex];await vault('put','album',(await vault('get','album')).filter(x=>x.key!==p.key));await vault('delete','photo'+p.key);await vault('delete','thumb'+p.key);showAlbum()},
  movie(){let i=0;clearInterval(movie);compare(i++);movie=setInterval(()=>{if(i>=photos.length)return clearInterval(movie);compare(i++)},950)},
  sound(i){data().sleepScene=wavePlayer.scenes[i][0];saveState();if(sleepEnd)playNight();render();tick()},
  sleepBeats(){data().sleepBeats=!data().sleepBeats;saveState();if(sleepEnd)wavePlayer.sleepBeats(data().sleepBeats);render();tick()},duration(i){sleepMinutes=durations[i];render()},volume(v){data().volume=+v;if(sleepEnd)fadeSleep()},
  back(){if(xel("full16")){closeViewer();return true}if(album){cleanup(unlocked);render();return true}return false},
  leave(route){if(sleepEnd)endSleep();if(album||unlocked)cleanup();else releasePreviews();if(run&&route!=='body'&&!run.paused){run.paused=true;run.base=Date.now()-run.elapsed*1000;workoutAlarm()}},
  async erase(){cleanup();run=null;workoutAlarm();await vault('clear')}
 }
})()

