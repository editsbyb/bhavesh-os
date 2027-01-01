// Private data has its own encrypted index in the existing media database.
// Attachments are decrypted on demand and committed atomically with the index.
const brain = (() => {
  const indexKey = 'brain-index-v1'
  const encoder = new TextEncoder()
  const random = size => crypto.getRandomValues(new Uint8Array(size))
  const lockIcon = '<svg class="ico" viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/></svg>'
  const root = () => document.getElementById('brain')
  let session, epoch = 0, timeout, imageUrl, draft, pendingDraft
  let filter = 'All', query = '', busy = false

  async function derive(pass, salt) {
    const material = await crypto.subtle.importKey('raw', encoder.encode(pass), 'PBKDF2', false, ['deriveKey'])
    return crypto.subtle.deriveKey({name:'PBKDF2', salt, iterations:600000, hash:'SHA-256'},
      material, {name:'AES-GCM',length:256}, false, ['encrypt','decrypt'])
  }
  async function seal(key, id, bytes) {
    const iv = random(12)
    const data = await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:encoder.encode(id)},key,bytes)
    return {iv,data}
  }
  function unseal(key, id, packet) {
    return crypto.subtle.decrypt({name:'AES-GCM',iv:packet.iv,additionalData:encoder.encode(id)},key,packet.data)
  }
  async function commit(current, notes, changes=new Map()) {
    const packet = await seal(current.key, indexKey, encoder.encode(JSON.stringify(notes)))
    const db = await xdb
    const next = { ...packet, salt:current.salt, revision:crypto.randomUUID() }
    await new Promise((resolve,reject) => {
      const tx = db.transaction('data','readwrite')
      const store = tx.objectStore('data')
      const check = store.get(indexKey)
      check.onsuccess = () => {
        if (check.result?.revision !== current.revision) {
          reject(Error('Another tab changed these notes. Lock and unlock to refresh.'))
          tx.abort()
          return
        }
        store.put(next,indexKey)
        for(const [id,value] of changes) {
          if(value)store.put(value,id)
          else store.delete(id)
        }
      }
      tx.oncomplete = resolve
      tx.onabort = () => reject(Error('Could not save. Check device storage.'))
    })
    current.revision = next.revision
    current.notes = notes
  }
  function activity() {
    clearTimeout(timeout)
    if (session) timeout = setTimeout(hide, 120000)
  }
  function clearImage() {
    if (imageUrl) URL.revokeObjectURL(imageUrl)
    imageUrl = null
  }
  function leave() {
    if (!root()) return
    epoch++
    clearTimeout(timeout)
    closePreview()
    pendingFiles.clear()
    session = draft = pendingDraft = null
    busy = false
    query = ''
    filter = 'All'
    root().remove()
    window.AndroidBridge?.secure(false)
  }
  function exit() {
    leave()
    render()
  }
  function back() {
    const sheet=document.querySelector('.note-sheet[open]');if(sheet){sheet.close();return true}
    if (!root()) return false
    if (busy) return true
    if (draft) {
      const original=session.notes.find(n=>n.id===draft.id)
      const changed=['title','body','url','folder','date','theme','cloth','cover'].some(k=>(draft[k]||'')!== (original?.[k]||''))||JSON.stringify(draft.files)!==JSON.stringify(original?.files||[])
      if(draft.url.trim()&&xel('brain-link').hidden){
        if(confirm('This link is invalid. Discard unsaved changes?'))list()
        return true
      }
      if ((changed||draft.paperStyle!==(original?paper.style(original):'sticky')) &&
          (draft.title.trim()||draft.body.trim()||draft.url.trim()||draft.files.length)) save(false)
      else if(!changed||confirm('Discard empty note?')) list()
    }
    else exit()
    return true
  }
  function open() {
    document.getElementById('app').innerHTML = '<section id="brain"></section>'
    window.AndroidBridge?.secure(true)
    root().addEventListener('input',activity)
    root().addEventListener('pointerdown',activity)
    lock()
  }
  function message(text) {
    const status = root()?.querySelector('[role=status]')
    if (status) status.textContent = text
  }
  async function lock() {
    if (!root()) return
    const token = ++epoch
    clearTimeout(timeout)
    closePreview()
    session = draft = null
    query = ''
    filter = 'All'
    busy = false
    root().innerHTML = '<button class="back-btn" onclick="brain.exit()">‹ Notes</button><p role="status">Locking…</p>'
    window.scrollTo(0,0)
    try {
      if (!crypto.subtle) throw Error()
      const saved = await vault('get',indexKey)
      if (token !== epoch) return
      root().innerHTML = `<button class="back-btn" onclick="brain.exit()">‹ Notes</button>
        <form class="brain-gate card" autocomplete="off">
         <div class="brain-icon">${lockIcon}</div><h1>Second Brain</h1>
         <p>${saved?'Enter your private password.':'Set a password for your ideas, links and files.'}</p>
         <input class="input" type="password" required minlength="8" placeholder="Password · 8+ characters" aria-label="Password" autocomplete="${saved?'current-password':'new-password'}">
         ${saved?'':'<input class="input" type="password" required placeholder="Confirm password" aria-label="Confirm password" autocomplete="new-password">'}
         <button class="btn btn-primary">${saved?'Unlock':'Create lock'}</button>
         <small role="status"></small><small>Encrypted on this device. Excluded from backups. A lost password can’t be recovered.</small>
        </form>`
      const form = root().querySelector('form')
      form.onsubmit = async event => {
        event.preventDefault()
        const pass = form.elements[0].value
        if (!saved && pass !== form.elements[1].value) return message('Passwords don’t match.')
        if (pass.trim().length < 8) return message('Use at least 8 characters.')
        const button = form.querySelector('button')
        if (button.disabled) return
        button.disabled = true
        try {
          const salt = saved?.salt || random(16)
          const key = await derive(pass,salt)
          if (token !== epoch) return
          const current = {salt,key,revision:saved?.revision}
          if (saved) {
            const data = await unseal(key,indexKey,saved)
            current.notes = JSON.parse(new TextDecoder().decode(data))
          } else await commit(current,[])
          if (token !== epoch) return
          session = current
          activity()
          if (pendingDraft) {
            const data = await unseal(key,'draft',await pendingDraft)
            if (token !== epoch) return
            pendingDraft = null
            edit(JSON.parse(new TextDecoder().decode(data)))
          } else list()
        } catch {
          if (token !== epoch) return
          button.disabled = false
          message(saved?'Couldn’t unlock. Check your password.':'Couldn’t create lock. Reopen Notes and check storage.')
        }
      }
    } catch { if (token === epoch) message('Open the HTTPS app and allow device storage.') }
  }
  function list() {
    closePreview()
    pendingFiles.clear()
    pendingDraft = draft = null
    root().innerHTML = `<div class="row-between"><button class="back-btn" onclick="brain.exit()">‹ Notes</button>
      <button class="btn btn-secondary" onclick="brain.lock()">${lockIcon} Lock</button></div>
      <div class="row-between"><h1>Second Brain</h1><button class="btn btn-primary" onclick="brain.edit()">${ICONS.plus} Add</button></div>
      <input type="search" class="input" placeholder="Search private notes" aria-label="Search private notes" value="${esc(query)}">
      <div class="brain-tabs">${['All','Ideas','Links','Files'].map(label=>`<button aria-pressed="${filter===label}">${label}</button>`).join('')}</div>
      <div class="brain-results paper-grid"></div>`
    root().querySelector('input').oninput = e => {query=e.target.value;results()}
    root().querySelector('.brain-tabs').onclick = e => {
      if (e.target.tagName==='BUTTON') { filter=e.target.textContent;list() }
    }
    results()
    window.scrollTo(0,0)
  }
  function results() {
    const box = root().querySelector('.brain-results')
    box.replaceChildren()
    for (const note of session.notes) {
      if (filter==='Links'&&!note.url || filter==='Files'&&!note.files.length || filter==='Ideas'&&!note.body) continue
      if (![note.title,note.body,note.url,note.folder||'Ideas',...note.files.map(f=>f.name)].some(s=>s.toLowerCase().includes(query.trim().toLowerCase()))) continue
      const row = document.createElement('button')
      row.className='card brain-row'
      row.dataset.shelf=note.folder||'Ideas'
      row.privateNote=note
      row.innerHTML=`<small>${esc(note.folder||'Ideas')} · ${esc(new Date(note.time).toLocaleDateString(undefined,{day:'numeric',month:'short'}))}${note.files.length?' · '+note.files.length+' files':''}${note.url?' · '+esc(new URL(note.url).hostname):''}</small>
        <strong>${esc(note.title||note.body.split('\n')[0]||note.url||note.files[0]?.name||'File')}</strong>
        ${note.title&&note.body?'<span>'+esc(note.body)+'</span>':''}`
      row.onclick=()=>edit(note)
      box.append(row)
    }
    paper.arrange(box)
    if (!box.childElementCount) box.innerHTML=session.notes.length?'<p>No matches</p>':'<div class="card brain-empty"><h2>Save your first idea</h2><p>Write a thought, paste a reel link or attach files.</p><button class="btn btn-primary" onclick="brain.edit()">New private note</button></div>'
  }
  const chunkSize=1024*1024
  const chunkId=(id,i)=>'brain-file-'+id+'-'+i
  const pendingFiles=new Map()
  let viewer=0, pdf
  function closePreview(){
    viewer++
    pdf?.destroy()
    pdf=null
    clearImage()
    xel('brain-preview')?.replaceChildren()
  }
  async function readFile(file){
    if(pendingFiles.has(file.id))return pendingFiles.get(file.id)
    const token=epoch, key=session.key, pieces=[]
    for(let i=0;i<file.count;i++){
      const id=chunkId(file.id,i)
      pieces.push(await unseal(key,id,await vault('get',id)))
      if(token!==epoch)throw Error('Locked')
    }
    return new Blob(pieces,{type:file.type})
  }
  async function download(file){
    const token=epoch
    try{
      const blob=await readFile(file)
      if(token!==epoch)return
      if(window.AndroidBridge?.brainExport){
        if(!confirm('Save an unlocked copy outside Second Brain?'))return
        const ticket=await books.native('brainExport',file.name)
        for(let i=0;i<file.count;i++){
          const part=blob.slice(i*chunkSize,(i+1)*chunkSize)
          const data=await new Promise((resolve,reject)=>{
            const reader=new FileReader()
            reader.onload=()=>resolve(reader.result.split(',')[1])
            reader.onerror=reject
            reader.readAsDataURL(part)
          })
          await books.native('brainWrite',ticket,data,i===file.count-1)
        }
      }else{
        const a=document.createElement('a')
        a.href=URL.createObjectURL(new Blob([blob],{type:'application/octet-stream'}))
        a.download=file.name
        a.click()
        setTimeout(()=>URL.revokeObjectURL(a.href),30000)
      }
    }catch{if(token===epoch)message('File could not be saved. Try again.')}
  }
  async function preview(file){
    closePreview()
    const version=viewer,box=xel('brain-preview')
    box.textContent='Opening…'
    try{
      const blob=await readFile(file)
      if(version!==viewer)return
      box.innerHTML='<button class="btn btn-secondary">Close preview</button>'
      box.firstChild.onclick=closePreview
      if(file.type==='application/pdf'||/\.pdf$/i.test(file.name)){
        const lib=await import('./reader/pdf.min.mjs')
        if(version!==viewer)return
        lib.GlobalWorkerOptions.workerSrc=new URL('reader/pdf.worker.min.mjs',document.baseURI).href
        const data=new Uint8Array(await blob.arrayBuffer())
        if(version!==viewer)return
        const doc=await lib.getDocument({data,isEvalSupported:false}).promise
        if(version!==viewer){doc.destroy();return}
        pdf=doc
        const nav=document.createElement('div')
        nav.className='row-between'
        nav.innerHTML='<button aria-label="Previous page">‹</button><span></span><button aria-label="Next page">›</button>'
        const pageBox=document.createElement('div')
        box.append(nav,pageBox)
        const [prev,label,next]=nav.children
        let page=1
        async function show(n){
          prev.disabled=next.disabled=true
          try{
            const sheet=await doc.getPage(n)
            if(version!==viewer)return
            const canvas=document.createElement('canvas')
            const v=sheet.getViewport({scale:1})
            const viewport=sheet.getViewport({scale:1800/Math.max(v.width,v.height)})
            canvas.width=viewport.width
            canvas.height=viewport.height
            await sheet.render({canvasContext:canvas.getContext('2d'),viewport}).promise
            if(version!==viewer)return
            pageBox.replaceChildren(canvas)
            page=n
            label.textContent=n+' / '+doc.numPages
            sheet.cleanup()
          }catch{label.textContent='Page unavailable'}
          prev.disabled=page===1
          next.disabled=page===doc.numPages
        }
        prev.onclick=()=>show(page-1)
        next.onclick=()=>show(page+1)
        await show(1)
      }else if(/^(image|audio|video)\//.test(file.type)){
        const media=document.createElement(file.type.startsWith('image/')?'img':file.type.split('/')[0])
        imageUrl=URL.createObjectURL(blob)
        media.src=imageUrl
        media.controls=true
        media.onerror=()=>{if(version===viewer)box.textContent='Use Save copy to open this format.'}
        box.append(media)
      }else if(file.type.startsWith('text/')){
        const text=document.createElement('pre')
        text.textContent=await blob.slice(0,100000).text()
        box.append(text)
      }else box.append('Use Save copy to open this file.')
      if(version===viewer)box.scrollIntoView({block:'nearest'})
    }catch{if(version===viewer)box.textContent='Preview unavailable. Try Save copy.'}
  }
  function attachments(){
    const box=xel('brain-files')
    box.replaceChildren()
    for(const file of draft.files){
      const row=document.createElement('div')
      row.className='brain-file'
      row.innerHTML=`<button>${esc(file.name)}<small>${Math.max(1,Math.ceil(file.size/1024))} KB</small></button><button>Save copy</button><button aria-label="Remove file">×</button>`
      const [openFile,exportFile,remove]=row.children
      openFile.onclick=()=>preview(file)
      exportFile.onclick=()=>download(file)
      remove.onclick=()=>{
        closePreview()
        pendingFiles.delete(file.id)
        draft.files=draft.files.filter(f=>f!==file)
        attachments()
      }
      box.append(row)
      if(file.type.startsWith('image/'))showThumb(row,()=>readFile(file),()=>preview(file))
    }
  }
  function pick(type="",capture=false){
    const input=document.createElement('input')
    input.type='file'
    input.multiple=!capture
    input.accept=type
    if(capture)input.setAttribute('capture','environment')
    const host=root(),item=draft
    input.onchange=()=>{
      if(root()!==host)return
      for(const file of input.files){
        const id=crypto.randomUUID()
        pendingFiles.set(id,file)
      }
      if(item===draft)addPending()
    }
    input.click()
  }
  function addPending(){
    for(const [id,file] of pendingFiles){
      if(draft.files.some(f=>f.id===id))continue
      if(!file.size||file.size+[...pendingFiles.values()].filter(f=>draft.files.some(d=>d.id===f.id)).reduce((sum,f)=>sum+f.size,0)>100*chunkSize){
        pendingFiles.delete(id)
        message('Empty file or over 100 MB. Save in smaller batches.')
        continue
      }
      draft.files.push({id,name:file.name,size:file.size,type:file.type,count:Math.ceil(file.size/chunkSize)})
    }
    attachments()
  }
  function edit(note){
    if(!session||busy)return
    closePreview()
    draft={paperStyle:note?paper.style(note):'sticky',id:crypto.randomUUID(),title:'',body:'',url:'',...note,files:[...(note?.files||[])]}
    const item=draft
    root().innerHTML=`<div class="row-between"><button class="back-btn" onclick="brain.back()">‹ Second Brain</button>
      <button class="btn btn-primary" id="brain-save">Save</button></div>
      <div class="brain-editor">
      <input class="input" aria-label="Title" placeholder="Title" maxlength="160" autocomplete="off">
      <textarea class="input" rows="7" placeholder="What’s on your mind?" aria-label="Idea" spellcheck="false"></textarea>
      <input class="input" type="url" aria-label="Link" placeholder="Paste a reel or website link" autocomplete="off">
      <a hidden rel="noopener noreferrer" referrerpolicy="no-referrer" id="brain-link">Open link ↗</a>
      <input class="input" aria-label="Private folder" maxlength="40" placeholder="Folder · Ideas" list="private-folders" autocomplete="off">
      <datalist id="private-folders">${[...new Set(session.notes.map(n=>n.folder||'Ideas'))].map(f=>`<option value="${esc(f)}"></option>`).join('')}</datalist>
      <button class="btn btn-secondary" id="brain-attach">${ICONS.plus} Attach files</button>
      <small>Up to 100 MB per save · Tap a file to preview</small>
      <div id="brain-files"></div><div id="brain-preview"></div>
      <small role="status"></small></div>
      ${item.time?'<button class="btn btn-danger" id="brain-delete">Delete note</button>':''}`
    const link=xel('brain-link')
    function updateLink() {
      link.hidden=true
      try {
        const u=new URL(item.url)
        if (['https:','http:'].includes(u.protocol)) {link.href=u.href;link.hidden=false}
      } catch {}
    }
    root().querySelectorAll('input,textarea').forEach((el,i)=>{
      const field=['title','body','url','folder'][i]
      el.value=item[field]||''
      el.oninput=()=>{item[field]=el.value;updateLink()}
    })
    updateLink()
    xel('brain-save').onclick=()=>save(false)
    if(item.time) xel('brain-delete').onclick=()=>{if(confirm('Delete this private note and its files?'))save(true)}
    xel('brain-attach').onclick=()=>pick()
    paper.editor(item,root().querySelector('textarea'),readFile)
    root().querySelector('textarea').before(xel('brain-files'),xel('brain-preview'))
    noteTools(item,root().querySelector('textarea'),{pick,add(file){pendingFiles.set(crypto.randomUUID(),file);addPending()}})
    addPending()
    window.scrollTo(0,0)
  }
  async function save(remove) {
    if(busy)return
    const item={...draft,date:draft.date||todayISO(),folder:draft.folder?.trim()||'Ideas'}
    for(const field of ['title','url'])item[field]=item[field].trim()
    if(!remove){
      if(!item.title&&!item.body.trim()&&!item.url&&!item.files.length)return message('Add an idea, link or file.')
      if(item.url&&xel('brain-link').hidden)return message('Use a full http or https link.')
    }
    const current=session,token=epoch,files=new Map(pendingFiles)
    busy=true
    xel('brain-save').disabled=true
    root().querySelector('.brain-editor').inert=true
    message('Saving…')
    try{
      const changes=new Map()
      const notes=current.notes.filter(n=>n.id!==item.id)
      const old=current.notes.find(n=>n.id===item.id)
      for(const file of old?.files||[]){
        if(remove||!item.files.some(f=>f.id===file.id)){
          for(let i=0;i<file.count;i++)changes.set(chunkId(file.id,i),null)
        }
      }
      if(!remove){
        for(const file of item.files){
          if(!files.has(file.id))continue
          for(let i=0;i<file.count;i++){
            const id=chunkId(file.id,i)
            const data=await files.get(file.id).slice(i*chunkSize,(i+1)*chunkSize).arrayBuffer()
            changes.set(id,await seal(current.key,id,data))
          }
        }
        notes.unshift({...item,time:Date.now()})
      }
      await commit(current,notes,changes)
      if(epoch===token){query='';filter='All';list()}
    }catch(e){
      if(token===epoch){
        root().querySelector('.brain-editor').inert=false
        xel('brain-save').disabled=false
        message(e.message||'Could not save. Check storage.')
      }
    }finally{if(token===epoch)busy=false}
  }
  function hide() {
    if(!root())return
    if(draft&&session&&!busy)pendingDraft=seal(session.key,'draft',encoder.encode(JSON.stringify(draft)))
    lock()
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)hide()})
  window.addEventListener('pagehide',hide)
  return {open,leave,exit,back,lock,edit,lockIcon}
})()

