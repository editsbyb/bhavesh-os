// Only decode the selected loop. The stereo tones have their own channel routing.
const wavePlayer = (() => {
  const scenes = [
    ['rain', 'Soft rain', 'M5 15a4 4 0 0 1 0-8 6 6 0 0 1 11-1 4.5 4.5 0 1 1 2 9 M8 13l-2 6m7-6-2 8m7-4-1 3'],
    ['thunder','Distant thunder','M5 16a4 4 0 1 1 1-8a6 6 0 0 1 11-2a5 5 0 0 1 2 10M13 10l-5 7h5l-2 5 6-8h-5z'],
    ['creek','Birds & stream','M2 20q3-3 6 0t6 0t8 0M3 14h7a7 7 0 0 0 7-7l4-1-4-1a3 3 0 0 0-6 1L3 14Zm5-2 4-1'],
    ['night','Night wildlife','M19 15A9 9 0 0 1 9 4a9 9 0 1 0 10 11ZM16 3v6M13 6h6M20 8v4M18 10h4'],
    ['brown','Brown noise','M3 10v4m4-8v12m5-16v20m5-16v12m4-8v4'],
    ['forest', 'Forest', 'M12 2 5 11h3l-5 7h18l-5-7h3L12 2Zm0 16v4'],
    ['tide', 'Ocean music', 'M2 7q3-3 6 0t6 0t8 0M2 12q3-3 6 0t6 0t8 0M2 17q3-3 6 0t6 0t8 0'],
    ['bowls', 'Bowls', 'M3 11h18a9 9 0 0 1-18 0Zm6 10h6M5 8l14-6'],
  ];
  let ctx, master, ambience, tones, playing = false, loading = false, generation = 0;
  let night=null,message = '';
  const settings = () => night || state.studio.meditation;
  const level = () => settings().volume ?? 65;
  function selected() {
    const id = settings().scene;
    if (id === 'none' && settings().beats) return id;
    return scenes.some(([scene])=>id===scene) ? id : 'rain';
  }

  function panel() {
    const prefs = settings();
    return `<section class="waves" aria-label="Wave Switch">
      <div class="wave-head"><h2>Wave Switch</h2>
        <button class="btn btn-secondary" onclick="wavePlayer.toggle()">${playing ? ICONS.pause : ICONS.play}${loading ? 'Cancel' : playing ? 'Stop sound' : 'Play sound'}</button>
      </div>
      <div class="sounds">${scenes.map(([id, name, path]) => `<button onclick="wavePlayer.choose('${id}')" aria-pressed="${selected() === id}">
        <svg viewBox="0 0 24 24" class="ico" aria-hidden="true"><path d="${path}"/></svg>${name}</button>`).join('')}</div>
      <button class="beat-switch" aria-pressed="${!!prefs.beats}" onclick="wavePlayer.beats()">
        <span>Binaural beats · 6 Hz<small>Use stereo headphones at a low volume</small></span><i></i>
      </button>
      <label class="wave-volume">${ICONS.volume}<input aria-label="Sound volume" type="range" min="0" max="100" value="${level()}" oninput="wavePlayer.volume(this)" onchange="saveState()"><output>${level()}%</output></label>
      <div class="wave-status"><small role="status" id="wave-info">${info()}</small>
        <button onclick="wavePlayer.choose('none')" aria-pressed="${selected()==='none'}">Beats only</button>
      </div>
    </section>`;
  }
  function refresh() {
    const view = document.querySelector('.waves');
    if (view) view.outerHTML = panel();
  }
  function layer() {
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(master);
    const sources = [];
    return {
      gain, sources,
      fadeIn() { gain.gain.setTargetAtTime(1, ctx.currentTime, night ? 1.15 : .42); },
      retire() {
        gain.gain.setTargetAtTime(0, ctx.currentTime, .15);
        sources.forEach(node => node.stop(ctx.currentTime + .92));
        setTimeout(() => gain.disconnect(), 980);
      }
    };
  }
  function oscillator(target, frequency, amount, destination, channel = 0) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = frequency;
    gain.gain.value = amount;
    osc.connect(gain);
    gain.connect(destination, 0, channel);
    osc.start();
    target.sources.push(osc);
    return gain;
  }
  function stereo() {
    tones?.retire();
    tones = null;
    if (!settings().beats) return;
    tones = layer();
    const pair = ctx.createChannelMerger(2);
    pair.connect(tones.gain);
    oscillator(tones, 250, .068, pair, 0);
    oscillator(tones, 256, .068, pair, 1);
    tones.fadeIn();
  }
  function audioContext() {
    if (!ctx || ctx.state === 'closed') {
      const Engine=window.AudioContext || window.webkitAudioContext;
      try{ctx=new Engine({sampleRate:24000})}catch{ctx=new Engine()}
      master = ctx.createGain();
      master.connect(ctx.destination);
    }
    master.gain.setTargetAtTime(level()/100,ctx.currentTime,.06);
    return ctx.resume();
  }
  function bowls() {
    const bowl = layer();
    for (const frequency of [144,216,324,432]) oscillator(bowl, frequency, .053, bowl.gain);
    const bell = oscillator(bowl, 528, 0, bowl.gain);
    const envelope = ctx.createBuffer(1, ctx.sampleRate * 9, ctx.sampleRate);
    const data = envelope.getChannelData(0);
    for (let i=0; i<data.length; i++) {
      const time = i / ctx.sampleRate;
      data[i] = .06 * Math.min(1, time * 8) * Math.exp(-time);
    }
    const beat = ctx.createBufferSource();
    beat.buffer = envelope;
    beat.loop = true;
    beat.connect(bell.gain);
    beat.start();
    bowl.sources.push(beat);
    bowl.fadeIn();
    return bowl;
  }
  async function play() {
    const token = ++generation,scene=selected()
    message='';loading=true;refresh()
    let deadline
    try{
      await audioContext()
      if(token!==generation)return
      if(ctx.state!=='running')throw Error()
      let buffer
      if(!['bowls','none'].includes(scene)){
        const decode=async()=>{
          const r=await fetch('./waves/'+scene+'.mp3')
          if(!r.ok)throw Error()
          const data=await r.arrayBuffer()
          if(token===generation)return ctx.decodeAudioData(data)
        }
        buffer=await Promise.race([decode(),new Promise((_,reject)=>{deadline=setTimeout(()=>reject(Error()),15000)})])
      }
      if(token!==generation)return
      ambience?.retire();ambience=null
      if(buffer){
        ambience=layer()
        const loop=ctx.createBufferSource()
        loop.buffer=buffer;loop.loop=true
        loop.connect(ambience.gain);ambience.sources.push(loop)
        loop.start();ambience.fadeIn()
      }else if(scene==='bowls')ambience=bowls()
      stereo()
      playing=true;loading=false;refresh()
      return true
    }catch(e){
      if(token!==generation)return
      stop(false)
      message='Audio unavailable. Tap play or try another sound.'
      refresh()
      return false
    }finally{clearTimeout(deadline)}
  }
  function stop(update = true) {
    generation++;
    playing = loading = false;
    message = '';
    night=null;
    ambience?.retire();
    tones?.retire();
    ambience = tones = null;
    setTimeout(() => {
      if (!playing && !loading && ctx?.state === 'running') ctx.suspend();
    }, 1100);
    if (update) refresh();
  }
  function choose(scene) {
    if (scene === 'none') settings().beats = true;
    settings().scene = scene;
    settings().muted = false;
    saveState();
    play();
  }
  async function beats() {
    settings().beats = !settings().beats;
    if (settings().scene === 'none' && !settings().beats) {
      settings().scene = 'rain';
      settings().muted = true;
      stop();
    } else if (playing) {
      const token = generation;
      try {
        if (settings().beats) await audioContext();
        if (token !== generation) return;
        stereo();
      } catch {
        settings().beats = false;
        message = 'Stereo tones unavailable in this browser.';
      }
    } else if (settings().beats) {
      settings().muted = false;
      play();
    }
    saveState();
    refresh();
  }
  function toggle() {
    settings().muted = playing || loading;
    saveState();
    if (settings().muted) stop();
    else play();
  }
  function volume(input) {
    settings().volume = Number(input.value);
    if (master) master.gain.setTargetAtTime(level()/100, ctx.currentTime, .025);

    input.nextElementSibling.textContent = level() + '%';
    document.getElementById('wave-info').textContent = info();
  }
  function info() {
    if (message) return message;
    if (loading) return 'Starting audio…';
    if (level() === 0) return 'Volume is zero. Move the slider to hear sound.';
    if (playing) {
      const title = scenes.find(([id])=>id===selected())?.[1] || 'Stereo tones';
      return title + (settings().beats ? ' · 6 Hz' : '') + ' · Playing';
    }
    return settings().muted ? 'Muted. Tap Play sound to turn audio back on.' : 'Tap a sound to play it.';
  }
  return { panel, choose, beats, toggle, stop, volume,scenes,
    sleepPlay(scene,beats,volume){
      night={scene,beats,volume}
      return play()
    },
    sleepVolume(volume){
      if(!night)return
      night.volume=volume
      if(master)master.gain.setTargetAtTime(volume/100,ctx.currentTime,.2)
    },
    sleepBeats(value){
      if(night){night.beats=value;if(playing)stereo()}
    },
    begin() { if (!settings().muted && !playing && !loading) play(); },
    leave() { if (activeTicker !== 'meditation') stop(); }
  };
})();

