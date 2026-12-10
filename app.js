// Chispa Drum Machine — sonidos sintetizados con Web Audio API, sin muestras.
const TRACKS = [
  { id:'kick',  name:'Bombo',    key:'A', color:'#ff4d8d', css:'pad-kick' },
  { id:'snare', name:'Caja',     key:'S', color:'#ffd166', css:'pad-snare' },
  { id:'hat',   name:'Hi-Hat',   key:'D', color:'#2ec4b6', css:'pad-hat' },
  { id:'openhat',name:'Hat abierto', key:'F', color:'#2ec4b6', css:'pad-hat' },
  { id:'clap',  name:'Palmada',  key:'G', color:'#ff9f1c', css:'pad-clap' },
  { id:'tomlow',name:'Tom grave',key:'H', color:'#9d4edd', css:'pad-tom' },
  { id:'tomhigh',name:'Tom agudo',key:'J',color:'#9d4edd', css:'pad-tom' },
  { id:'crash', name:'Platillo', key:'K', color:'#4cc9f0', css:'pad-crash' },
];
const STEPS = 16;
const PRESETS = {
  rock:    { kick:[1,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0], snare:[0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0], hat:[1,0,1,0,1,0,1,0,1,0,1,0,1,0,1,0], openhat:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0], clap:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0], tomlow:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1], tomhigh:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0], crash:[1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0] },
  hiphop:  { kick:[1,0,0,0,0,0,0,1,0,0,1,0,0,0,0,0], snare:[0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,1], hat:[1,0,1,1,0,1,0,1,1,0,1,0,1,0,1,1], openhat:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0], clap:[0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0], tomlow:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0], tomhigh:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0], crash:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0] },
  techno:  { kick:[1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0], snare:[0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0], hat:[0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0], openhat:[0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0], clap:[0,0,0,0,1,0,0,1,0,0,0,0,1,0,0,1], tomlow:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0], tomhigh:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0], crash:[1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0] },
  dembow:  { kick:[1,0,0,1,0,0,1,0,0,0,1,0,0,0,1,0], snare:[0,0,0,0,1,0,0,0,0,0,0,0,1,0,0,0], hat:[1,1,0,1,1,0,1,1,0,1,1,0,1,1,0,1], openhat:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0], clap:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0], tomlow:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0], tomhigh:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0], crash:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0] },
  cumbia:  { kick:[1,0,0,0,0,0,1,0,0,0,1,0,0,0,0,0], snare:[0,0,1,0,0,0,1,0,0,0,1,0,0,0,1,0], hat:[1,0,1,0,1,0,1,0,1,0,1,0,1,0,1,0], openhat:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0], clap:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0], tomlow:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1], tomhigh:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0], crash:[1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0] },
};

let pattern = {}; TRACKS.forEach(t => pattern[t.id] = new Array(STEPS).fill(0));
let muted = {}; TRACKS.forEach(t => muted[t.id] = false);
let bpm = 120, swing = 0, isPlaying = false, currentStep = 0;
let audioCtx = null, masterGain = null, noiseBuffer = null, timer = null, nextNoteTime = 0;

