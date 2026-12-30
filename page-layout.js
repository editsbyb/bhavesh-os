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
 return {lines,paint}
})()
