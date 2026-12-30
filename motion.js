// Short, event-driven motion. There is no animation loop while the app is idle.
const motion = (() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const ease = 'cubic-bezier(.18,.84,.29,1)';
  const spring = 'cubic-bezier(.21,.94,.36,1.17)';
  const enabled = () => !reduce.matches && !state.prefs.reduceMotion && !!Element.prototype.animate;
  function play(el, frames, duration, options={}) {
    if (!el || !enabled()) return;
    return el.animate(frames, {duration,easing:ease,...options});
  }
  function pop(el) {
    play(el,[{transform:'scale(.68)'},{transform:'scale(1.14)',offset:.54},{transform:'scale(1)'}],330);
  }
  function page(){document.documentElement.classList.toggle('still',!!state.prefs.reduceMotion);}
  function tab(){
    if(!enabled())return;
    const item=document.querySelector('#dock .active .ico');
    play(item,[{transform:'scale(.83)'},{transform:'translateY(-2px) scale(1.14)',offset:.48},{transform:'none'}],310);
    const panel=document.querySelector('#app > :first-child');
    if(panel&&panel.offsetHeight<innerHeight*2){
      play(panel,[{opacity:.72,transform:'translateY(8px) scale(.982)',transformOrigin:'50% 12%'},{opacity:1,transform:'none',transformOrigin:'50% 12%'}],265);
    }
    const cup=document.querySelector('.run-banner .cup');
    if(cup)play(cup,[{transform:'scale(.82) rotate(-10deg)'},{transform:'scale(1.05) rotate(4deg)',offset:.55},{transform:'none'}],480);
  }
  let returnTo;
  function sheet(html) {
    clearAward();
    const root=document.getElementById('modal-root');
    const previous=root.querySelector('.modal-sheet');
    if(!previous || previous.parentElement.classList.contains('leaving')) returnTo=document.activeElement;
    const win=html.includes('class="victory"');
    root.innerHTML=`<div class="modal-backdrop${win?' celebration':''}" onclick="if(event.target===this)closeModal()">
      <section class="modal-sheet" tabindex="-1" role="dialog" aria-modal="true"><div class="grip" aria-hidden="true"></div>${html}</section></div>`;
    const panel=root.querySelector('.modal-sheet');
    const label=panel.querySelector('h2,h3');
    if(label) {label.id='sheet-title';panel.setAttribute('aria-labelledby','sheet-title');}
    panel.focus({preventScroll:true});
    if(win){
      play(panel.parentElement,[{opacity:0},{opacity:1}],200);
      play(panel,[{transform:'translate3d(0,50px,0) scale(.97)',opacity:.25},{transform:'translate3d(0,-3px,0)',opacity:1,offset:.74},{transform:'none'}],390);
    }
    const grip=panel.querySelector('.grip');
    grip.onpointerdown=e=>{
      if(!e.isPrimary)return;
      grip.setPointerCapture(e.pointerId);
      const y=e.clientY;
      let dy=0;
      grip.onpointermove=ev=>{
        dy=Math.max(0,ev.clientY-y);
        if(enabled())panel.style.transform='translate3d(0,'+dy+'px,0)';
      };
      grip.onlostpointercapture=()=>{
        grip.onpointermove=null;
        if(dy>85) closeModal();
        else {
          play(panel,[{transform:panel.style.transform},{transform:'none'}],230,{easing:spring});
          panel.style.transform='';
        }
      };
    };
    return panel;
  }
  function dismiss() {
    const backdrop=document.querySelector('#modal-root .modal-backdrop');
    if(!backdrop || backdrop.classList.contains('leaving'))return;
    const panel=backdrop.querySelector('.modal-sheet');
    backdrop.classList.add('leaving');
    backdrop.inert=true;
    if(returnTo?.isConnected) returnTo.focus({preventScroll:true});
    returnTo=null;
    if(!enabled() || !backdrop.classList.contains('celebration')) return backdrop.remove();
    play(panel,[{transform:panel.style.transform||'none'},{transform:'translateY(36px) scale(.98)'}],170,{easing:'ease-in'});
    const fade=play(backdrop,[{opacity:1},{opacity:0}],175,{easing:'ease-in',fill:'forwards'});
    fade.onfinish=fade.oncancel=()=>backdrop.remove();
  }
  document.addEventListener('keydown',e=>{
    const sheet=document.querySelector('#modal-root .modal-sheet');
    if(!sheet)return;
    if(e.key==='Escape'){e.preventDefault();closeModal();}
    if(e.key==='Tab'){
      const fields=[...sheet.querySelectorAll('button:not(:disabled),input:not([type=hidden]),textarea,select,a[href]')].filter(x=>x.offsetWidth);
      if(!fields.length)return;
      if(e.shiftKey && (document.activeElement===fields[0]||document.activeElement===sheet)){
        e.preventDefault();fields.at(-1).focus();
      }else if(!e.shiftKey && document.activeElement===fields.at(-1)){e.preventDefault();fields[0].focus();}
    }
  });
  function task(el,checked) {
    const icon=el?.querySelector('b,.check-box');
    if(icon && checked) {
      pop(icon);
      play(el,[{transform:'scale(.98)'},{transform:'none'}],240,{easing:spring});
      const path=icon.querySelector('path,polyline');
      if(path) play(path,[{strokeDasharray:'32',strokeDashoffset:32},{strokeDasharray:'32',strokeDashoffset:0}],300);
    }
  }
  function meter(el,from,to) {
    if(!el || !to || from===to)return;
    play(el,[{transform:'scaleX('+from/to+')'},{transform:'scaleX(1)'}],430);
  }

  // Bake short ballistic paths once per celebration, then let the compositor run them.
  function burst(stage,large) {
    if(!enabled())return;
    const layer=document.createElement('div');
    layer.className='spark-layer';
    layer.setAttribute('aria-hidden','true');
    stage.appendChild(layer);
    const colors=large?['#ff7222','#ffbc18','#f09d39','#fff3aa','#17b77a','#ff9750']:['#13b579','#ffbc45','#ff8026','#8cdbaf'];
    const count=(large ? 42 : 20)*(navigator.deviceMemory<=2 ? .5 : 1);
    const width=Math.min(innerWidth,480);
    const height=Math.min(innerHeight*(large ? .52 : .25),large?460:180);
    for(let i=0;i<count;i++){
      const confetti=document.createElement('i');
      const side=i%2?1:-1;
      const radius=3+Math.random()*4;
      const spin=side*(310+Math.random()*650);
      const vx=side*width*(.26+Math.random()*.65);
      const vy=height*(2.0+Math.random()*1.26);
      const bend=side*(7+Math.random()*18);
      confetti.style.cssText=`background:${colors[i%colors.length]};width:${radius}px;height:${radius*(i%3?1.8:1)}px;border-radius:${i%3?'2px':'50%'};left:${side===1?13:87}%`;
      layer.appendChild(confetti);
      const frames=Array.from({length:21},(_,k)=>{
        const t=k/20, x=vx*t*(1-.38*t)+bend*Math.sin(t*8), y=4*height*t*t-vy*t;
        return {opacity:k<1?0:k>14?(20-k)/6:1,transform:`translate3d(${x}px,${y}px,0) rotate(${spin*t}deg) rotateY(${t*spin*1.27}deg)`};
      });
      play(confetti,frames,(large?1500:1000)+Math.random()*450,{delay:160+Math.random()*200,easing:'linear',fill:'both'});
    }
    setTimeout(()=>layer.remove(),2450);
  }
  let awardTimer;
  function clearAward(){
    clearTimeout(awardTimer);
    document.getElementById('daily-prize')?.remove();
  }
  function award(c,s,streak) {
    clearTimeout(toast._t);
    document.getElementById('toast-root').replaceChildren();
    const perfect=s.count===c.days;
    if(s.ended) {
      const checked=Object.values(c.log).reduce((n,row)=>n+row.length,0);
      const panel=sheet(`<div class="victory">
        <button type="button" class="dismiss" aria-label="Close" onclick="closeModal()">×</button>
        <div class="cup-stage"><span class="orbit-light"></span>${trophy(perfect)}<span class="prism"></span></div>
        <small>${perfect?(c.days===1?'One day, all done':'All '+c.days+' days complete'):'Final day complete'}</small>
        <h2>${perfect?'Challenge complete!':'Challenge finished'}</h2>
        <p>${esc(c.name)}</p>
        <div class="win-stats"><span><b>${s.count}/${c.days}</b>Days done</span><span><b>${checked}</b>Tasks done</span><span><b>${streak}</b>Best streak</span></div>
        <button class="cx-primary" onclick="closeModal()">Done ${ICONS.check}</button>
        <button class="show-record" onclick="challenges.open()">See results ${glassIcons.arrow}</button>
      </div>`);
      burst(panel.parentElement,true);
      return;
    }
    dismiss();
    clearAward();
    const award=document.createElement('div');
    award.id='daily-prize';
    award.setAttribute('role','status');
    award.innerHTML=`<div class="award-mark">${ICONS.check}</div><div><b>Day ${s.day} complete!</b><small>${streak} day${streak===1?'':'s'} in a row · Next day at midnight</small></div><span>${s.count}/${c.days}</span>`;
    document.body.append(award);
    burst(award,false);
    awardTimer=setTimeout(()=>{
      if(!enabled())return award.remove();
      const exit=play(award,[{opacity:1,transform:'none'},{opacity:0,transform:'translateY(15px)'}],200);
      exit.onfinish=()=>award.remove();
    },3450);
  }
  return {page,tab,enabled,task,pop,meter,sheet,dismiss,award,clearAward};
})();


