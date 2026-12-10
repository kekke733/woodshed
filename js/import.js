/* Woodshed score import: MusicXML (.musicxml/.xml/.mxl) lead sheets and Standard MIDI files.
 * Output: {name, bars:["Cm7 F7", ...], melody:[[startBeat, durBeats, midi], ...], warnings:[]}
 */
(()=>{
'use strict';
const W = window.W;

/* ---------- MusicXML ---------- */
const STEP = {C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const NAME = ['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'];
function kindToSuffix(kind, text){
  const k=(kind||'').trim(), t=(text||'').trim();
  if(/half-diminished/.test(k)) return 'm7b5';
  if(/diminished/.test(k)) return 'dim7';
  if(/^major-(seventh|ninth|11th|13th)/.test(k)) return 'maj7';
  if(/^minor-major/.test(k)) return 'm6';
  if(/^minor-sixth/.test(k)) return 'm6';
  if(/^minor/.test(k)) return 'm7';
  if(/^(dominant|augmented-seventh|suspended|augmented-ninth)/.test(k)) return '7';
  if(/^augmented/.test(k)) return '7';
  if(/^(major|major-sixth|pedal|power)/.test(k)) return /7/.test(t)&&/maj|Δ|M/.test(t) ? 'maj7' : '6';
  if(k==='none') return null;
  return '7';
}
const txt = (el,sel) => el.querySelector(sel)?.textContent;
function parseMusicXML(xmlText){
  const doc = new DOMParser().parseFromString(xmlText,'application/xml');
  if(doc.querySelector('parsererror')) throw new Error('MusicXMLとして読めませんでした');
  if(doc.documentElement.nodeName==='score-timewise') throw new Error('timewise形式には対応していません（partwiseで書き出してください）');
  const warnings=[];
  const name = (txt(doc,'work > work-title') || txt(doc,'movement-title') || txt(doc,'credit-words') || '読み込んだ曲').trim();
  const parts=[...doc.querySelectorAll('part')];
  if(!parts.length) throw new Error('パートが見つかりません');
  // prefer the part that has chord symbols
  const part = parts.find(p=>p.querySelector('harmony')) || parts[0];
  const measures=[...part.querySelectorAll(':scope > measure')];
  let div=1, beatsPerBar=4, beatType=4, transpose=0;
  const M=[];
  for(const m of measures){
    const at=m.querySelector('attributes');
    if(at){
      if(txt(at,'divisions')) div=+txt(at,'divisions');
      if(txt(at,'time > beats')){ beatsPerBar=+txt(at,'time > beats'); beatType=+txt(at,'time > beat-type'); }
      if(txt(at,'transpose > chromatic')) transpose=+txt(at,'transpose > chromatic') + 12*(+txt(at,'transpose > octave-change')||0);
    }
    const rec={notes:[],harm:[],len:0,implicit:m.getAttribute('implicit')==='yes',fwd:false,back:false,endings:null,beats:beatsPerBar*4/beatType};
    let pos=0, maxPos=0, lastNote=null, curStart=0;
    for(const el of m.children){
      const n=el.nodeName;
      if(n==='note'){
        if(el.querySelector('grace')) continue;
        const voice=+(txt(el,'voice')||1); if(voice!==1) { if(!el.querySelector('chord')) pos+=+(txt(el,'duration')||0); maxPos=Math.max(maxPos,pos); continue; }
        const dur=+(txt(el,'duration')||0);
        const isChord=!!el.querySelector('chord');
        if(isChord){                                           // stacked note: same start as the previous note
          if(lastNote && !el.querySelector('rest') && el.querySelector('pitch')){
            const midi = STEP[txt(el,'pitch > step')] + (+(txt(el,'pitch > alter')||0)) + 12*(+txt(el,'pitch > octave')+1) + transpose;
            const tieStop=[...el.querySelectorAll('tie')].some(t=>t.getAttribute('type')==='stop');
            const prev=tieStop && rec.notes.find(n=>n[2]===Math.round(midi) && Math.abs(n[0]+n[1]-curStart)<.01);
            if(prev) prev[1]+=dur/div; else rec.notes.push([curStart, dur/div, Math.round(midi)]);
          }
          continue;
        }
        if(!el.querySelector('rest') && el.querySelector('pitch')){
          const midi = STEP[txt(el,'pitch > step')] + (+(txt(el,'pitch > alter')||0)) + 12*(+txt(el,'pitch > octave')+1) + transpose;
          const tieStop=[...el.querySelectorAll('tie')].some(t=>t.getAttribute('type')==='stop');
          const start=pos/div, d=dur/div; curStart=start;
          if(tieStop && lastNote && lastNote[2]===midi){ lastNote[1]+=d; }
          else { lastNote=[start,d,Math.round(midi)]; rec.notes.push(lastNote); }
        } else lastNote=null;
        pos+=dur; maxPos=Math.max(maxPos,pos);
      } else if(n==='backup'){ pos-=+(txt(el,'duration')||0); }
      else if(n==='forward'){ pos+=+(txt(el,'duration')||0); maxPos=Math.max(maxPos,pos); }
      else if(n==='harmony'){
        const step=txt(el,'root > root-step'); if(!step) continue;
        const alter=+(txt(el,'root > root-alter')||0);
        const kindEl=el.querySelector('kind'); const suf=kindToSuffix(kindEl?.textContent, kindEl?.getAttribute('text'));
        if(suf===null) continue;
        const off=+(txt(el,'offset')||0);
        const root=NAME[((STEP[step]+alter+transpose)%12+12)%12];
        rec.harm.push({at:(pos+off)/div, sym:root+(suf==='6'?'':suf)});
      } else if(n==='barline'){
        const rep=el.querySelector('repeat'); if(rep){ if(rep.getAttribute('direction')==='forward') rec.fwd=true; else rec.back=true; }
        const end=el.querySelector('ending'); if(end && end.getAttribute('type')==='start') rec.endings=(end.getAttribute('number')||'1').split(/[ ,]+/).map(Number);
      } else if(n==='direction'){
        const w=el.textContent||''; if(/D\.?\s?S|D\.?\s?C|Coda|Fine/i.test(w) && !rec.warnedJump){ rec.warnedJump=true; warnings.push('D.S./D.C./Coda の指示は無視しました。必要なら小節を手で直してください'); }
      }
    }
    rec.len=Math.max(maxPos/div, 0);
    M.push(rec);
  }
  if(beatsPerBar*4/beatType!==4) warnings.push('4/4以外の拍子が含まれています。セッションは4/4として扱います');
  // unroll repeats / endings
  const order=[]; let i=0, start=0, pass=1, guard=0, backIdx=-1;
  while(i<M.length && guard++<2000){
    const r=M[i];
    if(pass>1 && i>backIdx && !r.endings) pass=1;
    if(r.fwd && pass===1) start=i;
    if(r.endings && !r.endings.includes(pass)){ // skip this ending block
      let j=i; while(j<M.length && !M[j].back && !(j>i && M[j].endings)) j++;
      i = M[j]?.back ? j+1 : j; if(i>M.length) break; continue;
    }
    order.push(r);
    if(r.back && pass===1){ pass=2; backIdx=i; i=start; continue; }
    if(r.back && pass>1){ pass=1; start=i+1; }
    i++;
  }
  // pickup
  let pickup=null;
  if(order.length && (order[0].implicit || order[0].len < 3.99) && order[0].len>0){ pickup=order.shift(); }
  // build bars + melody
  const bars=[], melody=[]; let prev='C';
  order.forEach((r,bi)=>{
    const slots=[null,null,null,null];
    for(const h of r.harm){ const s=Math.min(3,Math.max(0,Math.round(h.at))); slots[s]=h.sym; }
    if(!slots[0]) slots[0]=prev;
    for(let s=1;s<4;s++) if(!slots[s]) slots[s]=slots[s-1];
    prev=slots[3];
    let bar = slots.every(x=>x===slots[0]) ? slots[0] : (slots[0]===slots[1]&&slots[2]===slots[3]) ? slots[0]+' '+slots[2] : slots.join(' ');
    bars.push(bar);
    for(const [s,d,m] of r.notes) melody.push([bi*4+s, d, m]);
  });
  if(pickup){ const off=pickup.len; for(const [s,d,m] of pickup.notes) melody.push([s-off, d, m]); }
  // merge ties that crossed barlines
  melody.sort((a,b)=>a[0]-b[0]);
  const hasChords = M.some(r=>r.harm.length);
  if(!hasChords) warnings.push('コードネームが見つかりませんでした。コード進行は手で入力するか、収録曲からコピーしてください');
  return {name, bars: hasChords?bars:null, barCount:bars.length, melody, warnings};
}
async function loadJSZip(){
  if(window.JSZip) return window.JSZip;
  await new Promise((res,rej)=>{ const s=document.createElement('script'); s.src='https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js'; s.onload=res; s.onerror=()=>rej(new Error('圧縮ファイルを開く部品を読み込めませんでした')); document.head.appendChild(s); });
  return window.JSZip;
}
async function readMXL(buf){
  const JSZip=await loadJSZip(); const zip=await JSZip.loadAsync(buf);
  let path=null;
  const cont=zip.file('META-INF/container.xml');
  if(cont){ const x=new DOMParser().parseFromString(await cont.async('string'),'application/xml'); path=x.querySelector('rootfile')?.getAttribute('full-path'); }
  if(!path) path=Object.keys(zip.files).find(f=>/\.(xml|musicxml)$/i.test(f)&&!/^META-INF/.test(f));
  if(!path) throw new Error('MXLの中に楽譜が見つかりません');
  return zip.file(path).async('string');
}

/* ---------- Standard MIDI file ---------- */
function parseMIDI(buf){
  const d=new DataView(buf); let p=0;
  const str=n=>{ let s=''; for(let i=0;i<n;i++) s+=String.fromCharCode(d.getUint8(p+i)); p+=n; return s; };
  const u32=()=>{ const v=d.getUint32(p); p+=4; return v; }, u16=()=>{ const v=d.getUint16(p); p+=2; return v; };
  if(str(4)!=='MThd') throw new Error('MIDIファイルではありません');
  const hl=u32(); const fmt=u16(), nt=u16(), division=u16(); p+=hl-6;
  if(division & 0x8000) throw new Error('SMPTE形式のMIDIには対応していません');
  const tracks=[];
  for(let t=0;t<nt && p<d.byteLength;t++){
    if(str(4)!=='MTrk'){ break; }
    const len=u32(), end=p+len; let tick=0, run=0, name='', notes=[], on={}, chan=-1;
    const vlq=()=>{ let v=0,b; do{ b=d.getUint8(p++); v=(v<<7)|(b&0x7f); }while(b&0x80); return v; };
    while(p<end){
      tick+=vlq(); let st=d.getUint8(p);
      if(st<0x80){ st=run; } else { p++; if(st<0xF0) run=st; }
      if(st===0xFF){ const type=d.getUint8(p++); const l=vlq(); if(type===3){ const s=p; name=new TextDecoder().decode(new Uint8Array(buf,s,l)); } p+=l; }
      else if(st===0xF0||st===0xF7){ p+=vlq(); }
      else{
        const hi=st&0xF0, ch=st&0x0F; const a=d.getUint8(p++); const b=(hi===0xC0||hi===0xD0)?0:d.getUint8(p++);
        if(hi===0x90 && b>0){ on[a]={tick,vel:b}; chan=ch; }
        else if(hi===0x80 || (hi===0x90&&b===0)){ const o=on[a]; if(o){ notes.push([o.tick/division,(tick-o.tick)/division,a]); delete on[a]; } }
      }
    }
    p=end;
    if(notes.length) tracks.push({name:name||`トラック ${t+1}`, notes:notes.sort((x,y)=>x[0]-y[0]), chan});
  }
  if(!tracks.length) throw new Error('音符が入ったトラックがありません');
  // melody guess: drop drum channel, prefer monophonic, higher tracks
  const score=tr=>{ if(tr.chan===9) return -1e9; const avg=tr.notes.reduce((s,n)=>s+n[2],0)/tr.notes.length; let poly=0; for(let i=1;i<tr.notes.length;i++) if(Math.abs(tr.notes[i][0]-tr.notes[i-1][0])<.05) poly++; return avg - poly/tr.notes.length*40 + (/melod|lead|voice|vocal|sax|trumpet|tp|メロ/i.test(tr.name)?30:0); };
  const best = tracks.reduce((bi,tr,i)=>score(tr)>score(tracks[bi])?i:bi,0);
  return {tracks, best};
}
function monophonic(notes){ // keep the top note when notes start together
  const out=[]; for(const n of notes){ const l=out[out.length-1]; if(l && Math.abs(l[0]-n[0])<.05){ if(n[2]>l[2]) out[out.length-1]=n.slice(); } else out.push(n.slice()); }
  for(let i=0;i<out.length-1;i++) out[i][1]=Math.min(out[i][1], out[i+1][0]-out[i][0]);
  return out;
}

async function importFile(file){
  const buf=await file.arrayBuffer();
  const head=new Uint8Array(buf.slice(0,4)); const sig=String.fromCharCode(...head);
  if(sig==='MThd') return {type:'midi', ...parseMIDI(buf), name:file.name.replace(/\.[^.]+$/,'')};
  if(sig.startsWith('PK')) return {type:'xml', ...parseMusicXML(await readMXL(buf))};
  const text=new TextDecoder().decode(buf);
  if(/<score-partwise|<score-timewise/.test(text)) return {type:'xml', ...parseMusicXML(text)};
  throw new Error('MusicXML（.musicxml / .xml / .mxl）か MIDI（.mid）のファイルを選んでください');
}
W.importer = {importFile, monophonic};
})();
