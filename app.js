(() => {
const A = window.ARCHIVE;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const host = u => { try { return new URL(u).hostname.replace('www.',''); } catch { return u; } };
const initials = n => n.replace(/^DJ /,'').split(/\s+/).map(w=>w[0]).join('').slice(0,2);

const items = [
 ...A.people.map(p => ({...p, type:'person'})),
 ...A.places.map(p => ({...p, type:'place', status: p.kind}))
];

/* ---------- navigation ---------- */
const nav = $('#sidenav'), scrim = $('#scrim'), menuBtn = $('#menuBtn');
function closeMenu(){ nav.classList.remove('open'); scrim.hidden = true; menuBtn.setAttribute('aria-expanded','false'); }
menuBtn.onclick = () => { const o = !nav.classList.contains('open'); nav.classList.toggle('open',o); scrim.hidden = !o; menuBtn.setAttribute('aria-expanded',String(o)); };
scrim.onclick = closeMenu;
function show(view){
 document.querySelectorAll('.view').forEach(v => v.hidden = v.id !== 'view-'+view);
 document.querySelectorAll('.sidenav [data-view]').forEach(b => b.classList.toggle('active', b.dataset.view === view));
 closeMenu(); window.scrollTo(0,0); $('#main').focus({preventScroll:true});
}
document.addEventListener('click', e => { const b = e.target.closest('[data-view]'); if (b) { e.preventDefault(); show(b.dataset.view); } });

/* ---------- quilt ---------- */
const floralSVG = '<svg class="bg" aria-hidden="true" preserveAspectRatio="xMidYMid slice"><rect width="100%" height="100%" fill="url(#floral)"/></svg>';
const decades = [...new Set(items.flatMap(i => i.decades))].sort();
decades.forEach(d => $('#fDecade').insertAdjacentHTML('beforeend', `<option>${d}</option>`));
[...new Set(items.map(i => i.city))].sort().forEach(c => $('#fCity').insertAdjacentHTML('beforeend', `<option>${esc(c)}</option>`));

function square(it, idx){
 const floral = idx % 2 === 1;
 const fringe = idx % 7 === 3;
 let art = '';
 if (it.type === 'person') art = `<div class="rec"><span class="ini">${esc(initials(it.name))}</span></div>`;
 else art = `<div class="place-word">${it.name.split(/\s+/).map(w=>`<span>${esc(w)}</span>`).join('')}</div>`;
 const st = it.type==='person' ? `<span class="status ${it.status}">${it.status==='Lead'?'lead':it.status.toLowerCase()}</span>` : '';
 return `<button class="sq ${floral?'floral':''} ${fringe?'fringe':''}" data-id="${it.id}" aria-label="Open patch: ${esc(it.name)}, ${esc(it.type==='person'?it.role:it.kind)}">
  ${floral?floralSVG:''}${st}${art}
  <span class="tag"><b>${esc(it.name)}</b><small>${esc(it.type==='person'?it.role:it.kind)} · ${esc(it.era)}</small></span></button>`;
}
function renderQuilt(){
 const t=$('#fType').value,d=$('#fDecade').value,c=$('#fCity').value,s=$('#fStatus').value,q=$('#fSearch').value.trim().toLowerCase();
 const list = items.filter(i =>
  (t==='all'||i.type===t) && (d==='all'||i.decades.includes(d)) && (c==='all'||i.city===c) &&
  (s==='all'||(i.type==='person'&&i.status===s)) &&
  (!q || [i.name,i.bio,i.role,i.kind,(i.spaces||[]).join(' '),(i.genres||[]).join(' '),i.hood].join(' ').toLowerCase().includes(q)));
 // interleave people & places for quilt rhythm
 const p=list.filter(i=>i.type==='person'), v=list.filter(i=>i.type==='place'), mix=[];
 while(p.length||v.length){ if(p.length)mix.push(p.shift()); if(p.length)mix.push(p.shift()); if(v.length)mix.push(v.shift()); }
 $('#quilt').innerHTML = mix.length ? mix.map(square).join('') :
  `<div class="empty"><p>No squares match yet. That might be a gap in the archive.</p><button class="btn" data-view="tell">Share a memory that fills it</button></div>`;
 $('#quiltCount').textContent = `${mix.length} of ${items.length} squares`;
}
['fType','fDecade','fCity','fStatus'].forEach(id => $('#'+id).onchange = renderQuilt);
$('#fSearch').oninput = renderQuilt;
$('#quilt').onclick = e => { const b = e.target.closest('.sq'); if (b) openPatch(b.dataset.id); };

/* ---------- patch dialog ---------- */
const dlg = $('#patchDialog');
$('#dlgClose').onclick = () => dlg.close();
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
function links(arr){ return arr.map(u=>`<a href="${esc(u)}" target="_blank" rel="noopener">${esc(host(u))}</a>`).join(', '); }
function openPatch(id){
 const it = items.find(i => i.id === id);
 const rows = [];
 if (it.type==='person'){
  rows.push(['Role',esc(it.role)],['Research status',`<span class="pill ${it.status}">${it.status}</span>`],['Era',esc(it.era)],['Spaces',esc(it.spaces.join(', '))]);
  if (it.sound) rows.push(['Listen',`<a href="${esc(it.sound)}" target="_blank" rel="noopener">${esc(host(it.sound))}</a> <span class="small">(lead; permissions not yet cleared)</span>`]);
 } else {
  rows.push(['Type',esc(it.kind)],['Era',esc(it.era)],['Where',esc(it.hood)]);
  if (it.recording) rows.push(['Recording or oral history',`<a href="${esc(it.recording)}" target="_blank" rel="noopener">${esc(it.recordingLabel)}</a>`]);
  const ppl = A.people.filter(p => p.spaces.some(s => s===it.name || s.startsWith(it.name)));
  if (ppl.length) rows.push(['People here', ppl.map(p=>`<button class="linkish" data-open="${p.id}">${esc(p.name)}</button>`).join(', ')]);
 }
 if (it.genres) rows.push(['Sound',esc(it.genres.join(', '))]);
 if (it.image) rows.push(['Image lead',`<a href="${esc(it.image)}" target="_blank" rel="noopener">${esc(host(it.image))}</a> <span class="small">(candidate, not a permission)</span>`]);
 if (it.sources.length) rows.push(['Sources',links(it.sources)]);
 rows.push(['Still needed',esc(it.next)]);
 $('#dlgBody').innerHTML = `<p class="step-tag">${it.type==='person'?'DJ & people patch':'Venue & party patch'}</p>
  <h3 id="dlgTitle">${esc(it.name)}</h3><p>${esc(it.bio)}</p>
  <dl>${rows.map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
  <div class="memory-slot"><b>Community memories</b><p class="small">No reviewed memories are attached to this patch yet. Were you there?</p>
  <button class="btn primary" data-remember="${it.id}">Share a memory of ${esc(it.name)}</button></div>`;
 if (!dlg.open) dlg.showModal();
}
$('#dlgBody').addEventListener('click', e => {
 const o = e.target.closest('[data-open]'); if (o) openPatch(o.dataset.open);
 const r = e.target.closest('[data-remember]');
 if (r){ dlg.close(); resetTell(); const it=items.find(i=>i.id===r.dataset.remember); state.memories.add(it.name); renderChips(); show('tell'); }
});

/* ---------- directory cards ---------- */
$('#peopleList').innerHTML = A.people.map(p => `<article class="card"><div><span class="pill ${p.status}">${p.status}</span><span class="meta">${esc(p.role)}</span></div>
 <h3>${esc(p.name)}</h3><p>${esc(p.bio)}</p><p class="meta">${esc(p.era)} · ${esc(p.spaces.join(', '))}</p>
 <button class="btn" data-open-card="${p.id}">Open patch</button></article>`).join('');
$('#placesList').innerHTML = A.places.map(p => `<article class="card"><div><span class="pill Context">${esc(p.kind)}</span></div>
 <h3>${esc(p.name)}</h3><p>${esc(p.bio)}</p><p class="meta">${esc(p.era)} · ${esc(p.hood)}</p>
 <button class="btn" data-open-card="${p.id}">Open patch</button></article>`).join('');
document.querySelectorAll('[data-open-card]').forEach(b => b.onclick = () => openPatch(b.dataset.openCard));
$('#leadList').innerHTML = A.people.filter(p=>p.status==='Lead').map(p=>`<li><b>${esc(p.name)}:</b> ${esc(p.next)}</li>`).join('');

/* ---------- tell a story ---------- */
const state = { step:0, memories:new Set(), placed:Array(9).fill(null), selected:null, audioURL:null, ownImg:null };
const STEPS = 5;
function renderChips(){
 const names = [...A.people.map(p=>p.name), ...A.places.map(p=>p.name)];
 $('#memoryChips').innerHTML = names.map(n=>`<button type="button" class="chip" aria-pressed="${state.memories.has(n)}">${esc(n)}</button>`).join('');
}
$('#memoryChips').onclick = e => { const c=e.target.closest('.chip'); if(!c)return; const n=c.textContent; state.memories.has(n)?state.memories.delete(n):state.memories.add(n); c.setAttribute('aria-pressed',state.memories.has(n)); };
$('#promptList').innerHTML = A.prompts.map(p=>`<button type="button">${esc(p)}</button>`).join('');
$('#promptList').onclick = e => { const b=e.target.closest('button'); if(!b)return; const ta=document.querySelector('[name=story]'); ta.value += (ta.value?'\n\n':'') + b.textContent + '\n'; ta.focus(); };

// pieces
const PIECES = [
 {id:'floral',label:'Indigo floral fabric',html:'<svg viewBox="0 0 60 60"><rect width="60" height="60" fill="url(#floral)"/></svg>'},
 {id:'record',label:'Vinyl record',html:'<svg viewBox="0 0 60 60"><rect width="60" height="60" fill="#fbf8f1"/><circle cx="30" cy="30" r="24" fill="#1f1f22"/><circle cx="30" cy="30" r="18" fill="none" stroke="#333" /><circle cx="30" cy="30" r="9" fill="#f6f1e7"/></svg>'},
 {id:'sun',label:'Glowing hand and sun',html:'<svg viewBox="0 0 60 60"><rect width="60" height="60" fill="#fbf8f1"/><circle cx="30" cy="26" r="17" fill="#f2c230"/><circle cx="30" cy="26" r="11" fill="#9b7fd0"/><circle cx="30" cy="26" r="6" fill="#fff"/><path d="M12 50 q18 -12 36 0" stroke="#e9a3a0" stroke-width="7" fill="none" stroke-linecap="round"/></svg>'},
 {id:'keys',label:'Piano keys',html:'<svg viewBox="0 0 60 60"><rect width="60" height="60" fill="#e9e4da"/><rect x="6" y="18" width="48" height="26" fill="#fff" stroke="#222"/>'+[0,1,2,3,4,5].map(i=>`<line x1="${6+i*8}" y1="18" x2="${6+i*8}" y2="44" stroke="#222"/>`).join('')+[0,1,3,4].map(i=>`<rect x="${11+i*8}" y="18" width="5" height="15" fill="#222"/>`).join('')+'</svg>'},
 {id:'fringe',label:'Copper fringe',html:'<svg viewBox="0 0 60 60"><rect width="60" height="60" fill="#fbf8f1"/>'+[...Array(8)].map((_,i)=>`<rect x="${8+i*5.5}" y="12" width="4" height="${30+(i%3)*6}" fill="${['#b8642e','#e7a56e','#7c3e17'][i%3]}"/>`).join('')+'</svg>'},
 {id:'divine',label:'Word: feel divine',html:'<span class="word white">feel divine</span>'},
 {id:'joy',label:'Word: joy',html:'<span class="word">Joy</span>'},
 {id:'wonder',label:'Word: wonder',html:'<span class="word white">wonder</span>'},
 {id:'sunday',label:'Word: Sunday',html:'<span class="word white">SUNDAY</span>'},
 {id:'elrio',label:'Word: El Rio',html:'<span class="word blue">EL RIO</span>'},
 {id:'imagine',label:'Word: imagine',html:'<span class="word blue">imagine</span>'},
 {id:'blank',label:'Cream fabric',html:'<svg viewBox="0 0 60 60"><rect width="60" height="60" fill="#fbf8f1"/></svg>'}
];
function pieceHTML(id){ if(id==='own') return `<img src="${state.ownImg}" alt="Your photo">`; return PIECES.find(p=>p.id===id).html; }
function renderPalette(){
 const all = state.ownImg ? [...PIECES,{id:'own',label:'Your photo'}] : PIECES;
 $('#palette').innerHTML = all.map(p=>`<button type="button" role="option" aria-selected="${state.selected===p.id}" aria-label="${esc(p.label)}" data-piece="${p.id}"><div class="piece">${pieceHTML(p.id)}</div></button>`).join('');
}
function renderGrid(){
 $('#patchGrid').innerHTML = state.placed.map((p,i)=>`<button type="button" class="${p?'filled':''}" data-cell="${i}" aria-label="${p?'Remove piece from space '+(i+1):'Place piece in space '+(i+1)}">${p?`<div class="piece">${pieceHTML(p)}</div>`:''}</button>`).join('');
}
$('#palette').onclick = e => { const b=e.target.closest('[data-piece]'); if(!b)return; state.selected=b.dataset.piece; renderPalette(); };
$('#patchGrid').onclick = e => { const b=e.target.closest('[data-cell]'); if(!b)return; const i=+b.dataset.cell;
 if (state.placed[i]) state.placed[i]=null; else if (state.selected) state.placed[i]=state.selected; renderGrid(); };
$('#ownImage').onchange = e => { const f=e.target.files[0]; if(!f)return; if(state.ownImg) URL.revokeObjectURL(state.ownImg); state.ownImg=URL.createObjectURL(f); state.selected='own'; renderPalette(); };

// permissions
const PERMS = [['story','Your written story'],['audio','Your recording'],['images','Your patch and images']];
$('#permRows').innerHTML = PERMS.map(([k,l])=>`<div class="perm-row"><h4>${l}</h4><div class="opts">
 ${[['public','Public, with credit'],['anon','Public, anonymous'],['archive','Archive only, not public'],['none','Do not keep']].map(([v,t],i)=>`<label class="radio"><input type="radio" name="perm-${k}" value="${v}" ${i===2?'checked':''}> ${t}</label>`).join('')}
 </div></div>`).join('');
document.querySelectorAll('[name=credit]').forEach(r=>r.onchange=()=>{$('#creditNameWrap').hidden = document.querySelector('[name=credit]:checked').value==='anon';});

// recorder
let rec=null, chunks=[];
$('#recBtn').onclick = async () => {
 if (rec && rec.state==='recording'){ rec.stop(); return; }
 try{
  const stream = await navigator.mediaDevices.getUserMedia({audio:true});
  rec = new MediaRecorder(stream); chunks=[];
  rec.ondataavailable = e => chunks.push(e.data);
  rec.onstop = () => { stream.getTracks().forEach(t=>t.stop()); if(state.audioURL)URL.revokeObjectURL(state.audioURL);
   state.audioURL = URL.createObjectURL(new Blob(chunks,{type:rec.mimeType})); const a=$('#recPlayback'); a.src=state.audioURL; a.hidden=false;
   $('#recBtn').textContent='Record again'; $('#recBtn').classList.remove('on'); $('#recStatus').textContent='Recording saved in this tab. Play it back below.'; };
  rec.start(); $('#recBtn').textContent='Stop recording'; $('#recBtn').classList.add('on'); $('#recStatus').textContent='Recording…';
 }catch(err){ $('#recStatus').textContent='The microphone is not available here. You can write your memory instead.'; }
};

// steps
function renderStep(){
 document.querySelectorAll('.step').forEach(s=>s.hidden = +s.dataset.step!==state.step);
 document.querySelectorAll('#stepper li').forEach((li,i)=>{li.className = i===state.step?'on':i<state.step?'done':''; li.setAttribute('aria-current', i===state.step?'step':'false');});
 $('#tellStepTag').textContent = `Step ${state.step+1} of ${STEPS}`;
 $('#backBtn').disabled = state.step===0;
 $('#nextBtn').textContent = state.step===STEPS-1 ? 'Send for review' : 'Next';
 if (state.step===4) renderReview();
}
function renderReview(){
 const f = new FormData($('#tellForm'));
 const mem = [...state.memories, f.get('other')].filter(Boolean).join(', ') || 'Not chosen';
 const permLabel = v => ({public:'Public, with credit',anon:'Public, anonymous',archive:'Archive only',none:'Do not keep'})[v];
 const credit = f.get('credit')==='anon' ? 'Anonymous' : (f.get('creditName') || '(name not given yet)');
 $('#reviewBox').innerHTML = `<div><b>Memory of:</b> ${esc(mem)}${f.get('year')?' · '+esc(f.get('year')):''}</div>
  <div><b>Story:</b> ${f.get('story') ? esc(f.get('story')).replace(/\n/g,'<br>') : '<span class="small">No written story</span>'}</div>
  <div><b>Recording:</b> ${state.audioURL?`<audio controls src="${state.audioURL}"></audio>`:'<span class="small">None</span>'}</div>
  <div><b>Patch:</b> ${state.placed.some(Boolean)?`<div class="patch-grid mini">${state.placed.map(p=>`<div>${p?`<div class="piece">${pieceHTML(p)}</div>`:''}</div>`).join('')}</div>`:'<span class="small">No patch made</span>'}</div>
  <div><b>Permissions:</b> story: ${permLabel(f.get('perm-story'))}; recording: ${permLabel(f.get('perm-audio'))}; images: ${permLabel(f.get('perm-images'))}</div>
  <div><b>Credit:</b> ${esc(credit)}</div>`;
}
$('#nextBtn').onclick = () => {
 if (state.step < STEPS-1){ state.step++; renderStep(); $('#h-tell').scrollIntoView({block:'start'}); }
 else { $('#tellForm').hidden=true; $('#stepper').hidden=true; $('#thanks').hidden=false; }
};
$('#backBtn').onclick = () => { if(state.step>0){state.step--; renderStep();} };
function resetTell(){
 $('#tellForm').reset(); state.step=0; state.memories.clear(); state.placed.fill(null); state.selected=null;
 if(state.audioURL){URL.revokeObjectURL(state.audioURL); state.audioURL=null;} $('#recPlayback').hidden=true; $('#recStatus').textContent='Not recording'; $('#recBtn').textContent='Start recording';
 $('#tellForm').hidden=false; $('#stepper').hidden=false; $('#thanks').hidden=true; $('#creditNameWrap').hidden=false;
 renderChips(); renderPalette(); renderGrid(); renderStep();
}
$('#againBtn').onclick = resetTell;

renderQuilt(); resetTell();
})();
