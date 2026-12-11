/* Woodshed app: storage, notation, practice engine, menu, stats, editor, routing */
(()=>{
'use strict';
const W = window.W;
const A = W.audio;
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
W.$ = $; W.esc = esc;

/* ================= Storage ================= */
const KEY='woodshed:v1';
let DB = {ex:{}, days:{}, settings:{}, custom:[], templates:[], menu:null};
try{ const raw=localStorage.getItem(KEY); if(raw) DB=Object.assign(DB, JSON.parse(raw)); }catch(e){}
DB.custom ||= []; DB.templates ||= [];
const save = () => { try{ localStorage.setItem(KEY, JSON.stringify(DB)); }catch(e){} };
const dkey = d => d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today = () => dkey(new Date());
const exRec = id => (DB.ex[id] ||= {sec:0,best:0,last:0,bpm:0,hist:[]});
const fmt = s => { s=Math.floor(s); const h=Math.floor(s/3600), m=Math.floor(s%3600/60), x=s%60; return h? `${h}:${String(m).padStart(2,'0')}:${String(x).padStart(2,'0')}` : `${m}:${String(x).padStart(2,'0')}`; };
const fmtMin = s => s>=3600 ? (s/3600).toFixed(1)+'時間' : Math.round(s/60)+'分';
const cleanBest = id => { const r=DB.ex[id]; if(!r||!r.hist) return 0; return r.hist.filter(h=>h.r===2).reduce((m,h)=>Math.max(m,h.bpm),0); };
Object.assign(W, {get DB(){return DB;}, save, today, exRec, fmt, fmtMin, cleanBest});

const allEx = () => W.EX.concat(DB.custom);
const findEx = id => allEx().find(e=>e.id===id);
W.findEx = findEx;
const exName = id => id==='session' ? 'ジャズセッション（トレード）' : (findEx(id)?.name || '（削除された練習）');

/* ================= Notation ================= */
const INST = {s:{ab:'',c:''},t:{ab:'T1',c:'tom'},m:{ab:'T2',c:'tom'},F:{ab:'FT',c:'tom'},r:{ab:'Rd',c:'ride'},b:{ab:'Bl',c:'ride'},h:{ab:'HH',c:'hh'},c:{ab:'Cr',c:'crash'},x:{ab:'xs',c:'rim'},k:{ab:'',c:'kick'},p:{ab:'',c:'hh'}};
const SYL = {1:['1'],2:['1','&'],3:['1','&','a'],4:['1','e','&','a'],5:['1','ta','ka','ti','ta'],7:['1','·','·','·','·','·','·'],6:['1','ta','ka','&','ta','ka']};
function parseHit(s){
  const m = s.match(/^(>)?(\()?([fdz])?([RLKH])\)?(?:@([stmFrhcxb]))?$/);
  if(!m) return {err:s};
  const hand = m[4];
  return {acc:!!m[1], ghost:!!m[2], orn:m[3]||null, hand, inst: m[5] || (hand==='K'?'k':hand==='H'?'p':'s')};
}
function compile(ex){
  let idx = 0; const errors=[];
  const beats = String(ex.p||'').split('|').map(b => b.trim()).filter(b=>b.length).map(b => b.split(/\s+/).map(tok => {
    const hits = tok==='-' ? [] : tok.split('+').map(parseHit);
    hits.filter(h=>h.err).forEach(h=>errors.push(h.err));
    return {idx:idx++, hits:hits.filter(h=>!h.err)};
  }));
  beats.errors = errors; beats.steps = idx;
  return beats;
}
function renderNotation(st, ex, beats, mirror){
  st.innerHTML='';
  const meter = ex.meter||4;
  if(ex.layer==='swing'){
    const n=document.createElement('div'); n.className='layer-note';
    n.innerHTML='自動で鳴る伴奏: <b>Rd</b> ライド（スパング・ア・ラング）＋ <b>H</b> ハイハット 2・4拍'; st.appendChild(n);
  }
  const sw = h => mirror ? (h==='R'?'L':h==='L'?'R':h) : h;
  for(let b=0;b<beats.length;b+=meter){
    const bar=document.createElement('div'); bar.className='bar';
    const no=document.createElement('span'); no.className='barno'; no.textContent=b/meter+1; bar.appendChild(no);
    beats.slice(b,b+meter).forEach((beat,k)=>{
      const be=document.createElement('div'); be.className='beat'; be.style.setProperty('--n',beat.length);
      const syl = SYL[beat.length] || [];
      beat.forEach((step,j)=>{
        const c=document.createElement('div'); c.className='cell'; c.dataset.i=step.idx;
        const acc = step.hits.some(h=>h.acc);
        let html = `<span class="ac">${acc?'&gt;':''}</span><span class="hits">`;
        if(!step.hits.length) html += '<span class="rest">·</span>';
        for(const h of step.hits){
          const I=INST[h.inst]; const hand=sw(h.hand); const other=hand==='R'?'l':'r';
          const gr = h.orn==='f'?other:h.orn==='d'?other+other:'';
          html += `<span class="hit ${I.c} ${h.ghost?'ghost':''}">${gr?`<span class="gr">${gr}</span>`:''}<span class="hd">${hand}</span>${h.orn==='z'?'<span class="bz">z</span>':''}${I.ab?`<span class="ab">${I.ab}</span>`:''}</span>`;
        }
        html += `</span><span class="cnt ${j===0?'down':''}">${j===0 ? String(k+1) : (syl[j]||'·')}</span>`;
        c.innerHTML=html; be.appendChild(c);
      });
      bar.appendChild(be);
    });
    st.appendChild(bar);
  }
}
W.compile=compile; W.renderNotation=renderNotation;

/* ================= Practice engine ================= */
let cur=null, beats=[], curCat='rud';
const P = {playing:false,starting:false,bpm:80,bi:0,si:0,nextT:0,gb:0,loop:0,countIn:0,timer:0,vis:[],taps:[],runSec:0,lastCell:null,mute:{},step:0};
const meterOf = () => (cur&&cur.meter)||4;

/* ---------- Tempo ruler ---------- */
const RMIN=30, RMAX=320, RSTEP=10;
const TEMPO_NAMES=[[60,'Largo'],[66,'Larghetto'],[76,'Adagio'],[108,'Andante'],[120,'Moderato'],[156,'Allegro'],[176,'Vivace'],[200,'Presto'],[999,'Prestissimo']];
const tempoName = b => TEMPO_NAMES.find(([m])=>b<m)[1];
let rulerLock=false, rulerT=0;
function buildRuler(){
  const w=(RMAX-RMIN)*RSTEP+1, h=50; let g='';
  for(let b=RMIN;b<=RMAX;b++){ const x=(b-RMIN)*RSTEP+.5, major=b%10===0, mid=b%5===0;
    g+=`<line class="tk${major?' m':''}" x1="${x}" x2="${x}" y1="${major?h-26:mid?h-18:h-12}" y2="${h}" stroke-width="${major?1.5:1}"/>`;
    if(major) g+=`<text x="${x}" y="12" text-anchor="middle">${b}</text>`; }
  const svg=$('rsvg'); svg.setAttribute('viewBox',`0 0 ${w} ${h}`); svg.setAttribute('width',w); svg.setAttribute('preserveAspectRatio','none'); svg.innerHTML=g;
}
function syncRuler(smooth){
  const r=$('ruler'); rulerLock=true;
  r.scrollTo({left:(P.bpm-RMIN)*RSTEP, behavior: smooth?'smooth':'auto'});
  clearTimeout(rulerT); rulerT=setTimeout(()=>rulerLock=false, smooth?400:60);
}
function placeMarks(){
  if(!cur) return;
  const cb=cleanBest(cur.id), tgt=$('stOn').checked ? +$('stTarget').value : 0;
  const put=(id,v)=>{ const el=$(id); if(v>=RMIN&&v<=RMAX){ el.hidden=false; el.style.left=($('ruler').clientWidth/2 + (v-RMIN)*RSTEP)+'px'; el.title=v+' BPM'; } else el.hidden=true; };
  put('rmClean', cb); put('rmTarget', tgt);
}
function setBpm(v, opts={}){
  P.bpm = Math.max(RMIN, Math.min(RMAX, Math.round(v)));
  $('bpmV').textContent=P.bpm; $('bpm').value=P.bpm; $('tempoName').textContent=tempoName(P.bpm);
  $('ruler').setAttribute('aria-valuenow',P.bpm);
  if(!opts.fromRuler) syncRuler(opts.smooth);
  if(cur){ exRec(cur.id).bpm=P.bpm; }
}
buildRuler();
$('ruler').addEventListener('scroll',()=>{
  if(rulerLock) return;
  const v=RMIN+Math.round($('ruler').scrollLeft/RSTEP);
  if(v!==P.bpm) setBpm(v,{fromRuler:true});
  clearTimeout(rulerT); rulerT=setTimeout(()=>{ const r=$('ruler'), x=(P.bpm-RMIN)*RSTEP; if(Math.abs(r.scrollLeft-x)>1){ rulerLock=true; r.scrollTo({left:x,behavior:'smooth'}); setTimeout(()=>rulerLock=false,300); } },140);
},{passive:true});
// mouse drag on desktop
(()=>{ const r=$('ruler'); let down=false, sx=0, sl=0;
  r.addEventListener('pointerdown',e=>{ if(e.pointerType!=='mouse') return; down=true; sx=e.clientX; sl=r.scrollLeft; r.setPointerCapture(e.pointerId); r.style.cursor='grabbing'; });
  r.addEventListener('pointermove',e=>{ if(down) r.scrollLeft=sl-(e.clientX-sx); });
  const up=()=>{ down=false; r.style.cursor=''; }; r.addEventListener('pointerup',up); r.addEventListener('pointercancel',up);
  r.addEventListener('wheel',e=>{ if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){ e.preventDefault(); setBpm(P.bpm+(e.deltaY>0?-1:1)); } },{passive:false});
  r.addEventListener('keydown',e=>{ if(e.key==='ArrowRight'||e.key==='ArrowUp'){ e.preventDefault(); e.stopPropagation(); setBpm(P.bpm+(e.shiftKey?5:1)); } else if(e.key==='ArrowLeft'||e.key==='ArrowDown'){ e.preventDefault(); e.stopPropagation(); setBpm(P.bpm-(e.shiftKey?5:1)); } });
})();
// tap the number to type a tempo
$('bpmBtn').onclick=()=>{ const i=$('bpmIn'); i.value=P.bpm; $('bpmBtn').hidden=true; i.hidden=false; i.focus(); i.select(); };
const commitBpm=()=>{ const i=$('bpmIn'); if(i.hidden) return; const v=+i.value; if(v) setBpm(v,{smooth:true}); i.hidden=true; $('bpmBtn').hidden=false; };
$('bpmIn').addEventListener('blur',commitBpm);
$('bpmIn').addEventListener('keydown',e=>{ if(e.key==='Enter'){ e.preventDefault(); $('bpmIn').blur(); } if(e.key==='Escape'){ $('bpmIn').value=P.bpm; $('bpmIn').blur(); } });
function renderDots(n){ $('dots').innerHTML = '<i></i>'.repeat(n); }
function gapMuted(bar){
  const g=$('gap').value;
  if(g==='rand'){ if(!(bar in P.mute)) P.mute[bar] = bar>0 && !P.mute[bar-1] && Math.random()<.35; return P.mute[bar]; }
  const [on,off]=g.split('-').map(Number); return off>0 && (bar % (on+off)) >= on;
}
async function start(){
  if(P.playing||P.starting) return;
  W.session?.stop();
  P.starting=true; $('play').classList.add('busy');
  try{ A.init(); A.ctx.resume(); setVolumes(); }catch(e){ P.starting=false; $('status').textContent='このブラウザでは音を鳴らせません: '+e.message; return; }
  $('status').textContent='音源を準備中…';
  try{ await A.withTimeout(A.buildBank(),20000); }catch(e){ $('status').textContent='音源の準備に失敗しました。クリックだけで再生します'; }
  P.starting=false; $('play').classList.remove('busy');
  Object.assign(P,{playing:true,bi:0,si:0,gb:0,loop:0,vis:[],runSec:0,mute:{},step:0});
  P.countIn = $('countin').checked ? meterOf() : 0;
  P.nextT = A.now() + .12;
  P.timer = setInterval(tick, 25); tick();
  $('playIcon').innerHTML='<rect x="7" y="6" width="6" height="18" fill="currentColor"/><rect x="17" y="6" width="6" height="18" fill="currentColor"/>';
  $('play').setAttribute('aria-label','停止');
  hideRating();
  try{ navigator.wakeLock?.request('screen').then(l=>P.wake=l).catch(()=>{}); }catch(e){}
  const r=exRec(cur.id); r.last=Date.now(); save();
}
function stop(opts={}){
  if(!P.playing){ P.starting=false; return; }
  P.playing=false; clearInterval(P.timer); P.vis=[];
  document.querySelectorAll('#stand .now').forEach(c=>c.classList.remove('now'));
  document.querySelectorAll('#dots i').forEach(i=>i.className='');
  $('stand').querySelector('.countin')?.remove();
  $('playIcon').innerHTML='<path d="M9 5l17 10-17 10z" fill="currentColor"/>';
  $('play').setAttribute('aria-label','再生');
  $('status').textContent='停止中';
  try{ P.wake?.release(); }catch(e){}
  save(); renderList();
  if(!opts.silent && P.runSec>=20) showRating();
}
W.practiceStop = () => stop({silent:true});
function tick(){ while(P.playing && P.nextT < A.now() + .12) step(); }
function dynMul(){
  if(!cur.dyn) return 1;
  const x = P.step / Math.max(1,beats.steps);
  if(cur.dyn==='cresc') return .25+.75*x;
  return .2 + .8*(1-Math.abs(2*x-1));
}
function step(){
  const spb = 60/P.bpm, t=P.nextT, meter=meterOf();
  if(P.countIn>0){
    const n = meter-P.countIn; A.click(t, n===0);
    P.vis.push({t, count:n+1, beat:n}); P.nextT += spb; P.countIn--; return;
  }
  const beat = beats[P.bi], n = beat.length, dur = spb/n;
  const mode = $('click').value;
  const bar = Math.floor(P.gb/meter), muted = gapMuted(bar);
  if(P.si===0){
    const bib = P.gb%meter;
    if(!muted){
      if(mode==='all'||mode==='sub') A.click(t, bib===0);
      else if(mode==='one' && bib===0) A.click(t,true);
      else if(mode==='24' && (meter===3 ? bib>0 : bib%2===1)) A.click(t,false);
      else if(mode==='off8') A.click(t+spb/2,false);
    }
    if(cur.layer==='swing' && $('sound').checked){
      A.play('r',t,.62); if(bib%2===1){ A.play('r',t+spb*2/3,.4); A.play('p',t,.7); }
    }
    P.vis.push({t, beat:bib, muted});
  } else if(mode==='sub' && !muted) A.click(t,false,true);
  if($('sound').checked){ const mul=dynMul(); for(const h of beat[P.si].hits) playHit(h,t,dur,mul); }
  P.vis.push({t, idx:beat[P.si].idx});
  P.nextT += dur; P.si++; P.step++;
  if(P.si>=n){
    P.si=0; P.bi++; P.gb++;
    if(P.bi>=beats.length){ P.bi=0; P.loop++; P.step=0; onLoop(); }
  }
}
function playHit(h,t,dur,mul){
  const v = (h.ghost ? .22 : h.acc ? 1 : .58) * mul;
  if(h.orn==='f') A.play(h.inst,t-.028,.24*mul);
  if(h.orn==='d'){ A.play(h.inst,t-.066,.2*mul); A.play(h.inst,t-.036,.22*mul); }
  if(h.orn==='z'){
    const n = Math.max(3, Math.min(8, Math.floor(dur/.032)));
    for(let i=0;i<n;i++) A.play(h.inst,t+i*dur/n, i?v*.4:v*.7);
  } else A.play(h.inst,t,v);
}
function onLoop(){
  const r=exRec(cur.id); if(P.bpm>r.best) r.best=P.bpm;
  if($('stOn').checked){
    const tgt=+$('stTarget').value, inc=+$('stInc').value||1, every=+$('stEvery').value||1;
    if(P.loop%every===0 && P.bpm<tgt) setBpm(Math.min(tgt, P.bpm+inc),{smooth:true});
  }
  const auto=+$('vAuto').value;
  if(cur.variants && auto>0 && P.loop%auto===0 && P.pendingVar==null) P.pendingVar=(vIdxOf(cur)+1)%cur.variants.length;
  applyPendingVariant(P.nextT);
  P.vis.push({t:P.nextT, loopDone:true});
}
function draw(){
  if(P.playing && A.ctx){
    const now = A.now();
    while(P.vis.length && P.vis[0].t <= now){
      const v = P.vis.shift();
      if(v.idx!==undefined){
        P.lastCell?.classList.remove('now');
        const c = $('stand').classList.contains('staffmode') ? W.staff.elFor(v.idx) : $('stand').querySelector(`.cell[data-i="${v.idx}"]`);
        if(c===P.lastCell){ c?.classList.add('now'); continue; }
        c?.classList.add('now'); P.lastCell=c;
      }
      if(v.beat!==undefined){
        const dots=$('dots'); dots.classList.toggle('muted', !!v.muted);
        dots.querySelectorAll('i').forEach((d,k)=>d.className = k===v.beat ? ('on'+(k===0?' one':'')) : '');
        let ci = $('stand').querySelector('.countin');
        if(v.count){ if(!ci){ ci=document.createElement('div'); ci.className='countin'; $('stand').appendChild(ci);} ci.textContent=v.count; $('status').textContent='カウントイン'; }
        else { ci?.remove(); $('status').textContent = `${P.loop+1}周目 · ${Math.floor(P.gb/meterOf())+1}小節` + (v.muted?' · 無音小節':'') + ($('stOn').checked?` · 目標 ${$('stTarget').value}`:''); }
      }
      if(v.loopDone) renderExStats();
      if(v.rerender){ renderStand(); renderVariantBar(); }
    }
  }
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
function setVolumes(){
  A.vol('click', (+$('vClick').value/100)**1.5);
  A.vol('kit', (+$('vKit').value/100)**1.5);
}

/* ================= Variants & foot ostinato ================= */
const vIdxOf = ex => { const v=(DB.settings.var||{})[ex.id]||0; return ex.variants ? Math.min(v, ex.variants.length-1) : 0; };
function setVIdx(ex,i){ (DB.settings.var ||= {})[ex.id]=i; save(); }
function exView(ex){ return ex.variants ? {...ex, p: ex.variants[vIdxOf(ex)].p} : ex; }
const OST = {none:null, k4:'キック4分', k13h24:'キック1・3拍＋ハイハット2・4拍', h24:'ハイハット（足）2・4拍', hup:'ハイハット（足）裏拍'};
function applyOst(bts, ex){
  const mode=$('ost').value; if(mode==='none' || ex.cat==='jazz') return bts;
  const meter=ex.meter||4;
  const add=(step,hand)=>{ const inst=hand==='K'?'k':'p'; if(!step.hits.some(h=>h.inst===inst)) step.hits.push({acc:false,ghost:false,orn:null,hand,inst}); };
  bts.forEach((beat,b)=>{ const bib=b%meter, n=beat.length;
    if(mode==='k4') add(beat[0],'K');
    else if(mode==='k13h24') add(beat[0], bib%2===0?'K':'H');
    else if(mode==='h24'){ if(bib%2===1) add(beat[0],'H'); }
    else if(mode==='hup'){ if(n%2===0) add(beat[n/2],'H'); }
  });
  return bts;
}
function buildBeats(ex){ return applyOst(compile(exView(ex)), ex); }
function renderVariantBar(){
  const bar=$('varBar'); if(!cur?.variants){ bar.hidden=true; return; }
  bar.hidden=false; const i=vIdxOf(cur), n=cur.variants.length;
  $('vLabel').textContent=cur.variants[i].label; $('vCount').textContent=`${i+1} / ${n}`;
  if(P.pendingVar!=null && P.playing) $('vCount').textContent+=' · 次の周から切り替え';
  const ch=$('vChips'); ch.innerHTML='';
  cur.variants.forEach((v,k)=>{ const b=document.createElement('button'); b.className='vchip'; b.textContent=v.label; b.setAttribute('aria-pressed', k===i); b.onclick=()=>chooseVariant(k); ch.appendChild(b); });
  ch.children[i]?.scrollIntoView({block:'nearest',inline:'center'});
}
function chooseVariant(k){
  if(!cur?.variants) return; const n=cur.variants.length; k=((k%n)+n)%n;
  if(P.playing){ P.pendingVar=k; renderVariantBar(); return; }
  setVIdx(cur,k); beats=buildBeats(cur); renderStand(); renderVariantBar();
}
function applyPendingVariant(t){
  if(P.pendingVar==null) return;
  setVIdx(cur,P.pendingVar); P.pendingVar=null; beats=buildBeats(cur);
  P.vis.push({t, rerender:true});
}

/* ================= Practice UI ================= */
function loadEx(id){
  const ex = findEx(id) || findEx('pd1');
  const was = P.playing; if(was) stop({silent:true});
  hideRating();
  cur = ex; P.pendingVar=null; beats = buildBeats(ex);
  const r = exRec(ex.id);
  setBpm(r.bpm || ex.bpm);
  $('click').value = ex.cat==='jazz' ? '24' : 'all';
  $('exCat').textContent = W.CATS[ex.cat]||'';
  $('exName').textContent = ex.name; $('pickName').textContent = ex.name; updateCbar();
  const meterTxt = ex.meter===3?' · 3/4':ex.meter===2?' · 6/8':ex.meter===5?' · 5/4':'';
  $('exEn').textContent = (ex.en||'') + ' · ' + '★'.repeat(ex.lv||1) + '☆'.repeat(3-(ex.lv||1)) + meterTxt + ' · 目安 ' + ex.bpm + ' BPM〜';
  $('exTip').textContent = ex.tip||''; $('exTip').classList.remove('open');
  renderDots(ex.meter||4);
  renderStand(); renderExStats(); renderVariantBar();
  DB.settings.last = ex.id; save();
  curCat = ex.cat; renderTabs(); renderList();
}
W.loadEx = loadEx;
let standSeq=0;
function renderStand(){
  P.lastCell=null;
  const mode=DB.settings.view||'staff', seq=++standSeq;
  document.querySelectorAll('#viewSeg button').forEach(b=>b.setAttribute('aria-pressed', b.dataset.v===mode));
  if(mode==='staff' && W.staff){
    const st=$('stand'); st.classList.add('staffmode');
    if(!st.querySelector('.staffsvg')) st.innerHTML='<div class="staffwait"><span>楽譜を準備中…</span><i></i><i></i></div>';
    W.staff.render(st, cur, beats, $('mirror').checked).catch(e=>{ if(seq!==standSeq) return; console.warn(e); st.classList.remove('staffmode'); renderNotation(st, cur, beats, $('mirror').checked); });
  } else { $('stand').classList.remove('staffmode'); renderNotation($('stand'), cur, beats, $('mirror').checked); }
}
$('vPrev').onclick=()=>chooseVariant((P.pendingVar??vIdxOf(cur))-1);
$('vNext').onclick=()=>chooseVariant((P.pendingVar??vIdxOf(cur))+1);
$('vRand').onclick=()=>{ const n=cur.variants.length; let k=vIdxOf(cur); if(n>1) while(k===vIdxOf(cur)) k=Math.floor(Math.random()*n); chooseVariant(k); };
$('vAuto').onchange=()=>{ DB.settings.vAuto=$('vAuto').value; save(); };
$('ost').onchange=()=>{ DB.settings.ost=$('ost').value; save(); if(!cur) return; if(P.playing){ P.pendingVar=vIdxOf(cur); renderVariantBar(); } else { beats=buildBeats(cur); renderStand(); } };
document.querySelectorAll('#viewSeg button').forEach(b=>b.onclick=()=>{ DB.settings.view=b.dataset.v; save(); renderStand(); });
let resizeT=0; window.addEventListener('resize',()=>{ clearTimeout(resizeT); resizeT=setTimeout(()=>{ syncRuler(); placeMarks(); if((DB.settings.view||'staff')==='staff' && cur) renderStand(); },250); });
try{ matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>cur&&renderStand()); }catch(e){}
function renderTabs(){ document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-selected', b.dataset.cat===curCat)); }
function renderList(){
  const q = $('q').value.trim().toLowerCase();
  const list = $('list'); list.innerHTML='';
  const items = allEx().filter(e => q ? (e.name+(e.en||'')).toLowerCase().includes(q) : e.cat===curCat);
  const mk = e => {
    const cb = cleanBest(e.id);
    const b=document.createElement('button'); b.className='item'; b.setAttribute('aria-current', !!(cur&&cur.id===e.id));
    const sub = q ? (W.CATS[e.cat]||'').split(' · ')[1]+(e.grp?' · '+e.grp:'') : (e.en||'');
    b.innerHTML=`<span class="nm">${esc(e.name)}</span><span class="lv">${[1,2,3].map(i=>`<i class="${i<=(e.lv||1)?'on':''}"></i>`).join('')}</span><span class="en">${esc(sub)}</span><span class="best">${cb?cb+' ◯':''}</span>`;
    b.onclick=()=>{ loadEx(e.id); if(isPhone()){ closeLib(); window.scrollTo({top:0}); } else if(innerWidth<=860) $('pmain').scrollIntoView({behavior:'smooth'}); };
    return b;
  };
  const sections=[];
  if(q) sections.push([q?`検索結果 ${items.length}件`:'', items]);
  else {
    const order=(W.GROUP_ORDER[curCat]||[]);
    for(const g of order) sections.push([g, items.filter(e=>e.grp===g)]);
    const rest=items.filter(e=>!order.includes(e.grp)); if(rest.length) sections.push(['', rest]);
  }
  for(const [title, arr] of sections){
    if(!arr.length) continue;
    if(title){ const h=document.createElement('div'); h.className='lsec'; h.textContent=title; list.appendChild(h); }
    const g=document.createElement('div'); g.className='lgroup'; arr.forEach(e=>g.appendChild(mk(e))); list.appendChild(g);
  }
  if(!items.length) list.innerHTML = curCat==='my' && !q
    ? '<p class="empty" style="padding:10px">まだありません。「エディタ」タブで自分のパターンを作れます。</p>'
    : '<p class="empty" style="padding:10px">該当する練習はありません。</p>';
}
function renderExStats(){
  const r = DB.ex[cur.id], cb = cleanBest(cur.id);
  $('exClean').textContent = cb || '–';
  $('exBest').textContent = r&&r.best ? r.best : '–';
  $('exTime').textContent = fmt(r?r.sec:0);
  $('exSpark').innerHTML = cleanSeries(cur.id).length>1 ? sparkline(cur.id, 140, 34) : '';
  placeMarks();
}

/* ---------- Rating ---------- */
function showRating(withNext){
  const el=$('rate'); el.hidden=false;
  $('rateQ').textContent = `${P.bpm} BPM の出来はどうでしたか？`;
  $('rateNext').hidden = !withNext;
  el.dataset.bpm = P.bpm; el.dataset.ex = cur.id; el.dataset.done='';
  el.querySelectorAll('[data-r]').forEach(b=>b.setAttribute('aria-pressed','false'));
}
function hideRating(){ $('rate').hidden=true; }
document.querySelectorAll('#rate [data-r]').forEach(b=>b.onclick=()=>{
  const el=$('rate'); const r=+b.dataset.r, id=el.dataset.ex, bpm=+el.dataset.bpm;
  const rec=exRec(id); rec.hist ||= [];
  if(el.dataset.done){ rec.hist.pop(); }
  rec.hist.push({d:today(), bpm, r, ...(cur?.variants?{v:cur.variants[vIdxOf(cur)].label}:{})}); el.dataset.done='1';
  el.querySelectorAll('[data-r]').forEach(x=>x.setAttribute('aria-pressed', x===b));
  save(); renderExStats(); renderList();
  if($('rateNext').hidden) setTimeout(()=>{ if(el.dataset.done) hideRating(); }, 900);
});
$('rateClose').onclick=hideRating;
$('rateNext').onclick=()=>{ hideRating(); menuNext(); };

/* ================= Sparkline / charts ================= */
function cleanSeries(id){
  const r=DB.ex[id]; if(!r||!r.hist) return [];
  const byDay={};
  for(const h of r.hist){ if(h.r===2) byDay[h.d]=Math.max(byDay[h.d]||0,h.bpm); }
  return Object.entries(byDay).sort((a,b)=>a[0]<b[0]?-1:1).slice(-20);
}
function sparkline(id,w,h){
  const s=cleanSeries(id);
  if(s.length<2) return '<span class="sparkempty">–</span>';
  const vals=s.map(x=>x[1]), mn=Math.min(...vals)-4, mx=Math.max(...vals)+4;
  const pts=vals.map((v,i)=>[2+i*(w-6)/(vals.length-1), h-3-(v-mn)/(mx-mn)*(h-8)]);
  const d=pts.map((p,i)=>(i?'L':'M')+p[0].toFixed(1)+' '+p[1].toFixed(1)).join(' ');
  const last=pts[pts.length-1];
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="きれいに叩けたBPMの推移 ${vals.join(', ')}"><path d="${d} L${last[0]} ${h} L2 ${h} Z" fill="var(--brass-soft)"/><path d="${d}" fill="none" stroke="var(--brass)" stroke-width="1.8"/><circle cx="${last[0]}" cy="${last[1]}" r="3" fill="var(--brass)"/></svg>`;
}

/* ================= Today / timers ================= */
function streak(){
  let n=0; const d=new Date();
  if((DB.days[today()]||0)<60) d.setDate(d.getDate()-1);
  for(;;){ if((DB.days[dkey(d)]||0)>=60){ n++; d.setDate(d.getDate()-1); } else break; }
  return n;
}
let sessionSec=0;
function renderToday(){
  $('sTodayT').textContent = fmt(DB.days[today()]||0);
  $('sSession').textContent = fmt(sessionSec);
  $('sStreak').textContent = streak()+'日';
}
setInterval(()=>{
  const prac = P.playing && P.countIn===0;
  const sess = W.session?.isPlaying();
  if(!prac && !sess) return;
  sessionSec++; const k=today(); DB.days[k]=(DB.days[k]||0)+1;
  if(prac){ exRec(cur.id).sec++; $('exTime').textContent=fmt(DB.ex[cur.id].sec); }
  if(sess){ exRec('session').sec++; exRec('session').last=Date.now(); }
  renderToday();
  if(M.active && !M.waiting){ M.remain--; renderMenuBar(); if(M.remain<=0) menuItemEnd(); }
  if(sessionSec%5===0) save();
},1000);

/* ================= Today's menu ================= */
const M = {active:false, waiting:false, remain:0};
function rng(seed){ return ()=>{ seed|=0; seed=seed+0x6D2B79F5|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
const hash = s => [...s].reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619),2166136261);
const BLOCKS = {drill:'ドリル',warm:'ウォームアップ',rud:'ルーディメンツ',weak:'苦手克服',app:'応用',tech:'テクニック',challenge:'自己ベスト挑戦',timing:'タイム感',session:'セッション'};
const TEMPLATES = {
  balance:{15:[['warm',3],['drill',4],['rud',4],['app',2],['timing',2]],30:[['warm',4],['drill',6],['rud',5],['rud',5],['weak',4],['app',4],['timing',2]],60:[['warm',4],['drill',6],['drill',6],['rud',7],['rud',7],['challenge',5],['weak',5],['weak',5],['app',7],['app',6],['timing',2]]},
  hands:{15:[['warm',3],['rud',5],['tech',5],['timing',2]],30:[['warm',5],['rud',6],['rud',6],['challenge',5],['tech',6],['timing',2]],60:[['warm',5],['warm',5],['rud',7],['rud',7],['rud',7],['challenge',6],['weak',6],['tech',7],['tech',6],['timing',4]]},
  jazz:{15:[['warm',3],['rud',4],['app',6],['timing',2]],30:[['warm',4],['rud',5],['app',6],['app',6],['session',7],['timing',2]],60:[['warm',5],['rud',6],['rud',6],['weak',5],['app',7],['app',7],['app',6],['session',14],['timing',4]]},
};
function genMenu(len, focus, seed){
  const rand = rng(seed), used=new Set(), items=[];
  const pick = (pool) => {
    pool = pool.filter(e=>!used.has(e.id)); if(!pool.length) return null;
    pool.sort((a,b)=>((DB.ex[a.id]?.last||0)-(DB.ex[b.id]?.last||0)) || (rand()-.5));
    const e = pool[Math.floor(rand()*Math.min(3,pool.length))]; used.add(e.id); return e;
  };
  const base = W.EX;
  const pools = {
    warm: base.filter(e=>['b8','b16','b3','dsr','ssr','bR','bL','b6'].includes(e.id) || (focus==='jazz'&&e.id==='jr')),
    rud: base.filter(e=>e.cat==='rud'),
    app: base.filter(e=>e.cat==='jazz'),
    tech: base.filter(e=>(e.cat==='basic'&&e.lv>=2)||(e.cat==='rud'&&e.lv===3)||e.cat==='drill'),
    drill: base.filter(e=>e.cat==='drill'),
  };
  for(const [block,min] of TEMPLATES[focus][len]){
    let e=null, opts={};
    if(block==='session'){ items.push({ex:'session',min,block,bpm:0,opts:{form:'fblues',mode:'trade4'}}); continue; }
    if(block==='weak'){
      const bad = allEx().filter(x=>{ const h=DB.ex[x.id]?.hist; return h&&h.length&&h[h.length-1].r<2 && !used.has(x.id); });
      e = bad.length ? pick(bad) : pick(base.filter(x=>x.lv===2&&x.cat!=='jazz'));
    } else if(block==='challenge'){
      const tried = base.filter(x=>cleanBest(x.id)&&x.cat!=='jazz'&&!used.has(x.id));
      e = tried.length ? (used.add(tried.sort((a,b)=>(DB.ex[b.id].hist.length)-(DB.ex[a.id].hist.length))[0].id), tried[0]) : pick(pools.rud);
      const cb = cleanBest(e.id)||e.bpm;
      opts.trainer = {target:cb+8, inc:2, every:2}; opts.startBpm = Math.max(40,cb-6);
    } else if(block==='timing'){
      e = focus==='jazz' ? findEx('jr') : pick(base.filter(x=>['b16','b8b','b3','b8','bacc'].includes(x.id)));
      opts.gap = rand()<.5 ? '2-2' : 'rand';
    } else e = pick(pools[block]);
    if(e?.variants){ opts.variant=Math.floor(rand()*e.variants.length); opts.auto=4; }
    if(!e) continue;
    const cb = cleanBest(e.id);
    const bpm = opts.startBpm || (cb ? Math.round(cb*.92) : e.bpm);
    items.push({ex:e.id,min,block,bpm,opts});
  }
  return items;
}
function ensureMenu(){
  const s=DB.settings;
  if(!DB.menu || DB.menu.date!==today()){
    const len=s.menuLen||30, focus=s.menuFocus||'balance', seed=hash(today()+focus+len);
    DB.menu={date:today(),len,focus,seed,items:genMenu(len,focus,seed),idx:0,done:[]};
    save();
  }
  return DB.menu;
}
function renderMenu(){
  const m=ensureMenu();
  document.querySelectorAll('#menuLen button').forEach(b=>b.setAttribute('aria-pressed', +b.dataset.v===m.len));
  document.querySelectorAll('#menuFocus button').forEach(b=>b.setAttribute('aria-pressed', b.dataset.v===m.focus));
  const total=m.items.reduce((s,i)=>s+i.min,0);
  $('menuTotal').textContent = `${m.items.length}項目 · 合計 ${total}分`;
  const ol=$('menuList'); ol.innerHTML='';
  m.items.forEach((it,i)=>{
    const li=document.createElement('li');
    const done=m.done.includes(i), curI = M.active && m.idx===i;
    li.className = done?'done':curI?'cur':'';
    const ex = it.ex==='session'?null:findEx(it.ex);
    const sub = it.ex==='session' ? `${W.FORMS[it.opts.form]?.name||''} · 4小節トレード` :
      `${it.bpm} BPM` + (it.opts.trainer?` → ${it.opts.trainer.target}`:'') + (it.opts.gap?` · 間引き ${it.opts.gap==='rand'?'ランダム':it.opts.gap}`:'');
    li.innerHTML = `<span class="mi-n">${done?'✓':i+1}</span>
      <div class="mi-b"><span class="chip">${BLOCKS[it.block]||it.block}</span><b>${esc(exName(it.ex))}</b><span class="mi-s">${esc(sub)}</span></div>
      <div class="mi-t"><button class="btn sm" data-a="minus" aria-label="1分減らす">−</button><span>${it.min}分</span><button class="btn sm" data-a="plus" aria-label="1分増やす">+</button><button class="btn sm ghost" data-a="del" aria-label="削除">×</button></div>`;
    li.querySelector('[data-a=minus]').onclick=()=>{ it.min=Math.max(1,it.min-1); save(); renderMenu(); };
    li.querySelector('[data-a=plus]').onclick=()=>{ it.min=Math.min(60,it.min+1); save(); renderMenu(); };
    li.querySelector('[data-a=del]').onclick=()=>{ m.items.splice(i,1); m.done=m.done.filter(x=>x!==i).map(x=>x>i?x-1:x); save(); renderMenu(); };
    ol.appendChild(li);
  });
  const allDone = m.items.length && m.done.length>=m.items.length;
  const nextIdx = m.items.findIndex((_,i)=>!m.done.includes(i));
  $('menuStart').textContent = M.active ? 'メニュー実行中' : allDone ? '完了しました（もう一度）' : m.done.length ? `続きから（${nextIdx+1}/${m.items.length}）` : 'メニューを開始';
  $('menuStart').disabled = M.active || !m.items.length;
  const tl=$('tplList'); tl.innerHTML='';
  if(!DB.templates.length) tl.innerHTML='<li class="empty">保存したメニューはまだありません。</li>';
  DB.templates.forEach((t,i)=>{
    const li=document.createElement('li');
    li.innerHTML=`<span><b>${esc(t.name)}</b> <span class="mi-s">${t.items.length}項目 · ${t.items.reduce((s,x)=>s+x.min,0)}分</span></span><span class="row"><button class="btn sm" data-a="load">読み込む</button><button class="btn sm ghost" data-a="del" aria-label="削除">×</button></span>`;
    li.querySelector('[data-a=load]').onclick=()=>{ if(M.active) return; m.items=JSON.parse(JSON.stringify(t.items)); m.done=[]; m.idx=0; save(); renderMenu(); toast(`「${t.name}」を読み込みました`); };
    li.querySelector('[data-a=del]').onclick=()=>{ DB.templates.splice(i,1); save(); renderMenu(); };
    tl.appendChild(li);
  });
}
function regen(){
  if(M.active) return;
  const m=ensureMenu(); m.seed=(m.seed+7919)|0;
  m.items=genMenu(m.len,m.focus,m.seed); m.done=[]; m.idx=0; save(); renderMenu();
}
document.querySelectorAll('#menuLen button').forEach(b=>b.onclick=()=>{ if(M.active) return; const m=ensureMenu(); m.len=DB.settings.menuLen=+b.dataset.v; regen(); });
document.querySelectorAll('#menuFocus button').forEach(b=>b.onclick=()=>{ if(M.active) return; const m=ensureMenu(); m.focus=DB.settings.menuFocus=b.dataset.v; regen(); });
$('menuRegen').onclick=regen;
$('tplSave').onclick=()=>{ const name=$('tplName').value.trim(); if(!name){ $('tplName').focus(); toast('メニューの名前を入れてください'); return; } DB.templates.push({name,items:JSON.parse(JSON.stringify(ensureMenu().items))}); $('tplName').value=''; save(); renderMenu(); toast('保存しました'); };
$('menuStart').onclick=()=>{
  const m=ensureMenu(); if(!m.items.length) return;
  if(m.done.length>=m.items.length) m.done=[];
  M.active=true; menuStartItem(m.items.findIndex((_,i)=>!m.done.includes(i)));
};
$('addToMenu').onclick=()=>{ const m=ensureMenu(); m.items.push({ex:cur.id,min:5,block:'app',bpm:P.bpm,opts:{}}); save(); toast(`「${cur.name}」を今日のメニューに追加しました（5分）`); };

function menuStartItem(i){
  const m=ensureMenu(); const it=m.items[i];
  if(!it){ menuFinish(); return; }
  m.idx=i; M.waiting=false; M.remain=it.min*60; save();
  if(it.ex==='session'){
    W.stopAll(); route('session');
    W.session.startFromMenu(it.opts);
  } else {
    route('practice'); { const ex0=findEx(it.ex); if(ex0?.variants && it.opts.variant!=null) setVIdx(ex0, it.opts.variant % ex0.variants.length); if(ex0?.variants){ $('vAuto').value=String(it.opts.auto??4); } } loadEx(it.ex);
    setBpm(it.bpm);
    $('gap').value = it.opts.gap || '0-0';
    if(it.opts.trainer){ $('stOn').checked=true; $('stTarget').value=it.opts.trainer.target; $('stInc').value=it.opts.trainer.inc; $('stEvery').value=it.opts.trainer.every; }
    else $('stOn').checked=false;
    start();
  }
  renderMenuBar(); renderMenu();
}
function menuItemEnd(){
  const m=ensureMenu(); if(!m.done.includes(m.idx)) m.done.push(m.idx);
  M.waiting=true; save();
  const it=m.items[m.idx];
  if(it.ex==='session'){ W.session.stop(); }
  else { stop({silent:true}); showRating(true); }
  try{ A.init(); const t=A.now()+.05; A.click(t,true); A.click(t+.18,true); A.click(t+.36,true); }catch(e){}
  renderMenuBar(); renderMenu();
}
function menuNext(){
  const m=ensureMenu(); hideRating();
  const next = m.items.findIndex((_,i)=>!m.done.includes(i));
  if(next<0) menuFinish(); else menuStartItem(next);
}
function menuFinish(){
  M.active=false; M.waiting=false; renderMenuBar(); renderMenu();
  toast('今日のメニューを完了しました。おつかれさまでした！', 4000);
}
function renderMenuBar(){
  const bar=$('menuBar'); bar.hidden=!M.active; if(!M.active) return;
  const m=ensureMenu(), it=m.items[m.idx];
  $('mbStep').textContent = `${m.idx+1}/${m.items.length}`;
  $('mbName').textContent = `${BLOCKS[it.block]||''} · ${exName(it.ex)}`;
  $('mbRemain').textContent = M.waiting ? '時間です' : fmt(Math.max(0,M.remain));
  $('mbNext').textContent = M.waiting ? (m.done.length>=m.items.length?'完了する':'次の練習へ ▶') : 'スキップ';
  $('mbProg').style.width = (M.waiting?100:100*(1-M.remain/(it.min*60)))+'%';
}
$('mbNext').onclick=()=>{ const m=ensureMenu(); if(!M.waiting && !m.done.includes(m.idx)) m.done.push(m.idx); W.stopAll(); menuNext(); };
$('mbEnd').onclick=()=>{ M.active=false; M.waiting=false; W.stopAll(); hideRating(); renderMenuBar(); renderMenu(); };
W.menuRunning = () => M.active;

/* ================= Stats ================= */
function renderStats(){
  const days=DB.days; const all=Object.values(days).reduce((a,b)=>a+b,0);
  let week=0; const d=new Date(); const bars=[];
  for(let i=13;i>=0;i--){ const x=new Date(d); x.setDate(d.getDate()-i); const k=dkey(x); const v=days[k]||0; if(i<7) week+=v; bars.push([x,v]); }
  $('stToday').textContent=fmtMin(days[today()]||0); $('stWeek').textContent=fmtMin(week); $('stAll').textContent=fmtMin(all); $('stStreak').textContent=streak()+'日';
  // 14-day chart
  const w=560,h=150,pad=26, mx=Math.max(30*60,...bars.map(b=>b[1]));
  const step=Math.ceil(mx/60/30)*30*60/2; // gridline every half of rounded max
  const bw=(w-pad-8)/14;
  let svg=`<svg viewBox="0 0 ${w} ${h+22}" role="img" aria-label="直近14日の練習時間">`;
  for(let g=0; g<=mx; g+=step){ const y=h-(g/mx)*(h-10); svg+=`<line x1="${pad}" x2="${w}" y1="${y}" y2="${y}" stroke="var(--line)" stroke-width="1"/><text x="${pad-4}" y="${y+3}" text-anchor="end" font-size="9" fill="var(--muted)">${Math.round(g/60)}</text>`; }
  bars.forEach(([x,v],i)=>{ const bh=(v/mx)*(h-10), X=pad+4+i*bw; const isT=i===13;
    if(v) svg+=`<rect x="${X+2}" y="${h-bh}" width="${bw-4}" height="${bh}" rx="3" fill="${isT?'var(--brass)':'var(--muted)'}" opacity="${isT?1:.55}"><title>${x.getMonth()+1}/${x.getDate()} ${fmtMin(v)}</title></rect>`;
    svg+=`<text x="${X+bw/2}" y="${h+14}" text-anchor="middle" font-size="9" fill="var(--muted)">${x.getDate()}</text>`; });
  svg+=`<text x="${pad-4}" y="8" text-anchor="end" font-size="9" fill="var(--muted)">分</text></svg>`;
  $('stChart').innerHTML=svg;
  // table
  const rows=Object.entries(DB.ex).filter(([id,r])=>r.sec>0||r.hist?.length).sort((a,b)=>(b[1].last||0)-(a[1].last||0));
  const tb=$('stTable'); tb.innerHTML='';
  if(!rows.length){ tb.innerHTML='<tr><td colspan="6" class="empty">まだ記録はありません。練習を再生すると、時間と評価がここにたまっていきます。</td></tr>'; }
  for(const [id,r] of rows){
    const tr=document.createElement('tr'); const last=r.last?new Date(r.last):null; const cb=cleanBest(id);
    tr.innerHTML=`<td><button class="linkbtn">${esc(exName(id))}</button></td><td class="num">${cb||'–'}</td><td class="num">${r.best||'–'}</td><td class="num">${fmt(r.sec||0)}</td><td class="num">${last?`${last.getMonth()+1}/${last.getDate()}`:'–'}</td><td>${id==='session'?'':sparkline(id,110,26)}</td>`;
    tr.querySelector('button').onclick=()=>{ if(id==='session') route('session'); else { route('practice'); loadEx(id); } };
    tb.appendChild(tr);
  }
  renderSamples();
}
$('bkCopy').onclick=()=>{ const txt=JSON.stringify(DB); $('bkText').value=txt; navigator.clipboard?.writeText(txt).then(()=>toast('記録をコピーしました'),()=>{ $('bkText').select(); toast('テキストを選択しました。コピーしてください'); }); };
$('bkRestore').onclick=()=>{ try{ const d=JSON.parse($('bkText').value); if(!d.ex||!d.days) throw 0; DB=Object.assign({ex:{},days:{},settings:{},custom:[],templates:[],menu:null},d); save(); renderStats(); renderList(); toast('記録を復元しました'); }catch(e){ toast('復元できませんでした。コピーした記録のテキストをそのまま貼り付けてください'); } };

/* ---------- User samples ---------- */
const SAMPLE_INST=[['s','スネア'],['k','キック'],['h','ハイハット'],['p','ハイハット(足)'],['r','ライド'],['b','ライドベル'],['c','クラッシュ'],['t','ハイタム'],['m','ミッドタム'],['F','フロアタム'],['x','クロススティック']];
function renderSamples(){
  const box=$('samples'); box.innerHTML='';
  for(const [k,name] of SAMPLE_INST){
    const row=document.createElement('div'); row.className='samp';
    const u=A.USER[k];
    row.innerHTML=`<span class="samp-n">${name}</span><span class="samp-s ${u?'on':''}">${u?esc(u):'内蔵の音'}</span><label class="btn sm">ファイル<input type="file" accept="audio/*" hidden></label>${u?'<button class="btn sm ghost">戻す</button>':''}`;
    row.querySelector('input').onchange=async e=>{ const f=e.target.files[0]; if(!f) return; try{ await A.buildBank(); await A.setUserSample(k,f); toast(`${name}に「${f.name}」を読み込みました`); }catch(err){ toast('この音声ファイルは読み込めませんでした（WAV / MP3 / OGG を試してください）'); } renderSamples(); };
    row.querySelector('button')?.addEventListener('click',async()=>{ await A.clearUserSample(k); renderSamples(); });
    box.appendChild(row);
  }
}

/* ================= Editor ================= */
let edId=null;
const ED_EXAMPLE={name:'マイ・フィル',meter:4,bpm:90,layer:'',p:'>R L R L|R L >R@t L@t|R@m L@m >R@F L@F|>R@c+K - - -',tip:'自分用のフィル。'};
function edFill(e){ $('edName').value=e.name; $('edMeter').value=e.meter||4; $('edBpm').value=e.bpm; $('edSwing').checked=e.layer==='swing'; $('edPat').value=e.p.split('|').join(' | '); $('edTip').value=e.tip||''; edPreview(); }
function edRead(){ return {name:$('edName').value.trim()||'無題のパターン',meter:+$('edMeter').value,bpm:Math.max(30,Math.min(320,+$('edBpm').value||90)),layer:$('edSwing').checked?'swing':'',p:$('edPat').value.replace(/\n/g,'|').split('|').map(s=>s.trim()).filter(Boolean).join('|'),tip:$('edTip').value.trim()}; }
function edPreview(){
  const e=edRead(); const b=compile(e);
  renderNotation($('edStand'), e, b, false);
  const n=b.length, m=e.meter;
  let msg = `${n}拍 · ${Math.floor(n/m)}小節` + (n%m?` と${n%m}拍（小節が半端です）`:'');
  if(b.errors.length) msg = `読めない記号: ${b.errors.slice(0,4).map(esc).join(', ')}`;
  $('edMsg').innerHTML=msg; $('edMsg').classList.toggle('err', !!b.errors.length);
}
function renderEditorList(){
  const ul=$('edList'); ul.innerHTML='';
  if(!DB.custom.length) ul.innerHTML='<li class="empty">まだありません。右の内容で保存すると、ここと練習画面の「マイ」タブに並びます。</li>';
  DB.custom.forEach(e=>{
    const li=document.createElement('li'); li.className=e.id===edId?'cur':'';
    li.innerHTML=`<button class="linkbtn">${esc(e.name)}</button><span class="row"><button class="btn sm" data-a="play">練習</button><button class="btn sm ghost" data-a="del" aria-label="削除">×</button></span>`;
    li.querySelector('.linkbtn').onclick=()=>{ edId=e.id; edFill(e); renderEditorList(); };
    li.querySelector('[data-a=play]').onclick=()=>{ route('practice'); loadEx(e.id); };
    li.querySelector('[data-a=del]').onclick=()=>{ DB.custom=DB.custom.filter(x=>x.id!==e.id); if(edId===e.id){ edId=null; } save(); renderEditorList(); renderList(); };
    ul.appendChild(li);
  });
}
function edSave(){
  const e=edRead(); if(!e.p){ toast('パターンが空です'); return null; }
  if(compile(e).errors.length){ toast('読めない記号があります。下の説明を見て直してください'); return null; }
  const rec = Object.assign(e,{cat:'my',lv:1,en:'My Pattern'});
  if(edId){ const i=DB.custom.findIndex(x=>x.id===edId); rec.id=edId; DB.custom[i]=rec; }
  else { rec.id='my_'+Date.now().toString(36); edId=rec.id; DB.custom.push(rec); }
  save(); renderEditorList(); renderList(); toast('保存しました'); return rec;
}
$('edPat').oninput=edPreview; ['edMeter','edSwing'].forEach(id=>$(id).onchange=edPreview);
$('edSave').onclick=edSave;
$('edTry').onclick=()=>{ const r=edSave(); if(r){ route('practice'); loadEx(r.id); } };
$('edNew').onclick=()=>{ edId=null; edFill(ED_EXAMPLE); renderEditorList(); };
document.querySelectorAll('#edPal button').forEach(b=>b.onclick=()=>{
  const ta=$('edPat'), ins=b.dataset.t, s=ta.selectionStart, e=ta.selectionEnd;
  ta.value=ta.value.slice(0,s)+ins+ta.value.slice(e); ta.focus(); ta.selectionStart=ta.selectionEnd=s+ins.length; edPreview();
});

/* ================= Toast ================= */
let toastT=0;
function toast(msg,ms=2400){ const t=$('toast'); t.textContent=msg; t.hidden=false; clearTimeout(toastT); toastT=setTimeout(()=>t.hidden=true,ms); }
W.toast=toast;

/* ================= Routing ================= */
const ROUTES=['practice','menu','session','stats','editor'];
let route_='practice';
function route(r){
  if(!ROUTES.includes(r)) r='practice';
  route_=r;
  ROUTES.forEach(x=>{ $('view-'+x).hidden = x!==r; });
  const TITLES={practice:'練習',menu:'今日のメニュー',session:'ジャズセッション',stats:'記録・設定',editor:'エディタ'};
  $('lTitle').textContent=TITLES[r]; updateCbar();
  ROUTES.forEach(x=>document.body.classList.toggle('route-'+x, x===r));
  document.querySelectorAll('#nav a').forEach(a=>a.setAttribute('aria-current', a.dataset.route===r ? 'page' : 'false'));
  if(location.hash.slice(1)!==r){ try{ history.replaceState(null,'','#'+r); }catch(e){} }
  if(r==='practice') requestAnimationFrame(()=>{ syncRuler(); placeMarks(); });
  if(r==='menu') renderMenu();
  if(r==='stats') renderStats();
  if(r==='editor'){ renderEditorList(); if(!$('edPat').value) edFill(ED_EXAMPLE); }
  if(r==='session') W.session?.show();
}
W.route=route; W.currentRoute=()=>route_;
window.addEventListener('hashchange',()=>route(location.hash.slice(1)));
W.stopAll = () => { stop({silent:true}); W.session?.stop(); };

/* ================= Controls ================= */
$('play').onclick = () => P.playing ? stop() : start();
$('bpm').oninput = e => setBpm(+e.target.value);
function holdRepeat(el, fn){
  let t1=0,t2=0;
  const stopR=()=>{ clearTimeout(t1); clearInterval(t2); };
  el.addEventListener('pointerdown',e=>{ e.preventDefault(); fn(); t1=setTimeout(()=>{ t2=setInterval(fn,70); },420); });
  ['pointerup','pointerleave','pointercancel'].forEach(ev=>el.addEventListener(ev,stopR));
  el.addEventListener('keydown',e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); fn(); } });
  el.addEventListener('contextmenu',e=>e.preventDefault());
}
W.holdRepeat=holdRepeat;
[['m5',-5],['m1',-1],['p1',1],['p5',5]].forEach(([id,d])=> holdRepeat($(id),()=>setBpm(P.bpm+d)));
function tap(){
  const now=performance.now(); P.taps=P.taps.filter(x=>now-x<2500); P.taps.push(now);
  if(P.taps.length>=2){ const iv=(P.taps[P.taps.length-1]-P.taps[0])/(P.taps.length-1); setBpm(60000/iv); }
}
$('tap').onclick=tap;
['vClick','vKit'].forEach(id=>$(id).oninput=()=>{ setVolumes(); DB.settings[id]=$(id).value; save(); });
['countin','sound','stOn','mirror'].forEach(id=>$(id).onchange=()=>{ DB.settings[id]=$(id).checked; save(); if(id==='mirror') renderStand(); if(id==='stOn') placeMarks(); });
['gap','stTarget','stInc','stEvery'].forEach(id=>$(id).onchange=()=>{ DB.settings[id]=$(id).value; P.mute={}; save(); if(id==='stTarget') placeMarks(); });
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>{ curCat=b.dataset.cat; $('q').value=''; renderTabs(); renderList(); });
$('q').oninput=renderList;
document.addEventListener('keydown',e=>{
  if(e.target.matches('input,textarea,select')) return;
  if(route_==='session'){ W.session?.key(e); return; }
  if(route_!=='practice') return;
  if(e.code==='Space'){ e.preventDefault(); P.playing?stop():start(); }
  else if(e.key==='ArrowRight'){ e.preventDefault(); setBpm(P.bpm+(e.shiftKey?5:1)); }
  else if(e.key==='ArrowLeft'){ e.preventDefault(); setBpm(P.bpm-(e.shiftKey?5:1)); }
  else if(e.key==='t'||e.key==='T'){ tap(); }
});

/* ================= Boot ================= */
const st=DB.settings;
['vClick','vKit','gap','stTarget','stInc','stEvery','vAuto','ost'].forEach(id=>{ if(st[id]!=null) $(id).value=st[id]; });
['countin','sound','stOn','mirror'].forEach(id=>{ if(st[id]!=null) $(id).checked=st[id]; });
loadEx(st.last || 'pd1');
renderToday();
route(location.hash.slice(1)||'practice');

/* ---------- Phone UI: exercise picker sheet, settings, loading pill ---------- */
function isPhone(){ return matchMedia('(max-width:700px)').matches; }
W.isPhone=isPhone;
function openLib(){ $('lib').classList.add('open'); document.body.style.overflow='hidden'; $('list').querySelector('[aria-current="true"]')?.scrollIntoView({block:'center'}); }
function closeLib(){ $('lib').classList.remove('open'); document.body.style.overflow=''; }
$('pickBtn').onclick=openLib; $('libClose').onclick=closeLib;
document.addEventListener('keydown',e=>{ if(e.key==='Escape' && $('lib').classList.contains('open')) closeLib(); });
if(!isPhone()){ $('pOpts').open=true; $('sOpts').open=true; }
function showLoad(d){
  const pill=$('loadPill');
  if(!d || d.phase==='done' || d.phase==='idle' || !d.total){ pill.hidden=true; return; }
  const pct=Math.round(100*d.done/d.total);
  $('loadTxt').textContent = (d.phase==='synth'?'音を準備中 ':'音源を読み込み中 ')+pct+'%';
  $('loadBar').style.width=pct+'%'; pill.hidden=false;
  if(P.starting) $('status').textContent='音源を準備中… '+pct+'%';
}
window.addEventListener('ws-load',e=>showLoad(e.detail));
showLoad(A.PROG);

/* ================= v5: phone interactions ================= */
function updateCbar(){ const el=document.getElementById('cbarTitle'); if(!el) return; el.textContent = route_==='practice' && cur ? cur.name : (document.getElementById('lTitle')?.textContent||''); }
// compact title bar after the large title scrolls away
try{ new IntersectionObserver(es=>{ document.body.classList.toggle('scrolled', !es[0].isIntersecting); },{rootMargin:'-10px 0px 0px 0px'}).observe($('lTitle')); }catch(e){}
// stand: tap = play/stop, horizontal swipe = next/previous pattern or exercise
let fxT=0;
function standFx(text){
  let fx=$('stand').querySelector('.standfx'); if(!fx){ fx=document.createElement('div'); fx.className='standfx'; $('stand').appendChild(fx); }
  fx.textContent=text; fx.classList.add('show'); clearTimeout(fxT); fxT=setTimeout(()=>fx.classList.remove('show'),650);
}
function swipeStand(dir){
  if(cur?.variants){
    const n=cur.variants.length, k=(((P.pendingVar??vIdxOf(cur))+dir)%n+n)%n; chooseVariant(k);
    standFx(`${dir>0?'次':'前'}のパターン ${k+1}/${n}${P.playing?'（次の周から）':''}`); return;
  }
  const list=allEx().filter(e=>e.cat===cur.cat); const i=list.findIndex(e=>e.id===cur.id); const next=list[(i+dir+list.length)%list.length];
  const was=P.playing; loadEx(next.id); if(was) start(); standFx(next.name);
}
(()=>{ const st=$('stand'); let sx=0,sy=0,t0=0,on=false;
  st.addEventListener('pointerdown',e=>{ if(e.pointerType==='mouse'&&e.button!==0) return; on=true; sx=e.clientX; sy=e.clientY; t0=performance.now(); });
  st.addEventListener('pointercancel',()=>{ on=false; });
  st.addEventListener('pointerup',e=>{ if(!on) return; on=false;
    const dx=e.clientX-sx, dy=e.clientY-sy, dt=performance.now()-t0;
    if(Math.abs(dx)>50 && Math.abs(dx)>Math.abs(dy)*1.5 && dt<900){ swipeStand(dx<0?1:-1); return; }
    if(Math.abs(dx)<10 && Math.abs(dy)<10 && dt<450){ if(P.playing){ stop(); standFx('停止'); } else { start(); standFx('再生'); } }
  });
})();
// settings as a bottom sheet on phones
function openSettings(){
  if(!isPhone()){ $('pOpts').open=true; $('pOpts').scrollIntoView({behavior:'smooth',block:'start'}); return; }
  const body=$('setSheetBody'), opts=$('pOpts').querySelector('.opts'); if(opts) body.appendChild(opts);
  $('setSheet').classList.add('open'); $('setSheet').setAttribute('aria-hidden','false'); document.body.style.overflow='hidden';
}
function closeSettings(){
  const sh=$('setSheet'); sh.classList.remove('open'); sh.setAttribute('aria-hidden','true'); document.body.style.overflow='';
  sh.querySelector('.sheet-panel').style.transform='';
  setTimeout(()=>{ const opts=$('setSheetBody').querySelector('.opts'); if(opts && !sh.classList.contains('open')) $('pOpts').appendChild(opts); },320);
}
$('setBtn').onclick=openSettings; $('setSheetDone').onclick=closeSettings; $('setSheetBd').onclick=closeSettings;
(()=>{ const head=$('setSheetHead'), panel=$('setSheet').querySelector('.sheet-panel'); let y0=null;
  head.addEventListener('pointerdown',e=>{ if(e.target.closest('button')) return; y0=e.clientY; panel.style.transition='none'; head.setPointerCapture(e.pointerId); });
  head.addEventListener('pointermove',e=>{ if(y0==null) return; const dy=Math.max(0,e.clientY-y0); panel.style.transform=`translateY(${dy}px)`; });
  const end=e=>{ if(y0==null) return; const dy=e.clientY-y0; y0=null; panel.style.transition=''; if(dy>80) closeSettings(); else panel.style.transform=''; };
  head.addEventListener('pointerup',end); head.addEventListener('pointercancel',end);
})();
document.addEventListener('keydown',e=>{ if(e.key==='Escape' && $('setSheet').classList.contains('open')) closeSettings(); });
// keep the screen awake while playing (re-acquire after returning to the app)
document.addEventListener('visibilitychange',()=>{ if(document.visibilityState==='visible' && P.playing){ try{ navigator.wakeLock?.request('screen').then(l=>P.wake=l).catch(()=>{}); }catch(e){} } });
$('exTip').addEventListener('click',()=>$('exTip').classList.toggle('open'));
updateCbar();
})();
