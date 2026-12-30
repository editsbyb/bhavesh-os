// Coordinates are in the unzoomed PDF.js viewport, independent of phone size.
const pageLayout=(()=>{
 function lines(page,content,extract){
  const vp=page.getViewport({scale:1}), out=[]
  let row=null,markers=[],depth=0,unsupported=false
  function finish(){
   if(row){
    row.text=extract(row.items).replace(/\s+/g,' ').trim()
    delete row.items
    if(row.text&&row.w>0)out.push(row)
   }
   row=null
  }
  for(const item of content.items){
   if(item.type){
    if(item.type.startsWith('beginMarkedContent'))depth++
    if(item.type==='endMarkedContent')depth=Math.max(0,depth-1)
    if(depth)markers.push(item)
    else if(row)row.items.push(...markers.splice(0),item)
    continue
   }
   if(!item.str.trim()){
    if(row)row.items.push(item)
    if(item.hasEOL)finish()
    continue
   }
   const [a,b,c,d,e,f]=item.transform,[u,v,w,z]=vp.transform
   const [x,y]=vp.convertToViewportPoint(e,f)
   const h=Math.hypot(u*c+w*d,v*c+z*d)||item.height
   if(!h||Math.abs(v*a+z*b)>h*.08||u*a+w*b<=0)unsupported=true
   const gap=row?x-row.x-row.w:0
   if(row&&(Math.abs(row.y-y)>h*.28||gap>h*1.12||gap < -h*.6||Math.abs(row.h-h)>h*.26))finish()
   if(!row)row={x,y,h,w:0,items:[],family:content.styles[item.fontName]?.fontFamily}
   if(gap>h*.15&&row.items.length)row.items.push({str:' '})
   row.w=Math.max(row.w,x+item.width-row.x)
   row.items.push(...markers.splice(0),item)
   if(item.hasEOL&&!depth)finish()
  }
  finish()
  return unsupported?[]:out
 }
 function sample(ctx,r,scale){
  const x=Math.max(0,Math.floor(r.x*scale)),y=Math.max(0,Math.floor((r.y-r.h*.84)*scale))
  const width=Math.min(600,Math.ceil(r.w*scale),ctx.canvas.width-x),height=Math.min(Math.ceil(r.h*scale),ctx.canvas.height-y)
  if(width<1||height<1)return {ink:'#222',bg:'#fff'}
  const pixels=ctx.getImageData(x,y,width,height).data
  const palette=new Map()
  for(let i=0;i<pixels.length;i+=4){
   const key=((pixels[i]>>4)<<8)+((pixels[i+1]>>4)<<4)+(pixels[i+2]>>4)
   if(!palette.has(key))palette.set(key,{rgb:[pixels[i],pixels[i+1],pixels[i+2]],n:0})
   palette.get(key).n++
  }
  const colors=[...palette.values()].sort((a,b)=>b.n-a.n)
  const bg=colors[0].rgb
  let ink=[24,24,24],best=0
  for(const {rgb,n} of colors){
   if(n<2)continue
   const dist=rgb.reduce((sum,k,i)=>sum+(k-bg[i])**2,0)
   if(dist>best){best=dist;ink=rgb}
  }
  return {ink:'rgb('+ink+')',bg:'rgb('+bg+')'}
 }
 async function paint(page,img,rows,strings,scan){
  const result=document.createElement('canvas')
  result.width=img.width;result.height=img.height
  const g=result.getContext('2d'),orig=img.getContext('2d')
  const scale=result.width/page.getViewport({scale:1}).width
  if(scan)g.drawImage(img,0,0)
  else{
   g.bhaveshHideText=true
   await page.render({canvasContext:g,viewport:page.getViewport({scale})}).promise
   delete g.bhaveshHideText
  }
  g.save();g.scale(scale,scale)
  for(let i=0;i<rows.length;i++){
   const r=rows[i],text=strings[i].replace(/\s+/g,' ').trim()
   if(!text)continue
   const {ink,bg}=sample(orig,r,scale)
   if(scan){g.fillStyle=bg;g.fillRect(r.x-0.5,r.y-r.h*.85,r.w+1,r.h*1.06)}
   const family=r.family==='serif'?'serif':r.family==='monospace'?'monospace':'sans-serif'
   const size=r.h*(scan?.91:1)
   const bold=r.h>page.getViewport({scale:1}).width*.049
   g.font=(bold?'bold ':'')+size+'px '+family
   g.fillStyle=ink
   // Use adjacent blank space only when it contains the same flat colour.
   let right=r.x+r.w
   const width=img.width/scale, measured=g.measureText(text).width
   if(measured>r.w&&r.w>width*.4&&!scan){
    const limit=Math.min(width-12,r.x+measured)
    const y=Math.max(0,Math.floor((r.y-r.h*.8)*scale))
    const x=Math.ceil((right+2)*scale),w=Math.floor(limit*scale)-x,h=Math.floor(r.h*scale)
    if(w>0&&h>0&&y+h<=img.height){
     const data=orig.getImageData(x,y,w,h).data
     outer:for(let col=0;col<w;col++){
      for(let j=0;j<h;j++){
       const at=(j*w+col)*4
       if(Math.abs(data[at]-data[0])+Math.abs(data[at+1]-data[1])+Math.abs(data[at+2]-data[2])>36)break outer
      }
      right=Math.max(right,(x+col)/scale-3)
     }
    }
   }
   g.fillText(text,r.x,r.y,right-r.x)
  }
  g.restore()
  return result
 }
 // Reflow only pages dominated by one column of prose. Keep fixed layouts
 // for tables, illustrations and pages with more than one reading order.
 async function prose(page,rows,scan){
  const {width}=page.getViewport({scale:1})
  const wide=rows.filter(r=>r.w>width*.44 && r.text.trim().length>=24)
  if(wide.length<4||wide.length<rows.length*.46)return null
  const median=values=>values.sort((a,b)=>a-b)[Math.floor(values.length/2)]
  const size=median(wide.map(r=>r.h)),left=median(wide.map(r=>r.x))
  const right=median(wide.map(r=>r.x+r.w))
  if(wide.some(r=>Math.abs(r.x-left)>width*.15))return null
  const ordered=rows.slice().sort((a,b)=>a.y-b.y||a.x-b.x)
  const bodyLines=new Set(wide)
  const first=ordered.findIndex(r=>bodyLines.has(r))
  let last=ordered.length-1
  while(!bodyLines.has(ordered[last]))last--
  // A page number and chapter name may share the same header baseline.
  for(let i=1;i<ordered.length;i++){
   if(ordered[i].y-ordered[i-1].y<size*.56 && i>=first && i<=last+1)return null
  }
  if(!scan){
   const {OPS}=await import('./reader/pdf.min.mjs')
   const ops=await page.getOperatorList()
   const images=new Set([OPS.paintImageXObject,OPS.paintInlineImageXObject,OPS.paintImageMaskXObject,OPS.paintImageXObjectRepeat])
   // A rule in a running header or a page background is common in books.
   let paths=0
   for(const op of ops.fnArray){
    if(images.has(op)||op===OPS.constructPath&&++paths>4)return null
   }
  }
  const groups=[]
  let prev
  for(const [i,row] of ordered.entries()){
   const gap=prev?row.y-prev.y:0,body=groups[groups.length-1]
   const isolated=(i<first&&ordered[first].y-row.y>size*1.9)||(i>last&&row.y-ordered[last].y>size*1.9)
   const folio=isolated||(/^\d{1,5}$/.test(row.text)&&(i<first||i>last))
   const kind=row.h>size*1.25?'heading':folio?'folio':'paragraph'
   const indent=row.x-left>size*.7 && row.x-left<width*.12
   const end=prev&&prev.x+prev.w<right-size*2.4&&/[.!?।]["'”’)]?$/.test(prev.text)
   if(kind==='folio'&&body?.kind==='folio'&&gap<size*.6){
    body.text+='  ·  '+row.text
   }else if(kind!=='paragraph'||body?.kind!==kind||gap>size*1.85||indent||end||/^[•▪◆]/.test(row.text)){
    groups.push({kind,text:row.text})
   }else if(body.text.endsWith('\u00ad') || /[a-zA-Z]-$/.test(body.text)&&/^[a-z]/.test(row.text)){
    body.text=body.text.slice(0,-1)+row.text
   }else body.text+=' '+row.text
   prev=row
  }
  // Keep on-device translation requests bounded, cutting at sentence
  // boundaries when possible, without creating extra visual paragraphs.
  const parts=[]
  for(const g of groups){
   g.start=parts.length
   let text=g.text
   while(text.length>480){
    const head=text.slice(0,480)
    const boundary=Math.max(...['. ','? ','! ','। '].map(s=>head.lastIndexOf(s)))
    const at=boundary>100?boundary+1:head.lastIndexOf(' ')
    if(at<=0)break
    parts.push(text.slice(0,at));text=text.slice(at).trimStart()
   }
   parts.push(text);g.end=parts.length
  }
  return {groups,parts}
 }
 return {lines,paint,prose}
})()