// Respect v38 books until an individual note gets its own style.
const paper = (() => {
  let legacy=false
  try {legacy=localStorage.getItem('bhavesh-paper')==='on'} catch {}
  const styles=['sticky','book','lined','plain']
  function style(note){
    return styles.includes(note.paperStyle)?note.paperStyle:legacy?'book':'sticky'
  }
  const colors=['#214052','#733d54','#2c5646','#914421','#504074','#33333a']
  const themes=['Classic','Keep going','One day at a time','Dream big','Stay curious']
  function paint(el,n,i=0){
    el.style.setProperty('--cloth',/^#[0-9a-f]{6}$/i.test(n.cloth)?n.cloth:colors[(String(n.id).charCodeAt(0)||i)%colors.length])
    el.querySelector('small').textContent=themes[n.theme]||themes[0]
    el.querySelector('strong').textContent=n.title||n.body?.split('\n')[0]||n.files?.[0]?.name||n.url||'Untitled'
    el.querySelector('span').textContent=n.date||new Date(n.time||Date.now()).toLocaleDateString()
    const image=el.querySelector('img')
    image.hidden=true
    function show(data){
      if(image.isConnected&&/^data:image\/jpeg;base64,/.test(data)){
        image.src=data
        image.hidden=false
      }
    }
    if(n.cover)show(n.cover)
    else if(n.coverKey===('cover:'+n.id))vault('get',n.coverKey).then(show).catch(()=>{})
  }
  const jacket='<img hidden alt=""><small></small><strong></strong><span></span>'
  function arrange(grid){
    grid.querySelectorAll('.paper-book').forEach(el=>el.remove())
    const byId=new Map(state.notes.map(n=>[n.id,n]))
    grid.querySelectorAll('[data-shelf]').forEach((card,i)=>{
      const note=card.privateNote||byId.get(card.dataset.note)
      if(!note)return
      card.dataset.tone=i%4
      card.dataset.style=style(note)
      card.hidden=style(note)==='book'
      if(!card.hidden)return
      const cover=document.createElement('button')
      cover.className='paper-book'
      cover.innerHTML=jacket
      cover.onclick=()=>card.click()
      card.before(cover)
      paint(cover,note,i)
    })
  }
  async function thumbnail(blob){
    const img=await createImageBitmap(blob)
    const c=document.createElement('canvas')
    c.width=276;c.height=384
    const scale=Math.max(c.width/img.width,c.height/img.height)
    const w=img.width*scale,h=img.height*scale
    c.getContext('2d').drawImage(img,(276-w)/2,(384-h)/2,w,h)
    img.close()
    return c.toDataURL('image/jpeg',.77)
  }
  function editor(note,area,privateFile){
    if(!note||!area)return
    const pane=area.parentElement
    const ui=document.createElement('details')
    ui.className='jacket-options'
    ui.innerHTML=`<summary>Book cover</summary>
      <div><div class="paper-book">${jacket}</div><section>
      <select class="select" aria-label="Cover theme">${themes.map(t=>'<option>'+t+'</option>').join('')}</select>
      <label>Color <input aria-label="Book color" type=color></label>
      <button type=button class="photo-add">${privateFile?'Use attached photo':'Choose photo'}</button>
      <button type=button class="photo-clear">Remove photo</button>
      <small aria-live="polite"></small></section></div>`
    area.before(ui)
    const preview=ui.querySelector('.paper-book')
    const title=pane.querySelector('.note-title-input,[aria-label=Title]')
    const color=ui.querySelector('input'), theme=ui.querySelector('select')
    const pos=[...document.querySelectorAll('[data-shelf]')].findIndex(c=>c.dataset.note===note.id)
    function refresh(){
      paint(preview,note,pos)
      color.value=preview.style.getPropertyValue('--cloth')
      theme.selectedIndex=note.theme||0

    }
    function changed(){
      if(!privateFile)scheduleSave()
      refresh()
    }
    title.addEventListener('input',refresh)
    if(privateFile){
      const date=document.createElement('input')
      date.type='date';date.className='input';date.setAttribute('aria-label','Private note date')
      date.value=note.date||todayISO()
      date.onchange=()=>{note.date=date.value;refresh()}
      ui.after(date)
    }
    refresh()
    color.oninput=()=>{note.cloth=color.value;changed()}
    theme.onchange=()=>{note.theme=theme.selectedIndex;changed()}
    const status=ui.querySelector('[aria-live]')
    const clear=ui.querySelector('.photo-clear'),add=ui.querySelector('.photo-add')
    async function photo(file){
      if(!file)return
      clear.disabled=add.disabled=true
      status.textContent='Preparing…'
      try{
        const thumb=await thumbnail(file)
        if(!ui.isConnected)return
        if(privateFile)note.cover=thumb
        else{
          const key='cover:'+note.id
          await vault('put',key,thumb)
          note.coverKey=key
        }
        changed()
        status.textContent=''
      }catch{status.textContent='Try a smaller JPG or PNG.'}
      finally{clear.disabled=add.disabled=false}
    }
    add.onclick=async()=>{
      if(privateFile){
        const f=[...note.files].reverse().find(f=>f.type.startsWith('image/'))
        if(!f){status.textContent='Attach a photo below first.';return}
        try{await photo(await privateFile(f))}catch{status.textContent='Can’t read photo.'}
      }else{
        const input=document.createElement('input')
        input.type='file';input.accept='image/*'
        input.onchange=()=>photo(input.files[0])
        input.click()
      }
    }
    clear.onclick=()=>{
      if(!privateFile)vault('delete','cover:'+note.id).catch(()=>{})
      delete note.cover;delete note.coverKey
      changed()
    }
    const picker=document.createElement('div')
    picker.className='paper-styles'
    picker.setAttribute('role','group')
    picker.setAttribute('aria-label','Note style')
    picker.innerHTML=styles.map(k=>`<button data-kind="${k}"><i></i>${k[0].toUpperCase()+k.slice(1)}</button>`).join('')
    if(privateFile)pane.prepend(picker)
    else pane.querySelector('.write-head').after(picker)
    const input=area.oninput
    function apply(){
      pane.dataset.style=style(note)
      picker.querySelectorAll('button').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.kind===style(note))))
      ui.hidden=style(note)!=='book'
      pane.querySelector('.paper-nav')?.remove()
      area.value=note.body||''
      area.oninput=input
      if(!ui.hidden)pagesFor(area,note,privateFile)
    }
    picker.onclick=e=>{
      const btn=e.target.closest('button')
      if(!btn||btn.dataset.kind===style(note))return
      note.paperStyle=btn.dataset.kind
      changed()
      apply()
    }
    apply()
    if(!privateFile)noteTools(note,area)
    window.scrollTo(0,0)
  }
  function pagesFor(area,note,isPrivate){
    let parts=[],at=0
    const nav=document.createElement('div')
    nav.className='paper-nav'
    nav.innerHTML='<button aria-label="Previous page">‹</button><span></span><button aria-label="Next page">›</button>'
    area.after(nav)
    const [prev,label,next]=nav.children
    function split(text){
      const chunks=[]
      while(text.length>560){
        let end=text.lastIndexOf(' ',559)+1
        if(end<330)end=/[\uD800-\uDBFF]/.test(text[559])?559:560
        chunks.push(text.slice(0,end))
        text=text.slice(end)
      }
      chunks.push(text)
      return chunks
    }
    parts=split(area.value)
    function show(){
      area.value=parts[at]
      area.scrollTop=0
      label.textContent='Page '+(at+1)+' / '+parts.length
      prev.disabled=!at
      next.disabled=at===parts.length-1
      nav.hidden=parts.length===1
    }
    area.oninput=()=>{
      parts[at]=area.value
      const full=parts.join('')
      if(isPrivate)note.body=full
      else updateNoteField(note.id,'body',full,true)
      if(area.value.length>560){
        const chunks=split(area.value)
        label.textContent='Page '+(at+1)+' / '+(parts.length+chunks.length-1)
        nav.hidden=false
        next.disabled=false
      }else{
        nav.hidden=parts.length===1
        next.disabled=at===parts.length-1
        label.textContent='Page '+(at+1)+' / '+parts.length
      }
    }
    function turn(delta){
      parts.splice(at,1,...split(parts[at]))
      at=Math.max(0,Math.min(at+delta,parts.length-1))
      show()
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
        area.animate([{borderRadius:'0 38% 24% 0',transform:'perspective(750px) rotateY('+(-delta*44)+'deg)',opacity:.28,boxShadow:'inset 60px 0 45px #a9835638'},{borderRadius:'0',transform:'none',opacity:1,boxShadow:'inset 0 0 0 transparent'}],{duration:370,easing:'ease-out'})
    }
    prev.onclick=()=>turn(-1)
    next.onclick=()=>turn(1)
    show()
  }
  return {arrange,editor,style}
})()

