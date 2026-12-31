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
  const common={'इससे':'isse','सीखना':'seekhna','चीज':'cheez','थोड़ा':'thoda','थोड़ी':'thodi','थोड़ा':'thoda','कुछ':'kuch','रखें':'rakhein','चुनें':'chunein','देखें':'dekhein','आपने':'aapne','क्या':'kya','उनकी':'unki','इसलिए':'isliye','जैसे':'jaise','करें':'karein','लिखें':'likhein','वहाँ':'wahan','वहां':'wahan','यहाँ':'yahan','लोग':'log','सबसे':'sabse','बेहतर':'behtar','लेकिन':'lekin','मतलब':'matlab','रखना':'rakhna','इसके':'iske','उसके':'uske','सुधार':'sudhaar','महत्वपूर्ण':'mahatvapurn','महत्त्वपूर्ण':'mahatvapurn','बारे':'baare','पहले':'pehle','बाद':'baad','पूरे':'poore','शुरू':'shuru','उन्होंने':'unhone','उनके':'unke','उन्हें':'unhe','कैसे':'kaise','अपना':'apna','सामान्य':'saamanya','अधिक':'adhik','परीक्षण':'parikshan','प्रदर्शन':'pradarshan','सफलता':'safalta','बदलाव':'badlaav','ब्रिटिश':'British','साइकिल':'cycle','साइकिलिंग':'cycling','टीम':'team','ओलंपिक':'Olympic','रिकॉर्ड':'record','प्रतिशत':'pratishat','नई':'nayi','करता':'karta','करते':'karte','सकता':'sakta','बनाने':'banane','चाहते':'chahte','हमारे':'hamare','आपका':'aapka','हर':'har','तरह':'tarah','हमेशा':'hamesha','उदाहरण':'udaaharan','आदत':'aadat','आदतों':'aadaton','छोटे':'chhote','छोटा':'chhota','छोटी':'chhoti','कदम':'kadam','सकती':'sakti','हुए':'hue','चीज़':'cheez','अब':'ab','अक्सर':'aksar','होने':'hone','मेरी':'meri','मेरा':'mera','मुझे':'mujhe','किताब':'kitaab','पहचान':'pehchaan','बनाती':'banati','इस':'is','उस':'us','ही':'hi','पर':'par','अगर':'agar','आपको':'aapko','है':'hai','हैं':'hain','में':'mein','मैं':'main','और':'aur','क्योंकि':'kyunki','नहीं':'nahi','यह':'yeh','वह':'woh','एक':'ek','के':'ke','अपने':'apne','होता':'hota','हुआ':'hua','आपकी':'aapki','आपके':'aapke','आप':'aap','कोई':'koi','लिए':'liye','किया':'kiya','किसी':'kisi','साथ':'saath','समय':'samay','रहा':'raha','अपनी':'apni','करने':'karne','वाले':'waale','जो':'jo','हूँ':'hoon','बहुत':'bahut','अच्छा':'achha','चाहिए':'chahiye','करना':'karna','रहे':'rahe','सकते':'sakte','तुम्हारी':'tumhari','आदतें':'aadatein','होगा':'hoga','ज़िंदगी':'zindagi'}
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
 const modes=['Original','Hinglish']
 let shelf=[],book=null,doc,record,mode=0,gen=0,loading=false,canvas,source,sourceTask
 function detect(text){
  const sample=text.slice(0,5000),deva=(sample.match(/[ऀ-ॿ]/g)||[]).length
  if(!deva||deva<(sample.match(/[a-z]/ig)||[]).length*.35)return 'en'
  return /(?:^|[^\u0900-\u097f])(?:आहे|होते|आहेत|नाही|आणि|आणखी|माझे|माझी|मला|तुम्ही|आपण|असे|पण|किंवा|होता|त्याने|साठी|करणे|काय|एकदा|तसेच|त्यांच्या|होती|झाले|असते|आम्ही|मराठी)(?![\u0900-\u097f])|[ळऱ]|मध्ये|च्या\s|ासाठी/u.test(sample)?'mr':'hi'
 }
 let rows=[],translated=null,renderID=0,zoom=1,flow
 const baseSize=19
 let fontSize=Math.min(31,Math.max(15,Number(localStorage.getItem('book-size'))||baseSize))
 const reading=()=>!!(mode&&flow)
 const lang=()=>detect(record?.text||'')
 const langName=code=>({en:'English',hi:'Hindi',mr:'Marathi'})[code]||'Auto'
 const downloads=new Map(),available=new Set()
 const pack=src=>'Hinglish files'
 function button(src,next=0,again=false){
  return xbtn(again?'Retry download':'Download for Hinglish','books.install(\''+src+'\','+next+')',true)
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
  if(!window.AndroidBridge?.model){box.innerHTML='<div class=dl16>For this page, open the PDF in the Android app.<br><a href="./v19.html">Get Bhavesh for Android</a></div>';return}
  const waiting=downloads.has(src)
  box.innerHTML=`<div class=dl16><b>${waiting?'Downloading '+pack(src)+'…':'Offline Hinglish'}</b><small>${esc(msg||(waiting?'Keep the app open.':'One-time download · '+(src==='mr'?'about 60 MB':'about 30 MB')+'. Your PDF stays on this phone.'))}</small>${waiting?'<progress aria-label="Downloading"></progress>':button(src,next,again)}</div>`
 }
 async function install(src,next){
  const token=gen
  try{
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
   ${shelf.length?'':cover+'<h2>Read your first book</h2><p>Choose a PDF, then tap Hinglish on any page.</p>'}
   ${xrow(importPDF)}
   <small id=status14></small>
  </section>
  ${shelf.length?'<h2>Continue reading</h2>':''}
  ${shelf.map((b,i)=>`<div class=book15>
    <button class=resume15 onclick="books.open(${i})"><span class=spine>${xicons[3]}</span><span><strong>${esc(b.title)}</strong><small>Page ${b.p} of ${b.pages}</small><progress aria-label="Last page opened" value="${b.p}" max="${b.pages}"></progress></span></button>
    <button aria-label="Remove book" onclick="xconfirm('Remove book and its notes?','books.remove(${i})')">×</button></div>`).join('')}
  <details class=info15><summary>How it works</summary><p>Tap the page number to jump. Tap Hinglish to convert just that page, then tap it again to see the original. The Android app can scan images and may need a one-time download. Your files stay on this device, outside text backups.</p></details>`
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
   book=file?shelf[0]:item;doc=pdf;document.body.classList.add('in-book')
   render();await go(p||book.p)
  }catch(e){error(Error('Unable to open PDF. Use an unlocked file under 120 MB, check storage and update Android System WebView. '+e.message))}
  finally{loading=false}
 }
 // Only time spent on a loaded, visible page counts. Celebrate on exit, never over the PDF.
 let readingSince=null,readingMs=0
 function readingClock(){
  const now=performance.now()
  if(readingSince!==null)readingMs+=now-readingSince
  readingSince=book&&record&&!document.hidden?now:null
 }
 document.addEventListener('visibilitychange',readingClock)
 function leave(){
  readingClock()
  if(book&&readingMs>=30000)moments.show('reading','Reading · '+(readingMs<60000?'30+ sec':Math.floor(readingMs/60000)+' min')+' · Page '+book.p)
  readingSince=null;readingMs=0
  document.body.classList.remove('in-book')
  ++gen;doc?.destroy();doc=null;book=null;record=null;canvas=null;translated=null;rows=[];flow=undefined;renderID++;zoom=1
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
  readingClock();readingSince=null
  mode=0;record=null;canvas=null;translated=null;rows=[];flow=undefined;renderID++;zoom=1
  const token=++gen
  book.p=p
  const panel=xel('reader14')
  panel.innerHTML=xbtn('‹ Books','books.back()')+'<p id=status14>Reading page…</p>'
  try{
   const [page,r]=await Promise.all([doc.getPage(p),vault('get',book.id+'-'+p),store()])
   if(token!==gen)return
   source=page
   
   const lines=await page.getTextContent({includeMarkedContent:true})
   if(token!==gen)return
   rows=r?.ocrRows||pageLayout.lines(page,lines,extract)
   let text=r?.text
   if(!text||(!r?.ocrRows&&!r?.textVersion)){
    const fresh=extract(lines.items)
    if(fresh&&r&&fresh!==text)delete r.hindi
    text=fresh||text||''
   }
   if(token!==gen)return
   const bad=/[\u0000\uFFFD]/.test(text)
   record={note:"",...r,text:text.replace(/\u0000/g,''),textVersion:16}
   if(record.lang!==langName(lang()))delete record.hindi
   record.lang=langName(lang())
   draw();readingClock();window.scrollTo(0,0)
   if(!text.trim()||bad||!rows.length)record.needsScan=true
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
 async function scan(){
  const token=gen
  try{
   xel('status14').textContent='Reading this page…'
   const img=await picture();if(token!==gen)return
    let result=await native('recognize','hi',img.toDataURL('image/jpeg',.92).split(',')[1])
    if(token!==gen)return
    if(!result.trim())throw Error('No text found. Try a clearer scan.')
    if(result.startsWith('[[')){
     const ratio=source.getViewport({scale:1}).width/img.width
     rows=JSON.parse(result).map(([text,x,y,w,h])=>({text,x:x*ratio,y:(y+h*.84)*ratio,w:w*ratio,h:h*ratio}))
     result=rows.map(r=>r.text).join('\n')
    }else throw Error('No readable lines found on this page.')
    record.needsScan=false;record.ocrRows=rows;translated=null
    record.text=result;record.lang=langName(lang());delete record.hindi;await persist()
    if(token!==gen)return
  }catch(e){if(token===gen)error(e)}
 }
 function partsForPage(){return flow?flow.parts:rows.map(r=>r.text)}
 function paragraphs(){
  const result=document.createElement('div')
  result.className='prose19'
  result.lang='hi-Latn'
  result.style.fontSize=fontSize+'px'
  const text=record.hindi.map(roman)
  for(const {kind,start,end} of flow.groups){
   const el=document.createElement(kind==='heading'?'h2':'p')
   el.className=kind
   el.textContent=text.slice(start,end).join(' ').replace(/(^|[.!?]\s+)([a-z])/g,(_,space,c)=>space+c.toUpperCase())
   result.append(el)
  }
  return result
 }
 async function display(){
  const id=++renderID,box=xel('scan14')
  if(!box)return
  try{
   if(reading()){
    box.classList.add('reading19')
    box.replaceChildren(paragraphs())
    box.setAttribute('aria-busy','false')
    return
   }
   const img=await picture()
   if(id!==renderID)return
   let page=img
   if(mode){
    if(translated?.mode!==mode){
     const strings=record.hindi.map(roman)
     const painted=await pageLayout.paint(source,img,rows,strings,!!record.ocrRows)
     if(id!==renderID)return
     translated={mode,page:painted}
    }
    page=translated.page
   }
   page.style.width=zoom*100+'%';page.style.maxWidth='none'
   page.setAttribute('aria-label',modes[mode]+' · page '+book.p)
   box.replaceChildren(page)
   box.setAttribute('aria-busy','false')
   box.setAttribute('aria-label',textNow().slice(0,2000)||'PDF page')
  }catch(e){
   if(id!==renderID)return
   if(mode){mode=0;draw();error(Error('Cannot overlay this page. Showing the original.'))}
   else error(Error('Cannot render this PDF page. Try another page.'))
  }
 }
 async function switchTo(i){
  if(!record)return
  const token=++gen
  xel('scroll19').scrollTop=0
  let src=lang()
  let st=xel('status14')
  xel('pack16').replaceChildren()
  xel('hing18').setAttribute('aria-busy',String(!!i))
  try{
   if(i){
    if(record.needsScan||!record.text.trim()){await scan();if(token!==gen||record?.needsScan||!record?.text.trim())return}
    if(flow===undefined){
     const layout=await pageLayout.prose(source,rows,!!record.ocrRows).catch(()=>null)
     if(token!==gen)return
     flow=layout
    }
    const version=flow?19:17
    if(record.layoutVersion===version&&record.hindi?.length===partsForPage().length){
     mode=i;draw();return
    }
    src=lang();st=xel('status14')
    st.textContent='Checking offline files…'
    const ok=await modelReady(src)
    if(token!==gen)return
    if(!ok){st.textContent='';showPack(src,i);if(downloads.has(src))install(src,i);return}
    const hi=[],parts=partsForPage()
    for(const part of parts){
     st.textContent=`Translating page ${book.p} · ${hi.length+1}/${parts.length}`
     const result=src==='hi'||!/[a-zA-Zऀ-ॿ]/.test(part)?part:await native('translate',src,part)
     if(token!==gen)return
     if(!result.trim())throw Error('Could not translate this line. Try again.')
     hi.push(result)
    }
    record.hindi=hi;record.layoutVersion=version;record.lang=langName(src)
    await persist().catch(()=>toast('Translated. Low storage prevented saving.'))
   }
   if(token===gen){mode=i;draw();window.scrollTo(0,0)}
  }catch(e){
   if(token!==gen)return
   available.delete(src)
   st.textContent='Could not translate this page.'
   if(src!=='hi')showPack(src,i,e.message,true)
  }finally{
   if(token===gen)xel('hing18')?.setAttribute('aria-busy','false')
  }
 }
 function textNow(){return mode?record.hindi.map(roman).join('\n'):record.text}
 function sizeButtons(){
  const btn=xel('z17'),text=reading()
  btn.textContent=text?fontSize+' px':(zoom*100)+'%'
  btn.previousElementSibling.disabled=text?fontSize<=15:zoom===1
  btn.nextElementSibling.disabled=text?fontSize>=31:zoom===3
 }
 function draw(){
  const box=xel('reader14');if(!box||!record)return
  const {p,pages}=book
  box.innerHTML=`<div class=bookhead>
   <button onclick="books.back()" aria-label="Back to Books">‹ Books</button><strong>${esc(book.title)}</strong>
   <div class=zoom18>
    <button aria-label="${reading()?'Smaller text':'Zoom out'}" onclick="books.zoom(-1)">−</button>
    <button aria-label="${reading()?'Reset text size':'Reset zoom'}" id=z17 onclick="books.zoom(0)"></button>
    <button aria-label="${reading()?'Larger text':'Zoom in'}" onclick="books.zoom(1)">+</button>
   </div>
  </div>
  <div class=readbar>
   <div id=nav18>
    <button aria-label="Previous page" onclick="books.go(${p-1})" ${p===1?'disabled':''}>‹</button>
    <button id=count18 aria-label="Go to page, ${p} of ${pages}" onclick="books.jump(true)">${p}<span> / ${pages}</span></button>
    <button aria-label="Next page" onclick="books.go(${p+1})" ${p===pages?'disabled':''}>›</button>
   </div>
   <form hidden id=jump18 onsubmit="event.preventDefault();books.go(+xel('page14').value)">
    <input type=number inputmode=numeric enterkeyhint=go required min=1 max=${pages} id=page14 aria-label="Page" value=${p} onkeydown="if(event.key==='Escape')books.jump(false)">
    <button>Go</button><button type=button aria-label="Cancel page jump" onclick="books.jump(false)">×</button>
   </form>
   <button id=hing18 aria-pressed="${!!mode}" onclick="books.toggle()"><span aria-hidden=true>${mode?'✓':'✦'}</span>Hinglish</button>
  </div>
  <div id=scroll19>
  <small role=status id=status14></small>
  <div id=pack16></div>
  <div class=leaf19><div id=scan14 class=pdf17 aria-busy=true></div></div>
  <details class=shelf15><summary>Notes &amp; recall ${record.note?'· Saved':''}</summary><textarea rows=3 placeholder="Write what you learned…" oninput="books.note(this.value)">${esc(record.note)}</textarea>
   ${xbtn('Recall quiz','books.quiz()')}</details></div>`
  sizeButtons();display()
 }
 function quiz(){
  if(!textNow().trim())return toast('Tap Hinglish to read this scanned page first.')
  const line=textNow().split(/[.!?।\n]/).map(x=>x.trim()).sort((a,b)=>b.length-a.length)[0]
  const key=line.split(/\s/).sort((a,b)=>b.length-a.length)[0]
  openModal(`<div class=x14><h2>What word is missing?</h2><p>${esc(line.replace(key,' ______ '))}</p><details><summary>Reveal</summary>${esc(key)}</details><h3>How would you use this idea today?</h3>${xbtn('Back to notes','closeModal()')}</div>`)
 }
 return {native,install,
  jump(open){
   xel('jump18').hidden=!open;xel('nav18').hidden=open
   if(open){const field=xel('page14');field.value=book.p;field.focus();field.select()}
  },
  toggle(){
   if(!record)return
   const pending=xel('hing18').getAttribute('aria-busy')==='true'||xel('pack16').hasChildNodes()
   switchTo(mode||pending?0:1)
  },
  zoom(d){
   const scroller=xel('scroll19')
   if(reading()){
    const body=scroller.querySelector('.prose19')
    const offset=body.offsetTop
    const ratio=Math.max(0,scroller.scrollTop-offset)/body.offsetHeight
    fontSize=d?Math.max(15,Math.min(31,fontSize+2*d)):baseSize
    body.style.fontSize=fontSize+'px'
    sizeButtons()
    if(ratio)scroller.scrollTop=offset+ratio*body.offsetHeight
    try{localStorage.setItem('book-size',String(fontSize))}catch{}
    return
   }
   const area=xel('scan14'),c=area.querySelector('canvas'),old=zoom
   zoom=d?Math.max(1,Math.min(3,zoom+d*.5)):1
   sizeButtons()
   if(c){
    const mid=(area.scrollLeft+area.clientWidth/2)/old
    const y=(scroller.scrollTop+scroller.clientHeight/2-area.offsetTop)/old
    c.style.width=zoom*100+'%';area.scrollLeft=mid*zoom-area.clientWidth/2
    scroller.scrollTop=area.offsetTop+zoom*y-scroller.clientHeight/2
   }
  },
  page,open,importFile:f=>f&&open(-1,1,f),leave(route){if(route!=='books'&&(book||loading))leave()},back,go,quiz,
  note(v){record.note=v;persist().catch(error)},
  async remove(index){const b=shelf.splice(index,1)[0];await store();await vault('delete',b.id);for(const p of b.saved)await vault('delete',b.id+'-'+p);library()}
 }
})()
