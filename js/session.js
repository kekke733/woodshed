/* Woodshed jazz session: walking bass, piano comping + solo lines, trading 4s/8s/choruses */
(()=>{
'use strict';
const W = window.W, A = W.audio, $ = W.$, esc = W.esc;

/* ---------- Harmony ---------- */
const NOTE = {C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const TONES = {maj7:[0,4,7,11],'7':[0,4,7,10],m7:[0,3,7,10],m7b5:[0,3,6,10],dim7:[0,3,6,9],'6':[0,4,7,9],m6:[0,3,7,9]};
const VOICE = {maj7:[[4,7,11,14],[11,14,16,19]],'7':[[4,9,10,14],[10,14,16,21]],m7:[[3,7,10,14],[10,14,15,19]],m7b5:[[3,6,10,12],[10,12,15,18]],dim7:[[0,3,6,9],[3,6,9,12]],'6':[[4,7,9,14],[9,14,16,19]],m6:[[3,7,9,14],[9,14,15,19]]};
const SCALE = {maj7:[0,2,4,5,7,9,11],'6':[0,2,4,5,7,9,11],'7':[0,2,4,5,7,9,10],m7:[0,2,3,5,7,9,10],m6:[0,2,3,5,7,9,11],m7b5:[0,1,3,5,6,8,10],dim7:[0,2,3,5,6,8,9,11]};
function normQ(q){
  q=q.replace(/\(.*?\)/g,'').replace(/^-/,'m').replace(/^min/,'m').replace(/^mi(?!n)/,'m');
  if(/^(ø|m7b5|m7-5|h)/.test(q)) return 'm7b5';
  if(/^(°|o|dim)/.test(q)) return 'dim7';
  if(/^(Δ|maj|M7|M9|ma7|\^)/.test(q)) return 'maj7';
  if(/^m(maj|Δ|M)/.test(q)) return 'm6';
  if(/^m6/.test(q)) return 'm6';
  if(/^m/.test(q)) return 'm7';
  if(q===''||/^(6|69|6\/9|add9|2)$/.test(q)) return '6';
  return '7';                                                  // 7, 9, 13, alt, sus, 7b9 ...
}
function parseChord(sym){
  const m=sym.split('/')[0].match(/^([A-G])([b#♭♯]?)(.*)$/); if(!m) return null;
  let root=NOTE[m[1]]+(/[b♭]/.test(m[2])?-1:/[#♯]/.test(m[2])?1:0);
  root=(root+12)%12;
  return {sym, root, q:normQ(m[3]), suf:m[3]+(sym.includes('/')?'/'+sym.split('/')[1]:'')};
}
const KEYNAME=['C','D♭','D','E♭','E','F','F#','G','A♭','A','B♭','B'];
const ROOTNAME=['C','Db','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
const SL={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
function shiftSlash(suf,sh){ return suf.replace(/\/([A-G])([b#]?)$/,(_,a,b)=>'/'+ROOTNAME[((SL[a]+(b==='b'?-1:b==='#'?1:0)+sh)%12+12)%12]); }
function parseForm(f, sh=0){ return f.bars.map(b=>b.trim().split(/\s+/).map(parseChord).filter(Boolean).map(c=>{ if(!sh) return c; const root=((c.root+sh)%12+12)%12; return {...c, root, sym:ROOTNAME[root]+shiftSlash(c.suf,sh)}; })); }
const keyShift = () => +($('sKey')?.value||0);
// Parse user text: bars separated by "|" or new lines; "%" repeats the previous bar
function parseChart(text){
  const bars=[], bad=[];
  text.replace(/\n/g,'|').split('|').map(x=>x.trim()).filter(Boolean).forEach(b=>{
    if(b==='%'||b==='-'){ if(bars.length) bars.push(bars[bars.length-1]); return; }
    const cs=b.split(/\s+/);
    if(![1,2,4].includes(cs.length)) bad.push(`「${b}」は1小節に1・2・4個のコードにしてください`);
    cs.forEach(c=>{ if(!parseChord(c)) bad.push(`「${c}」はコードとして読めません`); });
    bars.push(cs.join(' '));
  });
  return {bars, bad};
}
const fmtChord = s => s.replace('maj7','Δ7').replace('m7b5','ø7').replace('dim7','°7').replace(/b(?=\d|m|$|°|Δ|ø)/,'♭').replace(/^([A-G])b/,'$1♭');

/* ---------- State ---------- */
const Z = {playing:false, starting:false, bar:-2, beat:0, nextT:0, timer:0, vis:[], bpm:160, swing:.66,
  form:null, formKey:'fblues', lastBass:41, lastVoice:null, mel:72, dir:1, phrase:0, rest:0, chorusShown:-1, bassPlan:[]};
const rnd = () => Math.random();
const pickW = arr => { const tot=arr.reduce((s,x)=>s+x[1],0); let r=rnd()*tot; for(const x of arr){ if((r-=x[1])<=0) return x[0]; } return arr[0][0]; };
const cfg = () => ({
  form:$('sForm').value, mode:$('sMode').value, first:$('sFirst').checked, drums:$('sDrums').checked,
  pianoSolo:$('sPianoSolo').checked, bassSolo:$('sBassSolo').checked, guide:$('sGuide').value,
});
const flen = () => Z.form.length;
function tradeLen(){ const m=$('sMode').value; return m==='trade4'?4:m==='trade8'?8:m==='trade12'?flen():0; }
function headChoruses(){ const mel=W.FORMS[Z.formKey]?.melody; if(!mel?.length) return 1; const last=Math.max(...mel.map(n=>n[0])); return Math.max(1, Math.ceil((last+.001)/(flen()*4))); }
function headBeat(bar){ const hl=flen()*headChoruses(); const N=+$('sChoruses').value*flen(); return (bar<hl ? bar : bar-hl-N)*4; }
const hasHead = () => !!(W.FORMS[Z.formKey]?.melody?.length && $('sHead').checked);
function sectionOf(bar){
  if(bar<0) return 'count';
  let off=$('sFirst').checked?flen():0;
  if(hasHead()){
    const len=flen()*headChoruses(), N=+$('sChoruses').value*flen();
    if(bar<len) return 'head';
    if(N>0){ const out=len+N; if(bar>=out+len) return 'end'; if(bar>=out) return 'head'; }
    off=len;
  }
  const m=$('sMode').value; if(m==='comp'||m==='listen') return 'band';
  if(bar<off) return 'band';
  return Math.floor((bar-off)/tradeLen())%2===0 ? 'band' : 'you';
}
/* ---------- Melody (head) ---------- */
function melodyShift(mel){ const ps=mel.map(n=>n[2]).sort((a,b)=>a-b); const med=ps[Math.floor(ps.length/2)]||72; let sh=0; while(med+sh<68) sh+=12; while(med+sh>80) sh-=12; return sh; }
function playMelody(fromBeat, toBeat, t0, spb){
  const mel=W.FORMS[Z.formKey].melody;
  const cnt={}; for(const n of mel) cnt[n[0].toFixed(3)]=(cnt[n[0].toFixed(3)]||0)+1;
  for(const [st,d,m] of mel){
    if(st<fromBeat||st>=toBeat) continue;
    const rel=st-fromBeat, b=Math.floor(rel+1e-6), f=rel-b;
    const t=t0+(b+(Math.abs(f-.5)<.02?Z.swing:f))*spb + (rnd()-.5)*.006;
    const n=m+Z.melShift, v=.56+rnd()*.06, dur=Math.max(.15,d*.94)*spb;
    A.piano(n,t,dur,v); if(cnt[st.toFixed(3)]===1) A.piano(n-12,t+.004,dur,v*.6);
  }
}
function chordsOf(bar){ return Z.form[((bar%flen())+flen())%flen()]; }
function chordAt(bar,pos){ while(pos>=4){ pos-=4; bar++; } const cs=chordsOf(bar); return cs[Math.min(cs.length-1, Math.floor(pos/(4/cs.length)))]; }

/* ---------- Bass ---------- */
function nearest(pc, ref, lo=31, hi=50){ let best=null; for(let n=pc;n<=hi+12;n+=12){ if(n<lo) continue; if(n>hi) break; if(best===null||Math.abs(n-ref)<Math.abs(best-ref)) best=n; } if(best===null) best=pc+36; return best; }
function planBass(bar){
  const cs=chordsOf(bar), nb=4/cs.length, out=[];
  cs.forEach((c,ci)=>{
    const next = ci<cs.length-1 ? cs[ci+1] : chordsOf(bar+1)[0];
    const r = nearest(c.root, Z.lastBass);
    const T = TONES[c.q];
    const clamp = n => { while(n>55) n-=12; while(n<28) n+=12; return n; };
    let mids=[];
    if(nb===4){
      const p = pickW([['A',3],['B',2],['C',2],['D',1]]);
      if(p==='A') mids=[r+T[1], r+T[2]];
      else if(p==='B') mids=[r+2, r+T[1]];
      else if(p==='C') mids=[r+T[2], r+T[3]];
      else mids = r-12+T[2]>=28 ? [r-12+T[3], r-12+T[2]] : [r+T[1], r+T[2]];
      mids=mids.map(clamp);
    }
    const prev = mids.length?mids[mids.length-1]:r;
    const tgt = nearest(next.root, prev);
    const appr = clamp(pickW([[tgt-1,3],[tgt+1,2],[tgt+7>52?tgt-5:tgt+7,2]]));
    if(nb===1){ out.push(r); Z.lastBass=r; return; }
    out.push(r, ...mids, appr);
    Z.lastBass = appr;
  });
  return out;
}

/* ---------- Piano ---------- */
function voiceLead(c){
  let best=null, bestCost=1e9;
  for(const V of VOICE[c.q]){
    for(let k=-1;k<=2;k++){
      const notes=V.map(i=>c.root+i+48+12*k); if(notes[0]<50||notes[0]>61) continue;
      const cost = Z.lastVoice ? notes.reduce((s,n,i)=>s+Math.abs(n-Z.lastVoice[i]),0) : Math.abs(notes[1]-60);
      if(cost<bestCost){ bestCost=cost; best=notes; }
    }
  }
  Z.lastVoice=best; return best;
}
const COMP = [ // positions in beats; .66 = swung "a"
  [[[0,.6],[1.66,.5]],3],   [[[1.66,1.2],[3.66,.6]],2], [[[.66,.4],[2,.6]],2], [[[1,.3],[3,.3]],2],
  [[[0,1.6]],2], [[[2.66,.8]],2], [[[3.66,.8]],2], [[],1], [[[1.66,.4],[2.66,.4]],1],
];
const COMP_SPARSE = [[[[0,1.2]],3],[[[1.66,.8]],2],[[[3.66,.6]],2],[[],3],[[[2,.6]],1]];
const tpos = (barT,spb,pos) => { const b=Math.floor(pos+1e-6), f=pos-b; return barT + (b + (f>.5?Z.swing:f))*spb; };
function compBar(bar, barT, spb, sparse){
  const pat = pickW(sparse?COMP_SPARSE:COMP);
  for(const [pos,dur] of pat){
    const c = chordAt(bar, pos%1>.5 ? pos+.5 : pos);
    let notes=voiceLead(c); const t=tpos(barT,spb,pos)+(rnd()-.5)*.008; let v=.32+rnd()*.12;
    if(sparse){ notes=[notes[0],notes[2]].map(n=>n>58?n-12:n); v*=.75; }
    notes.forEach((n,i)=>A.piano(n, t+i*.004, dur*spb, v*(i===0?.9:1)));
  }
}
/* ---------- Piano solo: bebop / hard-bop vocabulary ----------
 * Phrase types: bebop eighth-note lines (guide tones on the beat, chromatic/scale approaches,
 * enclosures, 1-2-3-5 arpeggios), blues riffs with call & response, block chords,
 * octave lines, and descending triplet runs. Phrases start on pickups and end with a short accented "bap".
 */
const BEBOP = {'7':[0,2,4,5,7,9,10,11], maj7:[0,2,4,5,7,8,9,11], '6':[0,2,4,5,7,8,9,11], m7:[0,2,3,4,5,7,9,10], m6:[0,2,3,5,7,9,11], m7b5:[0,1,3,5,6,8,10], dim7:[0,2,3,5,6,8,9,11]};
const GUIDE = {'7':[4,10,2,9], m7:[3,10,2,7], maj7:[4,11,9,2], '6':[4,9,2,7], m6:[3,9,2,7], m7b5:[3,10,6], dim7:[0,3,6,9]};
const LO=60, HI=86;
const pcOf = (n,root) => ((n-root)%12+12)%12;
function nearestIn(from, root, set, dir=0, minStep=0){
  for(let d=minStep; d<=12; d++) for(const s of (dir?[dir]:[1,-1])){ const n=from+s*d; if(n>=LO-3&&n<=HI+2&&set.includes(pcOf(n,root))) return n; }
  return from;
}
function guideTarget(c, from, dir){
  const pref=GUIDE[c.q], all=TONES[c.q].concat(pref);
  let best=null, score=1e9;
  for(let d=1; d<=6; d++) for(const s of [dir,-dir]){
    const n=from+s*d; if(n<LO||n>HI) continue;
    const pc=pcOf(n,c.root); if(!all.includes(pc)) continue;
    const sc=d+(s!==dir?2.5:0)+(pref.includes(pc)?0:1.5)+(pc===0?1:0);
    if(sc<score){ score=sc; best=n; }
  }
  return best ?? nearestIn(from,c.root,TONES[c.q]);
}
const L = {active:false, rest:0};
function resetSolo(){ Object.assign(L,{active:false,rest:0,mel:76,dir:-1,forced:null,arc:null,lastMotif:null}); }

function lineBebop(bar, from, end, ev, octave){
  let i=from;
  while(i<end){
    const beat=i>>1, up=i&1, c=chordAt(bar,beat), r=rnd();
    // 1-2-3-5 / 3-5-7-9 arpeggio up, then turn downward
    if(!up && end-i>=4 && r<.16){
      const ext = TONES[c.q].concat(c.q==='7'||c.q==='m7'||c.q==='maj7'?[2]:[]);
      let n = L.mel>74 ? nearestIn(L.mel-7, c.root, TONES[c.q]) : nearestIn(L.mel-2, c.root, TONES[c.q]);
      const fig = rnd()<.5 ? 'arp' : 'scale';
      for(let k=0;k<4;k++){
        ev.push({p:beat+k*.5, n:[n], d:.46, v:k%2?.5:.42, oct:octave});
        n = fig==='arp' ? nearestIn(n+1, c.root, ext, 1) : (k===2 ? nearestIn(n+3, c.root, TONES[c.q], 1) : nearestIn(n+1, c.root, BEBOP[c.q], 1));
      }
      L.mel=ev[ev.length-1].n[0]; L.dir=-1; L.forced=null; i+=4; continue;
    }
    // enclosure as a triplet into the next beat's guide tone
    if(!up && end-i>=3 && r<.3){
      const nc=chordAt(bar,beat+1), tgt=guideTarget(nc, L.mel, L.dir);
      const above=nearestIn(tgt+1, nc.root, BEBOP[nc.q], 1, 1);
      const start=L.forced ?? guideTarget(c, L.mel, L.dir);
      [[start,0],[above,1/3],[tgt-1,2/3]].forEach(([n,o])=>ev.push({p:beat+o, n:[n], d:.3, v:o?.46:.42, tri:true, oct:octave}));
      L.mel=tgt-1; L.forced=tgt; i+=2; continue;
    }
    let n;
    if(!up){ n = L.forced ?? guideTarget(c, L.mel, L.dir); L.forced=null; }
    else {
      const nc=chordAt(bar,(i+1)>>1), tgt=guideTarget(nc, L.mel, L.dir); L.forced=tgt;
      const opt=pickW([['chrom',3],['above',2],['pass',3]]);
      if(opt==='chrom') n = tgt + (rnd()<.65?-1:1);
      else if(opt==='above') n = nearestIn(tgt+1, nc.root, BEBOP[nc.q], 1, 1);
      else { n = nearestIn(L.mel+L.dir, c.root, BEBOP[c.q], L.dir, 1); if(n===tgt) n=tgt-1; }
      if(n===L.mel) n=tgt-1;
    }
    if(!(octave && up && rnd()<.25)) ev.push({p:beat+(up?.5:0), n:[n], d:.47, v:up?.5:.41, oct:octave});
    L.mel=n;
    if(L.mel>HI-3) L.dir=-1; else if(L.mel<LO+5) L.dir=1; else if(!up && rnd()<.14) L.dir*=-1;
    i++;
  }
}
const RIFFS = [ // [beat position, semitones above key, flag]  g=grace from below, s=short accent, l=long
  [[.5,7],[1,10],[1.5,7],[2,4,'g'],[2.5,0,'s']],
  [[0,12],[.5,10],[1,7],[1.5,6],[2,5],[2.5,3],[3,0,'l']],
  [[.5,4,'g'],[1,7],[1.5,9],[2,7,'l'],[3.5,4,'g']],
  [[.5,9],[1,9],[1.5,7],[2,9,'s'],[2.5,10],[3,12,'l']],
  [[0,3],[.5,4],[1,7],[1.5,12],[2,10,'s'],[3.5,3,'g']],
  [[.5,12],[1,12,'s'],[2.5,10],[3,7,'g'],[3.5,9,'s']],
];
function lineBlues(bar, ev){
  if(L.riffBar%2===1){ L.riffBar++; return; }      // answer bar: leave space
  const key=Z.form[0][0].root; let base=key+60; while(base>66) base-=12;
  const riff=L.riff, last=riff.length-1;
  riff.forEach(([p,deg,f],k)=>{
    let n=base+deg; if(L.riffBar>=2 && k===last) n+= (rnd()<.5?-2:3);   // vary the tag on the repeat
    const e={p, n:L.octave?[n,n-12]:[n], d:f==='l'?1.3:f==='s'?.28:.46, v:f==='s'?.62:.48+(p%1?.05:0)};
    if(f==='g') e.grace=true;
    ev.push(e);
  });
  L.riffBar++;
}
const BLOCK_RHY = [[[.5,.42],[1.5,.42],[2.5,1.1]], [[0,.42],[.5,.42],[1.5,.9],[3,.42],[3.5,.42]], [[1,.42],[1.5,.42],[2,.42],[2.5,.9]], [[.5,.42],[1,.42],[2,.3],[2.5,.42],[3.5,.6]]];
function lineBlock(bar, ev){
  const rhy=pickW(BLOCK_RHY.map(r=>[r,1]));
  let m=Math.max(L.mel,70);
  for(const [p,d] of rhy){
    const c=chordAt(bar,Math.floor(p)), ext=TONES[c.q].concat([2]);
    m = nearestIn(m + L.dir*(rnd()<.5?1:2), c.root, BEBOP[c.q], L.dir, 1);
    if(m>HI-2) L.dir=-1; if(m<70) L.dir=1;
    let below;
    if(ext.includes(pcOf(m,c.root))){ const a=nearestIn(m-1,c.root,ext,-1,0), b=nearestIn(a-1,c.root,ext,-1,0); below=[a,b]; }
    else below=[m-3,m-6];                                    // passing diminished
    ev.push({p, n:[m,...below,m-12], d, v:.55+(p%1?.05:0)});
  }
  L.mel=m;
}
function lineRun(bar, ev){
  const b0 = rnd()<.5?0:1, c=chordAt(bar,b0), ext=TONES[c.q].concat([2]);
  let n=nearestIn(Math.min(HI,L.mel+7), c.root, ext);
  for(let k=0;k<6;k++){ ev.push({p:b0+k/3, n:[n], d:.3, v:.5-k*.015, tri:true}); n=nearestIn(n-1,c.root,ext,-1); }
  const nc=chordAt(bar,b0+2); const t=guideTarget(nc,n,-1);
  ev.push({p:b0+2, n:[t], d:.9, v:.52}); L.mel=t;
}
/* ---------- Phrase planning: each band section is told as 4-bar arcs ----------
 * bar 1 statement (motif) → bar 2 answer (motif sequenced / varied) → bar 3 development (line)
 * → bar 4 cadence: line comes down and lands with an accent, then space. The last arc of a
 * section hands off: the landing is punctuated by a left-hand stab and nothing follows it.
 * A pickup is played at the end of the drummer's 4 into the piano's next statement.
 */
const CELLS = [ // [beat, duration, triplet?]
  [[.5,.5],[1,.5],[1.5,.5],[2,1]],
  [[0,.5],[.5,.5],[1,.5],[1.5,.5],[2,.5],[2.5,1]],
  [[.5,.5],[1.5,.5],[2,.5],[2.5,.5],[3,.6]],
  [[0,1/3,1],[1/3,1/3,1],[2/3,1/3,1],[1,1],[2.5,.5],[3,.6]],
  [[1,.5],[1.5,.5],[2,1.5]],
  [[.5,1],[1.5,.5],[2,.5],[2.5,.5],[3,.8]],
  [[0,.5],[.5,.5],[1,1],[2.5,.5],[3,.5],[3.5,.5]],
];
function makeMotif(){
  const cell=CELLS[Math.floor(rnd()*CELLS.length)];
  let st=0; const steps=cell.map((_,i)=>{ if(!i) return 0; st+=pickW([[1,3],[-1,3],[2,2],[-2,1],[3,1],[-3,.5]]); return st; });
  return {cell, steps};
}
function bebopNotes(c){ const s=BEBOP[c.q], out=[]; for(let n=52;n<=92;n++) if(s.includes(pcOf(n,c.root))) out.push(n); return out; }
function realize(motif, bar, near, shift=0){
  const c=chordAt(bar,0), sc=bebopNotes(c);
  const anchor=guideTarget(c, near, -1);
  let idx=sc.findIndex(n=>n>=anchor); if(idx<0) idx=sc.length-1;
  return motif.cell.map(([p,d,tri],k)=>{
    let n=sc[Math.max(0,Math.min(sc.length-1, idx+motif.steps[k]+shift))];
    const cc=chordAt(bar,Math.floor(p));
    if(p%1===0){ if(!TONES[cc.q].concat(GUIDE[cc.q]).includes(pcOf(n,cc.root))) n=nearestIn(n,cc.root,TONES[cc.q].concat(GUIDE[cc.q])); }
    else if(!BEBOP[cc.q].includes(pcOf(n,cc.root))) n=nearestIn(n,cc.root,BEBOP[cc.q]);
    while(n>HI) n-=12; while(n<LO) n+=12;
    return {p, n:[n], d:d*.95, v:p%1?.52:.45, tri:!!tri};
  });
}
function sectionInfo(bar){
  const sec=sectionOf(bar); let s=bar, e=bar, g=0;
  while(s>0 && sectionOf(s-1)===sec && g++<128) s--;
  g=0; while(sectionOf(e+1)===sec && g++<128) e++;
  const arcStart=s+Math.floor((bar-s)/4)*4, arcEnd=Math.min(arcStart+3,e);
  return {start:s, end:e, arcStart, arcIdx:bar-arcStart, arcLen:arcEnd-arcStart+1, finalArc:arcEnd===e && e-s<120, arcNo:(arcStart-s)/4};
}
function planArc(bar, info){
  const blues=/blues/.test(Z.formKey) && chordAt(bar,0).q==='7';
  const continuous = info.end-info.start>=120;
  const arc={start:bar, blues:blues && rnd()<.45, rest: continuous && info.arcNo>0 && rnd()<.15, block: info.arcNo>=2 && rnd()<.35};
  if(arc.blues){ arc.riff=RIFFS[Math.floor(rnd()*RIFFS.length)]; arc.octave=rnd()<.35; }
  arc.motif = L.lastMotif && rnd()<.4 ? {cell:L.lastMotif.cell, steps:L.lastMotif.steps.map(x=>x+1)} : makeMotif();
  L.lastMotif=arc.motif;
  L.mel = 70+Math.floor(rnd()*6); L.forced=null;
  arc.ev0 = arc.blues ? riffEvents(arc) : realize(arc.motif, bar, L.mel);
  return arc;
}
function riffEvents(arc, vary){
  const key=Z.form[0][0].root; let base=key+60; while(base>66) base-=12;
  return arc.riff.map(([p,deg,f],k)=>{
    let n=base+deg; if(vary && k===arc.riff.length-1) n+= rnd()<.5?-2:3;
    const e={p, n:arc.octave?[n,n-12]:[n], d:f==='l'?1.3:f==='s'?.28:.46, v:f==='s'?.62:.48+(p%1?.05:0)};
    if(f==='g') e.grace=true; return e;
  });
}
function cadence(bar, ev, final){
  L.dir=-1;
  const land = final ? pickW([[2.5,3],[3,2],[2,1]]) : pickW([[3,2],[3.5,1],[2.5,1]]);
  const slot=land*2;
  if(slot-1>0) lineBebop(bar, 0, slot-1, ev, false);
  const c=chordAt(bar,Math.floor(land));
  const tgt=nearestIn(Math.min(L.mel,74)-2, c.root, TONES[c.q].slice(0,3), -1);
  const appr=nearestIn(tgt+1, c.root, BEBOP[c.q], 1, 1);
  ev.push({p:land-.5, n:[appr], d:.45, v:.5});
  ev.push({p:land, n:[tgt], d:final?.32:.6, v:.66});
  L.mel=tgt;
  return land;
}
function playEvents(ev, barT, spb){
  for(const e of ev){
    const b=Math.floor(e.p+1e-6), f=e.p-b;
    const t = barT + (b + (e.tri ? f : f>.4&&f<.6 ? Z.swing : f))*spb + (rnd()-.5)*.01 + (f?.004:0);
    const notes = e.oct ? [e.n[0], e.n[0]-12] : e.n;
    if(e.grace) A.piano(notes[0]-1, t-.04, .06, e.v*.55);
    notes.forEach((n,k)=>A.piano(n, t+k*.003, e.d*spb, Math.min(.75,(e.v+(rnd()-.5)*.06)*(k?.82:1))));
  }
}
function stab(bar, barT, spb, pos, v){
  const c=chordAt(bar,Math.floor(pos)); const vo=voiceLead(c);
  const b=Math.floor(pos), f=pos-b, t=barT+(b+(f?Z.swing:0))*spb;
  vo.forEach((n,i)=>A.piano(n, t+i*.004, .35*spb, v));
}
// Pickup into the next band section (called on the last bar before it)
function pickupInto(nextBar, barT, spb){
  const info=sectionInfo(nextBar);
  L.arc=planArc(nextBar, info);
  if(L.arc.rest) return;
  const first=L.arc.ev0[0]; if(!first || first.p>1) return;
  const n0=first.n[0], c=chordAt(nextBar,0);
  const notes = first.p>=.5 ? [[3,nearestIn(n0+3,c.root,BEBOP[c.q],1,1)],[3.5,n0+1]] : [[2.5,nearestIn(n0+4,c.root,BEBOP[c.q],1,2)],[3,nearestIn(n0+2,c.root,BEBOP[c.q],1,1)],[3.5,n0-1]];
  playEvents(notes.map(([p,n])=>({p,n:[n],d:.45,v:.48})), barT, spb);
}
// Returns the landing beat if this bar hands off (so the left hand only stabs there)
function soloBar(bar, barT, spb){
  const info=sectionInfo(bar), k=info.arcIdx, last=k===info.arcLen-1;
  if(k===0 && L.arc?.start!==bar) L.arc=planArc(bar, info);
  const arc=L.arc; if(!arc || arc.rest) return null;
  const ev=[]; let handoff=null;
  if(last && (k>0 || info.arcLen===1)){
    const land=cadence(bar, ev, info.finalArc);
    if(info.finalArc) handoff=land;
  } else if(k===0){
    if(arc.block) lineBlock(bar, ev); else ev.push(...arc.ev0.map(e=>({...e})));
    const l=ev[ev.length-1]; if(l) L.mel=l.n[0];
  } else if(k===1){
    if(arc.blues){ const tail=riffEvents(arc).slice(-2).map(e=>({...e,p:e.p+1})).filter(e=>e.p<4); ev.push(...tail); }
    else if(arc.block) lineBlock(bar, ev);
    else {
      const v=pickW([['seq',3],['tail',1],['line',1]]);
      if(v==='seq'){ const r=realize(arc.motif, bar, L.mel+(rnd()<.6?2:-2)); r[r.length-1].d=Math.max(r[r.length-1].d,1.2); if(rnd()<.5) r[r.length-1].n=[nearestIn(r[r.length-1].n[0]+1,chordAt(bar,Math.floor(r[r.length-1].p)).root,GUIDE[chordAt(bar,Math.floor(r[r.length-1].p)).q],1)]; ev.push(...r); }
      else if(v==='tail'){ ev.push(...arc.ev0.slice(-3).map(e=>({...e,p:e.p+.5})).filter(e=>e.p<4)); }
      else { L.dir=-1; lineBebop(bar, 1, 6, ev, false); }
    }
    const l=ev[ev.length-1]; if(l) L.mel=l.n[0];
  } else {
    if(arc.blues) ev.push(...riffEvents(arc,true));
    else if(info.arcNo>=1 && rnd()<.3) lineRun(bar, ev);
    else { L.dir = L.mel<76 ? 1 : -1; lineBebop(bar, rnd()<.5?0:1, 8, ev, info.arcNo>=2 && rnd()<.3); }
  }
  playEvents(ev, barT, spb);
  return handoff;
}

/* ---------- Drums ---------- */
function drumsBeat(t, spb, beat, bar, crashIn){
  const d='sdrum';
  if(crashIn && beat===0){ A.play('c',t,.85,d); A.play('k',t,.8,d); }
  else A.play('r',t,beat%2?.66:.55,d);
  if(beat%2===1){ A.play('r',t+Z.swing*spb,.36,d); A.play('p',t,.7,d); }
  A.play('k',t,.17,d);
  if(rnd()<.12) A.play('s',t+Z.swing*spb,.25+rnd()*.3,d);
}

/* ---------- Scheduler ---------- */
function tick(){ while(Z.playing && Z.nextT < A.now()+.15) stepBeat(); }
function stepBeat(){
  const spb=60/Z.bpm, t=Z.nextT, bar=Z.bar, beat=Z.beat, sec=sectionOf(bar), c=cfg();
  if(sec==='count'){
    if(bar===-2 ? beat%2===0 : true) A.click(t, beat===0);
    if(bar===-1 && beat===0 && hasHead()) playMelody(-4, 0, t, spb);
    if(bar===-1 && beat===0 && sectionOf(0)==='band' && c.pianoSolo && c.mode!=='listen') pickupInto(0, t, spb);
  } else {
    if(beat===0){
      Z.bassPlan = planBass(bar);
      const nextSec = sectionOf(bar+1);
      if(sec==='end'){
        const c0=chordsOf(0)[0]; const vo=voiceLead(c0);
        vo.forEach((n,i)=>A.piano(n,t+i*.012,spb*3,.42)); A.piano(c0.root+72,t+.05,spb*3,.5);
        A.bass(nearest(c0.root,36,28,40),t,spb*3,.85);
        if(c.drums||c.mode==='listen'){ A.play('c',t,.9,'sdrum'); A.play('k',t,.8,'sdrum'); }
        Z.vis.push({t:t+spb*3.2, finish:true});
      }
      if(sec==='head'){
        compBar(bar, t, spb, true);
        const fb=headBeat(bar); playMelody(fb, fb+4, t, spb);
      }
      if(hasHead() && nextSec==='head' && sec!=='head') playMelody(-4, 0, t, spb);
      if(sec==='band'){
        const solo = c.pianoSolo && c.mode!=='listen';
        if(solo){
          const land=soloBar(bar, t, spb);
          if(land!=null){ stab(bar,t,spb,0,.3); stab(bar,t,spb,land,.52); }
          else compBar(bar, t, spb, true);
          if(bar>0 && sectionOf(bar-1)==='you') stab(bar,t,spb,0,.5);
        } else compBar(bar, t, spb, false);
      }
      if(c.pianoSolo && c.mode!=='listen' && sec!=='band' && nextSec==='band') pickupInto(bar+1, t, spb);
    }
    if(sec==='end'){ /* ending chord only */ }
    else if(sec==='band' || sec==='head' || c.bassSolo) A.bass(Z.bassPlan[beat], t, spb*.9, .78+(beat%2?.07:0)+rnd()*.05);
    if((sec==='band'||sec==='head') && (c.drums || c.mode==='listen')) drumsBeat(t, spb, beat, bar, sectionOf(bar-1)==='you' && bar>0);
    if(sec==='you'){
      if(c.guide==='all' || (c.guide==='24' && beat%2===1)) A.click(t, false);
    }
  }
  Z.vis.push({t, bar, beat, sec});
  Z.nextT += spb; Z.beat++;
  if(Z.beat>=4){ Z.beat=0; Z.bar++; }
}
function draw(){
  if(Z.playing){
    const now=A.now();
    while(Z.vis.length && Z.vis[0].t<=now) applyVis(Z.vis.shift());
  }
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);

/* ---------- UI ---------- */
function renderGrid(chorus){
  const g=$('sGrid'); g.innerHTML='';
  const len=Z.form.length;
  const perRow = len>=16 && len%8===0 ? 8 : 4;
  g.style.setProperty('--cols', perRow);
  Z.form.forEach((cs,i)=>{
    const bar = chorus*len+i, sec = chorus<0 ? 'band' : sectionOf(bar);
    const d=document.createElement('div'); d.className='fbar '+(Z.playing&&chorus>=0?({head:'band',end:''}[sec]??sec):''); d.dataset.i=i;
    const lab = W.FORMS[Z.formKey]?.labels?.[i];
    d.innerHTML = `<span class="fno">${lab?`<b class="flab">${lab}</b> `:''}${i+1}</span><span class="fch">${cs.map(x=>esc(fmtChord(x.sym))).join('<i> </i>')}</span>`;
    g.appendChild(d);
  });
  Z.chorusShown=chorus;
}
function applyVis(v){
  if(v.finish){ stop(); $('sBig').textContent='おしまい'; $('sSub').textContent='テーマ→ソロ→テーマを1曲通しました。▶ でもう一度'; return; }
  const len=Z.form.length, c=cfg();
  const dots=$('sDots').querySelectorAll('i');
  dots.forEach((d,k)=>d.className = k===v.beat ? 'on'+(k===0?' one':'') : '');
  const big=$('sBig'), sub=$('sSub'), panel=$('sStatus');
  if(v.sec==='count'){
    big.textContent = v.bar===-2 ? (v.beat<2?'1':'2') : String(v.beat+1);
    sub.textContent='カウント'; panel.className='sstatus count'; return;
  }
  const chorus=Math.floor(v.bar/len), i=v.bar%len;
  if(chorus!==Z.chorusShown) renderGrid(chorus);
  if(v.beat===0){
    $('sGrid').querySelectorAll('.fbar').forEach(x=>x.classList.toggle('now', +x.dataset.i===i));
    let left=1; while(sectionOf(v.bar+left)===v.sec && left<64) left++;
    const next=sectionOf(v.bar+left);
    const isTrade = tradeLen()>0;
    if(v.sec==='you'){ big.textContent='あなたのソロ'; }
    else if(v.sec==='head') big.textContent='テーマ · あなたは伴奏';
    else if(v.sec==='end') big.textContent='エンディング';
    else if(c.mode==='listen') big.textContent='一緒に演奏';
    else big.textContent = c.pianoSolo ? 'ピアノのソロ · あなたは伴奏' : 'バンド · あなたは伴奏';
    let s = `コーラス ${chorus+1} · ${i+1}小節目`;
    if(isTrade && v.sec!==next) s += left===1 ? ` · 次の小節から${next==='you'?'あなたのソロ！':'バンドに戻る'}` : ` · あと${left}小節`;
    sub.textContent = s;
    panel.className = 'sstatus '+v.sec+(isTrade&&left===1?' warn':'');
  }
}
function setVolumes(){
  A.vol('bass',(+$('svBass').value/100)**1.4*1.1);
  A.vol('piano',(+$('svPiano').value/100)**1.4*1.1);
  A.vol('sdrum',(+$('svDrums').value/100)**1.5);
  A.vol('click',(+$('svClick').value/100)**1.5);
}
function setBpm(v){ Z.bpm=Math.max(60,Math.min(320,Math.round(v))); $('sBpmV').textContent=Z.bpm; $('sBpm').value=Z.bpm; saveCfg(); }
function saveCfg(){
  const s=W.DB.settings.session={};
  ['sForm','sMode','sGuide','sSwing','svBass','svPiano','svDrums','svClick','sChoruses'].forEach(id=>s[id]=$(id).value);
  ['sFirst','sDrums','sPianoSolo','sBassSolo','sHead'].forEach(id=>s[id]=$(id).checked);
  s.bpm=Z.bpm; W.save();
}
function loadForm(){ if(!W.FORMS[$('sForm').value]) $('sForm').value='fblues'; Z.formKey=$('sForm').value; Z.form=parseForm(W.FORMS[Z.formKey], keyShift()); const mel=W.FORMS[Z.formKey].melody; Z.melShift=mel?.length?keyShift()+melodyShift(mel.map(n=>[n[0],n[1],n[2]+keyShift()])):0; $('sFormInfo').textContent=W.FORMS[Z.formKey].sections+(mel?.length?' · ♪ メロディあり':''); if(!Z.playing) renderGrid(-1); const ks=keyShift(); $('sPickName').textContent=W.FORMS[Z.formKey].name+(ks?`（${ks>0?'+':''}${ks}）`:''); }
async function start(){
  if(Z.playing||Z.starting) return;
  W.practiceStop?.();
  Z.starting=true; $('sPlay').classList.add('busy');
  const onLoad=e=>{ const d=e.detail; if(d.total && d.phase!=='done') $('sSub').textContent=`音源を準備中… ${Math.round(100*d.done/d.total)}%`; }; window.addEventListener('ws-load',onLoad);
  try{ A.init(); A.ctx.resume(); setVolumes(); }catch(e){ Z.starting=false; $('sBig').textContent='音を鳴らせません'; $('sSub').textContent=e.message; return; }
  $('sBig').textContent='音源を準備中…'; $('sSub').textContent='ベースとピアノの音を作っています（初回のみ数秒）';
  try{ await A.withTimeout(Promise.all([A.buildBank(),A.buildBass(),A.buildPiano()]),20000); }catch(e){ $('sSub').textContent='一部の音源の準備に失敗しました'; }
  window.removeEventListener('ws-load',onLoad);
  Z.starting=false; $('sPlay').classList.remove('busy');
  loadForm();
  Object.assign(Z,{playing:true,bar:-2,beat:0,vis:[],lastVoice:null,lastBass:41,mel:72,dir:1,phrase:0,rest:0,chorusShown:-99,swing:+$('sSwing').value/100});
  resetSolo(); Z.nextT=A.now()+.15; Z.timer=setInterval(tick,25); tick();
  $('sPlay').setAttribute('aria-label','停止'); $('sPlayIcon').innerHTML='<rect x="7" y="6" width="6" height="18" fill="currentColor"/><rect x="17" y="6" width="6" height="18" fill="currentColor"/>';
  try{ navigator.wakeLock?.request('screen').then(l=>Z.wake=l).catch(()=>{}); }catch(e){}
}
function stop(){
  if(!Z.playing){ Z.starting=false; return; }
  Z.playing=false; clearInterval(Z.timer); Z.vis=[];
  $('sPlay').setAttribute('aria-label','再生'); $('sPlayIcon').innerHTML='<path d="M9 5l17 10-17 10z" fill="currentColor"/>';
  $('sBig').textContent='停止中'; $('sSub').textContent='▶ で2小節のカウントの後に始まります'; $('sStatus').className='sstatus';
  $('sDots').querySelectorAll('i').forEach(i=>i.className='');
  renderGrid(-1); W.save();
  try{ Z.wake?.release(); }catch(e){}
}

// controls
function mergeCustom(){
  for(const k of Object.keys(W.FORMS)) if(k.startsWith('my_')) delete W.FORMS[k];
  for(const f of (W.DB.customForms||[])) W.FORMS[f.id]={group:'my',name:f.name,bpm:f.bpm,bars:f.bars,melody:f.melody||null,sections:f.bars.length+'小節'};
}
function fillKeySelect(){
  $('sKey').innerHTML=[-5,-4,-3,-2,-1,0,1,2,3,4,5,6].map(v=>`<option value="${v}">${v===0?'原曲キー':(v>0?'+':'')+v+'（'+(v>0?'上':'下')+'）'}</option>`).join('');
}
function setKeyFor(){ const m=W.DB.settings.keys||{}; $('sKey').value=String(m[$('sForm').value]||0); }
function fillFormSelect(keep){
  mergeCustom();
  const groups={}; for(const [k,f] of Object.entries(W.FORMS)) (groups[f.group||'std'] ||= []).push([k,f]);
  $('sForm').innerHTML = Object.entries(W.FORM_GROUPS).filter(([g])=>groups[g]).map(([g,label])=>`<optgroup label="${esc(label)}">${groups[g].map(([k,f])=>`<option value="${k}">${esc(f.name)}</option>`).join('')}</optgroup>`).join('');
  if(keep && W.FORMS[keep]) $('sForm').value=keep;
}
fillFormSelect();
const sv=W.DB.settings.session||{};
['sForm','sMode','sGuide','sSwing','svBass','svPiano','svDrums','svClick','sChoruses'].forEach(id=>{ if(sv[id]!=null) $(id).value=sv[id]; });
['sFirst','sDrums','sPianoSolo','sBassSolo','sHead'].forEach(id=>{ if(sv[id]!=null) $(id).checked=sv[id]; });
setBpm(sv.bpm||160);
$('sForm').onchange=()=>{ setKeyFor(); loadForm(); if(!Z.playing && W.FORMS[Z.formKey].bpm) setBpm(W.FORMS[Z.formKey].bpm); saveCfg(); fillChartEditor(); };
/* ---------- My chord charts ---------- */
function chartPreview(){
  const {bars,bad}=parseChart($('cfText').value);
  $('cfMsg').textContent = bad.length ? bad.slice(0,3).join(' / ') : bars.length ? `${bars.length}小節 · 読み込みOK` : 'コード進行を入力してください';
  $('cfMsg').classList.toggle('err', !!bad.length);
  return {bars,bad};
}
let pendingMel=null, midiData=null;
function melInfo(){
  try{ const k0=$('sForm').value; drawRoll(pendingMel || (k0.startsWith('my_') ? W.FORMS[k0]?.melody : null) || W.FORMS[k0]?.melody); }catch(e){}
  const k=$('sForm').value, f=W.FORMS[k];
  const m = pendingMel || (k.startsWith('my_') ? f?.melody : null);
  $('cfMelInfo').textContent = pendingMel ? `読み込んだメロディ: ${pendingMel.length}音（保存すると曲に付きます）` : m?.length ? `メロディ: ${m.length}音` : 'メロディ: なし';
}
function applyMidiTrack(){
  if(!midiData) return;
  const tr=midiData.tracks[+$('cfTrack').value], off=+$('cfOffset').value||0;
  pendingMel = W.importer.monophonic(tr.notes).map(([st,d,m])=>[st-off,d,m]);
  melInfo();
}
$('cfFile').onchange=async e=>{
  const file=e.target.files[0]; if(!file) return;
  $('cfImpMsg').textContent='読み込み中…'; $('cfImpMsg').classList.remove('err'); $('cfMidi').hidden=true; midiData=null;
  try{
    const r=await W.importer.importFile(file);
    if(r.type==='xml'){
      pendingMel=r.melody; $('cfName').value=r.name; if(!$('cfBpm').value) $('cfBpm').value=160;
      if(r.bars){ $('cfText').value=r.bars.join(' | '); }
      $('cfSave').textContent='新しい曲として保存';
      $('cfImpMsg').textContent=`「${r.name}」: ${r.bars?r.bars.length+'小節のコード進行と':''}メロディ${r.melody.length}音を読み込みました。内容を確認して「新しい曲として保存」を押してください。` + (r.warnings.length?' ※'+r.warnings.join(' / '):'');
    } else {
      midiData=r; $('cfMidi').hidden=false;
      $('cfTrack').innerHTML=r.tracks.map((t,i)=>`<option value="${i}">${esc(t.name)}（${t.notes.length}音）</option>`).join('');
      $('cfTrack').value=r.best; $('cfOffset').value=0; applyMidiTrack();
      if(!$('cfName').value) $('cfName').value=r.name;
      $('cfImpMsg').textContent='MIDIからメロディを読み込みました。MIDIにはコードネームが入っていないので、コード進行は入力するか「選択中の曲をコピーして編集」で用意してください。メロディが1小節目の頭に合うように「開始位置」を調整できます。';
    }
    chartPreview();
  }catch(err){ pendingMel=null; $('cfImpMsg').textContent=err.message||String(err); $('cfImpMsg').classList.add('err'); }
  melInfo(); e.target.value='';
};
$('melText').oninput=()=>{ const pm=melFromEditor(); pendingMel=pm.mel; drawRoll(pendingMel); $('melEditMsg').textContent = pm.off.length ? `拍数が合わない小節: ${pm.off.slice(0,10).join(', ')}` : `${pm.mel.length}音 · すべての小節の拍数がそろっています`; melInfo(); };
$('melPlay').onclick=()=>{ const k0=$('sForm').value; audition(pendingMel || W.FORMS[k0]?.melody); };
$('cfTrack').onchange=applyMidiTrack; $('cfOffset').oninput=applyMidiTrack;
$('cfMelDel').onclick=()=>{ pendingMel=[]; melInfo(); $('cfMelInfo').textContent='メロディを外します（保存で反映）'; };
function fillChartEditor(){
  pendingMel=null; midiData=null; $('cfMidi').hidden=true; $('cfImpMsg').textContent='';
  const k=$('sForm').value, mine=k.startsWith('my_');
  $('cfDel').hidden=!mine; $('cfSave').textContent = mine ? 'この曲を更新' : '新しい曲として保存';
  if(mine){ const f=W.DB.customForms.find(x=>x.id===k); $('cfName').value=f.name; $('cfBpm').value=f.bpm; $('cfText').value=f.bars.join(' | '); chartPreview(); }
  melInfo();
}
$('cfText').oninput=chartPreview;
$('cfCopy').onclick=()=>{ const f=W.FORMS[$('sForm').value]; if(f.melody&&!pendingMel) pendingMel=f.melody.slice(); $('cfName').value=f.name+'（コピー）'; $('cfBpm').value=f.bpm||160; $('cfText').value=f.bars.join(' | '); W.$('cfDel').hidden=true; $('cfSave').textContent='新しい曲として保存'; chartPreview(); };
$('cfSave').onclick=()=>{
  const {bars,bad}=chartPreview(); const name=$('cfName').value.trim();
  if(!name){ W.toast('曲名を入れてください'); $('cfName').focus(); return; }
  if(bad.length||!bars.length){ W.toast('読めないコードがあります。メッセージを見て直してください'); return; }
  W.DB.customForms ||= [];
  const k=$('sForm').value, bpm=Math.max(60,Math.min(320,+$('cfBpm').value||160));
  let id;
  if(k.startsWith('my_') && $('cfSave').textContent==='この曲を更新'){ const f=W.DB.customForms.find(x=>x.id===k); Object.assign(f,{name,bpm,bars}); if(pendingMel) f.melody=pendingMel.length?pendingMel:null; id=k; }
  else { id='my_'+Date.now().toString(36); W.DB.customForms.push({id,name,bpm,bars,melody:pendingMel?.length?pendingMel:null}); }
  W.save(); fillFormSelect(id); loadForm(); fillChartEditor(); saveCfg(); W.toast(`「${name}」を保存しました`);
};
$('cfDel').onclick=()=>{
  const k=$('sForm').value; if(!k.startsWith('my_')) return;
  if($('cfDel').dataset.confirm!=='1'){ $('cfDel').dataset.confirm='1'; $('cfDel').textContent='本当に削除する'; setTimeout(()=>{ $('cfDel').dataset.confirm=''; $('cfDel').textContent='この曲を削除'; },3000); return; }
  $('cfDel').dataset.confirm=''; $('cfDel').textContent='この曲を削除';
  W.DB.customForms=W.DB.customForms.filter(x=>x.id!==k); W.save(); fillFormSelect('fblues'); loadForm(); fillChartEditor(); saveCfg();
};
['sMode','sGuide','sFirst','sDrums','sPianoSolo','sBassSolo','sHead','sChoruses'].forEach(id=>$(id).onchange=()=>{ saveCfg(); if(Z.playing) Z.chorusShown=-99; });
$('sSwing').oninput=()=>{ Z.swing=+$('sSwing').value/100; $('sSwingV').textContent=$('sSwing').value+'%'; saveCfg(); };
$('sSwingV').textContent=$('sSwing').value+'%';
['svBass','svPiano','svDrums','svClick'].forEach(id=>$(id).oninput=()=>{ if(A.ctx) setVolumes(); saveCfg(); });
$('sBpm').oninput=e=>setBpm(+e.target.value);
[['sm5',-5],['sp5',5]].forEach(([id,d])=>W.holdRepeat($(id),()=>setBpm(Z.bpm+d)));
$('sPickBtn').onclick=()=>{ $('sOpts').open=true; $('sOpts').scrollIntoView({behavior:'smooth',block:'start'}); setTimeout(()=>$('sForm').focus({preventScroll:true}),400); };
$('sPlay').onclick=()=>Z.playing?stop():start();
/* ---------- Read a paper lead sheet with Claude (sample capability, images) ---------- */
const OCR_BASE = `These images come from photos of a jazz lead sheet from the user's own book, photographed so they can practise with it.
For each page there is first the WHOLE PAGE, then ZOOMED horizontal slices of that same page from top to bottom (each slice holds one or more staff systems; neighbouring slices may overlap, so do not read a bar twice). Use the whole page for the title, the order of the systems, repeat signs, endings and chord placement; read noteheads, accidentals and rhythms from the zoomed slices. The images are converted to high-contrast greyscale.
Reply with only this JSON object:
{"title": string, "time": "4/4" or what the sheet says, "bars": [string, ...], MELODY_KEYS "uncertain": [number, ...], "notes": string}
Rules for "bars" (chord symbols):
- One string per bar, in PLAYING order for the whole head: unroll repeat signs, 1st/2nd endings, D.S./D.C./Coda. Skip intros and endings/tags.
- Each bar holds 1, 2 or 4 chords separated by single spaces. One chord for the whole bar: "Cm7". Two chords, one per half bar: "Dm7 G7". Chords on beat 1 and beat 4: "C6 C6 C6 A7".
- A bar with no new chord repeats the previous chord: write it again (never "%"). Chords in parentheses are optional: use them.
- Spell chords as: root A-G with b or #, then a quality such as maj7, 6, m7, m6, m(maj7), 7, 9, 13, 7alt, 7b9, 7#9, 7#11, 7sus4, m7b5, dim7. A slash bass like "C7/E" is fine.
MELODY_RULES"uncertain": 0-based indexes of bars you could not read confidently.
"notes": one or two short sentences in Japanese about anything unclear. Empty string if none.`;
const OCR_MEL_KEYS = `"pickup": string, "melody": [string, ...],`;
const OCR_MEL_RULES = `Rules for "melody" (the written melody line, same playing order and SAME LENGTH as "bars"):
- One string per bar of space-separated tokens. A note is PITCH:DURATION, a rest is r:DURATION.
- PITCH in scientific notation with the key signature and accidentals applied: C4 is middle C, e.g. Bb4, F#5, Eb4. An accidental lasts until the end of its bar.
- Note the time signature symbol: a C with a vertical stroke is cut time (2/2); still write durations as printed (q, 8, 16).
- DURATION: w h q 8 16 32; add "." for dotted (q. or 8.), add "t" for triplets (8t, qt). Write rhythms as printed (swing eighths are written as plain 8).
- Append "~" to a note that is tied to the next note.
- The melody is often written in double stops (two or three noteheads on one stem, often a 2nd or 3rd apart). Write EVERY notehead of a stack joined with "+", highest first, sharing one duration: e.g. C5+Bb4:h. or Ab4+F4:16. Read each notehead's own line or space carefully; seconds sit on adjacent line and space.
- Check every bar against the key signature (flats/sharps at the start of each line) and any accidentals earlier in the same bar.
- Each bar must add up to the full bar (4 quarter notes in 4/4). Whole-bar rest: r:w.
- "pickup": tokens for pickup notes before the first full bar, or "" if none.
`;
const ocrPrompt = mel => OCR_BASE.replace('MELODY_KEYS ', mel?OCR_MEL_KEYS+' ':'').replace('MELODY_RULES', mel?OCR_MEL_RULES:'');
const NOTEPC={C:0,D:2,E:4,F:5,G:7,A:9,B:11}, DURB={w:4,h:2,q:1,'8':.5,'16':.25,'32':.125};
const PITCH_RE=/^([A-Ga-g])(bb|b|#|##|♭|♯)?(-?\d)$/;
function pitchMidi(p){ const pm=p.match(PITCH_RE); if(!pm) return null; const acc={b:-1,bb:-2,'#':1,'##':2,'♭':-1,'♯':1}[pm[2]]||0; return NOTEPC[pm[1].toUpperCase()]+acc+12*(+pm[3]+1); }
function parseMelTokens(str){
  const notes=[]; let pos=0, bad=0, tied=[];
  for(const tok of String(str||'').trim().split(/\s+/).filter(Boolean)){
    const m=tok.match(/^(r|[^:]+):(w|h|q|8|16|32)(\.?)(t?)(~?)$/);
    if(!m){ bad++; continue; }
    const d=DURB[m[2]]*(m[3]?1.5:1)*(m[4]?2/3:1);
    const now=[];
    if(m[1]!=='r'){
      const ms=m[1].split('+').map(pitchMidi);
      if(ms.some(x=>x===null)){ bad++; pos+=d; tied=[]; continue; }
      for(const midi of ms){
        const prev=tied.find(n=>n[2]===midi && Math.abs(n[0]+n[1]-pos)<.01);
        if(prev){ prev[1]+=d; now.push(prev); } else { const n=[pos,d,midi]; notes.push(n); now.push(n); }
      }
    }
    tied = m[5] ? now : [];
    pos+=d;
  }
  return {notes,len:pos,bad};
}
function parseMelody(r, nBars){
  const out=[], off=[]; const pk=parseMelTokens(r.pickup);
  for(const [st,d,m] of pk.notes) out.push([st-pk.len,d,m]);
  (r.melody||[]).slice(0,nBars).forEach((bar,i)=>{ const p=parseMelTokens(bar); if(Math.abs(p.len-4)>.05||p.bad) off.push(i+1); for(const [st,d,m] of p.notes) out.push([i*4+st,d,m]); });
  return {mel:out, off};
}
/* melody preview: piano roll + listen */
function drawRoll(mel){
  const cv=$('melRoll'); if(!mel?.length){ $('melPrev').hidden=true; return; }
  $('melPrev').hidden=false;
  const W=cv.clientWidth||320, H=90, dpr=window.devicePixelRatio||1; cv.width=W*dpr; cv.height=H*dpr;
  const g=cv.getContext('2d'); g.scale(dpr,dpr); g.clearRect(0,0,W,H);
  const t0=Math.min(0,...mel.map(n=>n[0])), t1=Math.max(...mel.map(n=>n[0]+n[1])), lo=Math.min(...mel.map(n=>n[2]))-1, hi=Math.max(...mel.map(n=>n[2]))+1;
  const css=getComputedStyle(document.documentElement), line=css.getPropertyValue('--line').trim(), brass=css.getPropertyValue('--brass').trim();
  g.fillStyle=line; for(let b=Math.ceil(t0/4)*4;b<=t1;b+=4){ const x=(b-t0)/(t1-t0)*W; g.fillRect(x,0,1,H); }
  g.fillStyle=brass;
  for(const [st,d,m] of mel){ const x=(st-t0)/(t1-t0)*W, w=Math.max(2,d/(t1-t0)*W-1), y=H-((m-lo)/(hi-lo))*H; g.fillRect(x,y-3,w,5); }
}
function fillMelEditor(pickup, melBars){
  $('melEdit').hidden=false;
  $('melText').value=(pickup?`0: ${pickup}\n`:'')+melBars.map((b,i)=>`${i+1}: ${b}`).join('\n');
}
function melFromEditor(){
  let pickup='', mel=[];
  for(const line of $('melText').value.split('\n')){ const m=line.match(/^\s*(\d+)\s*:\s*(.*)$/); if(!m) continue; const n=+m[1]; if(n===0) pickup=m[2]; else mel[n-1]=m[2]; }
  for(let i=0;i<mel.length;i++) mel[i]=mel[i]||'r:w';
  return parseMelody({pickup, melody:mel}, mel.length);
}
let auditT=0;
function audition(mel){
  if(auditT){ clearInterval(auditT); auditT=0; $('melPlay').textContent='メロディを試聴'; return; }
  if(!mel?.length) return;
  A.init(); A.ctx.resume(); A.buildPiano();
  const bpm=Math.max(60,Math.min(320,+$('cfBpm').value||140)), spb=60/bpm, sw=Z.swing||.64;
  const t0=Math.min(0,...mel.map(n=>n[0])); const start=A.now()+.3; let i=0;
  const sorted=mel.slice().sort((a,b)=>a[0]-b[0]); let sh=0; const med=sorted.map(n=>n[2]).sort((a,b)=>a-b)[sorted.length>>1]; while(med+sh<62) sh+=12; while(med+sh>82) sh-=12;
  const tOf=st=>{ const rel=st-t0, b=Math.floor(rel+1e-6), f=rel-b; return start+(b+(Math.abs(f-.5)<.02?sw:f))*spb; };
  $('melPlay').textContent='試聴を止める';
  auditT=setInterval(()=>{
    while(i<sorted.length && tOf(sorted[i][0])<A.now()+.3){ const [st,d,m]=sorted[i++]; A.piano(m+sh,tOf(st),Math.max(.12,d*spb*.92),.55); }
    if(i>=sorted.length && A.now()>tOf(sorted[sorted.length-1][0])+2){ clearInterval(auditT); auditT=0; $('melPlay').textContent='メロディを試聴'; }
  },60);
}

let ocrCtl=null;
/* Split each photo into the whole page + zoomed slices around detected staff systems */
async function loadBitmap(f){ try{ return await createImageBitmap(f,{imageOrientation:'from-image'}); }catch(e){ return await createImageBitmap(f); } }
function grayCanvas(img, sx, sy, sw, sh, maxSide){
  const k=Math.min(2, maxSide/Math.max(sw,sh)); const w=Math.round(sw*k), h=Math.round(sh*k);
  const c=document.createElement('canvas'); c.width=w; c.height=h; const g=c.getContext('2d');
  g.fillStyle='#fff'; g.fillRect(0,0,w,h); g.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
  const d=g.getImageData(0,0,w,h), a=d.data;
  // grayscale + contrast stretch (5th..95th percentile)
  const hist=new Uint32Array(256); for(let i=0;i<a.length;i+=4){ const y=(a[i]*.299+a[i+1]*.587+a[i+2]*.114)|0; a[i]=y; hist[y]++; }
  const n=a.length/4; let lo=0,hi=255,acc=0; for(let v=0;v<256;v++){ acc+=hist[v]; if(acc>n*.03){ lo=v; break; } } acc=0; for(let v=255;v>=0;v--){ acc+=hist[v]; if(acc>n*.35){ hi=v; break; } }
  const span=Math.max(20,hi-lo);
  for(let i=0;i<a.length;i+=4){ let y=(a[i]-lo)*255/span; y=y<0?0:y>255?255:y; y=y>200?255:y; a[i]=a[i+1]=a[i+2]=y; }
  g.putImageData(d,0,0); return c;
}
function findSystems(img){
  const cw=Math.min(1000,img.width), k=cw/img.width, ch=Math.round(img.height*k);
  const c=document.createElement('canvas'); c.width=cw; c.height=ch; const g=c.getContext('2d');
  g.fillStyle='#fff'; g.fillRect(0,0,cw,ch); g.drawImage(img,0,0,cw,ch);
  const d=g.getImageData(0,0,cw,ch).data;
  const rows=new Float32Array(ch);
  for(let y=0;y<ch;y++){ let dark=0; for(let x=0;x<cw;x++){ const i=(y*cw+x)*4; if(d[i]*.299+d[i+1]*.587+d[i+2]*.114<170) dark++; } rows[y]=dark/cw; }
  const mx=Math.max(...rows), th=Math.max(.12, mx*.5);
  // staff bands: runs of dark rows (lines may blur together on tilted photos), small gaps bridged
  const bands=[]; for(let y=0;y<ch;y++) if(rows[y]>th){ const l=bands[bands.length-1]; if(l && y-l.y1<=Math.max(3,ch*.006)) l.y1=y; else bands.push({y0:y,y1:y}); }
  const staves=bands.filter(b=>{ const h=b.y1-b.y0; return h>=ch*.006 && h<=ch*.06; }).map(b=>[b.y0,b.y1]);
  return staves.map(([a,b])=>{ const h=Math.max(b-a, ch*.012); return [Math.max(0,(a-2.2*h)/k), Math.min(img.height,(b+1.8*h)/k)]; });
}
async function prepImages(files, maxCount){
  const out=[]; const per=Math.max(1, Math.floor(maxCount/files.length));
  for(const f of files){
    const img=await loadBitmap(f);
    const toBlob=c=>new Promise(r=>c.toBlob(r,'image/jpeg',.9));
    out.push(await toBlob(grayCanvas(img,0,0,img.width,img.height,1600)));
    const slots=per-1; if(slots<1) continue;
    let sys=[]; try{ sys=findSystems(img); }catch(e){}
    if(sys.length<2){ const n=Math.min(slots,4), step=img.height/n; sys=[...Array(n)].map((_,i)=>[Math.max(0,i*step-step*.12), Math.min(img.height,(i+1)*step+step*.12)]); }
    const groups=Math.min(slots, sys.length), per2=Math.ceil(sys.length/groups);
    for(let gI=0; gI<sys.length; gI+=per2){ const part=sys.slice(gI,gI+per2); const y0=part[0][0], y1=part[part.length-1][1];
      out.push(await toBlob(grayCanvas(img,0,y0,img.width,y1-y0,2200))); }
  }
  return out.slice(0,maxCount);
}
(async()=>{
  try{
    const sample = await window.claude?.use?.('sample');
    if(!sample) return;
    const lim = await sample.limits().catch(()=>null);
    if(!lim?.images) return;
    $('ocrRow').hidden=false;
    $('ocrFile').accept = lim.images.mediaTypes.join(',');
    $('ocrStop').onclick=()=>ocrCtl?.abort();
    $('ocrFile').onchange=async e=>{
      const files=[...e.target.files].slice(0, lim.images.maxCount); e.target.value='';
      if(!files.length) return;
      ocrCtl=new AbortController(); $('ocrStop').hidden=false; $('ocrFile').disabled=true;
      const t0=Date.now(); $('ocrMsg').classList.remove('err');
      const tick=()=>{ $('ocrMsg').textContent=`${files.length}枚の譜面を読み取り中… ${Math.round((Date.now()-t0)/1000)}秒（30秒〜1分ほど）`; };
      tick(); const ocrT=setInterval(tick,1000); $('ocrBusy').hidden=false; ocrCtl.cleanup=()=>{ clearInterval(ocrT); $('ocrBusy').hidden=true; };
      try{
        const wantMel=$('ocrMel').checked;
        $('ocrMsg').dataset.stage='prep'; const imgs=await prepImages(files, lim.images.maxCount);
        const r = await sample.json(ocrPrompt(wantMel), {images:imgs, signal:ocrCtl.signal, modelTier:'complex', cache:false});
        const bars = Array.isArray(r?.bars) ? r.bars.map(b=>String(b).trim()).filter(Boolean) : [];
        if(!bars.length) throw {code:'empty'};
        $('cfName').value = String(r.title||'読み取った曲').slice(0,80);
        $('cfText').value = bars.join(' | ');
        $('cfSave').textContent='新しい曲として保存'; $('cfDel').hidden=true; pendingMel=null;
        let melOff=[];
        if(wantMel && Array.isArray(r.melody)){ const pm=parseMelody(r, bars.length); if(pm.mel.length){ pendingMel=pm.mel; melOff=pm.off; fillMelEditor(r.pickup, r.melody.slice(0,bars.length)); } }
        melInfo(); drawRoll(pendingMel);
        const {bad}=chartPreview();
        const unc = Array.isArray(r.uncertain) ? r.uncertain.map(Number).filter(n=>n>=0&&n<bars.length).map(n=>n+1) : [];
        let msg=`${bars.length}小節を読み取りました。`;
        if(unc.length) msg+=` 自信がない小節: ${unc.join(', ')}。`;
        if(r.time && r.time!=='4/4') msg+=` 拍子が ${String(r.time).slice(0,8)} です（セッションは4/4として扱います）。`;
        if(r.notes) msg+=' '+String(r.notes).slice(0,200);
        if(wantMel) msg += pendingMel?.length ? ` メロディ ${pendingMel.length}音を読み取りました${melOff.length?`（拍数が合わない小節: ${melOff.slice(0,8).join(', ')}）`:''}。「メロディを試聴」で確認してください。` : ' メロディは読み取れませんでした。';
        msg+=' 譜面と見比べて直してから保存してください。';
        if(bad.length) msg+=' 読めないコードは上の表示を見て直してください。';
        $('ocrMsg').textContent=msg;
      }catch(err){
        const m={cancelled:'中止しました。',not_granted:'Claude の利用が許可されませんでした。',rate_limited:'混み合っています。少し時間をおいて試してください。',image_rejected:'この画像は使えませんでした。JPEG か PNG の写真を選んでください。',refused:'この画像は読み取れませんでした。',invalid_json:'読み取り結果をうまく受け取れませんでした。もう一度試してください。',empty:'コードネームが見つかりませんでした。譜面全体が写るように撮り直してください。'};
        $('ocrMsg').textContent = m[err?.code] || '読み取りに失敗しました。もう一度試してください。';
        $('ocrMsg').classList.add('err');
        if(err?.code==='not_granted'||err?.code==='sampling_disabled'||err?.code==='images_unavailable') $('ocrRow').hidden=true;
      }finally{ ocrCtl?.cleanup?.(); $('ocrStop').hidden=true; $('ocrFile').disabled=false; ocrCtl=null; }
    };
  }catch(e){}
})();
fillKeySelect(); setKeyFor();
$('sKey').onchange=()=>{ (W.DB.settings.keys ||= {})[$('sForm').value]=+$('sKey').value; W.save(); loadForm(); Z.chorusShown=-99; if(!Z.playing) renderGrid(-1); };
loadForm(); fillChartEditor();

W.session = {
  start, stop, isPlaying:()=>Z.playing,
  show(){ if(!Z.playing) renderGrid(-1); setTimeout(()=>{ A.buildBass(); A.buildPiano(); }, 300); },
  key(e){ if(e.code==='Space'){ e.preventDefault(); Z.playing?stop():start(); } else if(e.key==='ArrowRight'){ e.preventDefault(); setBpm(Z.bpm+(e.shiftKey?5:1)); } else if(e.key==='ArrowLeft'){ e.preventDefault(); setBpm(Z.bpm-(e.shiftKey?5:1)); } },
  startFromMenu(o){ if(o.form) $('sForm').value=o.form; if(o.mode) $('sMode').value=o.mode; loadForm(); start(); },
};
})();
