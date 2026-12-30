// Only the page explicitly requested by the reader is sent to the on-device translator.
const books=(()=>{
 const requests=new Map()
 let serial=0
 window.b14reply=(id,value,ok)=>{requests.get(id)?.(ok,value);requests.delete(id)}
 function native(method,...args){
  return new Promise((yes,no)=>{
   if(!window.AndroidBridge?.[method])return no(Error('Use the Android app for offline OCR, translation and voices.'))
   const id=++serial,limit=setTimeout(()=>{requests.delete(id);no(Error(method==='workoutImage'?'Photo selection timed out. Choose again.':'Taking too long. Check your connection and try again.'))},method==='model'?300000:method==='workoutImage'?600000:90000)
   requests.set(id,(ok,v)=>{clearTimeout(limit);ok?yes(v):no(Error(v))})
   AndroidBridge[method](id,...args)
  })
 }
 function roman(text){
  const common={'मेरी':'meri','मेरा':'mera','मुझे':'mujhe','किताब':'kitaab','पहचान':'pehchaan','बनाती':'banati','इस':'is','उस':'us','ही':'hi','पर':'par','अगर':'agar','आपको':'aapko','है':'hai','हैं':'hain','में':'mein','मैं':'main','और':'aur','क्योंकि':'kyunki','नहीं':'nahi','यह':'yeh','वह':'woh','एक':'ek','के':'ke','अपने':'apne','होता':'hota','हुआ':'hua','आपकी':'aapki','आपके':'aapke','आप':'aap','कोई':'koi','लिए':'liye','किया':'kiya','किसी':'kisi','साथ':'saath','समय':'samay','रहा':'raha','अपनी':'apni','करने':'karne','वाले':'waale','जो':'jo','हूँ':'hoon','बहुत':'bahut','अच्छा':'achha','चाहिए':'chahiye','करना':'karna','रहे':'rahe','सकते':'sakte','तुम्हारी':'tumhari','आदतें':'aadatein','होगा':'hoga','ज़िंदगी':'zindagi'}
  const consonants='कखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसहळक़ख़ग़ज़ड़ढ़फ़',sounds='k kh g gh ng ch chh j jh ny t th d dh n t th d dh n p ph b bh m y r l v sh sh s h l q kh g z d dh f'.split(' ')
  const signs={'ा':'aa','ि':'i','ी':'i','ु':'u','ू':'oo','े':'e','ै':'ai','ो':'o','ौ':'au','ृ':'ri','्':'','ॉ':'o','ॅ':'e'}
  const rest={'अ':'a','आ':'aa','इ':'i','ई':'ee','उ':'u','ऊ':'oo','ए':'e','ऐ':'ai','ओ':'o','औ':'au','ऋ':'ri','ं':'n','ँ':'n','ः':'h','़':'','।':'.','॥':'..'}
  return text.replace(/[ऀ-ॣक़-य़]+/gu,w=>{
   if(common[w])return common[w]
   let out=''
   for(let i=0;i<w.length;i++){
    let ch=w[i],n=consonants.indexOf(ch)
    if(n<0){out+=rest[ch]??signs[ch]??ch;continue}
    out+=sounds[n]
    if(w[i+1]==='़')i++
    if(w[i+1] in signs)out+=signs[w[++i]]
    else if(i===0||i<w.length-1)out+='a'
   }
   return out
  }).replace(/।/g,'.').replace(/[०-९]/g,x=>x.charCodeAt(0)-2406)
 }
 const langs=['English','Hindi','Marathi'],modes=['Original','Hinglish','Hindi','Dual']
 let shelf=[],book=null,doc,record,mode=0,gen=0,loading=false,speed=1,view='day',font=19,brightness=100,reading=0,canvas,source,sourceTask
 function detect(text){
  const sample=text.slice(0,5000),deva=(sample.match(/[ऀ-ॿ]/g)||[]).length
  if(!deva||deva<(sample.match(/[a-z]/ig)||[]).length*.35)return 'en'
  return /(?:^|[^\u0900-\u097f])(?:आहे|होते|आहेत|नाही|आणि|आणखी|माझे|माझी|मला|तुम्ही|आपण|असे|पण|किंवा|होता|त्याने|साठी|करणे|काय|एकदा|तसेच|त्यांच्या|होती|झाले|असते|आम्ही|मराठी)(?![\u0900-\u097f])|[ळऱ]|मध्ये|च्या\s|ासाठी/u.test(sample)?'mr':'hi'
 }
 const lang=()=>book?.manual||detect(record?.text||'')
 const langName=code=>({en:'English',hi:'Hindi',mr:'Marathi'})[code]||'Auto'
 const downloads=new Map(),available=new Set()
 const pack=src=>src==='mr'?'Marathi + Hindi':'Hindi'
 function button(src,next=0,again=false){
  return xbtn(again?'Retry download':'↓ Download '+pack(src),'books.install(\''+src+'\','+next+')',true)
 }
 async function modelReady(src){
  if(src==='hi'||available.has(src))return true
  if(!window.AndroidBridge?.model)return false
  const ok=await native('model',src,false)==='ready'
  if(ok)available.add(src)
  return ok
 }
 function showPack(src,next,msg='',again=false){
  const box=xel('pack16');if(!box)return
  if(!window.AndroidBridge?.model){box.textContent='Install the updated Android app for offline language files.';return}
  const waiting=downloads.has(src)
  box.innerHTML=`<div class=dl16><b>${waiting?'Downloading '+pack(src)+'…':'Offline Hinglish & Hindi'}</b><small>${esc(msg||(waiting?'Keep the app open.':'One-time download · '+(src==='mr'?'about 60 MB':'about 30 MB')+'. Your PDF stays on this phone.'))}</small>${waiting?'<progress aria-label="Downloading"></progress>':button(src,next,again)}</div>`
 }
 async function install(src,next){
  const token=gen
  try{
   if(xel('pack16'))xel('pack16').dataset.touched='1'
   if(!downloads.has(src))downloads.set(src,native('model',src,true).then(result=>{
    if(result!=='ready')throw Error('Language file unavailable.')
    available.add(src)
   }).finally(()=>downloads.delete(src)))
   showPack(src,next)
   await downloads.get(src)
   if(token!==gen)return
   if(xel('pack16'))xel('pack16').innerHTML='<small>✓ '+pack(src)+' ready offline</small>'
   if(next&&book&&record)await switchTo(next)
  }catch(e){if(token===gen)showPack(src,next,e.message,true)}
 }
 async function offer(box,src){
  try{
   const ok=await modelReady(src)
   if(box!==xel('pack16')||!box||box.dataset.touched)return
   if(ok){if(!book)box.innerHTML='<small>✓ Hindi ready offline</small>';return}
   if(downloads.has(src))return install(src,0)
   showPack(src,0)
  }catch(e){if(box&&box===xel('pack16')&&!box.dataset.touched)showPack(src,0,e.message,true)}
 }
 const store=()=>vault('put','shelf',shelf)
 const error=e=>{if(xel('status14'))xel('status14').textContent=e.message;else toast(e.message)}
 function page(){
  if(!book){setTimeout(()=>library().catch(error),0);return '<div id=library14>Loading library…</div>'}
  setTimeout(()=>{if(record)draw()},0);return `<div id=reader14><small>Opening book…</small></div>`
 }
 async function library(){
  const box=xel('library14');if(!box)return
  shelf=await vault('get','shelf')||[]
  const importPDF=`<label class="file14 import15">＋ Choose PDF<input hidden type=file accept="application/pdf" onchange="books.importFile(this.files[0]);this.value=''"></label>`
  const cover=`<svg width="160" height="110" viewBox="0 0 160 110" aria-hidden="true">
  <defs><linearGradient id="cover15" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffb456"/><stop offset="1" stop-color="#f85708"/></linearGradient></defs>
  <ellipse cx="80" cy="98" rx="60" ry="5" fill="#cb651a" opacity=".14"/>
  <g transform="rotate(-12 80 60)"><rect x="42" y="15" width="77" height="84" rx="10" fill="#bd4d0e"/><rect x="45" y="16" width="74" height="79" rx="8" fill="#fff6e9"/><rect x="42" y="9" width="77" height="78" rx="9" fill="url(#cover15)"/><path d="M54 10V86" stroke="#a34415" opacity=".32" stroke-width="3"/><path d="M94 9h13v32l-6-6-7 6z" fill="#fff"/><path d="M66 56H99M66 66H85" stroke="white" stroke-width="4" stroke-linecap="round"/></g></svg>`
  box.innerHTML=`<section class="importBox ${shelf.length?'compact':''}">
   ${shelf.length?'':cover+'<h2>Read your first book</h2><p>Open a PDF and choose a page.</p>'}
   ${xrow(importPDF)}
   <small id=status14>${shelf.length?'':'Open a page, then tap Hinglish or Hindi.'}</small>
  </section>
  <div id=pack16></div>
  ${shelf.length?'<h2>Continue reading</h2>':''}
  ${shelf.map((b,i)=>`<div class=book15>
    <button class=resume15 onclick="books.open(${i})"><span class=spine>${xicons[3]}</span><span><strong>${esc(b.title)}</strong><small>Page ${b.p} of ${b.pages}${b.seconds>=60&&b.read.length?' · '+Math.ceil((b.pages-b.read.length)*b.seconds/60/b.read.length)+' min left':''}</small><progress value="${b.read.length}" max="${b.pages}"></progress></span></button>
    <button aria-label="Remove book" onclick="xconfirm('Remove book and its notes?','books.remove(${i})')">×</button></div>`).join('')}
  <details class=info15><summary>How it works</summary><p>Tap Hinglish to translate only the open page. For scanned books, use Tools → Scan OCR. If text looks wrong, change the page language in Tools. Files stay on this device outside text backups.</p></details>`
  offer(xel('pack16'),'en')
 }
 async function load(file){
  const pdf=await import('./reader/pdf.min.mjs')
  pdf.GlobalWorkerOptions.workerSrc=new URL('reader/pdf.worker.min.mjs',document.baseURI).href
  const opts={isEvalSupported:false,cMapUrl:new URL('reader/cmaps/',document.baseURI).href,cMapPacked:true,standardFontDataUrl:new URL('reader/standard_fonts/',document.baseURI).href}
  if(file.size>120*1024*1024)throw Error('For phone memory, split files over 120 MB first.')
  if(file.size<12*1024*1024)return pdf.getDocument({...opts,data:new Uint8Array(await file.arrayBuffer())}).promise
  const range=new pdf.PDFDataRangeTransport(file.size,new Uint8Array(await file.slice(0,65536).arrayBuffer()))
  range.requestDataRange=async(a,b)=>range.onDataRange(a,new Uint8Array(await file.slice(a,b).arrayBuffer()))
  return pdf.getDocument({...opts,range,disableAutoFetch:true,disableStream:true}).promise
 }
 async function open(index,p,file){
  if(loading)return
  loading=true
  const token=++gen
  try{
   const language='Auto'
   xel('status14').textContent='Opening…'
   const item=shelf[index],blob=file||await vault('get',item.id)
   const pdf=await load(blob)
   if(token!==gen){pdf.destroy();return}
   if(file){
    const b={title:file.name.replace(/\.pdf$/i,''),id:'pdf'+uid(),p:1,pages:pdf.numPages,lang:language,daily:{},seconds:0,read:[],marks:[],saved:[]}
    await vault('put',b.id,file.slice(0,file.size,'application/pdf'));shelf.unshift(b);await store()
   }
   if(token!==gen){pdf.destroy();return}
   book=file?shelf[0]:item;doc=pdf
   render();await go(p||book.p)
  }catch(e){error(Error('Unable to open PDF. Use an unlocked file under 120 MB, check storage and update Android System WebView. '+e.message))}
  finally{loading=false}
 }
 function quiet(){window.AndroidBridge?.quiet();window.speechSynthesis?.cancel()}
 function log(){
  if(!reading||!book)return
  const s=Math.min(15,Math.floor((Date.now()-reading)/1000))
  if(s>0&&!document.hidden){book.seconds+=s;daily().s+=s;store().catch(error)}
  reading=Date.now()
 }
 function daily(){return book.daily[todayISO()]||={p:[],s:0}}
 setInterval(log,10000)
 document.addEventListener('visibilitychange',()=>{if(book)reading=Date.now()})
 function leave(){
  ++gen;log();reading=0;quiet();doc?.destroy();doc=null;book=null;record=null;canvas=null
 }
 function back(){if(book){leave();render();return true}return false}
 async function persist(){
  if(!book||!record)return
  if(!book.saved.includes(book.p))book.saved.push(book.p)
  await Promise.all([vault('put',book.id+'-'+book.p,record),store()])
 }
 // PDF glyphs may be split inside a word, especially around Indic vowels.
 // Prefer the author-supplied Unicode spans and keep PDF.js word spaces.
 function extract(items){
  let out='',span=0,pending=''
  for(const part of items){
   if(part.type==='endMarkedContent'){if(span&&--span===0&&pending){out+=pending;pending=''}continue}
   if(part.type?.startsWith('beginMarkedContent')){
    if(span)span++
    else if(part.actualText){pending=part.actualText;span=1}
    continue
   }
   if(pending){
    if(part.str?.startsWith(' ')&&!pending.startsWith(' ')&&!out.endsWith(' '))out+=' '
    // Spaces inferred from glyph positions can appear just inside the span.
    if(part.str?.trim()){out+=pending;pending=''}
   }
   if(!span)out+=part.str||''
   if(part.hasEOL&&!out.endsWith('\n'))out+='\n'
  }
  return out.replace(/[ \t]+\n/g,'\n').trim()
 }
 async function go(p){
  if(!book||!Number.isInteger(p)||p<1||p>book.pages)return
  log();reading=0;quiet();mode=0;record=null;canvas=null
  const token=++gen
  book.p=p
  const panel=xel('reader14')
  panel.innerHTML=xbtn('‹ Books','books.back()')+'<p id=status14>Reading page…</p>'
  try{
   const [page,r]=await Promise.all([doc.getPage(p),vault('get',book.id+'-'+p),store()])
   if(token!==gen)return
   source=page
   
   let text=r?.text
   if(!text||(!r?.textVersion&&/[ऀ-ॿ\u0000]/.test(text))){
    const lines=await page.getTextContent({includeMarkedContent:true})
    const fresh=extract(lines.items)
    if(fresh&&r&&fresh!==text)delete r.hindi
    text=fresh||text||''
   }
   if(token!==gen)return
   const bad=/[\u0000\uFFFD]/.test(text)
   record={note:"",...r,text:text.replace(/\u0000/g,''),textVersion:16}
   if(record.lang!==langName(lang()))delete record.hindi
   record.lang=langName(lang())
   reading=Date.now();draw();window.scrollTo(0,0)
   if(!text.trim()||bad)scan(true)
  }catch(e){if(token===gen)error(e)}
 }
 async function picture(){
  if(!canvas){
   const page=source,v=page.getViewport({scale:1})
   const scale=Math.min(1900/Math.max(v.width,v.height),3)
   const img=canvas=document.createElement('canvas'),vp=page.getViewport({scale})
   img.width=vp.width;img.height=vp.height
   sourceTask=page.render({canvasContext:img.getContext('2d'),viewport:vp}).promise
  }
  await sourceTask
  return canvas
 }
 async function scan(ocr){
  const token=gen
  try{
   xel('status14').textContent=ocr?'Recognising this page…':'Opening PDF page…'
   const img=await picture();if(token!==gen)return
   xel('scan14').replaceChildren(img);if(!ocr)xel('scan14').scrollIntoView({block:'center'})
   if(ocr){
    const result=await native('recognize',book.manual||'hi',img.toDataURL('image/jpeg',.92).split(',')[1])
    if(token!==gen)return
    if(!result.trim())throw Error('No text found. Try a clearer scan.')
    record.text=result;record.lang=langName(lang());delete record.hindi;await persist()
    if(token!==gen)return
    mode=0;draw()
   }
   xel('status14').textContent=ocr?'OCR complete. Check the text against the PDF.':'Original PDF page'
  }catch(e){if(token===gen)error(e)}
 }
 function chunks(str){
  const list=[]
  for(let part of str.split(/\n\s*\n/)){
   while(part.length>850){let i=Math.max(part.lastIndexOf(' ',850),part.lastIndexOf('\n',850));if(i<1)i=850;list.push(part.slice(0,i));part=part.slice(i)}
   if(part.trim())list.push(part)
  }
  return list
 }
 async function switchTo(i){
  if(!record)return
  const token=++gen;quiet()
  if(xel('status14')?.getBoundingClientRect().top<180)window.scrollTo(0,0)
  let src=lang()
  const st=xel('status14')
  if(xel('pack16'))xel('pack16').dataset.touched='1'
  try{
   if(i&&!record.hindi){
    if(!record.text.trim()){await scan(true);if(token!==gen||!record?.text.trim())return}
    src=lang()
    st.textContent='Checking offline files…'
    const ok=await modelReady(src)
    if(token!==gen)return
    if(!ok){st.textContent='Download once to translate this page.';showPack(src,i);if(downloads.has(src))install(src,i);return}
    const hi=[],parts=chunks(record.text)
    for(const part of parts){
     st.textContent=`Translating page ${book.p} · ${hi.length+1}/${parts.length}`
     const result=src==='hi'?part:await native('translate',src,part)
     if(token!==gen)return
     if(!result.trim())throw Error('Empty translation. Try Scan OCR.')
     hi.push(result)
    }
    record.hindi=hi;record.lang=langName(src)
    await persist().catch(()=>toast('Translated. Low storage prevented saving.'))
   }
   if(token===gen){mode=i;draw();window.scrollTo(0,0)}
  }catch(e){
   if(token!==gen)return
   available.delete(src)
   st.textContent='Could not translate this page.'
   showPack(src,i,e.message,true)
  }
 }
 function textNow(){return mode===0?record.text:mode===1?roman(record.hindi.join('\n\n')):record.hindi.join('\n\n')}
 function draw(){
  const box=xel('reader14');if(!box||!record)return
  const look=`<details class=shelf15 id=looks><summary>Tools &amp; display</summary>
   <label>Page language ${xselect('Source',['Auto',...langs],langName(book.manual),'books.changeLang(this.value)')}</label>
   ${xrow(xbtn('PDF view','books.scan(false)'),xbtn('Scan OCR','books.scan(true)'))}
   ${xchoices(['Paper','Sepia','AMOLED'],['Paper','Sepia','AMOLED'][['day','warm','dim'].indexOf(view)],'books.style')}
   <label>Type size<input type=range min=14 max=34 value=${font} oninput="books.font(+this.value)"></label>
   <label>Brightness<input type=range min=45 max=100 value=${brightness} oninput="books.brightness(+this.value)"></label>
   <label>Listen speed ${xselect('Speed',['0.75','1','1.25','1.5','2'],speed,'books.speed(+this.value)')}</label></details>`
  box.innerHTML=`<div class=bookhead>${xbtn('‹ Books','books.back()')}<strong>${esc(book.title)}</strong></div>
   <div class=readbar>
    <form class="xrow paging15" onsubmit="event.preventDefault();books.go(+xel('page14').value)">
    <button type=button aria-label="Previous page" onclick="books.go(${book.p-1})" ${book.p===1?'disabled':''}>‹</button>
    <input type=number required min=1 max=${book.pages} id=page14 aria-label="Page" value=${book.p}><small>/ ${book.pages}</small><button>Go</button>
    <button type=button aria-label="Next page" onclick="books.go(${book.p+1})" ${book.p===book.pages?'disabled':''}>›</button></form>
    ${xchoices(modes,modes[mode],'books.switchTo')}
   </div>
   <small role=status id=status14>${mode?'Machine translation · Page '+book.p:langName(lang())+' · Page '+book.p}</small>
   <div id=pack16></div><div id=scan14></div>
   <div class="paper ${view}" id=paper style="font-size:${font}px;filter:brightness(${brightness}%)">${mode===3?chunks(record.text).map((v,i)=>esc(v)+'<div class=dual>'+esc(roman(record.hindi[i]||''))+'</div>').join(''):esc(textNow())}</div>
   ${xrow(xbtn('Listen','books.speak()',true),xbtn('Stop','books.quiet()'),xbtn(book.read.includes(book.p)?'✓ Read':'Mark read','books.read()'))}
   ${look}
   <details class=shelf15><summary>Notes &amp; recall ${record.note?'· Saved':''}</summary><textarea rows=3 placeholder="Write what you learned…" oninput="books.note(this.value)">${esc(record.note)}</textarea>
   ${xbtn('Recall quiz','books.quiz()')}</details>
   ${book.p<book.pages?xrow(xbtn('Next page →','books.go('+(book.p+1)+')')):''}`

  if(!record.hindi&&lang()!=='hi'&&record.text.trim())offer(xel('pack16'),lang())
 }
 async function speak(){
  const original=!mode
  const str=mode?record.hindi.join('\n'):record.text
  if(!str)return toast("Scan OCR first")
  const l=original?lang():'hi'
  try{
   if(window.AndroidBridge)await native('speak',l,str,speed)
   else{quiet();const a=new SpeechSynthesisUtterance(str);a.lang=l+'-IN';a.rate=speed;speechSynthesis.speak(a)}
  }catch(e){error(e)}
 }
 function quiz(){
  const line=textNow().split(/[.!?।\n]/).map(x=>x.trim()).sort((a,b)=>b.length-a.length)[0]
  const key=line.split(/\s/).sort((a,b)=>b.length-a.length)[0]
  openModal(`<div class=x14><h2>What word is missing?</h2><p>${esc(line.replace(key,' ______ '))}</p><details><summary>Reveal</summary>${esc(key)}</details><h3>How would you use this idea today?</h3>${xbtn('Back to notes','closeModal()')}</div>`)
 }
 return {native,install,changeLang(v){
  ++gen;book.manual=({English:'en',Hindi:'hi',Marathi:'mr'})[v]||''
  record.lang=langName(lang());delete record.hindi;mode=0;persist().catch(error);draw()
 },page,open,importFile:f=>f&&open(-1,1,f),leave(route){if(route!=='books'&&(book||loading))leave()},back,go,switchTo,scan,quiet,speak,quiz,
  note(v){record.note=v;persist().catch(error)},speed(v){speed=v},style(i){view=['day','warm','dim'][i];xel('paper').className='paper '+view},
  font(v){font=v;xel('paper').style.fontSize=v+'px'},brightness(v){brightness=v;xel('paper').style.filter='brightness('+v+'%)'},
  read(){if(!book.read.includes(book.p)){book.read.push(book.p);daily().p.push(book.p);store().catch(error);draw();toast('Reading progress saved')}},
  async remove(index){const b=shelf.splice(index,1)[0];await store();await vault('delete',b.id);for(const p of b.saved)await vault('delete',b.id+'-'+p);library()}
 }
})()
