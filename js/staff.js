/* Woodshed staff notation: renders an exercise as a percussion staff with VexFlow
 * (bundled at js/vendor/vexflow.js, MIT licence, © Mohit Muthanna Cheppudira and contributors).
 * Hands share one up-stem voice; sticking is printed under each note.
 */
(()=>{
'use strict';
const W = window.W;
let vfReady=null;
function loadVF(){
  if(window.Vex?.Flow) return Promise.resolve(window.Vex.Flow);
  return vfReady ||= new Promise((res,rej)=>{ const s=document.createElement('script'); s.src='js/vendor/vexflow.js'; s.onload=()=>window.Vex?.Flow?res(window.Vex.Flow):rej(new Error('VexFlow missing')); s.onerror=()=>rej(new Error('楽譜の部品を読み込めませんでした')); document.head.appendChild(s); });
}
const KEY = {s:'c/5', t:'e/5', m:'d/5', F:'a/4', k:'f/4', r:'f/5/x2', b:'f/5/d2', h:'g/5/x2', p:'d/4/x2', c:'a/5/x2', x:'c/5/x3'};
const ALLOWED = {1:{1:'q'}, 2:{1:'8',2:'q'}, 3:{1:'8',2:'q',3:'q'}, 4:{1:'16',2:'8',3:'8d',4:'q'}, 5:{1:'16'}, 6:{1:'16',2:'8',6:'q'}};
function groupsOf(beat, compound){
  const n=beat.length, al=(compound&&n===3)?{1:'8',2:'q',3:'qd'}:(ALLOWED[n]||{1:'16'}), out=[];
  const lens=Object.keys(al).map(Number).sort((a,b)=>b-a);
  let i=0;
  while(i<n){
    let j=i+1; while(j<n && !beat[j].hits.length) j++;
    const run=j-i;
    const L=lens.find(L=>L<=run && (L===1 || (n===3) || (L===n) || (n===4 && (L===2? i%2===0 : L===3? i===0 : i===0)) || (n===6 && L===2 && i%2===0) || (n===2 && i===0)));
    const steps=beat.slice(i,i+L);
    out.push({start:i, len:L, dur:al[L], step:beat[i], idxs:steps.map(s=>s.idx)});
    i+=L;
  }
  return out;
}
function tupletFor(n, groups, compound){
  if(compound && n===3) return null;
  if(groups.length===1 && groups[0].len===n) return null;
  if(n===3) return {num_notes:3, notes_occupied:2};
  if(n===5) return {num_notes:5, notes_occupied:4};
  if(n===7) return {num_notes:7, notes_occupied:4};
  if(n===6) return {num_notes:6, notes_occupied:4};
  return null;
}
const map = {};   // step idx -> svg element id
function cssColor(v){ return getComputedStyle(document.documentElement).getPropertyValue(v).trim()||'#000'; }

async function render(container, ex, beats, mirror){
  const VF = await loadVF();
  container.innerHTML=''; for(const k in map) delete map[k];
  const meter = ex.meter||4;
  const bars=[]; for(let b=0;b<beats.length;b+=meter) bars.push(beats.slice(b,b+meter));
  const sw = h => mirror ? (h==='R'?'L':h==='L'?'R':h) : h;
  const weight = n => ({q:30,'8':24,'16':19}[n.getDuration()]||26) + (n.getModifiers?.().some(m=>m.getCategory?.()==='GraceNoteGroup')?14:0) + (n.getModifiers?.().some(m=>m.getCategory?.()==='Parenthesis')?4:0);
  const SC = matchMedia('(orientation:landscape) and (max-height:520px)').matches ? 1.35 : 1;
  const cw = Math.max(260, container.clientWidth-8)/SC;
  // build notes per bar
  let nid=0;
  const built = bars.map(bar=>{
    const notes=[], beatsOut=[];
    bar.forEach(beat=>{ const tuplets=[], beams=[];
      const gs=groupsOf(beat, meter===2), bn=[];
      for(const g of gs){
        const hits=g.step.hits, rest=!hits.length;
        const keys = rest ? ['b/4'] : [...new Set(hits.map(h=>KEY[h.inst]))];
        const dot = g.dur.endsWith('d'); const base = dot ? g.dur.slice(0,-1) : g.dur;
        const note = new VF.StaveNote({keys, duration: base+(rest?'r':''), clef:'percussion', stem_direction:1, auto_stem:false});
        if(dot) VF.Dot.buildAndAttach([note],{all:true});
        if(!rest){
          const hs=hits.filter(h=>h.hand==='R'||h.hand==='L'); const hand=hs[0];
          if(hits.some(h=>h.acc)) note.addModifier(new VF.Articulation('a>').setPosition(VF.Modifier.Position.ABOVE), 0);
          const orn=hits.find(h=>h.orn);
          if(orn?.orn==='f'||orn?.orn==='d'){
            const k=KEY[orn.inst].split('/').slice(0,2).join('/');
            const gn = orn.orn==='f' ? [new VF.GraceNote({keys:[k], duration:'8', slash:true})] : [new VF.GraceNote({keys:[k], duration:'16'}), new VF.GraceNote({keys:[k], duration:'16'})];
            const grp=new VF.GraceNoteGroup(gn, true); if(gn.length>1) grp.beamNotes();
            note.addModifier(grp, 0);
          }
          if(orn?.orn==='z') note.addModifier(new VF.Tremolo(3), 0);
          if(hits.some(h=>h.ghost)){ try{ VF.Parenthesis.buildAndAttach([note]); }catch(e){} }
          if(hand){
            const label=(hand.ghost?'(':'')+[...new Set(hs.map(h=>sw(h.hand)))].sort((a,b)=>a==='R'?-1:1).join('')+(hand.ghost?')':'');
            note.addModifier(new VF.Annotation(label).setFont('JetBrains Mono, monospace', 10, 'bold').setVerticalJustification(VF.Annotation.VerticalJustify.BOTTOM), 0);
          }
        }
        const id='sn'+(nid++); note.setAttribute('id', id);
        g.idxs.forEach(i=>map[i]='vf-'+id);
        notes.push(note); bn.push(note);
      }
      const tp=tupletFor(beat.length, gs, meter===2);
      if(tp) tuplets.push(new VF.Tuplet(bn, {...tp, bracketed:true, ratioed:false, location:VF.Tuplet.LOCATION_TOP}));
      if(bn.filter(n=>!n.isRest()).length>=1 && bn.length>=2 && bn.every(n=>['8','16'].includes(n.getDuration()))) beams.push(bn);
      const v=new VF.Voice({num_beats: meter===2?3:1, beat_value: meter===2?8:4}).setMode(VF.Voice.Mode.SOFT); v.addTickables(bn);
      let minW=0; try{ minW=new VF.Formatter().joinVoices([v]).preCalculateMinTotalWidth([v]); }catch(e){}
      const est=bn.reduce((s,n)=>s+weight(n),0);
      beatsOut.push({notes:bn, tuplets, beams, w:Math.max(est, minW*(bn.some(n=>n.getModifiers?.().some(m=>m.getCategory?.()==='Parenthesis'))?.7:.85))});
    });
    return {beats:beatsOut};
  });
  // layout: whole bars when they fit, otherwise split a bar at beat boundaries
  const rows=[]; let row=[], used=0;
  const headW = (i,from) => (row.length===0 ? 62 : 0) + (i===0&&from===0 ? 26 : 0);
  built.forEach((b,i)=>{
    const n=b.beats.length, sum=(f,t)=>b.beats.slice(f,t).reduce((s,x)=>s+x.w,0);
    let from=0;
    while(from<n){
      let need = 24 + headW(i,from) + sum(from,n);
      if(used + need <= cw || (row.length===0 && need<=cw)){ row.push({i,from,to:n,w:need,last:true}); used+=need; break; }
      if(row.length){ rows.push(row); row=[]; used=0; need = 24 + headW(i,from) + sum(from,n); if(need<=cw){ row.push({i,from,to:n,w:need,last:true}); used+=need; break; } }
      let to=from+1; while(to<n && 24+headW(i,from)+sum(from,to+1) <= cw) to++;
      row.push({i,from,to,w:24+headW(i,from)+sum(from,to),last:to===n}); rows.push(row); row=[]; used=0; from=to;
    }
  });
  if(row.length) rows.push(row);
  const hasTup=built.some(b=>b.beats.some(x=>x.tuplets.length)), rowH=hasTup?142:122, topPad=hasTup?18:0, height=rows.length*rowH+topPad+10;
  const div=document.createElement('div'); div.className='staffsvg'; container.appendChild(div);
  const fullW=cw;
  const renderer=new VF.Renderer(div, VF.Renderer.Backends.SVG); renderer.resize(Math.round(fullW*SC), Math.round(height*SC));
  const ctx=renderer.getContext(); if(SC!==1) ctx.scale(SC,SC);
  const ink=cssColor('--ink'); ctx.setFillStyle(ink); ctx.setStrokeStyle(ink);
  rows.forEach((r,ri)=>{
    const tot=r.reduce((s,x)=>s+x.w,0), scale=tot>cw ? cw/tot : (ri<rows.length-1||tot>cw*.75) ? cw/tot : 1;
    let x=0;
    r.forEach((cell,ci)=>{
      const width=Math.floor(cell.w*scale)-(ci===r.length-1?1:0);
      const stave=new VF.Stave(x, topPad+ri*rowH, width);
      if(ci===0) stave.addClef('percussion');
      if(cell.i===0 && cell.from===0) stave.addTimeSignature(meter===2?'6/8':meter+'/4');
      if(cell.from>0) stave.setBegBarType(VF.Barline.type.NONE);
      if(!cell.last) stave.setEndBarType(VF.Barline.type.NONE);
      else if(cell.i===built.length-1) stave.setEndBarType(VF.Barline.type.REPEAT_END);
      if(cell.i===0 && cell.from===0) stave.setBegBarType(VF.Barline.type.REPEAT_BEGIN);
      stave.setContext(ctx).draw();
      const seg=built[cell.i].beats.slice(cell.from,cell.to);
      const tuplets=seg.flatMap(b=>b.tuplets), beams=seg.flatMap(b=>b.beams);
      const voice=new VF.Voice({num_beats: meter===2?3*seg.length:seg.length, beat_value: meter===2?8:4}).setMode(VF.Voice.Mode.SOFT);
      voice.addTickables(seg.flatMap(b=>b.notes));
      new VF.Formatter().joinVoices([voice]).format([voice], Math.max(40, stave.getNoteEndX()-stave.getNoteStartX()-12));
      const bm=beams.map(g=>{ try{ return new VF.Beam(g); }catch(e){ return null; } }).filter(Boolean);
      voice.draw(ctx, stave);
      bm.forEach(b=>b.setContext(ctx).draw());
      tuplets.forEach(t=>t.setContext(ctx).draw());
      const lbl=ctx.openGroup?ctx.openGroup('barno'):null;
      if(cell.from===0){ ctx.save(); ctx.setFont('JetBrains Mono',9); ctx.fillText(String(cell.i+1), x+4, topPad+ri*rowH+34); ctx.restore(); }
      if(lbl) ctx.closeGroup();
      x+=width;
    });
  });
  return true;
}
function elFor(idx){ const id=map[idx]; return id ? document.getElementById(id) : null; }
W.staff = {render, elFor, load:loadVF};
})();
