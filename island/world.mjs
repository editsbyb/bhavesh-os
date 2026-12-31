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
 frond(p,w,h,a,bend,tone,pine=false){
  this.uv ||= [];
  while(this.uv.length<this.pos.length/3*2)this.uv.push(0,0);
  const v=(d,t)=>[p[0]+d*w*cos(a)-t*h*bend*sin(a),p[1]+t*h,p[2]+d*w*sin(a)+t*h*bend*cos(a)];
  const l=v(-1,-.5),r=v(1,-.5),u=v(1,1),q=v(-1,1);
  const base=tint(tone,.77),tip=tint(tone,1.38);
  this.tri(l,r,u,[base,base,tip],[.014,.014,.047]);
  this.tri(l,u,q,[base,tip,tip],[.014,.047,.047]);
  const x=pine?.505:.005;
  this.uv.push(x,.072,x+.49,.072,x+.49,1,x,.072,x+.49,1,x,1);
 }
 mesh(mat,parent,cast=true){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(this.cols,3));
  g.setAttribute('sway',new T.Float32BufferAttribute(this.flex,1));
  if(this.uv){
   while(this.uv.length<this.pos.length/3*2)this.uv.push(0,0);
   g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));
  }
  g.computeVertexNormals();
  const obj=new T.Mesh(g,mat);obj.castShadow=cast;obj.receiveShadow=true;
  parent.add(obj);return obj;
 }
}
// Small, generated cutouts let the light through between individual leaves.
// Branches point in different directions in 3D. The same buffers serve picking.
function leafTexture(){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
 const ctx=canvas.getContext('2d'),rng=random(5832);
 ctx.fillStyle='white';ctx.fillRect(0,238,18,18);
 function stroke(x,y,u,v,w){
  ctx.strokeStyle='#8c8c8c';ctx.lineWidth=w;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
 }
 for(let n=0;n<2;n++){
  const ox=n*256+128;
  stroke(ox,246,ox,31,2);
  for(let j=0;j<46;j++){
   const t=(j+1)/47,side=j%2?1:-1;
   const len=n?100*(1-.56*t):96*pow(sin(t*PI),.48);
   const x=ox+side*(len*(.5+rng()*.48)),y=224-165*t-(n?-1:1)*rng()*26;
   stroke(ox,232-157*t,x,y,1);
   for(let k=0;k<25;k++){
    const f=rng(),u=mix(ox,x,f)+(rng()-.5)*18,v=mix(232-157*t,y,f)+(rng()-.5)*29;
    const shade=Math.round(115+140*rng());
    ctx.fillStyle='rgb('+shade+','+shade+','+shade+')';
    ctx.beginPath();
    ctx.ellipse(u,v,n?8+rng()*9:4+rng()*7,n?1.8:1.6+rng()*2.2,n?side*(.28+rng()*.63):rng()*PI,0,TAU);
    ctx.fill();
   }
  }
 }
 return new T.CanvasTexture(canvas);
}
function softTexture(){
 const c=document.createElement('canvas');c.width=c.height=96;
 const ctx=c.getContext('2d'),g=ctx.createRadialGradient(48,48,0,48,48,48);
 for(const [p,a] of [[0,1],[.12,.7],[.37,.32],[.72,.07],[1,0]])g.addColorStop(p,'rgba(255,255,255,'+a+')');
 ctx.fillStyle=g;ctx.fillRect(0,0,96,96);return new T.CanvasTexture(c);
}
// Build a seamless heightfield once. Each skyline texel stores range, lighting,
// snow and coverage. All colours and haze still respond to the local clock.
function landscape(){
 const W=2048,H=320,rgba=new Uint8Array(W*H*4);
 const next=random(124);
 const heights=new Float32Array(W);
 function profile(scale){
  const a=new Float32Array(W);
  for(let span=scale;span>=1;span>>=1){
   const strength=Math.pow(span/scale,.76);
   let left=next()-.5,first=left;
   for(let x=0;x<W;x+=span){
    const right=x+span===W?first:next()-.5;
    for(let j=0;j<span;j++)a[x+j]+=strength*mix(left,right,j/span);
    left=right;
   }
  }
  return a;
 }
 for(let layer=0;layer<3;layer++){
  const peaks=profile(128),near=profile(64),fold=profile(32);
  const ridge=[.57,.46,.344][layer];
  const bottom=new Int16Array(W);
  for(let z=0;z<=83;z++){
   const t=Math.min(z/82,1);
   for(let x=0;x<W;x++){
    const warp=x+Math.round(t*fold[x]*30+t*39);
    heights[x]=(ridge+peaks[warp&2047]*.247+near[(warp-z)&2047]*.044
       +fold[(warp+z)&2047]*.026-.295*t)*H/.74;
    if(layer===2&&z===0)heights[x]+=next()*4;
   }
   for(let x=0;x<W;x++){
    const h=z===83?0:Math.round(heights[x]),prev=bottom[x];
    const slope=(heights[(x+2)&2047]-heights[(x-2)&2047])*.65;
    const light=clamp(.53+slope*.115+fold[x]*.2);
    for(let y=z?h:Math.max(0,h-1);y<(z?prev:h+1);y++){
     if(y<0||y>=H)continue;
     const ptr=(y*W+x)*4;
     rgba[ptr]=Math.round(255*(layer+t)/3);
     rgba[ptr+1]=255*clamp(light+next()*.12-.06);
     rgba[ptr+2]=255*clamp((y/H-.735)*8+next()*.53-Math.abs(slope)*.18+fold[x]*.78);
     rgba[ptr+3]=255;
    }
    bottom[x]=h;
   }
  }
 }
 function texture(data,w,h){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(data.buffer),w,h),0,0);
  const map=new T.CanvasTexture(canvas);
  map.flipY=false;
  // RepeatWrapping (1000) is absent from the tree-shaken Three.js exports.
  if(w===256)map.wrapS=map.wrapT=1000;
  return map;
 }
 const field=texture(rgba,W,H);
 // Tileable noise in three frequency bands for rolling clouds and lunar relief.
 const pixels=new Uint8Array(256*256*4);
 for(let c=0;c<3;c++){
  const span=32>>c,grid=256/span,values=Array.from({length:grid*grid},next);
  const sample=(x,y)=>values[(y%grid)*grid+(x%grid)];
  const fade=f=>f*f*(3-2*f);
  for(let j=0;j<256;j++)for(let i=0;i<256;i++){
   const a=Math.floor(i/span),b=Math.floor(j/span),u=fade(i%span/span),v=fade(j%span/span);
   pixels[(j*256+i)*4+c]=255*mix(mix(sample(a,b),sample(a+1,b),u),mix(sample(a,b+1),sample(a+1,b+1),u),v);
  }
 }
 for(let i=3;i<pixels.length;i+=4)pixels[i]=255;
 const noise=texture(pixels,256,256);
 return {ridge:{value:field},noiseMap:{value:noise}};
}
const themes=[
 ['#51833c','#b3c269','#175035','#458231','#a8cb4b','#ffce69','#ed94b8'],
 ['#78b692','#d2de91','#e45d89','#ff90b0','#ffd4d4','#fff4e2','#ffa5cc'],
 ['#6ab646','#c8e959','#008766','#14b957','#77df33','#ff643a','#fff6b7'],
 ['#be9141','#ffcd54','#b42816','#f45612','#ffb712','#ffd27c','#ffe28f'],
 ['#b2dded','#f5feff','#1c5c72','#408795','#cbf3ff','#91dafe','#f0fcff'],
 ['#739e50','#cde75a','#236536','#5baf39','#c0e361','#ffe34c','#e3efb8']
];
const gemColors=['#ffb338','#e1eaff','#26edcc','#ad71ff','#ff84b4','#93ef62'];
const weatherAt=time=>{
 const d=new Date(time),hour=d.getHours()+d.getMinutes()/60;
 const height=sin((hour-6)*PI/12),fade=clamp((height+.31)*1.95);
 const day=fade*fade*(3-2*fade);
 const gold=pow(clamp(1-Math.abs(height-.02)*1.93),1.4);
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
 const skyUniforms={...landscape(),phase:{value:0},day:{value:1},gold:{value:0},gray:{value:0},clock:{value:0},ratio:{value:1},az:{value:0}};
 const skyMat=new T.ShaderMaterial({depthTest:true,depthWrite:false,uniforms:skyUniforms,
 vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}`,
 fragmentShader:`
 varying vec2 v;
 uniform float day,gold,gray,clock,ratio,az,phase;
 uniform sampler2D ridge,noiseMap;
 float hash(vec2 p){return fract(sin(dot(p,vec2(23.7,73.5)))*43758.54);}
 float noiseAt(vec2 p){return dot(texture2D(noiseMap,p),vec4(.54,.29,.17,0.));}
 void main(){
  vec2 p=vec2((v.x-.5)*ratio,v.y);
  float x=p.x+az*.61;
  vec3 zenith=mix(vec3(.012,.024,.071),vec3(.09,.40,.74),day);
  vec3 horizon=mix(vec3(.29,.40,.64),vec3(.93,.969,1.),day);
  zenith=mix(zenith,vec3(.19,.19,.44),gold*.82);
  horizon=mix(horizon,vec3(1.,.61,.34),gold);
  vec3 mist=mix(vec3(.046,.109,.199),vec3(.59,.78,.88),day);
  mist=mix(mist,vec3(.54,.39,.50),gold*.91);
  float altitude=smoothstep(.41,1.05,p.y);
  vec3 col=mix(horizon,zenith,altitude);
  col+=gold*vec3(.28,.044,.066)*exp(-abs(p.y-.69)*9.);
  vec2 starUV=vec2(x,p.y)*104.;
  float id=hash(floor(starUV));
  col+=step(.82,id)*(1.-day)*(.7+.3*sin(clock+60.*id))*(1.-smoothstep(.0,.048+id*.043,length(fract(starUV)-.5)));
  // Sun and moon have separate trajectories, with both fading in twilight.
  for(int i=0;i<2;i++){
   bool moon=i==1;
   float orbit=moon?-phase:phase;
   float vis=moon?1.-smoothstep(.05,.57,day):smoothstep(.17,.63,day);
   vec2 center=vec2((.24*orbit-.012*(1.-orbit*orbit)+.028*sin(az))*min(1.65,ratio),.855-.143*orbit*orbit);
   vec2 d=p-center;
   float dist=length(d);
   vec3 light=moon?vec3(.55,.71,.93):mix(vec3(1.,.9,.59),vec3(1.,.51,.14),gold);
   col+=light*(moon?.51:.37)*vis*(exp(-dist*5.4)+exp(-dist*19.));
   float radius=moon?.039:.032+gold*.01;
   vec3 disk=vec3(1.,1.,.968);
   if(moon && dist<radius+.003){
    vec2 uv=d/radius;
    vec3 n=vec3(uv,sqrt(max(0.,1.-dot(uv,uv))));
    float relief=noiseAt(uv*.39+.42)+.24*noiseAt(uv*1.5);
    disk=mix(vec3(.53,.67,.83),vec3(1.,1.,.97),smoothstep(.18,.89,relief));
    disk*=.70+.45*max(0.,dot(n,vec3(-.46,.43,.82)));
   }
   col=mix(col,disk,vis*(1.-smoothstep(radius-.001,radius+.001,dist)));
  }
  vec2 uv=vec2(x*.52-clock*.003,p.y*1.65);
  float billow=noiseAt(uv)+.21*noiseAt(uv*3.13+.008*clock);
  billow+=.14*(noiseAt(uv*7.26)-.5);
  float cloud=smoothstep(.59,.96,billow+gray*.28);
  vec3 vapour=mix(vec3(.25,.30,.49),vec3(1.,.984,.96),day);
  vapour=mix(vapour,vec3(1.,.65,.48),gold*.76);
  col=mix(col,vapour,cloud*(.4+.36*day));
  if(p.y<.74){
   vec4 terrain=texture2D(ridge,vec2(fract(x/3.8327434+.36),p.y/.74));
   float z=terrain.r;
   float shine=mix(terrain.g,1.-terrain.g,smoothstep(-.4,.4,phase));
   vec3 stone=mix(vec3(.19,.295,.42),vec3(.034,.21,.209),smoothstep(.2,.78,z));
   stone=mix(stone,vec3(.88,.94,1.),terrain.b);
   stone*=.45+.63*shine;
   stone*=mix(vec3(.22,.35,.56),vec3(1.),day);
   stone+=vec3(.56,.24,.11)*gold*shine*(1.-z);
   float aerial=clamp(.42-.34*z+max(0.,.45-p.y)*.96,.11,.94);
   vec3 crag=mix(stone,horizon,aerial);
   crag=mix(crag,mist,.45*(1.-smoothstep(.1,.35,p.y)));
   col=mix(col,crag,terrain.a);
   float valley=smoothstep(.12,.49,p.y+.124*(billow-.5));
   col=mix(mist,col,valley);
   float cotton=noiseAt(uv*vec2(1.05,.56)+.003*clock)+.24*noiseAt(uv*3.2);
   col=mix(col,horizon,(1.-valley)*(.11+.86*smoothstep(.46,.94,cotton)));
   col+=vec3(.12,.21,.29)*exp(-abs(.265-p.y)*13.)*cloud;
  }
  col=mix(col,vec3(.42,.49,.57)*(.43+.57*day),gray*.68);
  gl_FragColor=vec4(col+.012*(hash(floor(gl_FragCoord.xy))-.5),1.);
 }`});
 const sky=new T.Mesh(new T.PlaneGeometry(2,2),skyMat);sky.frustumCulled=false;sky.renderOrder=999;scene.add(sky);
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
 // Directional rock grain, soil and bark sampled from the same periodic noise
 // as the sky. No external textures or per-frame uploads.
 const foliage=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map:leafTexture(),alphaTest:.30});
 function textureSurface(s){
  s.uniforms.strata=skyUniforms.noiseMap;
  s.vertexShader='varying vec3 localPoint;varying vec3 localN;\n'+s.vertexShader.replace('#include <project_vertex>',`
  localPoint=position;localN=normal;
  #include <project_vertex>`);
  s.fragmentShader='uniform sampler2D strata; varying vec3 localPoint; varying vec3 localN;\n'+s.fragmentShader.replace('#include <color_fragment>',`
  #include <color_fragment>
  vec3 coord=localPoint;
  vec3 norm=abs(normalize(localN));
  vec2 p=norm.y>.69?coord.xz:norm.x>norm.z?coord.zy:coord.xy;
  #ifdef USE_MAP
    p*=vec2(4.9,.56);
  #else
    p*=vec2(1.03,.63);
  #endif
  vec3 grit=texture2D(strata,p*.53).rgb;
  vec3 fine=texture2D(strata,p*2.44+.038*grit.xy).rgb;
  float grain=dot(grit+fine,vec3(.28,.19,.22))+.31;
  float cuts=smoothstep(.01,.128,abs(grit.x+.14*fine.y-.56));
  #ifdef USE_MAP
    diffuseColor.rgb*=.53+.58*grain;
    if(vMapUv.x<.001)diffuseColor.rgb*=.35+.69*cuts;
    else diffuseColor.rgb*=.45+fine.b*.59+fine.g*.46;
  #else
    diffuseColor.rgb*=grain*mix(.59+.41*cuts,1.,smoothstep(.54,.92,norm.y));
    if(coord.y<-.29)diffuseColor.rgb*=mix(vec3(.31,.52,.77),vec3(.75,.84,.92),fine.g);
  #endif
  `);
 }
 const applyWind=mat.onBeforeCompile;
 mat.onBeforeCompile=foliage.onBeforeCompile=s=>{
  applyWind(s);textureSurface(s);
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
  #ifdef USE_MAP
    if(vMapUv.y>.04){
     // Transmitted light warms the edges of golden canopies at night.
     float amber=smoothstep(.33,.77,vColor.r-vColor.b);
     vec3 leafGlow=mix(vec3(.09,.13,.16),vec3(.96,.68,.24),amber);
     outgoingLight+=diffuseColor.rgb*leafGlow*(.3+vMapUv.y*.57);
    }
  #endif
  #include <opaque_fragment>`);
 };
 const waterMat=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,uniforms:{...skyUniforms,t:wind},
 vertexShader:`varying vec3 worldPoint;varying vec3 N;
 void main(){worldPoint=position;N=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 worldPoint;varying vec3 N;uniform sampler2D noiseMap;uniform float t,day;
 void main(){
  vec3 p=worldPoint;
  bool falling=abs(N.y)<.98;
  vec2 uv=falling?vec2(p.x*.87,p.y*.075+t*.29):vec2(p.x*.57,p.z*1.31-t*.65);
  vec4 ripple=texture2D(noiseMap,uv);
  vec4 fine=texture2D(noiseMap,uv*vec2(1.87,2.44)+.029*ripple.xy);
  float streak=.29*ripple.r+.22*ripple.g+.21*fine.r+.28*fine.b;
  vec3 deep=mix(vec3(.012,.49,.55),vec3(.06,.61,.68),day);
  vec3 aqua=mix(vec3(.07,.93,.94),vec3(.33,.895,.94),day);
  vec3 color=mix(deep,aqua,smoothstep(.2,.9,streak));
  if(falling){
   color*=.81+.18*ripple.b;
   float strand=smoothstep(.39,.82,streak+.06*fine.b);
   color=mix(color,vec3(.82,.97,1.),strand*.86);
  }else{
   color=mix(color,vec3(.91,1.,1.),smoothstep(.665,.86,streak));
   float edge=abs(p.x-(.68*sin(p.z*1.04-.35)-.18));
   color*=1.-.35*smoothstep(.32,.79,edge);
  }
  gl_FragColor=vec4(color,smoothstep(-3.73,-2.83,p.y+.27*(fine.g-.5)));
 }`});
 const mistMap=(()=>{
  const c=document.createElement('canvas');c.width=c.height=256;
  const ctx=c.getContext('2d'),rng=random(248);
  for(let i=0;i<330;i++){
   const a=rng()*TAU,d=rng()*97,x=128+d*cos(a),y=128+d*sin(a);
   const g=ctx.createRadialGradient(x,y,0,x,y,7+rng()*28);
   g.addColorStop(0,'rgba(255,255,255,.22)');g.addColorStop(1,'rgba(255,255,255,0)');
   ctx.fillStyle=g;ctx.fillRect(x-36,y-36,72,72);
  }
  return new T.CanvasTexture(c);
 })();
 const sprayMat=new T.SpriteMaterial({map:mistMap,blending:T.AdditiveBlending,transparent:true,depthWrite:false,color:0x78defa,opacity:.29});
 const bright=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});

 const haloMat=new T.SpriteMaterial({map:soft,blending:T.AdditiveBlending,depthWrite:false,color:0xffcc60});
 const shadeMat=new T.MeshBasicMaterial({map:soft,color:0x162032,transparent:true,depthWrite:false,opacity:.72});

 let world,config,stats,idx=0,quality=1,sceneSeed,theme;
 let anim=[],targets=[],theta=.32,phi=.365,zoom=1,pan=0,panY=0,base=0,amp=0;
 let liveCamera,flyBy=0;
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
  const phase=sin((hour-12)*PI/12);
  skyUniforms.phase.value=phase;
  hemi.color.set('#9cb9ff').lerp(C('#fffaf0'),day);
  hemi.groundColor.set('#546a9e').lerp(C('#eda176'),day);
  hemi.intensity=1.32+.48*day+gray*.4;
  sun.color.set('#a0c2ff').lerp(C('#fff1bc'),day).lerp(C('#ffac57'),gold*.62);
  sun.intensity=(1.5+day*1.19)*(1-gray*.55);
  sun.position.set(phase*13*(day*2-1),14-9*gold,6.5);
  scene.fog=new T.FogExp2(C('#526eb0').lerp(C('#cde3f0'),day).lerp(C('#ffaf87'),gold*.7),.004+gray*.009+(misty?.007:0));
  renderer.shadowMap.enabled=quality>0;
  const size=quality===2?1024:512;
  if(sun.shadow.mapSize.x!==size){sun.shadow.mapSize.set(size,size);sun.shadow.map?.dispose();sun.shadow.map=null}
  renderer.shadowMap.needsUpdate=true;
 }
 function rebuild(){
  cleanup();world=new T.Group();scene.add(world);
  const {stage,damage}=stats,dry=clamp(damage/93),wither=clamp((damage-23)/56),yellow=clamp((damage-11)/45);
  const snow=theme===4,trop=theme===2,bamboo=theme===5,magic=stage>=50000;
  const pal=themes[theme],random1=random(sceneSeed),r=random1;
  const river=stage>=5000,falls=stage>=10000;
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
  const rockTone=C('#515968').lerp(C('#997366'),dry);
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
    if(j===2)color.lerp(C('#46423d'),.36);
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
  // Broken rock faces and thin hanging roots on the underside.
  const cliff=random(745+idx);
  for(let i=0;i<(quality?175:72);i++){
   const a=cliff()*TAU,d=cliff(),w=.12+cliff()*.32,reach=4.53-2.93*d;
   const x=reach*cos(a),z=reach*.87*sin(a),y=-.38-2.03*d;
   const tip=[x*.93,y-.59-cliff()*.93,z*.93];
   rock.rod([x,y,z],tip,w,.017,tint(rockTone,.55+cliff()*.79),5);
   if(d<.39){
    const base=[x*1.013,y,z*1.013];
    plants.rod(base,[base[0],tip[1]-.4,base[2]],.024,.004,'#363f26',3,.023);
   }
  }
  if(falls){
   for(const [x,z,sz,h] of [[-2.32,-2.13,1.56,4.06],[1.68,-2.45,1.62,5.24],[.42,-2.81,1.22,2.5],[2.95,-1.25,1,1.75],[-1.16,-2.62,1.26,1.78]]){
    const sides=quality?26:16,rings=quality?12:8;
    const bevel=random(Math.floor(357*h));
    const folds=Array.from({length:sides},()=>bevel()*.36+.74);
    let previous;
    for(let band=0;band<=rings;band++){
     const row=[],t=band/rings;
     for(let k=0;k<sides;k++){
      const a=TAU*k/sides+.17*t;
      const radius=sz*pow(1-t,.84)*folds[k]*(.94+bevel()*.13);
      const dy=band===rings?1:t+(.5-bevel())*.11;
      const vertex=[x+radius*cos(a)+.26*t+.09*sin(t*6),h*dy,z+radius*sin(a)-.11*t];
      const dust=clamp((dy-(snow?.32:.64)+.09*sin(a*6)+.12*(bevel()-.5))*9);
      const color=C('#536368').lerp(C('#9f9686'),t*.68).lerp(C('#f5faff'),dust);
      row.push([vertex,color.multiplyScalar(.73+.27*folds[k])]);
     }
     if(previous)for(let k=0;k<sides;k++){
      const n=(k+1)%sides,[a,A]=previous[k],[b,B]=previous[n],[c,C0]=row[k],[d,D]=row[n];
      rock.tri(a,c,b,[A,C0,B]);
      if(band<rings)rock.tri(b,c,d,[B,C0,D]);
     }
     previous=row;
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
   const sea=C('#23687d').lerp(C('#34b8b3'),weather.day).lerp(C('#397474'),atten);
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
      const a=x-w+2*w*j/15,b=a+2*w/15+.001,h=to-r()*.23;
      const crest=sea.clone().lerp(C('#c5edf1'),.29+r()*.41);
      const spray=C('#bbdfef').lerp(C('#fffdfa'),weather.day*.48);
      const corner=(n,t)=>[n,mix(from,h,t*t),z+t*.46];
      for(let step=0;step<7;step++){
       const t=step/7,u=(step+1)/7,A=crest.clone().lerp(spray,t*t),B=crest.clone().lerp(spray,u*u);
       water.tri(corner(a,t),corner(a,u),corner(b,t),[A,B,A]);
       water.tri(corner(b,u),corner(a,u),corner(b,t),[B,B,A]);
      }
     }
     for(let j=0;j<(quality?10:5);j++){
      const puff=new T.Sprite(sprayMat);world.add(puff);
      add(puff,(o,t)=>{
       const life=(t*.34+j*.37)%1;
       o.position.set(x+w*sin(j*4.92)*(.65+.86*life),to-.16+life*.61,z+.48+.42*cos(j));
       o.scale.setScalar((z<0?1.21:2.65)*Math.sin(life*PI));
      });
     }
     const glint=glow(x,to,z+.35,2.4);glint.material=sprayMat;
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
    obj=b.mesh(b.uv?foliage:mat,world);obj.position.set(x,y,z);targetsByIndex.push(obj);
   }else{
    if(b.uv){
     grove.uv ||= [];
     while(grove.uv.length<grove.pos.length/3*2)grove.uv.push(0,0);
     for(const coord of b.uv)grove.uv.push(coord);
    }
    for(let j=0;j<b.pos.length;j+=3)grove.pos.push(x+b.pos[j],y+b.pos[j+1],z+b.pos[j+2]);
    for(const c of b.cols)grove.cols.push(c);
    for(const f of b.flex)grove.flex.push(f);
   }
   const center=V(x,y+h*.59,z);
   targets.push({i,center,w,h,alive,obj,start,end:grove.pos.length/9});
   shade(x,y,z,w*.94);
  }
  if(stats.dormant)treeSpots[0]=[0,0];
  if(stage<500&&!stats.dormant){
   const seedling=new Batch();
   const y=ground(0,0);
   const live=stage>=100;
   const h=live?.69+(stage-100)/437:.72+stage*.002;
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
    const stem=t=>[.11*sin(t*4),h*t,.045*sin(t*6)];
    for(let l=0;l<12;l++)seedling.rod(stem(l/12),stem((l+1)/12),.065-l*.003,.062-l*.003,'#65933b',8);
    // Curved leaf blades with a raised midrib, secondary veins and curled tips.
    const tintBase=C('#17734a').lerp(C('#aa672d'),wither);
    const tipLight=C('#c7ee68').lerp(C('#d9a848'),yellow);
    for(let j=0;j<6;j++){
     const a=j*2.4+.23,cs=cos(a),sn=sin(a);
     const base=stem(.31+.134*j),length=(1.08-j*.068)*(.56+clamp((stage-100)/400)*.44);
     const blade=(t,side)=>{
      const breadth=pow(Math.max(0,sin(t*PI)),.79)*length*.328;
      const out=length*t*(1-j*.051);
      return [base[0]+cs*out-sn*breadth*side,
       base[1]+length*(sin(t*PI)*.255+t*(j*.143+.09-wither*.48))-.25*breadth*Math.abs(side)+side*.06*sin(t*4),
       base[2]+sn*out+cs*breadth*side];
     };
     for(let l=0;l<14;l++){
      const t=l/14,u=(l+1)/14,m=blade(t,0),end=blade(u,0);
      const colour=tintBase.clone().lerp(tipLight,.06+j*.054+t*.32);
      const vein=colour.clone().lerp(tipLight,.52);
      seedling.rod(m,end,.017*(1-t),.017*(1-u),vein,4,.038*t);
      for(const side of [-1,1]){
       const A=blade(t,side),B=blade(u,side);
       const rim=tint(colour,side<0?1.32:.87);
       seedling.tri(m,A,B,[colour,rim,rim],[.038*t,.038*t,.038*u]);
       seedling.tri(m,B,end,[colour,rim,colour],[.038*t,.038*u,.038*u]);
       if(l%3===1&&l<12)seedling.rod(m,blade(u+.08,side*.88),.006,.001,vein,3,.038*t);
      }
     }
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
   const light=glow(0,o.position.y+.1,.2,live?1.12:2.8);
   add(o,(o,t)=>{o.position.y=y+(live?.45:1.25+.11*sin(t*1.8));o.rotation.y=live?.09*sin(t*.78):t*.31;light.scale.setScalar((live?1.25:2.8)+.18*sin(t*2))});
   targets.push({i:-1,center:V(0,o.position.y,0),w:.8,h:1.32,obj:o});
  }
  for(const [i,[x,z]] of treeSpots.entries()){
   const b=new Batch(),y=ground(x,z),u=random(3213+i*321+sceneSeed);
   const dead=i>=stats.trees-stats.dead,rare=i<stats.gold||magic&&i%17===0;
   const treeH=(i===0?3.66:1.12+u()*1.26)*(i>0&&x>1&&z>-.3?.69:z>1.5?.73:1)*(i>24?.75:1);
   // Saplings thicken a little on each active day, even between unlocks.
   const age=clamp((stats.days-14)/351);
   const growth=stats.dormant?.93:magic?1:i===0?.51+.49*pow(age,.62):.78+.22*age;
   const H=treeH*growth*(1-wither*.12),W=H*(i===0?.38:.34);
   const pine=(theme===4||theme===0&&i%3===1||theme===3&&i%4===3);
   const trunk=tint('#865334',.79+u()*.54);
   const leaf=(n,k=1)=>tint(C(rare?['#cb7418','#ffb428','#ffdf65'][n]:pal[2+n])
     .lerp(C('#e8a81b'),yellow*.72).lerp(C('#a26427'),wither*.72),k);
   // Each limb carries a spray of smaller twigs. Light tips and a darker
   // interior keep depth even when realtime shadows are off.
   function crown(p,D,n,azimuth){
    const count=i===0?[10,19,27][quality]:i<16?[4,7,9][quality]:[3,4,6][quality];
    const size=clamp(2.08/Math.sqrt(count),.41,.99);
    for(let q=0;q<count;q++){
     const t=(q+.5)/count,angle=q*2.399+azimuth;
     const reach=D*Math.sqrt(1-t*t)*(.57+u()*.39);
     const origin=[p[0]+cos(angle)*reach,p[1]+D*(t-.31)*1.05,p[2]+sin(angle)*reach];
     const shade=.74+t*.42+u()*.31;
     if(i===0||q%3===0)b.rod(p,origin,W*.014,.003,trunk,3,.014);
     const tone=leaf(n,shade).lerp(leaf(Math.min(2,n+1)),.12+t*.19);
     const k=D*size*(1+u()*.27);
     if(q%3===0)b.ball(...origin,k*.40,k*.36,k*.40,tint(tone,.82),0,.022);
     const pieces=i===0&&quality?4:3;
     for(let v=0;v<pieces;v++){
      const a=angle+v*PI/pieces;
      b.frond(origin,k*.94,k,a,(v%2?1:-1)*(.21+u()*.92),tone);
     }
    }
   }
   const lean=(u()-.5)*W*.4;
   const root=[0,-.14,0],mid=[lean,H*.35,0];
   b.rod(root,mid,W*.15,W*.084,trunk,7);
   if(i===0)for(let k=0;k<9;k++){
    const a=k*2.4;
    b.rod([cos(a)*W*.19,-.12,sin(a)*W*.19],[lean+W*.063*cos(a),H*.38,W*.063*sin(a)],W*.052,W*.033,tint(trunk,.67+u()*.55),5);
   }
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
    b.rod(mid,[lean,H,0],W*.074,.008,trunk,5);
    const levels=quality?9:6;
    for(let j=0;j<levels;j++){
     const t=j/levels,y=H*(.25+.75*t),w=W*(1.08-t);
     const spokes=quality?13:9;
     for(let k=0;k<spokes;k++){
      const a=k*TAU/spokes+j,cs=cos(a),sn=sin(a);
      const point=(d,f,r)=>[lean+w*(d*cs-f*sn),y+w*r,w*(d*sn+f*cs)];
      const tip=point(.73+u()*.38,0,-.27-u()*.28);
      const tone=leaf(snow&&j>1?2:0,.62+u()*.57+t*.39);
      for(let side of [-1,1]){
       const fold=point(.59,side*.23,-.27),core=point(.49,0,-.04);
       b.tri(point(0,0,.26),core,fold,tint(tone,.74),[.008,.027,.034]);
       b.tri(core,tip,fold,tone,[.027,.049,.034]);
       if(side===1)b.frond(point(.61,0,-.24),w*.33,w*.45,a+1.57,.92,tone,true);
      }
     }
    }
   }else{
    b.rod(mid,[lean*1.35,H*.82,0],W*.094,W*.025,trunk,6);
    const branches=i===0?11:i<14?7:5;
    for(let j=0;j<branches;j++){
     const a=j*2.399+i,sz=W*(.45+u()*.26),reach=W*(.26+u()*.48);
     const y=H*(i===0?.626+.292*j/branches:.44+.4*j/branches),p=[lean+reach*cos(a),y,reach*sin(a)];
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
      for(let f=0;f<7;f++){
       const a=f*2.4,dir=cos(a),s=sin(a),d=D*(1+u()*.76);
       const tip=[p[0]+d*dir,p[1]-d*.27,p[2]+d*s],mid=[p[0]+.54*d*dir,p[1]+d*.31,p[2]+.54*d*s];
       for(let side of [-1,1]){
        const edge=[mid[0]-s*d*.26*side,mid[1]-.09*d,mid[2]+dir*d*.26*side];
        b.tri(p,edge,mid,leaf(n,.79),[.02,.054,.04]);b.tri(mid,edge,tip,leaf(n,1.14),[.04,.054,.07]);
       }
      }
     }else crown(p,D,n,a);
    }
   }
   if(rare&&!dead)glow(x,y+H*.76,z,W*2.25);
   grow(b,x,y,z,i,H,W,!dead);
  }
  if(stage>=1000){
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
  if(stage>=20000&&damage<86){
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
   for(let i=0;i<(river?11:stage>=2500?7:0);i++){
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
  if(falls&&damage<90){
   // Droplets catch moonlight on the falling edge and dissolve into the mist.
   const droplets=new Batch(),rng=random(823);
   for(let k=0;k<(quality?260:85);k++){
    const a=rng()*TAU,d=.25+rng()*1.14;
    const x=xriver(4.12)+d*cos(a),z=4.8+d*.61*sin(a),y=-3.45+.76*rng();
    const h=.008+rng()*.018;
    droplets.tri([x-h,y,z],[x+h,y,z],[x,y+h*2,z],C('#ccffff'));
   }
   add(droplets.mesh(bright,world,false),(obj,t)=>{obj.position.y=.093*sin(t*4);obj.position.x=.08*cos(t*2.36)});
  }
  const marks=shadows.mesh(shadeMat,world,false);
  marks.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  if(grove.pos.length){
   const woods=grove.mesh(grove.uv?foliage:mat,world);
   for(const t of targets)if(!t.obj)t.obj=woods;
  }
  rock.mesh(mat,world);plants.mesh(mat,world,false);spark.mesh(bright,world,false);
  if(river)water.mesh(waterMat,world,false);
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
      const d=stage<500?.57+1.29*b:1+3.99*b;
      array[k]=sin(s+t*.13)*d;array[k+1]=.56+2.05*c+.32*sin(2*t+17*b);array[k+2]=cos(s+t*.13)*d;
     }
    }
    g.attributes.position.needsUpdate=true;
   });
  }
  if((weather.day<.58||stage<500||magic)&&damage<85)motes(stage<500?26:62,'#ffe762',.184,'fireflies');
  if(rain)motes(quality===0?130:320,'#c2f5ff',.052,'rain');
  if(treeSpots.length&&damage>=17&&damage<90)motes(29,'#ec9639',.074,'leaves');
  motes(72,'#ffd735',.32,'burst');
  if(!stats.dormant&&(magic||stage<500))for(let i=0;i<6;i++){
   const a=i*TAU/6,d=stage<500?1.41:4;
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
  if(flyBy)theta=.32+.155*sin((performance.now()-flyBy)*.00044);
  const dist=Math.max(19.3,19.4/camera.aspect)/zoom;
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
  if(stats.preview&&!liveCamera){
   liveCamera={theta,phi,zoom,pan,panY};
   pointer.clear();theta=.32;phi=.365;pan=panY=0;zoom=1;
   flyBy=reduced?0:performance.now();
   burstStart=-10;
  }else if(!stats.preview&&liveCamera){
   ({theta,phi,zoom,pan,panY}=liveCamera);
   pointer.clear();liveCamera=null;flyBy=0;
  }
  weather=stats.preview?{day:0,gold:0,hour:22,showers:false,misty:false}:weatherAt(stats.at);
  const key=[idx,quality,stats.dormant,stats.trees,stats.dead,stats.gold,stats.relics.join(),stats.days,stats.stage,
   Math.floor(stats.damage),stats.rain,weather.showers,weather.day<.58].join('/');
  const oldCount=targets.length;
  base=stats.stage<500?.09:stats.stage<10000?.32:.53;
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
  flyBy=0;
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
  if(!d){flyBy=0;theta=.32;phi=.365;zoom=1;pan=panY=0}
  else zoom=clamp(zoom*(d>0?1.3:1/1.3),.75,4.7);
  frame();
 },capture(){frame();return canvas.toDataURL('image/jpeg',.93)},
 info(){return {frames,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,targets:targets.map(t=>t.center.clone().project(camera).toArray())}}};
}
