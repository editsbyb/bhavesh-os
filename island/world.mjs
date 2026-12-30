import * as T from './three.mjs';
const V=(...p)=>new T.Vector3(...p),C=s=>new T.Color(s);
const {sin,cos,PI,pow}=Math,TAU=PI*2,clamp=(x,l=0,h=1)=>Math.min(h,Math.max(l,x));
const mix=(x,y,t)=>x+(y-x)*t;
function random(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
const unit=V(0,1,0),spheres=[0,1,2].map(n=>new T.IcosahedronGeometry(1,n).attributes.position.array);
const tint=(base,f)=>C(base).multiplyScalar(f);
// One vertex-colour batch for most of the island. Per-vertex wind keeps roots fixed.
class Batch {
 constructor(){this.pos=[];this.cols=[];this.flex=[]}
 tri(a,b,c,color,wind=0){
  this.pos.push(...a,...b,...c);
  for(let i=0;i<3;i++){
   const k=Array.isArray(color)?color[i]:color;
   this.cols.push(k.r,k.g,k.b);this.flex.push(Array.isArray(wind)?wind[i]:wind);
  }
 }
 quad(a,b,c,d,k,w=0){this.tri(a,b,c,k,w);this.tri(a,c,d,k,w)}
 ball(x,y,z,w,h,d,color,lod=0,wind=0,angle=0){
  const vertices=spheres[lod],base=C(color),s=sin(angle),c=cos(angle);
  for(let i=0;i<vertices.length;i+=9){
   const points=[];let light=0;
   for(let a=i;a<i+9;a+=3){
    const dx=vertices[a]*w,dy=vertices[a+1]*h;
    points.push([x+dx*c-dy*s,y+dy*c+dx*s,z+vertices[a+2]*d]);light+=vertices[a+1];
   }
   this.tri(...points,tint(base,.94+.087*light),wind);
  }
 }
 rod(from,to,r,R,color,n=6,wind=0){
  const normal=V(...to).sub(V(...from)).normalize();
  const side=V().crossVectors(normal,Math.abs(normal.y)>.98?V(1,0,0):unit).normalize();
  const up=V().crossVectors(normal,side);
  const end=(origin,radius,i)=>V(...origin).addScaledVector(side,radius*cos(i*TAU/n)).addScaledVector(up,radius*sin(i*TAU/n)).toArray();
  let a=end(from,r,0),b=end(to,R,0);
  const color1=C(color);
  for(let j=1;j<=n;j++){
   const q=end(from,r,j),p=end(to,R,j);
   this.tri(a,q,p,color1,wind);
   if(R>0)this.tri(a,p,b,color1,wind);
   a=q;b=p;
  }
 }
 mesh(mat,parent,cast=true){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(this.cols,3));
  g.setAttribute('sway',new T.Float32BufferAttribute(this.flex,1));
  g.computeVertexNormals();
  const obj=new T.Mesh(g,mat);obj.castShadow=cast;obj.receiveShadow=true;
  parent.add(obj);return obj;
 }
}
function softTexture(){
 const c=document.createElement('canvas');c.width=c.height=96;
 const ctx=c.getContext('2d'),g=ctx.createRadialGradient(48,48,0,48,48,48);
 for(const [p,a] of [[0,1],[.12,.7],[.37,.32],[.72,.07],[1,0]])g.addColorStop(p,'rgba(255,255,255,'+a+')');
 ctx.fillStyle=g;ctx.fillRect(0,0,96,96);return new T.CanvasTexture(c);
}
const themes=[
 ['#72bc53','#c8df61','#16865e','#2cab66','#9dd833','#ffce69','#ed94b8'],
 ['#78b692','#d2de91','#e45d89','#ff90b0','#ffd4d4','#fff4e2','#ffa5cc'],
 ['#6ab646','#c8e959','#008766','#14b957','#77df33','#ff643a','#fff6b7'],
 ['#be9141','#ffcd54','#b42816','#f45612','#ffb712','#ffd27c','#ffe28f'],
 ['#b2dded','#f5feff','#1c5c72','#408795','#cbf3ff','#91dafe','#f0fcff'],
 ['#739e50','#cde75a','#236536','#5baf39','#c0e361','#ffe34c','#e3efb8']
];
const gemColors=['#ffb338','#e1eaff','#26edcc','#ad71ff','#ff84b4','#93ef62'];
const weatherAt=time=>{
 const d=new Date(time),hour=d.getHours()+d.getMinutes()/60;
 const day=clamp((sin((hour-6)*PI/12)+.19)*2.45);
 const gold=clamp(1-Math.abs(sin((hour-6)*PI/12))*3);
 const pattern=Math.floor(time/7200000);
 return {day,gold,hour,showers:pattern%11===2,misty:pattern%7===4||hour>=5&&hour<8};
};

