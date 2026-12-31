// Convert PDF.js glyphs and OCR boxes into one reading order. Coordinates are
// used only for grouping. No translated text is drawn over the PDF canvas.
const pageLayout=(()=>{
 const clean=s=>s.normalize('NFKC').replace(/[\u00ad\u200b\ufeff\ue000-\uf8ff]/gu,'').replace(/\s+/gu,' ').trim()
 function lines(page,content,extract){
  const vp=page.getViewport({scale:1}),out=[]
  let marked=[],depth=0
  for(const item of content.items){
   if(item.type){
    if(item.type.startsWith('beginMarkedContent'))depth++
    else if(item.type==='endMarkedContent')depth=Math.max(0,depth-1)
    if(depth)marked.push(item)
    else if(marked.length&&out.length){
     out.at(-1).items.push(...marked.splice(0),item)
    }
    continue
   }
   if(!item.str.trim())continue
   const [a,b,c,d,e,f]=item.transform,[u,v,w,z]=vp.transform
   const [x,y]=vp.convertToViewportPoint(e,f)
   const h=Math.hypot(u*c+w*d,v*c+z*d)||item.height
   if(!h||Math.abs(v*a+z*b)>h*.15||u*a+w*b<=0)return []
   out.push({x,y,h,w:item.width,leading:/^\s/.test(item.str),trailing:/\s$/.test(item.str),items:[...marked.splice(0),item]})
  }
  return out.map(({items,...r})=>({...r,text:extract(items)})).filter(r=>r.text.trim())
 }

 function suspect(s){
  if(!s?.trim()||/[\x00-\x08\x0b-\x0c\x0e-\x1f\uFFFD]/.test(s))return true
  const bad=s.match(/[a-z]\d+[a-z]|[a-z][|\\><]{1,3}[a-z]/gi)||[]
  const noise=s.match(/[|\\<>{}~^_]/g)||[]
  const letters=s.match(/\p{L}/gu)||[]
  const split=s.match(/\b[a-z]\b/gi)||[]
  return bad.length>=Math.max(1,s.length/350)||noise.length>Math.max(3,s.length/28)||
   (s.length>80&&letters.length<s.length*.30)||(split.length>=8&&split.length>s.length/14)
 }

 function assemble(rows){
  const sorted=rows.map(r=>({...r,text:clean(r.text)})).filter(r=>r.text&&r.h>0&&r.w>=0&&
    [r.x,r.y,r.w,r.h].every(Number.isFinite)).sort((a,b)=>a.y-b.y||a.x-b.x)
  const bands=[]
  for(const r of sorted){
   const last=bands.at(-1)
   if(!last||r.y-last.y>Math.min(last.h,r.h)*.43)bands.push({y:r.y,h:r.h,items:[r]})
   else last.items.push(r)
  }
  const result=[]
  for(const band of bands){
   let line=null
   for(const r of band.items.sort((a,b)=>a.x-b.x)){
    const gap=line?r.x-line.x-line.w:0
    if(!line||gap>Math.min(r.h,line.h)*1.55){
     result.push(line={...r})
     continue
    }
    if(line.text===r.text&&Math.abs(r.x-line.x)<r.h*.25)continue
    const space=(r.leading||line.trailing||gap>.13*Math.min(line.h,r.h))&&!/^[,.;:!?)]/.test(r.text)
    line.text+=(space?' ':'')+r.text
    line.w=Math.max(line.w,r.x+r.w-line.x)
    line.h=Math.max(line.h,r.h)
    line.trailing=r.trailing
   }
  }
  return result
 }

 // A sidebar or pull quote may cover only part of a page. Split only the
 // consecutive rows alongside a real gutter, then resume full-width prose.
 function columns(lines,width){
  let best
  for(let j=32;j<=68;j+=2){
   const x=width*j/100
   let start=0,left=[],right=[]
   for(let i=0;i<=lines.length;i++){
    const r=lines[i]
    if(r&&r.x+r.w<=x){left.push(r);continue}
    if(r&&r.x>=x){right.push(r);continue}
    if(left.length>=2&&right.length>=2){
     const span=Math.min(left.at(-1).y,right.at(-1).y)-Math.max(left[0].y,right[0].y)
     const score=left.length+right.length-Math.abs(left.length-right.length)*.1
     if(span>left[0].h*.75&&(!best||score>best.score))best={left,right,start,end:i,score}
    }
    start=i+1;left=[];right=[]
   }
  }
  if(!best)return [lines]
  const {left,right,start,end}=best
  return [lines.slice(0,start),left,right,lines.slice(end)].filter(c=>c.length)
 }

 function prose(page,raw){
  const {width}=page.getViewport({scale:1})
  const rows=assemble(raw)
  if(!rows.length)return null
  const median=a=>a.sort((a,b)=>a-b)[Math.floor(a.length/2)]
  const size=median(rows.map(r=>r.h))
  const groups=[]
  for(const col of columns(rows,width)){
   if(!col.length)continue
   const left=median(col.map(r=>r.x)),right=median(col.map(r=>r.x+r.w))
   let prev
   for(const [i,r] of col.entries()){
    const last=groups.at(-1),tail=prev?.text||''
    const gap=prev?r.y-prev.y:0
    const folio=/^(?:page\s*)?\d{1,5}$/i.test(r.text)&&(i===0||i===col.length-1)
    const heading=r.text.length<105&&(r.h>size*1.32||(/^[A-Z][A-Z ,:!&’'0-9-]{3,}$/.test(r.text)&&r.text.length<58))
    const kind=folio?'folio':heading?'heading':'paragraph'
    const end=/[.!?।:]["'”’)]?$/.test(tail)
    const newBlock=!prev||kind!=='paragraph'||last.kind!==kind||gap>size*2.05||
      /^[•▪◆]|^\d{1,2}[.)]\s/.test(r.text)||(end&&(prev.x+prev.w<right-size*1.3||r.x>left+size*.65||last.text.length>380))
    if(newBlock)groups.push({kind,text:r.text})
    else if(/[a-z]-$/i.test(tail)&&/^[a-z]/.test(r.text))last.text=last.text.slice(0,-1)+r.text
    else last.text+=' '+r.text
    prev=r
   }
  }
  return compose(groups)
 }

 function compose(input){
  const groups=[],parts=[],keep=new Set()
  for(const block of input){
   const g={...block,start:parts.length}
   if(!g.clip){
    const fixed=g.kind==='verse'||g.kind==='folio'
    let text=g.kind==='verse'?g.text.trim():clean(g.text)
    if(!text)continue
    // Send complete sentences to ML Kit and keep their paragraph boundaries.
    while(!fixed&&text.length>360){
     const head=text.slice(0,360)
     const stops=[...head.matchAll(/[.!?।]["”’)]?\s+/g)]
     let boundary=stops.at(-1)?.index
     const at=boundary>=55?boundary+stops.at(-1)[0].length:head.lastIndexOf(' ')
     if(at<1)break
     parts.push(text.slice(0,at).trim());text=text.slice(at).trim()
    }
    if(fixed)keep.add(parts.length)
    if(text)parts.push(text)
   }
   g.end=parts.length
   groups.push(g)
  }
  return {groups,parts,keep}
 }
 return {lines,prose,compose,suspect,assemble}
})()
