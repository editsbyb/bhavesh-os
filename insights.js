const insights=(()=>{
let reader,remember
function shelf(){
 return readingHindi.map(({title,author},i)=>`<button class="book-tile insight" onclick="insights.open(${i})">
 <span class="book-jacket"><img src="./reader/covers/${i}.jpg" alt="" loading="${i<4?'eager':'lazy'}" onerror="this.replaceWith(this.closest('button').querySelector('b').textContent)"></span>
 <b>${esc(title)}</b><small>${esc(author)}</small></button>`).join('')
}
function back(){
 if(!reader)return false
 remember()
 remember=null
 stopSound()
 reader.close()
 reader.remove()
 reader=null
 return true
}
function open(i){
 const {title,author,sections}=readingHindi[i]
 back()
 reader=document.createElement('dialog')
 reader.className='insight-reader'
 reader.setAttribute('aria-labelledby','guide-title')
 reader.innerHTML=`<div class="guide-nav">
 <div><button class="exit">‹ Kitaabein</button><button class="listen" aria-expanded="false">♫ Focus</button></div>
 <div class="read-tools" hidden>
 <small>Headphones lagaakar halki awaaz se shuru karo.</small>
 <div class="sounds">${['Baarish · 8','Jungle · 10','Nadi · 12'].map(s=>`<button aria-pressed="false">${s} Hz</button>`).join('')}</div>
 <label>Awaaz <input type="range" min="0" max="100" value="25"><button class="stop">Band karo</button></label>
 <small role="status"></small></div></div>
 <div class="guide-track"><div></div></div>
 <article tabindex="0" lang="hi-Latn"><div class="guide-body">
 <div class="byline"><img src="./reader/covers/${i}.jpg" alt="" onerror="this.hidden=true">
 <div><h1 id="guide-title">${esc(title)}</h1><small>${esc(author)}</small></div></div>
 ${sections.map(({heading,paragraphs})=>`<section><h2>${esc(heading)}</h2>${paragraphs.map(p=>`<p>${esc(p)}</p>`).join('')}</section>`).join('')}
 </div></article>`
 const find=s=>reader.querySelector(s)
 reader.oncancel=e=>{e.preventDefault();back()}
 find('.exit').onclick=back
 const panel=find('.read-tools'),listen=find('.listen')
 listen.onclick=()=>{panel.hidden=!panel.hidden;listen.setAttribute('aria-expanded',String(!panel.hidden));paint()}
 panel.querySelectorAll('.sounds button').forEach((btn,k)=>btn.onclick=()=>playSound(k,panel))
 find('.stop').onclick=stopSound
 find('input').oninput=e=>{if(sound)sound.master.gain.setTargetAtTime(+e.target.value/100,sound.ctx.currentTime,.08)}
 const page=find('article'),bar=find('.guide-track div')
 const nodes=[...page.querySelectorAll('.byline,h2,p')]
 let timer
 const limit=()=>Math.max(0,page.scrollHeight-page.clientHeight)
 function paint(){bar.style.transform='scaleX('+Math.min(1,Math.max(0,page.scrollTop/(limit()||1)))+')'}
 remember=()=>{
   clearTimeout(timer)
   const top=page.getBoundingClientRect().top
   let part=nodes.findIndex(n=>n.getBoundingClientRect().bottom>top)
   if(part<0)part=nodes.length-1
   const rect=nodes[part].getBoundingClientRect()
   const fraction=(top-rect.top)/(rect.height||1)
   ;(state.readingAnchors??={})[i]={part,fraction,end:limit()>0&&limit()-page.scrollTop<2}
   saveState()
 }
 document.body.append(reader)
 reader.showModal()
 const saved=state.readingAnchors?.[i]
 const node=saved?nodes[saved.part]:page.querySelectorAll('h2')[state.readingSections?.[i]||0]
 if(saved?.end)page.scrollTop=limit()
 else if(node&&(saved||state.readingSections?.[i])){
   const rect=node.getBoundingClientRect()
   page.scrollTop+=rect.top-page.getBoundingClientRect().top+rect.height*(saved?.fraction||0)
 }
 paint()
 const persist=remember
 page.onscroll=()=>{
   if(remember!==persist)return
   paint()
   clearTimeout(timer)
   timer=setTimeout(persist,400)
 }
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)remember?.()})
window.addEventListener('pagehide',()=>remember?.())
let sound
function stopSound(){
 const old=sound
 if(!old)return
 sound=null
 old.master.gain.setTargetAtTime(0,old.ctx.currentTime,.12)
 setTimeout(()=>old.ctx.close().catch(()=>{}),800)
 old.panel.querySelector('[role=status]').textContent=''
 old.panel.querySelectorAll('.sounds button').forEach(btn=>btn.setAttribute('aria-pressed','false'))
 if(reader)reader.querySelector('.listen').textContent='♫ Focus'
}
async function playSound(k,panel){
 stopSound()
 const status=panel.querySelector('[role=status]')
 let run
 try{
   const ctx=new AudioContext(),master=ctx.createGain()
   run=sound={ctx,master,panel}
   await ctx.resume()
   if(sound!==run)return
   const pair=ctx.createChannelMerger(2),tones=ctx.createGain()
   master.gain.value=0
   master.connect(ctx.destination)
   tones.gain.value=.085
   pair.connect(tones).connect(master)
   const left=[152,180,208][k]
   for(const ch of [0,1]){
     const o=ctx.createOscillator()
     o.frequency.value=left+ch*(8+2*k)
     o.connect(pair,0,ch)
     o.start()
   }
   master.gain.setTargetAtTime(+panel.querySelector('input').value/100,ctx.currentTime,.55)
   panel.querySelectorAll('.sounds button').forEach((btn,j)=>btn.setAttribute('aria-pressed',String(j===k)))
   reader.querySelector('.listen').textContent='♫ '+(8+2*k)+' Hz'
   status.textContent='Kitaab band karte hi awaaz ruk jaayegi.'
   try{
     const path=['rain','forest','creek'][k]
     const bytes=await fetch('./waves/'+path+'.mp3').then(r=>r.arrayBuffer())
     if(run!==sound)return
     const buf=await ctx.decodeAudioData(bytes)
     if(run!==sound)return
     const ambient=ctx.createBufferSource(),fade=ctx.createGain()
     ambient.buffer=buf
     ambient.loop=true
     fade.gain.value=0
     ambient.connect(fade).connect(master)
     ambient.start()
     fade.gain.setTargetAtTime(.29,ctx.currentTime,.7)
   }catch{if(sound===run)status.textContent='Sirf beats chal rahi hain.'}
 }catch{if(sound===run)stopSound();status.textContent='Awaaz shuru nahi hui. Dobara tap karo.'}
}
window.addEventListener('pagehide',stopSound)
return {shelf,open,back}
})()