export function createWorld(canvas,onPick){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'low-power',preserveDrawingBuffer:false});
 renderer.shadowMap.type=T.PCFShadowMap;
 renderer.shadowMap.autoUpdate=false;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.1,150);
 const hemi=new T.HemisphereLight(0xfff9ec,0xb1afff,1.9),sun=new T.DirectionalLight(0xffe092,2.35);
 sun.castShadow=true;
 Object.assign(sun.shadow.camera,{left:-8,right:8,bottom:-8,top:8,near:.5,far:40});
 sun.shadow.camera.updateProjectionMatrix();
 sun.shadow.bias=-.0005;sun.shadow.normalBias=.028;sun.shadow.radius=2;
 scene.add(hemi,sun);
 const skyUniforms={day:{value:1},gold:{value:0},gray:{value:0},clock:{value:0},ratio:{value:1},az:{value:0}};
 const skyMat=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:skyUniforms,
 vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}`,
 fragmentShader:`
 varying vec2 v;uniform float day,gold,gray,clock,ratio,az;
 float hash(vec2 p){return fract(sin(dot(p,vec2(23.7,73.5)))*43758.54);}
 void main(){
  vec2 p=v;vec2 pt=vec2((p.x-.5)*ratio,p.y);
  vec3 top=mix(vec3(.055,.059,.22),vec3(.17,.63,.92),day);
  vec3 bottom=mix(vec3(.23,.45,.66),vec3(.95,.95,.8),day);
  top=mix(top,vec3(.38,.3,.65),gold);
  bottom=mix(bottom,vec3(1.,.65,.37),gold);
  vec3 col=mix(bottom,top,smoothstep(.13,1.15,p.y));
  float dist=length(pt-vec2(-.31*ratio+.05*sin(az),.79-gold*.15));
  vec3 solar=mix(vec3(.77,.96,1.),vec3(1.,.97,.75),day);
  col+=solar*(.21+.22*day)*exp(-5.*dist);
  col=mix(col,solar,1.-smoothstep(.042,.044,dist));
  vec2 stars=(pt+vec2(az*.2,0.))*57.;
  float id=hash(floor(stars)); float point=1.-smoothstep(.0,.09,length(fract(stars)-.5));
  col+=point*step(.87,id)*(1.-day)*(.57+.4*sin(clock+60.*id));
  for(int i=0;i<3;i++){
    float k=float(i),a=pt.x*4.+az*1.7+.02*clock+k*6.;
    float y=.42-k*.127+.054*sin(a*2.)+.033*sin(5.*a+2.)+.025*cos(a*8.1);
    col=mix(col,mix(bottom,vec3(.18,.52,.65),.37),(.4+.12*k)*(1.-smoothstep(y-.01,y+.006,p.y))*smoothstep(y-.26,y,p.y));
  }
  col=mix(col,vec3(.42,.49,.57),gray*.62);
  col+=.018*(hash(floor(gl_FragCoord.xy))-.5);
  gl_FragColor=vec4(col,1.);
 }`});
 const sky=new T.Mesh(new T.PlaneGeometry(2,2),skyMat);sky.frustumCulled=false;sky.renderOrder=-999;scene.add(sky);
 const soft=softTexture(),wind={value:0};
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 mat.onBeforeCompile=s=>{
  s.uniforms.lifeTime=wind;
  s.vertexShader='attribute float sway;uniform float lifeTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`
  vec3 transformed=position;
  float a=lifeTime*1.47+position.x*1.6+position.z*1.1;
  transformed.x+=sway*(sin(a)+.36*sin(2.26*a));
  transformed.z+=sway*.4*cos(a);`);
 };
 const bright=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 const atmosphere=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.29,depthWrite:false});
 const haloMat=new T.SpriteMaterial({map:soft,blending:T.AdditiveBlending,depthWrite:false,color:0xffcc60});
 const shadeMat=new T.MeshBasicMaterial({map:soft,color:0x162032,transparent:true,depthWrite:false,opacity:.72});

 let world,config,stats,idx=0,quality=1,sceneSeed,theme;
 let anim=[],targets=[],theta=.32,phi=.43,zoom=1,pan=0,panY=0,base=0,amp=0;
 let visible=false,loop=0,last=0,time=0,frames=0,width=0,height=0,burstStart=-10,burstPos;
 let reduced=false,weather,rain=false,worldKey='';
 const ray=new T.Raycaster(),pointer=new Map();
 const add=(m,fn)=>{anim.push(t=>fn(m,t));return m};
 function glow(x,y,z,size,parent=world){
  const o=new T.Sprite(haloMat);o.scale.setScalar(size);o.position.set(x,y,z);parent.add(o);return o;
 }

 function cleanup(){
  if(!world)return;
  scene.remove(world);
  world.traverse(o=>{if(o.userData.own)o.material.dispose();if(o.geometry&&!o.isSprite)o.geometry.dispose()});
  anim=[];targets=[];
 }
 function sunCycle(){
  const {day,gold,hour,showers,misty}=weather;
  const gray=clamp((stats.damage-45)/42+(showers?.48:0));
  rain=stats.rain||(showers&&stats.damage<60);
  Object.assign(skyUniforms.day,{value:day});skyUniforms.gold.value=gold;skyUniforms.gray.value=gray;
  atmosphere.color.set('#7486c7').lerp(C('#ffffff'),day);
  hemi.color.set('#9cb9ff').lerp(C('#fffaf0'),day);
  hemi.groundColor.set('#ad96e0').lerp(C('#eda176'),day);
  hemi.intensity=1.63+.26*day+gray*.4;
  sun.color.set('#91b9ff').lerp(C('#fff1bc'),day).lerp(C('#ffac57'),gold*.62);
  sun.intensity=(1.85+day*.88)*(1-gray*.55);
  sun.position.set(-9*cos((hour-9)*PI/12),11+day*3,6.5);
  scene.fog=new T.FogExp2(C('#6989cd').lerp(C('#d7fcff'),day),.006+gray*.009+(misty?.012:0));
  renderer.shadowMap.enabled=quality>0;
  const size=quality===2?1024:512;
  if(sun.shadow.mapSize.x!==size){sun.shadow.mapSize.set(size,size);sun.shadow.map?.dispose();sun.shadow.map=null}
  renderer.shadowMap.needsUpdate=true;
 }
 function rebuild(){
  cleanup();world=new T.Group();scene.add(world);
  const {xp,damage}=stats,dry=clamp(damage/93),wither=clamp((damage-23)/56),yellow=clamp((damage-11)/45);
  const snow=theme===4,trop=theme===2,bamboo=theme===5,magic=xp>=50000;
  const pal=themes[theme],random1=random(sceneSeed),r=random1;
  const river=xp>=5000,falls=xp>=10000;
  const shadows=new Batch(),uv=[],grove=new Batch();
  function shade(x,y,z,r){
   const d=1.23*r,h=y+.028;
   shadows.quad([x-d,h,z-d],[x-d,h,z+d],[x+d,h,z+d],[x+d,h,z-d],unit);
   uv.push(0,0,0,1,1,1,0,0,1,1,1,0);
  }
  const rock=new Batch(),plants=new Batch(),spark=new Batch(),water=new Batch();
  const xriver=z=>.68*sin(z*1.04-.35)-.18;
  const ground=(x,z)=>{
   const h=.28+.2*sin(x*1.1+z*.65)+.13*cos(z*1.65-x*.51)+.07*sin(x*2.4-z);
   return river?mix(-.18,h+.18,clamp((Math.abs(x-xriver(z))-.45)*1.55)):h;
  };
  const turf=C(pal[0]).lerp(C('#c69539'),dry).lerp(C('#856352'),wither*.63);
  const lime=C(pal[1]).lerp(C('#d8b46e'),dry);
  const grass=(x,z)=>turf.clone().lerp(lime,clamp(.33+.24*sin(z*1.3+x*.2)+.19*cos(x*1.65-z)+r()*.13));
  const rockTone=C('#626074').lerp(C('#997366'),dry);
  const nx=[32,52,68][quality],nz=[22,29,36][quality];
  const boundary=[],lastRow=[];
  for(let i=0;i<=nx;i++){
   const a=i*TAU/nx;
   boundary.push(4.75+.24*cos(a*3)+.15*sin(a*7)+.12*cos(a*11));
  }
  let prev=null;
  // Ring terrain has shared positions, baked edge shading and a carved riverbed.
  for(let n=0;n<=nz;n++){
   const row=[];
   for(let i=0;i<=nx;i++){
    const a=i*TAU/nx,dist=boundary[i]*n/nz,x=dist*cos(a),z=dist*sin(a)*.87;
    const pos=[x,ground(x,z),z];
    let col=grass(x,z).multiplyScalar(n===nz?.78:1);
    if(river&&Math.abs(x-xriver(z))<.78)col=tint('#517e7b',.75+r()*.4);
    row.push({pos,col});
    if(n===nz)lastRow.push(pos);
    if(prev&&i){
     const A=prev[i-1],B=prev[i],D=row[i-1];
     rock.tri(A.pos,B.pos,pos,[A.col,B.col,col]);
     rock.tri(A.pos,pos,D.pos,[A.col,col,D.col]);
    }
   }
   prev=row;
  }
  let rim=lastRow;
  for(const [j,radius] of [1.012,1,.86,.60,.32,.015].entries()){
   const edge=lastRow.map(([x,y,z])=>{
    const f=radius*(1+(r()-.5)*(j<2?.025:.14));
    return [x*f,[y-.18,y-.39,-1.14-r()*.48,-1.97-r()*.54,-2.54-r()*.58,-3.28][j],z*f];
   });
   edge[nx]=edge[0];
   for(let i=1;i<=nx;i++){
    let color=j<2?tint(turf,j?.57:.83):rockTone.clone().lerp(C('#2b2c50'),j*.18);
    if(j===2)color.lerp(C('#885740'),.55);
    rock.tri(rim[i-1],rim[i],edge[i],tint(color,.64+r()*.56));
    rock.tri(rim[i-1],edge[i],edge[i-1],tint(color,.62+r()*.42));
   }
   rim=edge;
  }
  for(let i=0;i<69;i++){
   const a=r()*TAU,x=cos(a)*4.43,z=sin(a)*3.81,y=ground(x,z);
   if(river&&Math.abs(x-xriver(z))<1.2)continue;
   const d=.3+r()*.54;
   rock.ball(x*.93,-.94-r()*.8,z*.93,d,d*(.9+r()),d*.88,tint(rockTone,.5+r()*.6));
   rock.ball(x,y-.11,z,d*.69,d*.57,d*.67,r()>.44?grass(x,z):tint('#90919a',r()*.55+.58));
   if(i%3===0){
    const u=i%nx,[a,b,c]=lastRow[u];
    if(river&&Math.abs(a-xriver(c))<1.2)continue;
    const vine=grass(x,z).multiplyScalar(.46);
    for(let k=0;k<3;k++){
     let p=[a+k*.085,b,c*1.01];
     for(let t=0;t<3+i%6;t++){
      const q=[p[0]+r()*.1-.05,p[1]-.19,p[2]];
      plants.rod(p,q,.018,.014,vine,3);plants.ball(...q,.085,.12,.065,tint(vine,1.38),0,.028,k-.8);p=q;
     }
    }
   }
  }
  for(let i=0;i<13;i++){
   const a=r()*TAU,sz=.08+r()*.19,y=-1.45-r()*1.57;
   const b=new Batch();b.ball(0,0,0,sz,sz*1.5,sz,rockTone);
   const o=b.mesh(mat,world,false);o.position.set(4.55*cos(a),y,3.91*sin(a));
   add(o,(o,t)=>o.position.y=y+.12*sin(t*.64+a));
  }
  if(falls){
   for(const [x,z,sz,h] of [[-2.32,-2.13,1.48,3.69],[1.68,-2.45,1.58,4.92],[.42,-2.81,1.22,2.5],[2.95,-1.25,1,1.75],[-1.16,-2.62,1.26,1.78]]){
    const sides=9;
    const base=Array.from({length:sides},(_,i)=>[x+cos(TAU*i/sides)*sz,0,z+sin(TAU*i/sides)*sz]);
    const cap=base.map(([a,,c])=>[x+.34*(a-x)+.16,h*(.58+r()*.21),z+.34*(c-z)]);
    const apex=[x+.21,h,z-.09];
    for(let i=0;i<sides;i++){
     const j=(i+1)%sides;
     rock.quad(base[i],cap[i],cap[j],base[j],tint('#697789',.65+r()*.47));
     rock.tri(cap[i],apex,cap[j],tint(snow||h>2?'#e9f7ff':'#9eb0ac',.8+r()*.24));
    }
   }
  }
  const waterY=.105-.31*clamp((damage-40)/50);
  if(river){
   const atten=clamp((damage-35)/58);
   if(falls){
    const x=xriver(-1.35);
    for(let k=0;k<4;k++)rock.ball(x+.035*k,.39+k*.54,-2.04,.94,.73,.82,tint('#667284',.81+r()*.28),1);
    if(damage<90)water.ball(x,2.38,-1.59,.52,.057,.38,'#6fe5e4',1);
   }
   const sea=C('#16c9d0').lerp(C('#397474'),atten);
   const extent=.72-.43*atten;
   const edge=(z,dir)=>[xriver(z)+dir*extent,waterY,z];
   for(let j=0;j<52;j++){
    const z=-4.15+j*.162;
    water.quad(edge(z,-1),edge(z+.162,-1),edge(z+.162,1),edge(z,1),tint(sea,.78+r()*.22));
    for(let side of [-1,1]){
     const x=xriver(z)+side*(extent+.08+r()*.13);
     rock.ball(x,ground(x,z),z,.095+r()*.11,.06+r()*.1,.135,tint('#86a6a3',.55+r()*.48));
    }
   }
   if(falls&&damage<90){
    const x=xriver(4.12);
    water.quad(edge(3.96,-1),[x-extent,waterY,4.34],[x+extent,waterY,4.34],edge(3.96,1),sea);
   }
   const foam=new Batch();
   for(let j=0;j<95;j++){
    const z=r()*8-4,x=xriver(z)+(r()-.5)*extent*1.65;
    foam.ball(x,waterY+.034,z,.026+r()*.09,.009,.035,'#acf7f4');
   }
   add(foam.mesh(bright,world,false),(o,t)=>{o.position.z=.10*sin(t*2);o.position.x=.045*cos(t*2)});
   const z0=.72,bx=xriver(z0);
   const deck=a=>[bx+a,.89+.24*cos(a*1.2),z0];
   for(let j=-7;j<=7;j++){
    const [x,y,z]=deck(j*.19);
    plants.rod([x,y,z-.45],[x,y,z+.45],.135,.135,j%2?'#bd6732':'#e49248',4);
   }
   for(let k of [-1,1])for(let j=-2;j<=2;j++){
    const [x,y,z]=deck(j*.62);
    plants.rod([x,y-.25,z+k*.38],[x,y+.5,z+k*.38],.056,.058,'#663726');
    plants.ball(x,y+.5,z+k*.38,.08,.07,.08,'#ffbc43');
    if(j<2)plants.rod([x,y+.36,z+k*.38],[x+.62,deck((j+1)*.62)[1]+.36,z+k*.38],.039,.039,'#975028');
   }
   if(falls&&damage<90){
    for(const [x,z,from,to] of [[xriver(-1.35),-1.35,2.37,waterY],[xriver(4.12),4.34,waterY,-3.36]]){
     const w=extent*(z<0?.65:1);
     for(let j=0;j<15;j++){
      const a=x-w+2*w*j/15,b=a+2*w/15+.001,h=to-r()*.21;
      water.quad([a,from,z],[a,h,z+.24],[b,h,z+.24],[b,from,z],tint(j%4===1?'#c2fbff':sea,.72+r()*.35));
      const b1=new Batch();
      b1.rod([0,0,0],[0,.09+r()*.39,0],.016,.011,'#d4fdff',3);
      const o=b1.mesh(bright,world,false);
      add(o,(v,t)=>{const p=(t*(.43+j*.014)+j*.37)%1;v.position.set(a,mix(from-.18,h,p*p),z+.035+.24*p*p)});
      water.ball(a,h+.15,z+.22,.18,.165,.21,'#c8f7ff');
      if(z>0)water.ball(a+.43*sin(j),h+.28*cos(j),z+.19+.35*cos(j),.24,.28,.32,'#a9e6f4');
     }
    }
   }
  }
  const treeSpots=[],targetsByIndex=[];
  const exclude=(x,z)=>z>2.09&&Math.abs(x)<2.94 || Math.abs(x-xriver(z))<1.11 || (z< -1.32&&Math.abs(x)<3.6) || Math.abs(z-.72)<.55&&Math.abs(x)<1.9;
  // Fixed positions are independent of graphics quality, weather and health.
  const sites=random(sceneSeed+558);
  for(let j=0;j<12000&&treeSpots.length<stats.trees;j++){
   const x=j===0?-1.59:j===1?1.83:sites()*8.48-4.24,z=j===0?-.27:j===1?-.9:sites()*6.9-3.45;
   if(x*x+z*z*1.35>17.8||exclude(x,z))continue;
   if(treeSpots.some(([a,c])=>(x-a)**2+(z-c)**2<(j>2200?.128:j>380?.34:.89)))continue;
   treeSpots.push([x,z]);
  }
  function grow(b,x,y,z,i,h,w,alive=true){
   let obj;
   const start=grove.pos.length/9;
   if(i===treeSpots.length-1){
    obj=b.mesh(mat,world);obj.position.set(x,y,z);targetsByIndex.push(obj);
   }else{
    for(let j=0;j<b.pos.length;j+=3)grove.pos.push(x+b.pos[j],y+b.pos[j+1],z+b.pos[j+2]);
    grove.cols.push(...b.cols);grove.flex.push(...b.flex);
   }
   const center=V(x,y+h*.59,z);
   targets.push({i,center,w,h,alive,obj,start,end:grove.pos.length/9});
   shade(x,y,z,w*.94);
  }
  if(xp<500){
   const seedling=new Batch();
   const y=ground(0,0);
   const live=xp>=100;
   const h=live?1.23+(xp-100)/510:.72+xp*.002;
   for(let n=0;n<3;n++){
    const b=new Batch(),d=1.25+n*.29;
    for(let i=0;i<42;i++){
     if(n!==1&&i%3===0)continue;
     const a=i*TAU/42,m=a+.109;
     b.rod([d*cos(a),0,d*sin(a)],[d*cos(m),0,d*sin(m)],.012,.012,'#ffe7a2',4);
    }
    const obj=b.mesh(bright,world,false);obj.position.y=.70+n*.055;
    add(obj,(v,t)=>v.rotation.y=(n-1.2)*t*.23);
   }
   for(let j=0;j<7;j++){
    const a=j*TAU/7,x=cos(a)*2.15,z=sin(a)*2.15,y=ground(x,z);
    rock.ball(x,y+.11,z,.31,.43,.29,'#829886',1);
    spark.rod([x,y+.47,z],[x,y+.66,z],.09,0,'#ffdd64',5);
    shade(x,y,z,.65);
   }
   rock.ball(0,y,0,1.27,.45,1.24,'#617466',1);
   rock.ball(0,y+.24,0,1.06,.31,1.03,grass(0,0),1);
   if(live){
    seedling.rod([0,0,0],[0,h,0],.086,.04,'#679532');
    for(let j=0;j<5;j++){
     const a=j*2.4,k=.47+j*.113;
     seedling.ball(cos(a)*.39,h*k,sin(a)*.39,.5,.23,.31,tint(grass(0,0),1.35),1,.065,cos(a)*(.57-wither));
    }
   }else{
    seedling.ball(0,0,0,.38,.52,.38,'#ff9e20',2);
    seedling.rod([0,-.19,0],[0,-.63,0],.32,0,'#d67b16',10);
    seedling.ball(0,.3,0,.46,.24,.46,'#a65926',1);
    for(let i=0;i<10;i++){
     const a=i*TAU/10;
     seedling.ball(cos(a)*.36,.26,sin(a)*.36,.115,.125,.115,'#ffd960');
    }
    seedling.rod([0,.44,0],[.15,.72,0],.07,.048,'#774328');
   }
   const o=seedling.mesh(mat,world);o.position.y=y+(live?.45:1.25);
   const light=glow(0,o.position.y+.1,.2,2.8);
   add(o,(o,t)=>{o.position.y=y+(live?.45:1.25+.11*sin(t*1.8));o.rotation.y=t*.35;light.scale.setScalar(2.9+.28*sin(t*2))});
   targets.push({i:-1,center:V(0,o.position.y,0),w:.8,h:1.32,obj:o});
  }
  for(const [i,[x,z]] of treeSpots.entries()){
   const b=new Batch(),y=ground(x,z),u=random(3213+i*321+sceneSeed);
   const dead=i>=stats.trees-stats.dead,rare=i<stats.gold||magic&&i%17===0;
   const treeH=(i===0?3.32:1.12+u()*1.26)*(z>1.5?.73:1)*(i>24?.75:1);
   const H=treeH*(1-wither*.12),W=H*(i===0?.41:.34);
   const pine=(theme===4||theme===0&&i%3===1||theme===3&&i%4===3);
   const trunk=tint('#794022',.67+u()*.54);
   const leaf=(n,k=1)=>tint(C(rare?['#ee7806','#ffb500','#ffea61'][n]:pal[2+n])
     .lerp(C('#e8a81b'),yellow*.72).lerp(C('#a26427'),wither*.72),k);
   const lean=(u()-.5)*W*.28;
   const root=[0,-.14,0],mid=[lean,H*.35,0];
   b.rod(root,mid,W*.15,W*.084,trunk,7);
   for(let j=0;j<4;j++)b.rod([0,.16,0],[W*.41*cos(j*1.58),-.06,W*.41*sin(j*1.58)],W*.12,.012,trunk,4);
   if(bamboo&&!dead&&!rare){
    for(let j=0;j<4;j++){
     const x=W*(u()-.5),z=W*(u()-.5),h=H*(.65+u()*.54);
     b.rod([x,-.13,z],[x,h,z],.052,.029,leaf(1),5);
     for(let k=2;k<7;k++){
      const y=h*k/7;
      b.rod([x,y,z],[x,y+.034,z],.06,.06,leaf(0),5);
      b.ball(x+(k%2?.14:-.14),y+.12,z,.26,.052,.08,leaf(k%3),0,.035,k%2?.6:-.6);
     }
    }
   }else if(pine&&!dead&&!rare){
    for(let j=0;j<4;j++){
     const y=H*(.19+.168*j),w=W*(1.05-.179*j);
     for(let k=0;k<11;k++){
      const a=k*TAU/11+j,beta=a+TAU/11;
      b.tri([lean+w*cos(a),y-.05*(k%2),w*sin(a)],[lean,y+H*.38,0],[lean+w*cos(beta),y-.05*((k+1)%2),w*sin(beta)],leaf(snow&&j>=2?2:j===3?1:0,.75+u()*.58+j*.12),[.02,.046,.02]);
     }
    }
   }else{
    b.rod(mid,[lean*1.35,H*.82,0],W*.094,W*.025,trunk,6);
    const branches=i===0?11:i<14?7:5;
    for(let j=0;j<branches;j++){
     const a=j*2.399+i,sz=W*(.45+u()*.26),reach=W*(.26+u()*.48);
     const y=H*(.45+.4*j/branches),p=[lean+reach*cos(a),y,reach*sin(a)];
     const elbow=[lean+reach*.71*cos(a),y-H*.14,reach*.7*sin(a)];
     b.rod([lean,y-H*.28,0],elbow,W*.064,W*.037,trunk,4);
     b.rod(elbow,p,W*.037,.008,trunk,4);
     if(dead){
      b.rod(elbow,[elbow[0]+.16,y+.12,elbow[2]-.12],.029,.006,trunk,4);
      continue;
     }
     const n=j<branches*.36?0:j<branches*.78?1:2;
     const D=sz*(1-wither*.46)*(damage>=28&&i%4===3?.76:1);
     if(trop&&!rare){
      b.ball(p[0],H*.78,p[2],D*1.6,D*.22,D*.65,leaf(n),1,.04,.25*cos(a));
     }else{
      b.ball(...p,D,D*.87,D*.94,leaf(n,.87+u()*.35),i===0||quality>0&&i<17?1:0,.033);
      if(i<22)for(let k=0;k<(quality===0?2:5);k++){
       b.ball(p[0]+D*.74*cos(k*2.43),y+D*.41,p[2]+D*.69*sin(k*2.43),D*.41,D*.44,D*.4,leaf(Math.min(2,n+1),.87+u()*.38),0,.053);
      }
     }
    }
   }
   if(rare&&!dead)glow(x,y+H*.76,z,W*3.4);
   grow(b,x,y,z,i,H,W,!dead);
  }
  if(xp>=1000){
   const blades=[660,1590,2600][quality],rn=random(sceneSeed+17);
   for(let i=0;i<blades;i++){
    const x=rn()*8.9-4.45,z=rn()*7.6-3.8;
    if(x*x+1.33*z*z>19.8||river&&Math.abs(x-xriver(z))<.83)continue;
    const y=ground(x,z)-.04,h=(.12+rn()*.22)*(1-wither*.6);
    const c=grass(x,z),tip=tint(c,1.5);
    for(let j=0;j<3;j++){
     const a=j*2+rn(),w=.055;
     plants.tri([x-w,y,z+w*.6],[x+w,y,z-w*.6],[x+h*cos(a)*.57,y+h,z+h*sin(a)*.59],[tint(c,.53),c,tip],[0,0,.058]);
    }
    if(i%6===0&&damage<45){
     const f=C(pal[5+i%2]),top=y+h+.09;
     plants.rod([x,y,z],[x,top,z],.012,.008,'#467829',3);
     for(let n=0;n<5;n++){
      const a=n*TAU/5;
      plants.tri([x,top,z],[x+.067*cos(a-.68),top+.046,z+.067*sin(a-.68)],[x+.067*cos(a+.68),top+.046,z+.067*sin(a+.68)],f,.022);
     }
    }
   }
  }
  if(xp>=20000&&damage<86){
   // Two foxes with articulated limbs on a short path along the front shore.
   for(let k=0;k<2;k++){
    const fox=new T.Group(),body=new Batch(),coat=snow?'#fffcf5':'#ed6726';
    world.add(fox);
    body.ball(0,.29,0,.34,.19,.156,coat,1);
    body.ball(.245,.44,0,.194,.18,.18,coat,1);
    body.ball(.38,.39,0,.135,.089,.103,'#fff2cd');
    body.ball(.484,.419,0,.048,.045,.044,'#301c20');
    for(const a of [-1,1]){
     body.rod([.216,.53,.12*a],[.175,.74,.156*a],.096,0,coat,4);
     body.ball(.352,.466,.121*a,.031,.03,.022,'#10202b');
    }
    body.ball(-.45,.32,0,.29,.109,.112,coat,1,-0,-.37);
    body.ball(-.66,.401,0,.106,.078,.079,'#fff6e5');
    body.mesh(mat,fox);
    const legs=[];
    for(let j=0;j<4;j++){
     const leg=new Batch();
     leg.rod([0,0,0],[0,-.251,0],.051,.031,'#452a22',5);
     const part=leg.mesh(mat,fox);
     part.position.set(j<2?-.14:.175,.24,j%2?.09:-.09);legs.push(part);
    }
    fox.scale.setScalar(k?.85:1.15);
    add(fox,(o,t)=>{
     const a=t*.39+k*PI,x=(k?2:-2)+.47*sin(a),z=2.67+.17*cos(a);
     o.position.set(x,ground(x,z)+.06,z);o.rotation.y=Math.atan2(.17*sin(a),.66*cos(a));
     legs.forEach((leg,j)=>leg.rotation.z=.41*sin(t*4.6+(j===0||j===3?0:PI)));
    });
   }
  }
  if(damage<68){
   for(let i=0;i<(river?11:xp>=2500?7:0);i++){
    const bird=i>=7,sz=bird?.21:.102;
    const g=new T.Group();world.add(g);
    const b=new Batch();
    const color=bird?'#f9faf1':i%2?'#ff8d19':'#85fcff';
    b.tri([0,0,0],[1,.14,.13],[.32,0,-.49],C(color));
    if(!bird)b.tri([0,0,0],[.68,0,-.46],[.34,0,-.79],C('#ffda79'));
    const l=b.mesh(bright,g,false),q=b.mesh(bright,g,false);q.scale.x=-1;
    g.scale.setScalar(sz);
    add(g,(o,t)=>{
     const a=t*(bird?.39:.54)+i*1.94,d=(bird?5.32:2.85)+.28*sin(t+i);
     o.position.set(cos(a)*d,(bird?3.74:1.57)+.37*sin(a*3+i),sin(a)*d*.83);
     o.rotation.y=-a;l.rotation.z=.82*sin(t*(bird?5:12)+i);q.rotation.z=-l.rotation.z;
    });
   }
  }
  for(const [j,k] of stats.relics.entries()){
   const a=1.5+j*1.04,x=3.84*cos(a),z=3.49*sin(a);
   const y=ground(x,z)+.5;
   spark.rod([x,y-.22,z],[x,y,z],0,.15,gemColors[k],6);
   spark.rod([x,y,z],[x,y+.31,z],.15,0,gemColors[k],6);
   glow(x,y,z,.76);
  }
  if(magic){
   for(let i=0;i<11;i++){
    const a=(i+.2)*TAU/11,d=4.47,x=d*cos(a),z=d*.85*sin(a),y=ground(x,z);
    const color=i%2?'#66fff8':'#ffc3ff';
    spark.rod([x,y,z],[x,y+.33,z],.08,.165,color,5);
    spark.rod([x,y+.33,z],[x,y+.79,z],.165,0,color,5);glow(x,y+.4,z,1.47);
   }
  }
  const marks=shadows.mesh(shadeMat,world,false);
  marks.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  if(grove.pos.length){
   const woods=grove.mesh(mat,world);
   for(const t of targets)if(!t.obj)t.obj=woods;
  }
  rock.mesh(mat,world);plants.mesh(mat,world,false);spark.mesh(bright,world,false);
  if(river)water.mesh(bright,world,false);
  for(let i=0;i<9;i++){
   const b=new Batch();
   for(let j=0;j<7;j++){
    const h=.33+r()*.73;
    b.ball(r()*3-1.5,j*.032,r(),h*1.6,h*.69,h,'#ffffff',1);
   }
   const cloud=b.mesh(atmosphere,world,false);
   cloud.receiveShadow=false;
   const y=i%2?-3.4-r()*1.9:3.37+r()*2.43;
   add(cloud,(o,t)=>{const a=i*2.4+t*.014,x=11*sin(a),z=-9+cos(a)*2.9;
     o.position.set(x*cos(theta)+z*sin(theta),y,z*cos(theta)-x*sin(theta))});
  }
  // One dynamic points buffer per effect, including the completion burst.
  function motes(n,color,size,kind){
   const g=new T.BufferGeometry(),array=new Float32Array(n*3);
   g.setAttribute('position',new T.Float32BufferAttribute(array,3));
   const m=new T.PointsMaterial({color,size,transparent:true,depthWrite:false,map:kind==='rain'||kind==='leaves'?null:soft,blending:kind==='leaves'?T.NormalBlending:T.AdditiveBlending});
   const o=new T.Points(g,m);o.frustumCulled=false;o.userData.own=true;world.add(o);
   const data=Array.from({length:n},()=>[r(),r(),r()]);
   add(o,(obj,t)=>{
    const burst=kind==='burst',p=(t-burstStart)/2.2;
    if(burst&&p>1){obj.visible=false;return}
    obj.visible=true;
    m.opacity=burst?clamp((1-p)*2):kind==='rain'?.59:.95;
    for(let i=0;i<n;i++){
     const [a,b,c]=data[i],s=TAU*a,k=3*i;
     if(burst){
      array[k]=burstPos.x+cos(s)*p*3*b;array[k+1]=burstPos.y+p*(2+5*c)-p*p*4;array[k+2]=burstPos.z+sin(s)*p*3*b;
     }else if(kind==='rain'){
      array[k]=(a-.5)*11;array[k+1]=((b+t*.9)%1)*-8+6;array[k+2]=(c-.5)*10;
     }else if(kind==='leaves'){
      const tree=treeSpots[i%treeSpots.length];
      array[k]=tree[0]+.42*sin(s+t);array[k+1]=2.65-2.44*((b+t*.18)%1);array[k+2]=tree[1]+.51*cos(t+c*4);
     }else{
      const d=xp<500?.57+1.29*b:1+3.99*b;
      array[k]=sin(s+t*.13)*d;array[k+1]=.56+2.05*c+.32*sin(2*t+17*b);array[k+2]=cos(s+t*.13)*d;
     }
    }
    g.attributes.position.needsUpdate=true;
   });
  }
  if((weather.day<.58||xp<500||magic)&&damage<85)motes(xp<500?26:62,'#ffe762',.184,'fireflies');
  if(rain)motes(quality===0?130:320,'#c2f5ff',.052,'rain');
  if(treeSpots.length&&damage>=17&&damage<90)motes(29,'#ec9639',.074,'leaves');
  motes(72,'#ffd735',.32,'burst');
  if(magic||xp<500)for(let i=0;i<6;i++){
   const a=i*TAU/6,d=xp<500?1.41:4;
   const o=glow(0,0,0,.45);
   add(o,(o,t)=>o.position.set(d*cos(a+.18*t),1.24+.48*sin(t+a),d*sin(a+.18*t)));
  }
  const model=targetsByIndex.at(-1);
  burstPos=model?.position.clone().add(V(0,.65,0))||V(0,1,0);
  const target=targets.at(-1);
  if(target)add(target.obj,(o,t)=>{
   const p=clamp((t-burstStart)/1.18);
   o.scale.setScalar(1+.24*sin(p*PI)-amp*(1-p)**3);
  });
 }
 function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  width=w;height=h;
  const pixelRatio=Math.min(devicePixelRatio,[1.05,1.65,2.1][quality],Math.sqrt([340000,740000,1500000][quality]/(width*height)));
  if(renderer.getPixelRatio()!==pixelRatio)renderer.setPixelRatio(pixelRatio);
  if(canvas.width!==Math.floor(w*pixelRatio)||canvas.height!==Math.floor(h*pixelRatio))renderer.setSize(w,h,false);
  camera.aspect=w/h;camera.updateProjectionMatrix();skyUniforms.ratio.value=w/h;
  frame();
 }
 function frame(){
  if(!world||!width||!height||document.hidden||!canvas.isConnected)return;
  const dist=Math.max(17.6,18.35/camera.aspect)/zoom;
  const cx=pan*cos(theta),cz=-pan*sin(theta);
  camera.position.set(cx+dist*cos(phi)*sin(theta),base+panY+dist*sin(phi),cz+dist*cos(phi)*cos(theta));
  camera.lookAt(cx,base+panY,cz);
  wind.value=time;skyUniforms.clock.value=time;skyUniforms.az.value=theta;
  for(const fn of anim)fn(time);
  renderer.render(scene,camera);frames++;
 }
 function run(ts){
  loop=0;
  if(!visible||document.hidden||!canvas.isConnected)return;
  const rate=pointer.size?45:config?.battery?10:reduced?6:[20,30,45][quality];
  if(!last||ts-last>=1000/rate-1){
   if(!reduced||time-burstStart<2.3)time+=Math.min(.11,(ts-last)/1000);
   last=ts;frame();
  }
  if(!reduced||pointer.size||time-burstStart<2.3)loop=requestAnimationFrame(run);
 }
 function active(on){
  visible=on;
  if(!on){cancelAnimationFrame(loop);loop=0;last=0;pointer.clear()}
  else if(!loop)loop=requestAnimationFrame(run);
 }
 function show(data,options,island,burst=false){
  stats=data;config=options;reduced=options.reduced;quality=options.battery?0:options.quality;
  idx=island;theme=idx?1+(idx-1)%5:0;
  sceneSeed=826+idx*931;
  weather=weatherAt(stats.at);
  const key=[idx,quality,stats.trees,stats.dead,stats.gold,stats.relics.join(),stats.xp<500?stats.xp:stats.xp<1000?500:stats.xp<2500?1000:stats.xp<5000?2500:stats.xp<10000?5000:stats.xp<20000?10000:stats.xp<50000?20000:50000,
   Math.floor(stats.damage),stats.rain,weather.showers,weather.day<.58].join('/');
  const oldCount=targets.length;
  base=stats.xp<500?-.14:stats.xp<10000?.05:.28;
  sunCycle();
  if(worldKey!==key){worldKey=key;rebuild()}
  if(burst&&!reduced){burstStart=time;amp=targets.length>oldCount?.92:.16}
  resize();active(visible);
 }
 function pick(e){
  const rect=canvas.getBoundingClientRect();
  ray.setFromCamera({x:(e.clientX-rect.left)*2/width-1,y:1-(e.clientY-rect.top)*2/height},camera);
  const hits=ray.intersectObjects([...new Set(targets.map(t=>t.obj))],false);
  let match=targets.find(t=>t.obj===hits[0]?.object && (t.i===-1||t.start===t.end||hits[0].faceIndex>=t.start&&hits[0].faceIndex<t.end));
  if(!match){
   let score=Infinity;
   for(const t of targets){
    const d=ray.ray.distanceToPoint(t.center);
    if(d<Math.max(.21,t.w*.72)&&d<score){score=d;match=t}
   }
  }
  if(match)onPick(match);
 }
 let drag=0,pinch=0;
 canvas.onpointerdown=e=>{
  if(!pointer.size)drag=0;
  pointer.set(e.pointerId,[e.clientX,e.clientY]);
  if(pointer.size>1)drag=80;
  canvas.setPointerCapture(e.pointerId);pinch=0;active(visible);
 };
 canvas.onpointermove=e=>{
  const prev=pointer.get(e.pointerId);if(!prev)return;
  const dx=e.clientX-prev[0],dy=e.clientY-prev[1];
  drag+=Math.abs(dx)+Math.abs(dy);pointer.set(e.pointerId,[e.clientX,e.clientY]);
  if(pointer.size===1){
   theta-=dx*.012;phi=clamp(phi+dy*.008,.12,1.36);
  }else{
   const [a,b]=[...pointer.values()],dist=Math.hypot(a[0]-b[0],a[1]-b[1]);
   if(pinch>0)zoom=clamp(zoom*dist/pinch,.75,4.7);
   pinch=dist;pan=clamp(pan-dx*5/(width*zoom),-4,4);panY=clamp(panY+dy*5/(width*zoom),-2,3);
  }
 };
 canvas.onpointerup=e=>{if(pointer.has(e.pointerId)&&drag<9)pick(e);pointer.delete(e.pointerId);pinch=0;frame()};
 canvas.onpointercancel=canvas.onlostpointercapture=e=>pointer.delete(e.pointerId);
 canvas.onwheel=e=>{if(!canvas.closest('.exploring'))return;e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.0015),.75,4.7);frame()};
 canvas.addEventListener('webglcontextrestored',()=>{
  renderer.shadowMap.needsUpdate=true;resize();active(visible);
 });
 const ro=new ResizeObserver(resize);ro.observe(canvas);
 return {show,active,resize,zoom(d){
  if(!d){theta=.32;phi=.43;zoom=1;pan=panY=0}
  else zoom=clamp(zoom*(d>0?1.3:1/1.3),.75,4.7);
  frame();
 },capture(){frame();return canvas.toDataURL('image/jpeg',.93)},
 info(){return {frames,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,targets:targets.map(t=>t.center.clone().project(camera).toArray())}}};
}
