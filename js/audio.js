/* Woodshed audio: synthesized drum kit, Karplus-Strong upright bass, additive piano, buses + room reverb */
(()=>{
const W = window.W = window.W || {};
const SR = 44100;
const NOISE = (()=>{ const a=new Float32Array(SR*4); for(let i=0;i<a.length;i++) a[i]=Math.random()*2-1; return a; })();
const LAYERS = [.25,.6,1];          // ghost / normal / accent
const VARIANTS = 3;
const KIT = { // length (s), pan (drummer's view), level
  s:{len:.6,pan:-.08,lvl:1}, t:{len:1.3,pan:-.18,lvl:.9}, m:{len:1.4,pan:.15,lvl:.9}, F:{len:1.8,pan:.42,lvl:1},
  k:{len:.8,pan:0,lvl:1.15}, x:{len:.3,pan:-.08,lvl:.8}, b:{len:2.6,pan:.48,lvl:.8}, h:{len:.35,pan:-.38,lvl:.55}, p:{len:.25,pan:-.38,lvl:.5}, r:{len:3.2,pan:.48,lvl:.85}, c:{len:3.6,pan:-.5,lvl:.55},
};
const BANK = {};
let bankReady = null;

function gEnv(c,t,peak,dec,att=.0015){
  const g=c.createGain(); g.gain.setValueAtTime(.0001,t);
  g.gain.linearRampToValueAtTime(Math.max(peak,.0002),t+att);
  g.gain.exponentialRampToValueAtTime(.0001,t+att+dec); return g;
}
function nSrc(c,len){ const b=c.createBuffer(1,Math.ceil(len*c.sampleRate),c.sampleRate); const off=Math.floor(Math.random()*SR); b.copyToChannel(NOISE.subarray(off,off+b.length),0); const s=c.createBufferSource(); s.buffer=b; return s; }
function filt(c,type,f,q=.7,gain=0){ const x=c.createBiquadFilter(); x.type=type; x.frequency.value=f; x.Q.value=q; x.gain.value=gain; return x; }
function chain(...n){ for(let i=0;i<n.length-1;i++) n[i].connect(n[i+1]); return n[n.length-1]; }
function noiseHit(c,out,{len,filters,peak,dec,att,delay=0}){
  const s=nSrc(c,len); const g=gEnv(c,delay,peak,dec,att);
  chain(s,...filters,g,out); s.start(delay); s.stop(len);
}
function mode(c,out,{f,f0=f,glide=.03,peak,dec,type='sine',att=.001}){
  const o=c.createOscillator(); o.type=type; o.frequency.setValueAtTime(f0,0); o.frequency.exponentialRampToValueAtTime(f,glide);
  const g=gEnv(c,0,peak,dec,att); chain(o,g,out); o.start(0); o.stop(att+dec+.05);
}
const R = (a=.02)=>1+(Math.random()*2-1)*a;
const HAT_F = [263,400,421,474,587,845];
function squares(c,out,mult,{peak,dec,att=.001,hp,bp,bq=.6}){
  const g=gEnv(c,0,peak,dec,att); const f1=filt(c,'bandpass',bp,bq), f2=filt(c,'highpass',hp);
  chain(f1,f2,g,out);
  for(const fr of HAT_F){ const o=c.createOscillator(); o.type='square'; o.frequency.value=fr*mult*R(.004); o.connect(f1); o.start(0); o.stop(att+dec+.05); }
}
function partials(c,out,list,v,p){
  for(const [f,a,d] of list){ mode(c,out,{f:f*p*R(.003),peak:a*v,dec:d*R(.1),att:.002}); }
}
const RIDE_P = [[486,.25,2.6],[731,.35,2.4],[1093,.3,2.2],[1462,.22,2],[2213,.28,1.8],[2871,.3,1.7],[3420,.24,1.5],[4186,.2,1.3],[5052,.16,1.1],[5876,.12,1],[6930,.1,.8],[8120,.08,.7]];

const SYNTH = {
  s(c,o,v){ const p=R(.015), br=2200+v*9000;
    mode(c,o,{f:182*p,f0:200*p,peak:.55*v,dec:.13+.05*v});
    mode(c,o,{f:290*p,f0:318*p,peak:.3*v,dec:.08});
    mode(c,o,{f:388*p,peak:.18*v,dec:.06});
    noiseHit(c,o,{len:.55,filters:[filt(c,'highpass',1700),filt(c,'peaking',4800,1,6),filt(c,'lowpass',br)],peak:.75*v,dec:.13+.2*v,att:.002,delay:.002});
    noiseHit(c,o,{len:.05,filters:[filt(c,'bandpass',3800,1.2)],peak:.5*v*v+.05,dec:.01});
  },
  tom(c,o,v,f){ const p=R(.01), d=.38+60/f;
    [[1,1,d],[1.59,.45,d*.55],[2.14,.25,d*.38],[2.65,.12,d*.3]].forEach(([r,a,dd])=>mode(c,o,{f:f*r*p,f0:f*r*p*1.12,glide:.06,peak:a*.8*v,dec:dd}));
    noiseHit(c,o,{len:.05,filters:[filt(c,'bandpass',2600,1)],peak:.28*v,dec:.014});
    noiseHit(c,o,{len:.15,filters:[filt(c,'lowpass',900)],peak:.2*v,dec:.07});
  },
  t(c,o,v){ SYNTH.tom(c,o,v,196); }, m(c,o,v){ SYNTH.tom(c,o,v,150); }, F(c,o,v){ SYNTH.tom(c,o,v,98); },
  k(c,o,v){ const p=R(.01);
    mode(c,o,{f:50*p,f0:130*p,glide:.045,peak:1.1*v,dec:.42});
    mode(c,o,{f:78*p,f0:160*p,glide:.03,peak:.3*v,dec:.15});
    noiseHit(c,o,{len:.05,filters:[filt(c,'bandpass',2900,.8)],peak:.4*v,dec:.007});
    noiseHit(c,o,{len:.12,filters:[filt(c,'lowpass',350)],peak:.45*v,dec:.05});
  },
  h(c,o,v){
    squares(c,o,2.05,{peak:.6*v,dec:.035+.035*v,hp:7000,bp:10000});
    noiseHit(c,o,{len:.2,filters:[filt(c,'highpass',8500)],peak:.3*v,dec:.03+.03*v});
    noiseHit(c,o,{len:.03,filters:[filt(c,'bandpass',4200,1.5)],peak:.25*v,dec:.006});
  },
  p(c,o,v){
    noiseHit(c,o,{len:.1,filters:[filt(c,'bandpass',1300,2)],peak:.35*v,dec:.025});
    squares(c,o,2,{peak:.35*v,dec:.03,hp:6000,bp:9000});
  },
  r(c,o,v){ const p=R(.006);
    noiseHit(c,o,{len:.05,filters:[filt(c,'bandpass',5200,1.4)],peak:.55*v,dec:.016});
    partials(c,o,RIDE_P,.2*v,p);
    squares(c,o,3.3,{peak:.12*v,dec:1.5,att:.004,hp:5200,bp:8000});
    noiseHit(c,o,{len:2,filters:[filt(c,'highpass',6500)],peak:.05*v,dec:1,att:.005});
  },
  c(c,o,v){ const p=R(.006);
    const lp=filt(c,'lowpass',14000); lp.frequency.setValueAtTime(14000,0); lp.frequency.exponentialRampToValueAtTime(5000,1.6); lp.connect(o);
    noiseHit(c,lp,{len:3.5,filters:[filt(c,'highpass',2400)],peak:.55*v,dec:2.2,att:.004});
    squares(c,lp,2.3,{peak:.35*v,dec:2.4,att:.003,hp:3000,bp:6000,bq:.4});
    partials(c,lp,RIDE_P.map(([f,a,d])=>[f*.83,a*.6,d*.9]),.08*v,p);
  },
};
SYNTH.x = (c,o,v)=>{ // cross-stick
  mode(c,o,{f:520*R(.01),peak:.5*v,dec:.05});
  noiseHit(c,o,{len:.06,filters:[filt(c,'bandpass',1800,2.5)],peak:.8*v,dec:.03});
};
SYNTH.b = (c,o,v)=>{ // ride bell
  const p=R(.005);
  [[620,.5,1.8],[1250,.35,1.5],[1830,.25,1.2],[2480,.2,1],[3700,.12,.8]].forEach(([f,a,d])=>mode(c,o,{f:f*p,peak:a*v*.5,dec:d}));
  noiseHit(c,o,{len:.04,filters:[filt(c,'bandpass',4500,1.5)],peak:.4*v,dec:.012});
};
async function renderOne(inst,v){
  const c=new OfflineAudioContext(1,Math.ceil(KIT[inst].len*SR),SR);
  const out=c.createGain(); out.gain.value=.65; out.connect(c.destination);
  SYNTH[inst](c,out,v);
  return c.startRendering();
}
/* ---------- Recorded samples (CC0: Versilian VCSL / VSCO 2 CE), synth as fallback ---------- */
const SAMPLED={kit:false,bass:false,piano:false};
const PROG={done:0,total:0,phase:'idle'};
function progress(phase){ PROG.phase=phase||PROG.phase; try{ window.dispatchEvent(new CustomEvent('ws-load',{detail:{...PROG}})); }catch(e){} }
const SBASS={}, SPIANO={}, SPIANO1={}, SPIANO3={};
function normalize(buf,target){ const d=buf.getChannelData(0); let m=0; for(let i=0;i<d.length;i++){ const a=Math.abs(d[i]); if(a>m) m=a; } const k=target/(m||1); for(let i=0;i<d.length;i++) d[i]*=k; return buf; }
async function loadSampleKit(){
  const res=await withTimeout(fetch('samples/manifest.json'),8000); if(!res.ok) throw new Error('manifest '+res.status);
  const man=await res.json();
  const get=async f=>{ const r=await fetch('samples/'+encodeURIComponent(f)); if(!r.ok) throw new Error(f); const b=await decode(await r.arrayBuffer()); PROG.done++; progress(); return b; };
  let total=0; for(const [k,v] of Object.entries(man)){ if(k==='bass'||k.startsWith('piano')) total+=Object.keys(v).length; else for(const fs of Object.values(v)) total+=fs.length; }
  PROG.done=0; PROG.total=total; progress('samples');
  const kit={}, jobs=[];
  for(const [inst,layers] of Object.entries(man)){
    if(inst==='bass'||inst.startsWith('piano')) continue;
    kit[inst]=[[],[],[]];
    for(const [li,files] of Object.entries(layers)) for(const f of files) jobs.push(get(f).then(b=>kit[inst][+li].push(normalize(b,.9))));
  }
  for(const [m,f] of Object.entries(man.bass||{})) jobs.push(get(f).then(b=>{ SBASS[+m]=normalize(b,.85); }));
  for(const [key,dst] of [['piano',SPIANO],['piano1',SPIANO1],['piano3',SPIANO3]])
    for(const [m,f] of Object.entries(man[key]||{})) jobs.push(get(f).then(b=>{ dst[+m]=normalize(b,.8); }));
  await withTimeout(Promise.all(jobs),20000);
  for(const [inst,L] of Object.entries(kit)){
    for(let i=0;i<3;i++) if(!L[i].length) L[i]=[i,1,2,0].map(j=>L[j]).find(a=>a.length);
    BANK[inst]=L;
  }
  BANK.m=BANK.t;
  SAMPLED.kit=true; SAMPLED.bass=Object.keys(SBASS).length>3; SAMPLED.piano=Object.keys(SPIANO).length>3;
}
function synthBank(){
  const jobs=[]; PROG.done=0; PROG.total=Object.keys(KIT).length*LAYERS.length*VARIANTS; progress('synth');
  for(const inst of Object.keys(KIT)){
    BANK[inst]=LAYERS.map(()=>[]);
    LAYERS.forEach((v,li)=>{ for(let k=0;k<VARIANTS;k++) jobs.push(renderOne(inst,v).then(b=>{ BANK[inst][li].push(b); PROG.done++; progress(); })); });
  }
  return Promise.all(jobs);
}
function buildBank(){
  if(bankReady) return bankReady;
  bankReady = loadSampleKit().catch(e=>{ console.warn('sample kit unavailable, using synth', e); SAMPLED.kit=false; return synthBank(); });
  bankReady.then(()=>progress('done'),()=>progress('done'));
  bankReady.then(()=>withTimeout(loadUserSamples(),3000)).catch(()=>{});
  return bankReady;
}

/* ---------- Upright bass: Karplus-Strong, rendered in JS ---------- */
const BASS = {};
function ksNote(midi){
  const f=440*Math.pow(2,(midi-69)/12), N=SR/f, len=Math.floor(SR*2), y=new Float32Array(len);
  const n0=Math.ceil(N)+2; let a=0,b=0;
  for(let i=0;i<n0;i++){ const x=Math.random()*2-1; a=a*.6+x*.4; b=b*.6+a*.4; y[i]=b*Math.sin(Math.PI*i/n0); }
  const d = .9965 - (midi-28)*.00004;
  for(let i=n0;i<len;i++){
    const p=i-N, i0=Math.floor(p), fr=p-i0;
    const s0=y[i0]*(1-fr)+y[i0+1]*fr, s1=y[i0-1]*(1-fr)+y[i0]*fr;
    y[i]=d*.5*(s0+s1);
  }
  // body thump + normalise
  let pk=0;
  for(let i=0;i<len;i++){ const t=i/SR; y[i]+= Math.sin(2*Math.PI*f*t)*Math.exp(-t*7)*.35 + Math.sin(2*Math.PI*f*2*t)*Math.exp(-t*12)*.08; pk=Math.max(pk,Math.abs(y[i])); }
  for(let i=0;i<len;i++) y[i]*=.8/pk;
  const buf=new AudioBuffer({length:len,sampleRate:SR,numberOfChannels:1}); buf.copyToChannel(y,0); return buf;
}
let bassReady=null;
function buildBass(){ if(!bassReady) bassReady=buildBank().then(()=>SAMPLED.bass?null:new Promise(res=>{ let m=28; (function step(){ const end=Math.min(m+7,56); for(;m<end;m++) BASS[m]=ksNote(m); if(m<56) setTimeout(step,0); else res(); })(); })); return bassReady; }

/* ---------- Piano: additive with inharmonic partials, rendered offline ---------- */
const PIANO = {};
let pianoReady=null;
async function pianoNote(midi){
  const f=440*Math.pow(2,(midi-69)/12), len=2.4;
  const c=new OfflineAudioContext(1,Math.ceil(len*SR),SR);
  const out=c.createGain(); out.gain.value=.22; out.connect(c.destination);
  const B=.00035, base=midi<60?2.6:2.0;
  for(let n=1;n<=9;n++){
    const fn=n*f*Math.sqrt(1+B*n*n); if(fn>10000) break;
    const amp=(1/Math.pow(n,1.15))*(n===1?1:.75)*(midi>72&&n>4?.5:1);
    const dec=base/(1+.45*(n-1));
    const strings = n<=3 ? [1,1.0007] : [1];
    for(const det of strings){
      const o=c.createOscillator(); o.frequency.value=fn*det;
      const g=c.createGain(); g.gain.setValueAtTime(0,0); g.gain.linearRampToValueAtTime(amp/strings.length,.003);
      g.gain.setTargetAtTime(amp/strings.length*.35,.003,.09); g.gain.setTargetAtTime(0,.25,dec/3);
      o.connect(g); g.connect(out); o.start(0); o.stop(len);
    }
  }
  noiseHit(c,out,{len:.06,filters:[filt(c,'bandpass',Math.min(f*4,6000),.8)],peak:.25,dec:.02});
  return c.startRendering();
}
function buildPiano(){ if(!pianoReady){ pianoReady=buildBank().then(()=>{ if(SAMPLED.piano) return; const jobs=[]; for(let m=45;m<=88;m++) jobs.push(pianoNote(m).then(b=>PIANO[m]=b)); return Promise.all(jobs); }); } return pianoReady; }

/* ---------- Live context, buses ---------- */
let ctx, master, verbIn;
const BUS={};
function makeIR(c){
  const len=Math.floor(c.sampleRate*1.4), b=c.createBuffer(2,len,c.sampleRate);
  for(let ch=0;ch<2;ch++){ const d=b.getChannelData(ch); let y=0;
    for(let i=0;i<len;i++){ const x=(Math.random()*2-1)*Math.pow(1-i/len,3.2); y=y*.55+x*.45; d[i]=i<c.sampleRate*.01?0:y; } }
  return b;
}
function init(){
  if(ctx) return ctx;
  ctx = new (window.AudioContext||window.webkitAudioContext)();
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value=-12; comp.ratio.value=3; comp.attack.value=.004; comp.release.value=.15;
  master = ctx.createGain(); master.gain.value=.95; master.connect(comp); comp.connect(ctx.destination);
  const verb = ctx.createConvolver(); verb.buffer = makeIR(ctx);
  verbIn = ctx.createGain(); verbIn.gain.value=1; const wet=ctx.createGain(); wet.gain.value=.22;
  verbIn.connect(verb); verb.connect(wet); wet.connect(master);
  const mk=(name,send,extra)=>{ const g=ctx.createGain(); let head=g; if(extra){ extra.connect(g); head=extra; } g.connect(master); if(send){ const s=ctx.createGain(); s.gain.value=send; g.connect(s); s.connect(verbIn);} BUS[name]={in:head,gain:g}; };
  mk('kit',1); mk('click',0); mk('sdrum',1); mk('piano',.9);
  const lp=ctx.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=2600; lp.Q.value=.5; mk('bass',.35,lp);
  return ctx;
}
function vol(name,v){ if(BUS[name]) BUS[name].gain.gain.value=v; }
const now=()=>ctx?ctx.currentTime:0;

function play(inst,t,v,bus='kit'){
  const layers=BANK[inst]; if(!ctx||!layers||!layers[0]||!layers[0].length) return;
  const li = v<.35?0 : v>.8?2 : 1;
  const arr=layers[li]; const buf=arr[Math.floor(Math.random()*arr.length)];
  const user=!!USER[inst], real=user||SAMPLED.kit;
  const s=ctx.createBufferSource(); s.buffer=buf;
  s.playbackRate.value = (inst==='m'&&SAMPLED.kit&&!user ? .84 : 1) * (user?1:R(real?.004:.006));
  const lvl = real ? (SLVL[inst]??1) : KIT[inst].lvl;
  const g=ctx.createGain(); g.gain.value = lvl*(real ? v : (v/LAYERS[li]))*R(.05);
  const pn=ctx.createStereoPanner(); pn.pan.value=KIT[inst].pan;
  chain(s,g,pn,BUS[bus].in); s.start(Math.max(t,ctx.currentTime));
}
const SLVL={s:1,k:1.1,h:.5,p:.45,r:.55,b:.5,c:.6,t:.85,m:.85,F:.9,x:.7};
function nearestKey(map,midi){ let best=null; for(const k in map){ const d=Math.abs(+k-midi); if(best===null||d<Math.abs(best-midi)) best=+k; } return best; }
function click(t,strong,soft){
  const o=ctx.createOscillator(); o.type='sine'; o.frequency.value=strong?1760:1100;
  const g=ctx.createGain(); const pk=soft?.25:strong?.9:.6, dec=soft?.025:.045;
  g.gain.setValueAtTime(pk,t); g.gain.exponentialRampToValueAtTime(.0001,t+dec);
  o.connect(g); g.connect(BUS.click.in); o.start(t); o.stop(t+dec+.02);
}
function bass(midi,t,dur,v){
  midi=Math.max(28,Math.min(55,midi));
  const s=ctx.createBufferSource();
  if(SAMPLED.bass){ const k=nearestKey(SBASS,midi); s.buffer=SBASS[k]; s.playbackRate.value=Math.pow(2,(midi-k)/12); v*=1.1; }
  else { if(!BASS[midi]) return; s.buffer=BASS[midi]; }
  const g=ctx.createGain(); g.gain.setValueAtTime(v,t); g.gain.setValueAtTime(v,t+dur); g.gain.linearRampToValueAtTime(0,t+dur+.06);
  chain(s,g,BUS.bass.in); s.start(t); s.stop(t+dur+.1);
}
function piano(midi,t,dur,v){
  while(midi<45) midi+=12; while(midi>88) midi-=12;
  const s=ctx.createBufferSource();
  if(SAMPLED.piano){
    let bank = v<.3 && Object.keys(SPIANO1).length ? SPIANO1 : v>.52 && Object.keys(SPIANO3).length ? SPIANO3 : SPIANO;
    const k=nearestKey(bank,midi); s.buffer=bank[k]; s.playbackRate.value=Math.pow(2,(midi-k)/12);
  }
  else { if(!PIANO[midi]) return; s.buffer=PIANO[midi]; }
  const g=ctx.createGain(); g.gain.setValueAtTime(v,t); g.gain.setValueAtTime(v,t+dur); g.gain.setTargetAtTime(0,t+dur,.05);
  const pn=ctx.createStereoPanner(); pn.pan.value=Math.max(-.5,Math.min(.6,(midi-60)/40+.15));
  chain(s,g,pn,BUS.piano.in); s.start(t); s.stop(t+Math.min(dur+.4,2.4));
}

/* ---------- User samples (IndexedDB) ---------- */
const USER={};
function withTimeout(pr,ms){ return Promise.race([pr,new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),ms))]); }
let idbP=null;
function idb(){ return idbP ||= withTimeout(new Promise((res,rej)=>{ try{ const r=indexedDB.open('woodshed-samples',1); r.onupgradeneeded=()=>r.result.createObjectStore('s'); r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); r.onblocked=()=>rej(new Error('blocked')); }catch(e){ rej(e); } }),1500); }
async function idbAll(){ try{ const db=await idb(); return await withTimeout(new Promise(res=>{ const out={}; const tx=db.transaction('s'); const st=tx.objectStore('s'); const rq=st.openCursor(); rq.onsuccess=()=>{ const c=rq.result; if(c){ out[c.key]=c.value; c.continue(); } else res(out); }; rq.onerror=()=>res(out); }),1500); }catch(e){ return {}; } }
async function idbPut(k,v){ try{ const db=await idb(); const tx=db.transaction('s','readwrite'); v==null?tx.objectStore('s').delete(k):tx.objectStore('s').put(v,k); }catch(e){} }
async function decode(ab){ const c=new OfflineAudioContext(1,1,SR); return await new Promise((res,rej)=>c.decodeAudioData(ab.slice(0),res,rej)); }
async function loadUserSamples(){
  const all=await idbAll();
  for(const [inst,rec] of Object.entries(all)){ try{ const buf=await decode(rec.data); applyUser(inst,buf,rec.name); }catch(e){} }
}
const SYNTH_BANK={};
function applyUser(inst,buf,name){
  if(!SYNTH_BANK[inst]) SYNTH_BANK[inst]=BANK[inst];
  USER[inst]=name||'sample'; BANK[inst]=LAYERS.map(()=>[buf]);
}
async function setUserSample(inst,file){
  const ab=await file.arrayBuffer(); const buf=await decode(ab);
  applyUser(inst,buf,file.name); await idbPut(inst,{name:file.name,data:ab});
}
async function clearUserSample(inst){ if(SYNTH_BANK[inst]) BANK[inst]=SYNTH_BANK[inst]; delete USER[inst]; await idbPut(inst,null); }

W.audio = {PROG, SAMPLED, withTimeout, init, vol, now, play, click, bass, piano, buildBank, buildBass, buildPiano, get ctx(){return ctx;}, KIT, USER, setUserSample, clearUserSample, R};
buildBank();
})();