// Metallic cup with separate front, lip, handles, pedestal and engraved star.
function trophy(gold){
  const stops = gold?['#c45104','#ffaf16','#ffef94','#ffbe25','#fa8200','#b74305','#ffb735']:['#6c6371','#bbb3ad','#fffaf1','#eee4cf','#b3a99a','#8c7a67','#ede6dc'];
  return `<svg class="cup" aria-hidden="true" viewBox="0 0 270 204" fill="none">
  <defs>
    <linearGradient id="gbody">${stops.map((color,i)=>`<stop offset="${[0,.12,.32,.54,.72,.93,1][i]}" stop-color="${color}"/>`).join('')}</linearGradient>
    <linearGradient id="gband" x1=".1" y1=".2" x2=".92" y2=".75"><stop stop-color="#fff8c8"/><stop offset=".48" stop-color="${stops[3]}"/><stop offset=".82" stop-color="${stops[5]}"/><stop offset="1" stop-color="${stops[2]}"/></linearGradient>
    <linearGradient id="gbase"><stop stop-color="#171211"/><stop offset=".32" stop-color="#50443c"/><stop offset=".72" stop-color="#201716"/><stop offset="1" stop-color="#110f0d"/></linearGradient>
    <linearGradient id="gshade" x2="0" y2="1"><stop stop-color="#fffdc6" stop-opacity=".52"/><stop offset=".24" stop-color="#fff" stop-opacity="0"/><stop offset=".78" stop-color="#803002" stop-opacity=".06"/><stop offset="1" stop-color="#9a3308" stop-opacity=".53"/></linearGradient>
    <radialGradient id="shadow"><stop stop-color="#702d00" stop-opacity=".45"/><stop offset="1" stop-color="#702d00" stop-opacity="0"/></radialGradient>
    <path id="star" d="M135 48l8 16 18 3-13 13 3 18-16-8-16 8 3-18-13-13 18-3Z"/>
    <path id="handle" d="M84 44H55Q42 44 46 57C52 84 69 95 101 101"/>
  </defs>
  <ellipse cx="135" cy="188" rx="86" ry="13" fill="url(#shadow)"/>
  ${[false,true].map(reverse=>`<g transform="${reverse?'translate(270) scale(-1 1)':''}">
    <use href="#handle" stroke="${stops[5]}" stroke-width="14"/>
    <use href="#handle" stroke="url(#gband)" transform="translate(0 -2)" stroke-width="12"/>
    <use href="#handle" stroke="#fffed3" opacity=".72" transform="translate(0 -5)" stroke-width="2"/>
    <g class="star-twinkle" fill="${stops[4]}"><path d="M36 100q2 14 14 15-13 2-14 16-2-14-15-16 14-1 15-15M63 8q1 9 9 10-8 0-9 10-1-10-10-10 9-1 10-10"/></g>
    <g stroke="${stops[4]}" stroke-width="4" stroke-linecap="round"><path d="m35 31-9-7M27 43l-13-1M78 116l-10 12"/></g>
  </g>`).join('')}
  <path d="M114 114h42c-19 22-10 32 9 39h-60c23-11 24-22 9-39" fill="url(#gbody)"/>
  <ellipse cx="135" cy="152" rx="34" ry="6" fill="url(#gband)"/>
  <rect x="91" y="155" width="88" height="31" rx="8" fill="url(#gbase)"/>
  <path d="M94 158h82" stroke="#867363" stroke-width="2"/>
  <rect x="87" y="182" width="96" height="6" rx="3" fill="url(#gbody)"/>
  <rect x="114" y="163" width="42" height="12" rx="3" fill="url(#gbody)"/>
  <path d="M123 169h24" stroke="#602b05" opacity=".46" stroke-width="2"/>
  <path id="bowl" d="M71 29H199Q194 114 135 129Q76 114 71 29" fill="url(#gbody)"/>
  <path d="M71 29H199Q194 114 135 129Q76 114 71 29" fill="url(#gshade)"/>
  <path d="M83 43q4 42 28 59" stroke="#fffbd1" stroke-width="6" opacity=".65" stroke-linecap="round"/>
  <rect x="65" y="21" width="140" height="15" rx="7" fill="url(#gbody)"/>
  <path d="M72 24h125" stroke="#fff2a1" stroke-width="3" stroke-linecap="round"/>
  <use href="#star" fill="${stops[5]}" stroke="#fff7b6" stroke-width="2" stroke-linejoin="round"/>
  <use href="#star" fill="url(#gband)" transform="translate(13.5 9) scale(.90)"/>
  </svg>`;
}