function ensureAudio(){
  if (!audioCtx){
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = document.getElementById('volume').value / 100;
    masterGain.connect(audioCtx.destination);
    noiseBuffer = audioCtx.createBuffer(1, audioCtx.sampleRate * 1, audioCtx.sampleRate);
    const d = noiseBuffer.getChannelData(0);
    for (let i=0;i<d.length;i++) d[i] = Math.random()*2-1;
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
}
function noiseSource(t, dur){
  const s = audioCtx.createBufferSource(); s.buffer = noiseBuffer;
  s.loop = true; s.start(t); s.stop(t+dur); return s;
}
function playSound(id, t){
  ensureAudio(); t = t || audioCtx.currentTime;
  if (muted[id]) return;
  const g = audioCtx.createGain(); g.connect(masterGain);
  if (id==='kick'){
    const o = audioCtx.createOscillator(); o.type='sine';
    o.frequency.setValueAtTime(150,t); o.frequency.exponentialRampToValueAtTime(45,t+0.12);
    g.gain.setValueAtTime(1,t); g.gain.exponentialRampToValueAtTime(0.001,t+0.28);
    o.connect(g); o.start(t); o.stop(t+0.3);
  } else if (id==='snare'){
    const n=noiseSource(t,0.2), f=audioCtx.createBiquadFilter(); f.type='bandpass'; f.frequency.value=1800;
    const ng=audioCtx.createGain(); ng.gain.setValueAtTime(0.8,t); ng.gain.exponentialRampToValueAtTime(0.001,t+0.18);
    n.connect(f); f.connect(ng); ng.connect(masterGain);
    const o=audioCtx.createOscillator(); o.type='triangle'; o.frequency.value=180;
    g.gain.setValueAtTime(0.5,t); g.gain.exponentialRampToValueAtTime(0.001,t+0.1);
    o.connect(g); o.start(t); o.stop(t+0.12);
  } else if (id==='hat' || id==='openhat'){
    const n=noiseSource(t, id==='openhat'?0.35:0.06), f=audioCtx.createBiquadFilter();
    f.type='highpass'; f.frequency.value=8000;
    g.gain.setValueAtTime(0.45,t); g.gain.exponentialRampToValueAtTime(0.001,t+(id==='openhat'?0.32:0.05));
    n.connect(f); f.connect(g); g.connect(masterGain);
  } else if (id==='clap'){
    [0,0.02,0.04].forEach(off=>{
      const n=noiseSource(t+off,0.12), f=audioCtx.createBiquadFilter(); f.type='bandpass'; f.frequency.value=1200;
      const cg=audioCtx.createGain(); cg.gain.setValueAtTime(0.6,t+off); cg.gain.exponentialRampToValueAtTime(0.001,t+off+0.12);
      n.connect(f); f.connect(cg); cg.connect(masterGain);
    });
  } else if (id==='tomlow' || id==='tomhigh'){
    const o=audioCtx.createOscillator(); o.type='sine';
    const from = id==='tomlow'?140:220, to = id==='tomlow'?70:110;
    o.frequency.setValueAtTime(from,t); o.frequency.exponentialRampToValueAtTime(to,t+0.15);
    g.gain.setValueAtTime(0.9,t); g.gain.exponentialRampToValueAtTime(0.001,t+0.3);
    o.connect(g); o.start(t); o.stop(t+0.32);
  } else if (id==='crash'){
    const n=noiseSource(t,0.9), f=audioCtx.createBiquadFilter(); f.type='highpass'; f.frequency.value=5000;
    g.gain.setValueAtTime(0.5,t); g.gain.exponentialRampToValueAtTime(0.001,t+0.85);
    n.connect(f); f.connect(g); g.connect(masterGain);
  }
}

// --- UI: pads ---
const padRow = document.getElementById('padRow');
TRACKS.forEach(t=>{
  const b=document.createElement('button');
  b.className='pad '+t.css; b.type='button';
  b.innerHTML = t.name + '<small>Tecla '+t.key+'</small>';
  b.addEventListener('click', ()=>{ playSound(t.id); flashPad(b); });
  padRow.appendChild(b);
});
function flashPad(b){ b.classList.add('hit'); setTimeout(()=>b.classList.remove('hit'),120); }

// --- UI: sequencer ---
const seqEl = document.getElementById('sequencer');
const numbersEl = document.querySelector('.step-numbers');
numbersEl.innerHTML = '<span></span>' + Array.from({length:STEPS},(_,i)=>`<span class="${i%4===0?'beat':''}">${i+1}</span>`).join('');
TRACKS.forEach(t=>{
  const row=document.createElement('div'); row.className='row'; row.dataset.track=t.id;
  const label=document.createElement('div'); label.className='row-label';
  label.innerHTML = `<span class="dot" style="background:${t.color}"></span>${t.name}<button class="mute" type="button" title="Silenciar ${t.name}">M</button>`;
  label.querySelector('.mute').addEventListener('click', e=>{
    muted[t.id]=!muted[t.id]; e.target.classList.toggle('on', muted[t.id]);
  });
  row.appendChild(label);
  for(let s=0;s<STEPS;s++){
    const cell=document.createElement('button');
    cell.className='step'; cell.type='button'; cell.style.setProperty('--c', t.color);
    cell.setAttribute('aria-label', `${t.name} paso ${s+1}`);
    cell.addEventListener('click', ()=>{
      pattern[t.id][s] = pattern[t.id][s] ? 0 : 1;
      cell.classList.toggle('on', !!pattern[t.id][s]);
      saveLocal();
    });
    row.appendChild(cell);
  }
  seqEl.appendChild(row);
});
function renderPattern(){
  document.querySelectorAll('.row').forEach(row=>{
    const id=row.dataset.track;
    row.querySelectorAll('.step').forEach((cell,s)=>cell.classList.toggle('on', !!pattern[id][s]));
  });
}
function highlightStep(step){
  document.querySelectorAll('.step').forEach(c=>c.classList.remove('current'));
  document.querySelectorAll('.row').forEach(row=>{
    const cell=row.querySelectorAll('.step')[step];
    if(cell) cell.classList.add('current');
  });
}

// --- Scheduler ---
function stepDuration(){ return 60 / bpm / 4; }
function scheduler(){
  while (nextNoteTime < audioCtx.currentTime + 0.12){
    const swingOffset = (currentStep % 2 === 1) ? stepDuration() * (swing/100) * 0.5 : 0;
    const t = nextNoteTime + swingOffset;
    TRACKS.forEach(tr=>{ if(pattern[tr.id][currentStep]) playSound(tr.id, t); });
    const stepToShow = currentStep;
    setTimeout(()=>{ if(isPlaying) highlightStep(stepToShow); }, Math.max(0,(t-audioCtx.currentTime)*1000));
    nextNoteTime += stepDuration();
    currentStep = (currentStep+1) % STEPS;
  }
}
const playBtn=document.getElementById('playBtn');
function start(){
  ensureAudio(); if(isPlaying) return;
  isPlaying=true; currentStep=0; nextNoteTime=audioCtx.currentTime+0.06;
  timer=setInterval(scheduler,25);
  playBtn.textContent='⏸ Pausa'; playBtn.classList.add('playing');
}
function stop(){
  isPlaying=false; clearInterval(timer);
  document.querySelectorAll('.step').forEach(c=>c.classList.remove('current'));
  playBtn.textContent='▶ Reproducir'; playBtn.classList.remove('playing');
}
playBtn.addEventListener('click', ()=> isPlaying ? stop() : start());
document.getElementById('stopBtn').addEventListener('click', stop);

// --- Controls ---
const bpmEl=document.getElementById('bpm');
bpmEl.addEventListener('input', ()=>{
  bpm=+bpmEl.value;
  document.getElementById('bpmValue').textContent=bpm+' BPM';
  document.getElementById('bpmBadge').textContent=bpm;
});
document.getElementById('swing').addEventListener('input', e=>{
  swing=+e.target.value; document.getElementById('swingValue').textContent=swing+'%';
});
document.getElementById('volume').addEventListener('input', e=>{
  document.getElementById('volumeValue').textContent=e.target.value+'%';
  if(masterGain) masterGain.gain.value=e.target.value/100;
});

// --- Presets / actions ---
function applyPreset(name){
  const p=PRESETS[name]; if(!p) return;
  TRACKS.forEach(t=> pattern[t.id]=[...p[t.id]]);
  renderPattern(); saveLocal();
  document.querySelectorAll('.chip').forEach(c=>c.classList.toggle('active', c.dataset.preset===name));
}
document.querySelectorAll('.chip').forEach(c=>c.addEventListener('click', ()=>applyPreset(c.dataset.preset)));
document.getElementById('randomBtn').addEventListener('click', ()=>{
  TRACKS.forEach(t=> pattern[t.id]=Array.from({length:STEPS},()=> Math.random()<0.28?1:0));
  renderPattern(); saveLocal();
});
document.getElementById('clearBtn').addEventListener('click', ()=>{
  TRACKS.forEach(t=> pattern[t.id]=new Array(STEPS).fill(0));
  renderPattern(); saveLocal();
});
function saveLocal(){ try{ localStorage.setItem('chispa-drum-machine', JSON.stringify({pattern,bpm,swing})); }catch(e){} }
document.getElementById('saveBtn').addEventListener('click', ()=>{ saveLocal(); alert('Patrón guardado en este navegador.'); });
document.getElementById('loadBtn').addEventListener('click', ()=>{ loadLocal(); renderPattern(); alert('Patrón cargado.'); });
function loadLocal(){
  try{
    const raw=localStorage.getItem('chispa-drum-machine'); if(!raw) return false;
    const d=JSON.parse(raw);
    TRACKS.forEach(t=>{ if(d.pattern && d.pattern[t.id]) pattern[t.id]=d.pattern[t.id].slice(0,STEPS); });
    if(d.bpm){ bpm=d.bpm; bpmEl.value=bpm; document.getElementById('bpmValue').textContent=bpm+' BPM'; document.getElementById('bpmBadge').textContent=bpm; }
    if(typeof d.swing==='number'){ swing=d.swing; document.getElementById('swing').value=swing; document.getElementById('swingValue').textContent=swing+'%'; }
    return true;
  }catch(e){ return false; }
}

// --- Keyboard ---
const keyMap={}; TRACKS.forEach(t=>keyMap[t.key.toLowerCase()]=t.id);
document.addEventListener('keydown', e=>{
  if(e.code==='Space' && !e.target.matches('input,button')){ e.preventDefault(); isPlaying?stop():start(); return; }
  if(e.repeat) return;
  const id=keyMap[e.key.toLowerCase()];
  if(id){ playSound(id); const i=TRACKS.findIndex(t=>t.id===id); flashPad(padRow.children[i]); }
});

// Init: cargar guardado o preset rock por defecto
if(!loadLocal()) applyPreset('rock');
renderPattern();
