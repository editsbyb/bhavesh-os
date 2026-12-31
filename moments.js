// Local completion messages. The shuffle position survives restarts, without retaining message text.
const moments=(()=>{
  const lines={
    task:[
      'Jo socha tha, woh kar dikhaya.', 'List chhoti ho gayi. Thoda sa credit khud ko bhi do.',
      'Kal ka ek kaam kam. Nice!', 'Ab iske baare mein baar baar sochna nahi padega.',
      'Aaj tumne apni baat rakhi.', 'Ek aur kaam poora. Ab shoulders relax karo.',
      'Jo waqt isko diya, uska result saamne hai.', 'Aaj ki list mein ek aur green tick.',
      'Good going! Agla step tum choose karo.', 'Chhota ho ya bada, tumne isse finish kiya.',
      'Mehnat tumhari thi. Yeh win bhi tumhari hai.', 'Ek kaam nipta diya. Ab aaraam se saans lo.'
    ],
    skill:[
      'Practice ka ek aur round ho gaya.', 'Jo seekha, use apne agle edit mein try karna.',
      'Skill ko time diya. Yahi toh plan tha!', 'Koi ek trick pasand aayi? Notes mein rakh lo.',
      'Aaj ka experiment kal ka shortcut ban sakta hai.', 'Nayi cheez ke liye time banana bhi skill hai.',
      'Agli baar bina tutorial ke try karke dekhna.', 'Ek step aur apne style ke kareeb.'
    ],
    upload:[
      'Tumne apna kaam duniya ko dikha diya.', 'Aaj ki post live hai. Ab thoda chill karo.',
      'Publish kar diya! Ab numbers check karne ki jaldi nahi.', 'Tumhari idea se audience tak ki journey poori hui.',
      'Apni favourite frame ka screenshot rakh lena.', 'Aaj tumne creator wala kaam kiya.',
      'Drafts se bahar aa gaya. Proud moment!', 'Ek aur piece tumhare portfolio ke liye.'
    ],
    client:[
      'Client ka kaam poora. Ab thoda time apne liye.', 'Delivery ke baad files ka backup rakh lena.',
      'Aaj ek professional commitment poori hui.', 'Result ready hai. Invoice bhi yaad hai na?',
      'Tumhare kaam ki value hai. Is win ko yaad rakhna.', 'Client list ka ek aur tick. Solid work!',
      'Apni favourite detail ko yaad rakhna.', 'Is project ke best shots sambhaal ke rakhna.'
    ],
    challenge:[
      'Challenge ka ek aur step clear.', 'Aaj tumne apne rule ko time diya.',
      'Tumne choose kiya aur karke bhi dikhaya.', 'Ek tick aur. Aise hi chhote steps se streak banti hai.',
      'Aaj ki commitment pe tumne kaam kiya.', 'Challenge ko aaj ka time mil gaya.',
      'Ye wala tick apne future self ke naam.', 'Koshish ka proof ab tumhare paas hai.'
    ],
    focus:[
      'Itna waqt tumne apne kaam ko diya.', 'Timer band. Ab nazar thodi door le jao.',
      'Ek aur round complete. Thoda paani ho jaaye?', 'Aaj tumne apni attention ki care ki.',
      'Yeh minutes tumne khud ke liye nikaale.', 'Agla round shuru karne se pehle thoda stretch kar lo.',
      'Ab next step likh do. Wapas aana easy hoga.', 'Apne pace pe kaam kiya. Keep going!',
      'Itne minutes ek saath jodna bhi ek skill hai.', 'Deep work ka time save ho gaya.',
      'Ek aur session poora. Ab break bhi banta hai.', 'Aaj ka focused time tumhari mehnat dikha raha hai.'
    ],
    workout:[
      'Aaj body ko bhi time mila.', 'Workout complete. Paani peena yaad rakhna.',
      'Ab thoda cool down. Tumne aaj ka session kar liya.', 'Aaj ki progress photo rakhni hai?',
      'Workout ka plan aaj sach mein poora hua.', 'Body ke liye ki hui mehnat bhi count hoti hai.',
      'Aaj ka workout tumhare record mein hai.', 'Next workout bhi apne pace pe karna.'
    ],
    reading:[
      'Abhi jo padha, usmein sabse interesting kya tha?', 'Aaj tumne padhne ke liye waqt nikaala.',
      'Ek idea yaad rakhna ho toh kaunsa rakhoge?', 'Book ke saath thoda time. Good choice!',
      'Ek line apne words mein likh ke dekhna.', 'Tumhari reading ki jagah save hai.',
      'Koi naya idea apne kaam mein try kar sakte ho?', 'Padhne ka ek aur round. Aise hi aage badho.',
      'Aaj kuch naya sochne ka time mila.', 'Jo padha, kisi dost ko kaise samjhaoge?'
    ],
    calm:[
      'Aaj thoda time apne liye bhi rakha.', 'Ab dheere se apne din mein wapas aao.',
      'Thodi der rukna bhi zaroori tha.', 'Ek quiet moment. Is feeling ko notice karo.',
      'Ab kaisa feel ho raha hai?', 'Khud ko thoda space diya. Achha kiya.',
      'Saans pe dhyaan dene ka time nikaala.', 'Apne din mein thodi si shaanti ke liye jagah banayi.'
    ],
    rule:[
      'Aaj apni boundary yaad rakhi.', 'Ek distraction ko mana kar diya.',
      'Tumne apne liye jo decide kiya tha, woh nibhaya.', 'Apni choice pe tikna bhi ek win hai.',
      'Aaj ka ek promise poora hua.', 'Ek habit par tumne dhyaan diya.',
      'Tumne apna rule follow kiya. Respect!', 'Aaj jo kaam aaya, kal bhi try karna.'
    ],
    money:[
      'Hisaab ab thoda aur clear hai.', 'Aaj ki entry save ho gayi. Kal yaad nahi karna padega.',
      'Apne paison ka track rakhna bhi ek achhi habit hai.', 'Mahine ke end mein ye detail kaam aayegi.',
      'Ek aur entry. Budget check karna ab aasaan hoga.', 'Chhoti entries bhi mahine ki kahaani batati hain.'
    ]
  };
  const openers=['Wah, @!', 'Shabaash!', 'Nice one, @!', 'Kya baat hai!', 'Well done!', 'Sahi ja rahe ho!', 'Good work, @!', 'Mast!', 'Solid effort!', 'Yes, @!', 'Badhiya!', 'You did it!', 'Kamaal, @!', 'Great job!', 'Ek aur win!', 'Proud moment!', 'Keep it up!', 'Bahut khoob!', 'Aise hi, @!', 'Good going!'];
  const enabled=()=>state.prefs.motivation??(state.prefs.thoughtDays!==0);
  const active=()=>enabled()&&state.prefs.completionThoughts!==false;
  const key='bhavesh-thought-cursor';
  let cursors={},expiry,pending;
  try{cursors=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{}
  function message(kind){
    const choices=lines[kind]||lines.task;
    const n=(Number(cursors[kind])||0);
    const i=(Number(cursors.index)||0);
    cursors[kind]=n+1;cursors.index=i+1;
    try{localStorage.setItem(key,JSON.stringify(cursors))}catch{}
    const title=openers[(i*7+Math.floor(n/choices.length))%openers.length];
    const name=String(state.profile.name||'Bhavesh').trim().split(/\s+/)[0].slice(0,24);
    return [title.replace('@',()=>name),choices[(n*7)%choices.length]];
  }
  function clear(){
    clearTimeout(expiry);pending=null;
    document.getElementById('moment28')?.remove();
  }
  function show(kind,detail,xp=0){
    if(!active())return false;
    if(document.hidden){pending={kind,detail,xp,at:Date.now()};return true}
    clear();
    const [title,text]=message(kind);
    const box=document.createElement('div');
    box.id='moment28';box.role='status';box.setAttribute('aria-live','polite');
    const glyph=({reading:'notes',calm:'wind',money:'wallet',focus:'focus'})[kind]||'check';
    box.innerHTML=`<span class="moment-mark">${ICONS[glyph]}</span>
      <div><div class="moment-title"><strong>${esc(title)}</strong>${xp?'<b>+'+Number(xp)+' XP</b>':''}</div>
      <span class="moment-detail">${esc(detail)}</span><span class="moment-thought">${esc(text)}</span></div>`;
    document.body.appendChild(box);
    if(motion.enabled()){
      box.animate([{transform:'translateY(-115%) scale(.9)',opacity:0},{transform:'translateY(4px) scale(1.01)',opacity:1,offset:.68},{transform:'none',opacity:1}],{duration:460,easing:'cubic-bezier(.17,.8,.28,1)'});
      box.firstElementChild.animate([{transform:'scale(.4) rotate(-28deg)'},{transform:'scale(1.16)',offset:.68},{transform:'none'}],{duration:360,delay:140,easing:'ease-out'});
    }
    expiry=setTimeout(()=>{
      if(!motion.enabled())return box.remove();
      box.animate([{transform:'none',opacity:1},{transform:'translateY(-65%)',opacity:0}],{duration:260,easing:'ease-in',fill:'forwards'}).onfinish=()=>box.remove();
    },3900);
    return true;
  }
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden&&pending){
      const a=pending;pending=null;
      if(Date.now()-a.at<600000)show(a.kind,a.detail,a.xp);
    }
  });
  function reward(e){
    const badge=e.weekly?'7-day streak':e.daily?'Daily goals done':e.relic>=0?ForestModel.relics[e.relic]+' found':'';
    const detail=e.type==='focus'?focusSummary(e.points,e.date):e.name;
    return show(e.type,badge?badge+' · '+detail:detail,e.reward);
  }
  function focusSummary(minutes,date){
    const sum=state.studio.sessions.filter(s=>s.date===date&&s.mode==='focus').reduce((a,s)=>a+Number(s.minutes),0);
    return minutes+' min deep work · '+sum+' min '+(date===todayISO()?'today':'on '+formatDateShort(date));
  }
  function setting(field,value){
    const before=state.prefs[field];
    state.prefs[field]=value;
    if(!saveState()){state.prefs[field]=before;render();return}
    if(!active())clear();
    render();
  }
  function panel(){
    const on=enabled();
    return `<section class="card stack motivation-panel">
      <div class="row-between"><h2 class="section-title">Motivation</h2>
        <label class="retro-switch"><input type="checkbox" role="switch" id="motivate28" aria-label="Motivational thoughts" ${on?'checked':''} onchange="moments.setting('motivation',this.checked)"><span></span></label></div>
      ${on?`<label class="alert-choice"><input type="checkbox" id="wins28" ${active()?'checked':''} onchange="moments.setting('completionThoughts',this.checked)">Celebrate completed activities</label>
        <div class="small muted">A short Hinglish message after tasks, reading, focus, workouts and other wins.</div>
        ${window.AndroidBridge?.reminders?`<label class="field-label" for="thought21">Scheduled thoughts · around 11 AM</label>
        <select id="thought21" class="input" onchange="moments.setting('thoughtDays',+this.value)">
        ${[[1,'Daily'],[3,'Every 3 days'],[7,'Weekly'],[0,'Off']].map(([n,label])=>`<option value="${n}" ${n===(state.prefs.thoughtDays??3)?'selected':''}>${label}</option>`).join('')}</select>`:''}
        ${active()?'<button class="btn btn-secondary btn-sm" onclick="moments.show(\'task\',\'Sample · Task complete\',20)">Preview message</button>':''}`:
        '<div class="small muted">Motivational thoughts are off. Timer and task reminders are unchanged.</div>'}
      </section>`;
  }
  return {panel,setting,enabled,active,show,clear,reward,focusSummary};
})();