async function showThumb(row,read,open){
  const image=document.createElement('img')
  image.alt='View photo'
  image.onclick=open
  row.prepend(image)
  try{
    const blob=await read()
    if(!image.isConnected)return
    const url=URL.createObjectURL(blob)
    image.onload=image.onerror=()=>URL.revokeObjectURL(url)
    image.src=url
  }catch{image.remove()}
}
function noteTools(note,area,secret){
  const pane=area.parentElement
  const tray=document.createElement('div')
  tray.className='note-tray'
  tray.innerHTML='<button aria-label="Add to note">＋</button><button>Style</button><button aria-label="Text size">Aa</button><button aria-label="Details">•••</button>'
  pane.append(tray)
  const dialog=document.createElement('dialog')
  dialog.className='note-sheet'
  pane.append(dialog)
  const [plus,style,size,more]=tray.children
  const links=document.createElement('div'),files=document.createElement('div')
  files.className='note-files'
  links.className='note-links'
  area.before(links,files)
  const urlField=pane.querySelector('[aria-label=Link]')
  function showLinks(){
    links.replaceChildren()
    for(const href of new Set([note.url||'',...(note.body||'').match(/https?:\/\/[^\s<>"']+/g)||[]])){
      try{
        const u=new URL(href)
        if(!['https:','http:'].includes(u.protocol))continue
        const a=document.createElement('a')
        a.href=u.href;a.rel='noopener noreferrer';a.textContent=u.host+' ↗  '+u.pathname
        if(!window.AndroidBridge)a.target='_blank'
        links.append(a)
      }catch{}
    }
  }
  showLinks()
  area.addEventListener('input',showLinks)
  urlField?.addEventListener('input',showLinks)
  function sheet(html){
    dialog.innerHTML='<button class="close-sheet" aria-label="Close">×</button>'+html
    dialog.firstChild.onclick=()=>dialog.close()
    if(!dialog.open)dialog.showModal()
  }
  function renderFiles(){
    files.replaceChildren()
    for(const f of note.media||[]){
      const row=document.createElement('div')
      row.className='brain-file'
      row.innerHTML='<button>'+esc(f.name)+'</button><button aria-label="Remove file">×</button>'
      const read=()=>vault('get','note:'+f.id)
      const open=async()=>{
        const blob=await read().catch(()=>null)
        if(!blob)return toast('File unavailable on this device')
        const kind=f.type.split('/')[0]
        const url=URL.createObjectURL(blob)
        if(['image','audio','video'].includes(kind)){
          sheet('')
          const media=document.createElement(kind==='image'?'img':kind)
          media.controls=true;media.src=url;dialog.append(media)
          dialog.onclose=()=>{media.remove();URL.revokeObjectURL(url)}
        }else{
          const a=document.createElement('a')
          a.href=url;a.download=f.name;a.click()
          setTimeout(()=>URL.revokeObjectURL(url),30000)
        }
      }
      row.firstChild.onclick=open
      row.lastChild.onclick=()=>{
        note.media=note.media.filter(x=>x!==f)
        if(saveState())vault('delete','note:'+f.id)
        renderFiles()
      }
      files.append(row)
      if(f.type.startsWith('image/'))showThumb(row,read,open)
    }
  }
  renderFiles()
  async function add(file){
    if(!file||!area.isConnected)return
    if(secret)return secret.add(file)
    if(!file.size||file.size>104857600)return toast('Select a file up to 100 MB')
    const id=crypto.randomUUID()
    try{
      await vault('put','note:'+id,file)
      ;(note.media??=[]).push({id,name:file.name,type:file.type})
      saveState();renderFiles()
    }catch{toast('File not saved. Check storage.')}
  }
  function pick(type,capture=false){
    if(secret)return secret.pick(type,capture)
    const input=document.createElement('input')
    input.type='file';input.accept=type;input.multiple=!capture
    if(capture)input.setAttribute('capture','environment')
    input.onchange=()=>Array.from(input.files).forEach(add)
    input.click()
  }
  function insert(text){
    area.setRangeText(text,area.selectionEnd,area.selectionEnd,'end')
    area.dispatchEvent(new Event('input',{bubbles:true}))
    area.focus()
  }
  function draw(){
    sheet('<canvas width="720" height="720"></canvas><button>Save drawing</button>')
    const c=dialog.querySelector('canvas'),ctx=c.getContext('2d')
    ctx.fillStyle='#fffaf2';ctx.fillRect(0,0,720,720)
    ctx.lineWidth=5;ctx.lineCap='round'
    c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);ctx.beginPath();ctx.moveTo(e.offsetX*720/c.clientWidth,e.offsetY*720/c.clientHeight)}
    c.onpointermove=e=>{if(c.hasPointerCapture(e.pointerId)){ctx.lineTo(e.offsetX*720/c.clientWidth,e.offsetY*720/c.clientHeight);ctx.stroke()}}
    c.nextSibling.onclick=()=>c.toBlob(b=>{add(new File([b],'Drawing.png',{type:b.type}));dialog.close()})
  }
  async function record(){
    if(window.AndroidBridge||!window.MediaRecorder)return pick('audio/*',true)
    let stream
    try{
      stream=await navigator.mediaDevices.getUserMedia({audio:true})
      if(!area.isConnected||document.hidden){stream.getTracks().forEach(t=>t.stop());return}
      const recorder=new MediaRecorder(stream),chunks=[]
      sheet('<button>Stop & save recording</button>')
      let keep=false
      recorder.ondataavailable=e=>chunks.push(e.data)
      recorder.onstop=()=>{if(keep)add(new File(chunks,'Recording.'+(recorder.mimeType.includes('mp4')?'m4a':'webm'),{type:recorder.mimeType}))}
      function stop(){if(recorder.state==='recording')recorder.stop();stream.getTracks().forEach(t=>t.stop());document.removeEventListener('visibilitychange',stop)}
      dialog.addEventListener('close',stop,{once:true})
      document.addEventListener('visibilitychange',stop)
      dialog.lastChild.onclick=()=>{keep=true;stop();dialog.close()}
      recorder.start()
    }catch{stream?.getTracks().forEach(t=>t.stop());toast('Allow microphone access to record')}
  }
  const actions={'Take photo':()=>pick('image/*',true),'Add image':()=>pick('image/*'),Recording:record,Drawing:draw,Checkboxes:()=>insert((area.value?'\n':'')+'☐ '),'Add link':()=>{
    const v=prompt('Website or reel link')
    if(!v)return
    try{const u=new URL(/^https?:\/\//i.test(v)?v:'https://'+v);insert('\n'+u.href+'\n')}catch{toast('Check the link')}
  },'Attach file':()=>pick('')}
  area.addEventListener('click',()=>{
    const i=area.selectionStart
    for(const j of [i,i-1])if(j>=0&&['☐','☑'].includes(area.value[j])){
      area.setRangeText(area.value[j]==='☐'?'☑':'☐',j,j+1,'end')
      area.dispatchEvent(new Event('input',{bubbles:true}));break
    }
  })
  plus.onclick=()=>{
    sheet('')
    Object.entries(actions).forEach(([label,fn],i)=>{
      const b=document.createElement('button')
      const paths=['M3 6h4l2-3h6l2 3h4v14H3z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0','M3 3h18v18H3z M3 17l5-5 3 3 5-6 5 7 M10 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0','M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0z M5 10a7 7 0 0 0 14 0 M12 17v5','M3 21l1-5L17 3l4 4-13 13z M14 6l4 4','M3 3h18v18H3z M7 12l3 3 7-7','M10 13a5 5 0 0 1 0-7l2-2a5 5 0 0 1 7 7l-2 2 M14 11a5 5 0 0 1 0 7l-2 2a5 5 0 0 1-7-7l2-2','M12 4v16 M4 12h16']
      b.innerHTML=`<svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="${paths[i]}"/></svg>${label}`
      b.onclick=()=>{dialog.close();fn()}
      dialog.append(b)
    })
  }
  style.onclick=()=>{pane.classList.toggle('show-style');window.scrollTo(0,0)}
  more.onclick=()=>{pane.classList.toggle('show-meta');window.scrollTo(0,0)}
  size.onclick=()=>pane.classList.toggle('large-type')
}
