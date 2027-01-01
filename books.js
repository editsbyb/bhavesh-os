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
  const common={'कृष्ण':'Krishna','कृष्णा':'Krishna','अर्जुन':'Arjun','भगवान':'Bhagwan','भगवान्':'Bhagwan','धृतराष्ट्र':'Dhritarashtra','पाण्डव':'Pandav','पांडव':'Pandav','कुरुक्षेत्र':'Kurukshetra','श्री':'Shri','पवित्र':'pavitra','संजय':'Sanjay','सञ्जय':'Sanjay','शंख':'shankh','धर्म':'dharm','प्रकृति':'prakriti','आत्मा':'aatma','परमात्मा':'Parmatma','ज्ञान':'gyaan','अध्याय':'adhyay','भक्ति':'bhakti','श्लोक':'shlok','युद्ध':'yuddh','व्यक्ति':'vyakti','मनुष्य':'manushya','द्वारा':'dwaara','दिया':'diya','गया':'gaya','उनका':'unka','उसका':'uska','उसकी':'uski','इसका':'iska','इसकी':'iski','होती':'hoti','सभी':'sabhi','इसमें':'ismein','संसार':'sansaar','संबंध':'sambandh','शक्ति':'shakti','चाहता':'chahta','इससे':'isse','सीखना':'seekhna','चीज':'cheez','थोड़ा':'thoda','थोड़ी':'thodi','थोड़ा':'thoda','कुछ':'kuch','रखें':'rakhein','चुनें':'chunein','देखें':'dekhein','आपने':'aapne','क्या':'kya','उनकी':'unki','इसलिए':'isliye','जैसे':'jaise','करें':'karein','लिखें':'likhein','वहाँ':'wahan','वहां':'wahan','यहाँ':'yahan','लोग':'log','सबसे':'sabse','बेहतर':'behtar','लेकिन':'lekin','मतलब':'matlab','रखना':'rakhna','इसके':'iske','उसके':'uske','सुधार':'sudhaar','महत्वपूर्ण':'mahatvapurn','महत्त्वपूर्ण':'mahatvapurn','बारे':'baare','पहले':'pehle','बाद':'baad','पूरे':'poore','शुरू':'shuru','उन्होंने':'unhone','उनके':'unke','उन्हें':'unhe','कैसे':'kaise','अपना':'apna','सामान्य':'saamanya','अधिक':'adhik','परीक्षण':'parikshan','प्रदर्शन':'pradarshan','सफलता':'safalta','बदलाव':'badlaav','ब्रिटिश':'British','साइकिल':'cycle','साइकिलिंग':'cycling','टीम':'team','ओलंपिक':'Olympic','रिकॉर्ड':'record','प्रतिशत':'pratishat','नई':'nayi','करता':'karta','करते':'karte','सकता':'sakta','बनाने':'banane','चाहते':'chahte','हमारे':'hamare','आपका':'aapka','हर':'har','तरह':'tarah','हमेशा':'hamesha','उदाहरण':'udaaharan','आदत':'aadat','आदतों':'aadaton','छोटे':'chhote','छोटा':'chhota','छोटी':'chhoti','कदम':'kadam','सकती':'sakti','हुए':'hue','चीज़':'cheez','अब':'ab','अक्सर':'aksar','होने':'hone','मेरी':'meri','मेरा':'mera','मुझे':'mujhe','किताब':'kitaab','पहचान':'pehchaan','बनाती':'banati','इस':'is','उस':'us','ही':'hi','पर':'par','अगर':'agar','आपको':'aapko','है':'hai','हैं':'hain','में':'mein','मैं':'main','और':'aur','क्योंकि':'kyunki','नहीं':'nahi','यह':'yeh','वह':'woh','एक':'ek','के':'ke','अपने':'apne','होता':'hota','हुआ':'hua','आपकी':'aapki','आपके':'aapke','आप':'aap','कोई':'koi','लिए':'liye','किया':'kiya','किसी':'kisi','साथ':'saath','समय':'samay','रहा':'raha','अपनी':'apni','करने':'karne','वाले':'waale','जो':'jo','हूँ':'hoon','बहुत':'bahut','अच्छा':'achha','चाहिए':'chahiye','करना':'karna','रहे':'rahe','सकते':'sakte','तुम्हारी':'tumhari','आदतें':'aadatein','होगा':'hoga','ज़िंदगी':'zindagi'}
  Object.assign(common,{
   'पढ़ना':'padhna','पढ़ने':'padhne','कर':'kar','काम':'kaam','करके':'karke','चलते':'chalte','बदलने':'badalne','बदलाव':'badlaav','समझ':'samajh','समझना':'samajhna','समझने':'samajhne','अलग':'alag','पड़ता':'padta','अपने':'apne','बेहद':'behad','दुनिया':'duniya','सकता':'sakta','रहता':'rehta','रखता':'rakhta','आदमी':'aadmi','पैसे':'paise','पैसा':'paisa','पसंद':'pasand','जरूरी':'zaroori','ज़रूरी':'zaroori','सिर्फ':'sirf','सिर्फ़':'sirf','शब्द':'shabd','सवाल':'sawaal','सवालों':'sawaalon','जवाब':'jawaab','दूसरे':'doosre','परिणाम':'nateeja','बस':'bas','नए':'naye','देखा':'dekha','पहला':'pehla','पहली':'pehli','तरीका':'tareeka','चाहते':'chahte','लोगों':'logon','आदत':'aadat','विचार':'vichaar','वास्तव':'vaastav','प्रतिदिन':'har din','कहते':'kehte','वास्तविक':'asli','कहानी':'kahaani','बनना':'banna','सीधा':'seedha','पढ़':'padh','ज्यादा':'zyada','ज़्यादा':'zyada','करेंगे':'karenge','सभी':'sabhi','रखते':'rakhte','कहना':'kehna','कहता':'kehta','कहा':'kaha','परमेश्वर':'Parmeshwar','ईश्वर':'Ishwar','गीता':'Gita','भगवद्गीता':'Bhagavad Gita','भगवद':'Bhagavad','भगवद्':'Bhagavad','स्वामी':'Swami','प्रभुपाद':'Prabhupada','भक्तिवेदांत':'Bhaktivedanta','जीवन':'jeevan','मृत्यु':'mrityu','कर्तव्य':'kartavya','कर्म':'karm','विष्णु':'Vishnu','भीष्म':'Bhishma','दुर्योधन':'Duryodhan','योग':'yog','आध्यात्मिक':'aadhyatmik','चेतना':'chetna','उपदेश':'updesh','जेम्स':'James','क्लियर':'Clear','एटॉमिक':'Atomic','हैबिट्स':'Habits','डेविड':'David','पैसों':'paison','मॉर्गन':'Morgan','कैल':'Cal','न्यूपोर्ट':'Newport'
  })
  const consonants='कखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसहळक़ख़ग़ज़ड़ढ़फ़',sounds='k kh g gh ng ch chh j jh ny t th d dh n t th d dh n p ph b bh m y r l v sh sh s h l q kh g z d dh f'.split(' ')
  const signs={'ा':'aa','ि':'i','ी':'i','ु':'u','ू':'oo','े':'e','ै':'ai','ो':'o','ौ':'au','ृ':'ri','्':'','ॉ':'o','ॅ':'e'}
  const rest={'अ':'a','आ':'aa','इ':'i','ई':'ee','उ':'u','ऊ':'oo','ए':'e','ऐ':'ai','ओ':'o','औ':'au','ऋ':'ri','ं':'n','ँ':'n','ः':'h','़':'','।':'.','॥':'..'}
  return text.normalize('NFC').replace(/\u200[cd]/gi,'').replace(/ॐ/g,'Om').replace(/[ऀ-ॣ]+/gu,w=>{
   if(common[w])return common[w]
   let out=''
   for(let i=0;i<w.length;i++){
    let ch=w[i],n=consonants.indexOf(ch)
    if(n<0){out+=rest[ch]??signs[ch]??ch;continue}
    out+=sounds[n]
    if(w[i+1]==='़'){
     out=out.slice(0,-sounds[n].length)+({'ज':'z','फ':'f','ड':'d','ढ':'dh','क':'q'}[ch]||sounds[n])
     i++
    }
    if(w[i+1] in signs)out+=signs[w[++i]]
    else if(i===0||i<w.length-1)out+='a'
   }
   return out
  }).replace(/\s*[।॥]/g,'.').replace(/ +([,.!?])/g,'$1').replace(/[०-९]/g,x=>x.charCodeAt(0)-2406)
 }
 // Covers contain display lettering, artwork and logos. Keep their pixels intact.
 // Match a re-imported copy by PDF identity, never just a filename or page number.
 const gitaEdition=()=>book.id==='personal-19'||(doc.numPages===1029&&doc.fingerprints?.[0]==='692581fea8fbee5de9af2f4ea4add278')
 const hasGitaLayout=()=>gitaEdition()&&shelf.some(b=>b.id==='personal-19')&&!!window.AndroidBridge
 const authors=['Viktor E. Frankl','James Clear','Héctor García aur Francesc Miralles','David Goggins','Cal Newport','Brian Tracy','Robert T. Kiyosaki','Greg McKeown','Dale Carnegie','Osho','Charles Duhigg','Darren Hardy','Robert B. Cialdini','Morgan Housel','Eric Ries','Gary Keller aur Jay Papasan','Robert Greene','Napoleon Hill','Peter Thiel aur Blake Masters','A. C. Bhaktivedanta Swami Prabhupada']
 function coverText(){
  const id=gitaEdition()?19:Number(book.id.slice(9))
  const groups=id===19?[
   {kind:'heading',text:'Bhagavad-gita As It Is'},
   {kind:'credit',text:'Bhagavad Gita jaisi hai'},
   {kind:'credit',text:'Anuvaad aur teeka'},
   {kind:'author',text:authors[19]},
   {kind:'credit',text:'International Society for Krishna Consciousness ke sansthaapak-acharya'},
   {kind:'folio',text:'The Bhaktivedanta Book Trust'}
  ]:[{kind:'heading',text:book.title},{kind:'author',text:authors[id]}]
  return {...pageLayout.compose(groups),cover:true}
 }
 const brokenText=pageLayout.suspect
 function usableScan(lines){
  return Array.isArray(lines)&&lines.length>0&&lines.every(r=>typeof r?.text==='string'&&r.text.trim()&&
    [r.x,r.y,r.w,r.h].every(Number.isFinite)&&r.w>0&&r.h>0)&&!brokenText(lines.map(r=>r.text).join(' '))
 }
 const textVersion=35
 let shelf=[],book=null,doc,record,mode=0,gen=0,loading=false,canvas,source
 function detect(text){
  const sample=text.slice(0,5000),deva=(sample.match(/[ऀ-ॿ]/g)||[]).length
  if(!deva||deva<(sample.match(/[a-z]/ig)||[]).length*.35)return 'en'
  return /(?:^|[^\u0900-\u097f])(?:आहे|होते|आहेत|नाही|आणि|आणखी|माझे|माझी|मला|तुम्ही|आपण|असे|पण|किंवा|होता|त्याने|साठी|करणे|काय|एकदा|तसेच|त्यांच्या|होती|झाले|असते|आम्ही|मराठी)(?![\u0900-\u097f])|[ळऱ]|मध्ये|च्या\s|ासाठी/u.test(sample)?'mr':'hi'
 }
 let gitaPages
 const firstCover=()=>book.p===1&&(book.id.startsWith('personal-')||gitaEdition())
 let rows=[],zoom=1,flow
 const baseSize=20
 let fontSize=Math.min(31,Math.max(15,Number(localStorage.getItem('book-size'))||baseSize))
 const reading=()=>!!(mode&&flow)
 const lang=()=>detect(record?.text||'')
 const langName=code=>({en:'English',hi:'Hindi',mr:'Marathi'})[code]||'Auto'
 const downloads=new Map(),available=new Set()
 const pack=src=>'Hinglish files'
 function button(src,next=0,again=false){
  return xbtn(again?'Phir download karo':'Hinglish ke liye download karo','books.install(\''+src+'\','+next+')',true)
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
  if(!window.AndroidBridge?.model){box.innerHTML='<div class=dl16>Yeh PDF Android app mein kholo.<br><a href="./downloads/Bhavesh.apk" download>Android app lo</a></div>';return}
  const waiting=downloads.has(src)
  box.innerHTML=`<div class=dl16><b>${waiting?'Downloading '+pack(src)+'…':'Offline Hinglish'}</b><small>${esc(msg||(waiting?'App khula rakho.':'Ek baar download · '+(src==='mr'?'kareeb 60 MB':'kareeb 30 MB')+'. PDF isi phone mein rahegi.'))}</small>${waiting?'<progress aria-label="Downloading"></progress>':button(src,next,again)}</div>`
 }
 async function install(src,next){
  const token=gen
  try{
   if(!downloads.has(src))downloads.set(src,native('model',src,true).then(result=>{
    if(result!=='ready')throw Error('Language ki file nahi mili.')
    available.add(src)
   }).finally(()=>downloads.delete(src)))
   showPack(src,next)
   await downloads.get(src)
   if(token!==gen)return
   if(xel('pack16'))xel('pack16').innerHTML='<small>✓ '+pack(src)+' offline taiyaar hai</small>'
   if(next&&book&&record)await switchTo(next)
  }catch(e){if(token===gen)showPack(src,next,e.message,true)}
 }
 const store=()=>vault('put','shelf',shelf)
 const error=e=>{if(xel('status14'))xel('status14').textContent=e.message;else toast(e.message)}
 function page(){
  if(!book){setTimeout(()=>library().catch(error),0);return '<div id=library14>Kitaabein khul rahi hain…</div>'}
  setTimeout(()=>{if(record&&!xel('nav18'))draw()},0);return `<div id=reader14><small>Kitaab khul rahi hai…</small></div>`
 }
 async function library(){
  const box=xel('library14');if(!box)return
  let stored
  try{stored=await vault('get','shelf')||[]}catch(e){box.innerHTML='<p>PDF nahi khul rahi. Phone ki storage check karo.</p>';return}
  let catalog=[]
  if(window.AndroidBridge){
   try{catalog=await fetch('./personal/shelf.json').then(r=>r.json())}catch{}
  }
  if(!box.isConnected)return
  shelf=stored
  for(const [i,[title,pages]] of catalog.entries()){
   const id='personal-'+i
   if(!shelf.some(b=>b.id===id))shelf.push({id,title,pages,p:1,lang:'Auto',daily:{},seconds:0,read:[],marks:[],saved:[]})
  }
  const added=shelf.findIndex(b=>b.id==='personal-19')
  if(added>0)shelf.unshift(...shelf.splice(added,1))
  const search=shelf.length?`<label class="find-book">
   <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg>
   <input class="book-search" type="search" aria-label="Kitaab khojo" placeholder="Kitaab khojo…" oninput="books.filter(this.value)"></label>`:''
  box.innerHTML=`<div class="book-tools">${search}
   <label class="file14 import15"><span aria-hidden="true">＋</span>${search?'PDF jodo':'Apni PDF jodo'}<input type=file multiple aria-label="Apni PDF jodo" accept="application/pdf" onchange="books.importFiles([...this.files]);this.value=''"></label>
  </div>
  <small role="status" id=status14></small>
  <p hidden id=noBooks>Koi kitaab nahi mili.</p>
  ${shelf.map((b,i)=>b.id.startsWith('personal-')?'':`<div class=book15>
    <button class=resume15 onclick="books.open(${i})"><span class=spine>${xicons[3]}</span><span><strong>${esc(b.title)}</strong><small>Page ${b.p} / ${b.pages}</small><progress aria-label="Last page opened" value="${b.p}" max="${b.pages}"></progress></span></button>
    <button aria-label="Remove book" onclick="xconfirm('Kitaab aur uske notes hata dein?','books.remove(${i})')">×</button></div>`).join('')}
  <div id="book-grid">
  ${shelf.map((b,i)=>b.id.startsWith('personal-')&&catalog.length?`<button class="book-tile" onclick="books.open(${i})">
    <span class="book-jacket"><img src="./personal/${Number(b.id.slice(9))}.jpg" alt="" loading="${i<4?'eager':'lazy'}" decoding="async" onerror="this.replaceWith(this.closest('button').querySelector('b').textContent)"></span>
    <b>${esc(b.title)}</b><small>Page ${b.p} / ${b.pages}</small>
   </button>`:'').join('')}</div>
  <details class=info15><summary>PDF kaise padhein?</summary><p>Page number dabakar kahin bhi jao. Aa se usi page ka text bade aksharon mein padho. Hinglish sirf chune hue page ko badlegi. Original dabakar asli PDF par lauto. Android par pehli baar language pack download ho sakta hai. PDF isi phone mein rehti hai.</p></details>`
 }
 async function load(file){
  const pdf=await import('./reader/pdf.min.mjs')
  pdf.GlobalWorkerOptions.workerSrc=new URL('reader/pdf.worker.min.mjs',document.baseURI).href
  const opts={isEvalSupported:false,cMapUrl:new URL('reader/cmaps/',document.baseURI).href,cMapPacked:true,standardFontDataUrl:new URL('reader/standard_fonts/',document.baseURI).href}
  if(!file?.size)throw Error('PDF khaali hai ya mil nahi rahi.')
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
   xel('status14').textContent='Khul rahi hai…'
   const item=shelf[index],blob=file||(item.id.startsWith('personal-')?await fetch('./personal/'+Number(item.id.slice(9))+'.pdf').then(r=>r.blob()):await vault('get',item.id))
   const pdf=await load(blob)
   if(token!==gen){pdf.destroy();return}
   if(file){
    const b={title:file.name.replace(/\.pdf$/i,''),id:'pdf'+uid(),p:1,pages:pdf.numPages,lang:language,daily:{},seconds:0,read:[],marks:[],saved:[]}
    await vault('put',b.id,file.slice(0,file.size,'application/pdf'))
    if(token!==gen){pdf.destroy();await vault('delete',b.id);return}
    shelf.unshift(b)
    try{await store()}catch(e){shelf.shift();pdf.destroy();await vault('delete',b.id);throw e}
   }
   if(token!==gen){pdf.destroy();return}
   book=file?shelf[0]:item;doc=pdf;document.body.classList.add('in-book')
   render();await go(p||book.p)
  }catch(e){error(Error('PDF nahi khuli. Bina password ki 120 MB se chhoti file lo. Storage aur Android System WebView check karo. '+e.message))}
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
  ++gen;discardBuffer();target=0;doc?.destroy();doc=null;book=null;record=null;canvas=null;source=null;rows=[];flow=undefined;zoom=1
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
 // Paint into a detached canvas. At most one page can be waiting beside the
 // visible one. Speculative work never changes notes, location or translation.
 let buffer=null,warmTimer=0,target=0
 function discardBuffer(){
  clearTimeout(warmTimer)
  const stale=buffer
  buffer=null
  if(stale){
   stale.task?.cancel()
   if(stale.img)stale.img.width=0
  }
 }
 function prepare(p){
  if(buffer?.p===p)return buffer.ready
  discardBuffer()
  const slot=buffer={p}
  slot.ready=(async()=>{
   const page=await doc.getPage(p)
   if(slot!==buffer)return
   const v=page.getViewport({scale:1})
   const scale=Math.min(1900/Math.max(v.width,v.height),3)
   const vp=page.getViewport({scale}),img=slot.img=document.createElement('canvas')
   img.width=Math.max(1,Math.ceil(vp.width))
   img.height=Math.max(1,Math.ceil(vp.height))
   slot.task=page.render({canvasContext:img.getContext('2d',{alpha:false}),viewport:vp})
   const [lines]=await Promise.all([
    page.getTextContent({includeMarkedContent:true}).catch(()=>({items:[]})),slot.task.promise
   ])
   slot.task=null
   return {page,img,lines}
  })()
  return slot.ready
 }
 function warmNext(){
  clearTimeout(warmTimer)
  warmTimer=setTimeout(()=>{
   if(!book||!record||document.hidden||target||book.p>=book.pages||navigator.connection?.saveData)return
   const work=prepare(book.p+1)
   work.catch(()=>{if(buffer?.ready===work)discardBuffer()})
  },240)
 }
 document.addEventListener('visibilitychange',()=>{
  if(!book||target)return
  if(document.hidden)discardBuffer()
  else warmNext()
 })
 function turnControls(pending){
  const panel=xel('reader14')
  if(!panel)return
  target=pending
  panel.setAttribute('aria-busy',String(!!pending))
  if(!xel('nav18'))return
  const p=pending||book.p
  xel('nav18').firstElementChild.disabled=p===1
  xel('nav18').lastElementChild.disabled=p===book.pages
  xel('hing18').disabled=!!pending
  xel('readSource').disabled=!!pending||firstCover()||hasGitaLayout()&&book.p===2
 }
 function pageRecord(saved,prepared){
  const {page,lines}=prepared
  const next={note:'',...saved}
  if(next.textVersion!==textVersion||next.ocrRows&&!usableScan(next.ocrRows)){
   delete next.ocrRows;delete next.hindi;delete next.layoutVersion
  }
  const items=next.ocrRows||pageLayout.lines(page,lines,extract)
  const text=next.ocrRows?items.map(r=>r.text).join('\n'):extract(lines.items)
  const unreliable=!next.ocrRows&&['personal-8','personal-16'].includes(book.id)
  next.needsScan=unreliable||brokenText(text)||!items.length
  next.text=next.needsScan?'':text
  next.textVersion=textVersion
  next.lang=langName(detect(next.text))
  if(next.text!==saved?.text||next.lang!==saved?.lang)delete next.hindi
  return {next,items}
 }
 async function go(p){
  if(!book||!Number.isInteger(p)||p<1||p>book.pages)return
  if(xel('jump18')){xel('jump18').hidden=true;xel('nav18').hidden=false}
  if(p===target)return
  const token=++gen
  clearTimeout(warmTimer)
  if(record&&p===book.p){
   if(target)discardBuffer()
   turnControls(0)
   clearStatus()
   warmNext()
   return
  }
  if(record)clearStatus()
  turnControls(p)
  try{
   const [prepared,saved]=await Promise.all([prepare(p),vault('get',book.id+'-'+p)])
   if(token!==gen)return
   const {next,items}=pageRecord(saved,prepared)
   let nextFlow
   // Aa follows normal prose. Hinglish stays opt-in for each selected page.
   if(mode===2){
    if(hasGitaLayout()&&p>2&&gitaPages?.[p-1]?.length){
     nextFlow=pageLayout.compose(gitaPages[p-1])
    }else if(!next.needsScan&&!(p===1&&book.id.startsWith('personal-'))){
     nextFlow=pageLayout.prose(prepared.page,items)
    }
   }
   const priorCanvas=canvas,priorPage=source
   // Commit page, controls and notes in the same paint, after successful render.
   buffer=null
   book.p=p;record=next;rows=items;flow=nextFlow
   canvas=prepared.img;source=prepared.page;mode=flow?.parts.length?2:0
   draw()
   if(priorCanvas)priorCanvas.width=0
   priorPage?.cleanup()
   readingClock()
   warmNext()
   await store().catch(()=>{if(token===gen)toast('Page save nahi hua. Storage check karo.')})
  }catch(e){
   if(token!==gen)return
   discardBuffer()
   turnControls(0)
   if(record)toast('Page nahi khula. Dobara try karo.')
   else{leave();render();toast('PDF ka page nahi khula. Dobara try karo.')}
  }
 }
 async function scan(){
  const token=gen,st=xel('status14')
  st.textContent='Page padh rahe hain…'
  try{
   const img=canvas
   const language=book.id.startsWith('personal-')?'en':'hi'
   const result=await native('recognize',language,img.toDataURL('image/jpeg',.92).split(',')[1])
   if(token!==gen)return false
   const ratio=source.getViewport({scale:1}).width/img.width
   const parse=data=>!data.startsWith('[[')?[]:JSON.parse(data).map(([text,x,y,w,h])=>({text:text.trim(),x:x*ratio,y:(y+h*.84)*ratio,w:w*ratio,h:h*ratio})).filter(r=>r.text)
   let lines=parse(result)
   // On imported English scans use the Latin recognizer if the multilingual
   // pass has no Devanagari text. Preserve the first pass for Hindi/Marathi.
   if(language==='hi'&&(!usableScan(lines)||!/[ऀ-ॿ]/.test(result))){
    const latin=await native('recognize','en',img.toDataURL('image/jpeg',.92).split(',')[1])
    if(token!==gen)return false
    const english=parse(latin)
    if(usableScan(english))lines=english
   }
   if(!usableScan(lines))throw Error()
   rows=lines
   record.needsScan=false;record.ocrRows=rows
   record.text=rows.map(r=>r.text).join('\n');record.lang=langName(lang());delete record.hindi
   await persist().catch(()=>toast('Scan save nahi hua. Storage check karo.'))
   return true
  }catch(e){
   if(token===gen)st.textContent='Text saaf nahi mila. Asli PDF dikha rahe hain.'
   return false
  }
 }
 function partsForPage(){return flow?flow.parts:rows.map(r=>r.text)}
 function paragraphs(){
  const result=document.createElement('div')
  result.className='prose19'
  result.lang=mode===2?lang():'hi-Latn'
  result.style.fontSize=fontSize+'px'
  if(flow.cover){
   result.classList.add('title-page')
   if(book.id.startsWith('personal-')){
    const img=new Image()
    img.alt=''
    img.src='./personal/'+Number(book.id.slice(9))+'.jpg'
    img.onerror=()=>img.remove()
    result.append(img)
   }
  }
  const text=mode===2?flow.parts:record.hindi.map(roman)
  for(const {kind,start,end,clip} of flow.groups){
   if(clip){
    const bit=document.createElement('canvas')
    const inset=Math.floor((clip[2]||0)*canvas.width)
    bit.width=canvas.width-2*inset
    const top=Math.floor(clip[0]*canvas.height)
    bit.height=Math.max(1,Math.ceil(clip[1]*canvas.height)-top)
    bit.getContext('2d').drawImage(canvas,-inset,-top)
    bit.className='verse-crop'
    bit.setAttribute('aria-label','Sanskrit shlok')
    result.append(bit)
    continue
   }
   const el=document.createElement(kind==='heading'?'h2':'p')
   el.className=kind
   const joined=text.slice(start,end).join(' ')
   el.textContent=mode===2?joined:joined.replace(/(^|[.!?]\s+)([a-z])/g,(_,space,c)=>space+c.toUpperCase())
   result.append(el)
  }
  return result
 }
 async function switchTo(i){
  if(!record||target)return
  const token=++gen
  xel('scroll19').scrollTop=0
  let src=lang()
  let st=xel('status14')
  xel('pack16').replaceChildren()
  const toggle=xel('hing18')
  toggle.setAttribute('aria-busy',String(!!i))
  if(i)toggle.textContent='Cancel'
  try{
   if(i){
    if(firstCover()){
     flow=coverText()
     record.hindi=flow.parts
     mode=i;draw();return
    }
    if(flow===undefined&&hasGitaLayout()){
     const back=book.p===2
     const pages=back?await fetch('./personal/back-cover.json').then(r=>r.json()).catch(()=>null):
       gitaPages ||= await fetch('./personal/gita-layout.json').then(r=>r.json()).catch(()=>null)
     if(token!==gen)return
     const blocks=back?pages:pages?.[book.p-1]
     if(!blocks?.length||!blocks.some(g=>g.kind!=='folio')){
      st.textContent='Is page ki Hinglish nahi mili. Asli PDF dikha rahe hain.'
      return
     }
     flow=pageLayout.compose(blocks)
    }
    if(!flow&&record.needsScan&&(!await scan()||token!==gen))return
    if(!flow)flow=pageLayout.prose(source,rows)
    if(!flow?.parts.length){
     st.textContent='Is page par padhne layak text nahi mila. Asli PDF khuli hai.'
     return
    }
    if(hasGitaLayout()&&book.p===2){record.hindi=flow.parts;mode=1;draw();return}
    if(i===2){mode=2;draw();return}
    const version=textVersion
    if(record.layoutVersion===version&&Array.isArray(record.hindi)&&record.hindi.length===partsForPage().length&&record.hindi.every(t=>typeof t==='string'&&t.trim())){
     mode=i;draw();return
    }
    src=lang();st=xel('status14')
    st.textContent='Offline files dekh rahe hain…'
    const ok=await modelReady(src)
    if(token!==gen)return
    if(!ok){st.textContent='';showPack(src,i);if(downloads.has(src))install(src,i);return}
    const hi=[],parts=partsForPage()
    const labels={Preface:'Bhoomika',Introduction:'Parichay',Contents:'Vishay suchi',PURPORT:'Vistaar se arth',TRANSLATION:'Anuvaad',SYNONYMS:'Shabdon ka arth'}
    for(const part of parts){
     st.textContent=`Hinglish ban rahi hai · Page ${book.p} · ${hi.length+1}/${parts.length}`
     const label=Object.hasOwn(labels,part)?labels[part]:/^TEXTS? [0-9–-]+$/.test(part)?part.replace(/^TEXTS?/,'Shlok'):null
     const result=label??(flow.keep.has(hi.length)||src==='hi'||!/[a-zA-Zऀ-ॿ]/.test(part)?part:await native('translate',src,part))
     if(token!==gen)return
     if(!result.trim()||/[ऀ-ॿ\uFFFD]/.test(roman(result))){
      st.textContent='Text saaf nahi mila. Asli PDF dikha rahe hain.'
      return
     }
     hi.push(result)
    }
    record.hindi=hi;record.layoutVersion=version;record.lang=langName(src)
    await persist().catch(()=>toast('Hinglish ban gayi par storage kam hai. Save nahi hua.'))
   }
   if(token===gen){mode=i;draw();window.scrollTo(0,0)}
  }catch(e){
   if(token!==gen)return
   available.delete(src)
   st.textContent='Is page ki Hinglish nahi ban paayi.'
   if(src!=='hi')showPack(src,i,e.message,true)
  }finally{
   if(token===gen&&toggle.isConnected){
    toggle.setAttribute('aria-busy','false')
    if(!xel('pack16').hasChildNodes())toggle.textContent=mode===1?'Original PDF':'Hinglish'
   }
  }
 }
 function textNow(){return mode===2?flow.parts.join('\n'):mode?record.hindi.map(roman).join('\n'):record.text}
 function sizeButtons(){
  const btn=xel('z17'),text=reading()
  btn.textContent=text?fontSize+' px':(zoom*100)+'%'
  btn.previousElementSibling.disabled=text?fontSize<=15:zoom===1
  btn.nextElementSibling.disabled=text?fontSize>=31:zoom===3
 }
 function clearStatus(){
  xel('status14').textContent=''
  xel('pack16').replaceChildren()
  const button=xel('hing18')
  button.setAttribute('aria-busy','false')
  button.setAttribute('aria-pressed',String(mode===1))
  button.textContent=mode===1?'Original PDF':'Hinglish'
 }
 function draw(){
  const box=xel('reader14');if(!box||!record)return
  const {p,pages}=book
  if(!xel('nav18'))box.innerHTML=`<div class=bookhead>
   <button onclick="books.back()" aria-label="Back to Books">‹ Kitaabein</button><strong>${esc(book.title)}</strong>
   <div class=zoom18>
    <button onclick="books.zoom(-1)">−</button>
    <button id=z17 onclick="books.zoom(0)"></button>
    <button onclick="books.zoom(1)">+</button>
   </div>
  </div>
  <div class=readbar>
   <div id=nav18>
    <button aria-label="Previous page" onclick="books.step(-1)">‹</button>
    <button id=count18 onclick="books.jump(true)"></button>
    <button aria-label="Next page" onclick="books.step(1)">›</button>
   </div>
   <form hidden id=jump18 onsubmit="event.preventDefault();books.go(+xel('page14').value)">
    <input type=number inputmode=numeric enterkeyhint=go required min=1 max=${pages} id=page14 aria-label="Page" onkeydown="if(event.key==='Escape')books.jump(false)">
    <button>Go</button><button type=button aria-label="Cancel page jump" onclick="books.jump(false)">×</button>
   </form>
   <button id=readSource onclick="books.readSource()"></button>
   <button id=hing18 onclick="books.toggle()"></button>
  </div>
  <div id=scroll19>
  <small role=status id=status14></small>
  <div id=pack16></div>
  <div class=leaf19><div id=scan14 class=pdf17></div></div>
  <details class=shelf15><summary></summary><textarea rows=3 placeholder="Kya samjha? Yahan likho…" oninput="books.note(this.value)"></textarea>
   ${xbtn('Yaad hai?','books.quiz()')}</details></div>`
  const area=xel('scan14'),scroll=xel('scroll19')
  const oldPan=area.scrollLeft
  const labels=reading()?['Smaller text','Reset text size','Larger text']:['Zoom out','Reset zoom','Zoom in']
  box.querySelectorAll('.zoom18 button').forEach((b,i)=>b.setAttribute('aria-label',labels[i]))
  xel('count18').setAttribute('aria-label','Go to page, '+p+' of '+pages)
  xel('count18').innerHTML=p+'<span> / '+pages+'</span>'
  xel('page14').value=p
  xel('readSource').setAttribute('aria-label',mode===2?'Original PDF':'Read original text')
  xel('readSource').textContent=mode===2?'PDF':'Aa'
  const notes=scroll.querySelector('details')
  notes.open=false
  notes.querySelector('summary').textContent='Notes aur sawaal'+(record.note?' · Saved':'')
  notes.querySelector('textarea').value=record.note
  clearStatus()
  turnControls(0)
  try{
   if(reading()){
    const text=paragraphs()
    area.classList.add('reading19')
    area.removeAttribute('aria-label')
    area.replaceChildren(text)
   }
  }catch{
   mode=0;flow=undefined
   draw()
   toast('Text nahi khula. Asli PDF dikha rahe hain.')
   return
  }
  if(!reading()){
   area.classList.remove('reading19')
   canvas.style.width=zoom*100+'%'
   canvas.style.maxWidth='none'
   canvas.setAttribute('aria-label','Original · page '+p)
   area.setAttribute('aria-label',textNow().slice(0,2000)||'PDF page')
   area.replaceChildren(canvas)
   area.scrollLeft=oldPan
  }
  sizeButtons()
  scroll.scrollTop=0
 }
 function quiz(){
  if(!textNow().trim())return toast('Pehle Hinglish dabao.')
  const line=textNow().split(/[.!?।\n]/).map(x=>x.trim()).sort((a,b)=>b.length-a.length)[0]
  const key=line.split(/\s/).sort((a,b)=>b.length-a.length)[0]
  openModal(`<div class=x14><h2>Kaunsa shabd chhoota?</h2><p>${esc(line.replace(key,' ______ '))}</p><details><summary>Jawaab dekho</summary>${esc(key)}</details><h3>Is baat ka matlab kya hai?</h3>${xbtn('Notes par lauto','closeModal()')}</div>`)
 }
 async function importFiles(files){
  if(!files.length||loading)return
  if(files.length===1)return open(-1,1,files[0])
  const token=++gen,failed=[]
  loading=true
  try{
   for(const [i,file] of files.entries()){
    if(gen!==token)return
    xel('status14').textContent=(i+1)+' / '+files.length+' PDF jud rahi hain…'
    let pdf
    try{
     pdf=await load(file)
     if(token!==gen)return
     const b={title:file.name.replace(/\.pdf$/i,''),id:'pdf'+uid(),p:1,pages:pdf.numPages,lang:'Auto',daily:{},seconds:0,read:[],marks:[],saved:[]}
     await vault('put',b.id,file.slice(0,file.size,'application/pdf'))
     shelf.unshift(b)
     try{await store()}catch(e){shelf.shift();await vault('delete',b.id);throw e}
    }catch{failed.push(file.name)}
    finally{await pdf?.destroy()}
   }
   if(token===gen){
    await library()
    if(xel('status14'))xel('status14').textContent=(files.length-failed.length)+' PDF jud gayi.'+(failed.length?' Nahi khuli — '+failed.join(', '):'')
   }
  }catch(e){error(e)}finally{loading=false}
 }
 return {native,install,importFiles,
  filter(q){
   const tiles=document.querySelectorAll('#library14 :is(.book-tile,.book15)')
   for(const el of tiles)el.hidden=!el.textContent.toLowerCase().includes(q.trim().toLowerCase())
   xel('noBooks').hidden=Array.from(tiles).some(el=>!el.hidden)
  },
  step(delta){return go((target||book.p)+delta)},
  jump(open){
   xel('jump18').hidden=!open;xel('nav18').hidden=open
   if(open){const field=xel('page14');field.value=book.p;field.focus();field.select()}
  },
  readSource(){if(record)return switchTo(mode===2?0:2)},
  toggle(){
   if(!record)return
   const pending=xel('hing18').getAttribute('aria-busy')==='true'||xel('pack16').hasChildNodes()
   return switchTo(mode===1||pending?0:1)
  },
  zoom(d){
   if(target)return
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
  page,open,importFile:f=>f&&open(-1,1,f),leave(route){if(route!=='books'){if(book||loading)leave()}},back,go,quiz,
  note(v){record.note=v;persist().catch(error)},
  async remove(index){const b=shelf.splice(index,1)[0];await store();await vault('delete',b.id);for(const p of b.saved)await vault('delete',b.id+'-'+p);library()}
 }
})()
