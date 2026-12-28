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
const decades = [...new Set(items.flatMap(i => i.decades))].sort();
decades.forEach(d => $('#fDecade').insertAdjacentHTML('beforeend', `<option>${d}</option>`));
[...new Set(items.map(i => i.city))].sort().forEach(c => $('#fCity').insertAdjacentHTML('beforeend', `<option>${esc(c)}</option>`));

const FAB = {mango:'Mango', soulovely:'Soulovely', clubq:'Club Q', skin:'SKIN', other:'Other rooms'};
function fabric(it){
 const names = it.type==='person' ? it.spaces.join(' ') : it.name;
 return /Mango/.test(names)?'mango':/Soulovely/.test(names)?'soulovely':/Club Q/.test(names)?'clubq':/SKIN/.test(names)?'skin':'other';
}
function square(it){
 const label = it.type==='person' ? (it.status==='Lead'?'lead':it.status.toLowerCase()) : it.kind.toLowerCase();
 return `<button class="sq f-${fabric(it)} ${it.type}" data-id="${it.id}" aria-label="Open patch: ${esc(it.name)}, ${esc(it.type==='person'?it.role:it.kind)}, ${FAB[fabric(it)]} frame">
  <span class="panel"><span class="status ${it.type==='person'?it.status:''}">${esc(label)}</span><b>${esc(it.name)}</b><small>${esc(it.era)}</small></span></button>`;
}
const medallion = `<div class="medallion"><div><p class="step-tag">The center of the quilt</p>
 <h3>Where music became sanctuary</h3>
 <p>The people and rooms around this center are waiting on your memories.</p>
 <button class="btn primary" data-view="tell">Share a memory</button></div></div>`;
function renderQuilt(){
 const t=$('#fType').value,d=$('#fDecade').value,c=$('#fCity').value,s=$('#fStatus').value,q=$('#fSearch').value.trim().toLowerCase();
 const list = items.filter(i =>
  (t==='all'||i.type===t) && (d==='all'||i.decades.includes(d)) && (c==='all'||i.city===c) &&
  (s==='all'||(i.type==='person'&&i.status===s)) &&
  (!q || [i.name,i.bio,i.role,i.kind,(i.spaces||[]).join(' '),(i.genres||[]).join(' '),i.hood].join(' ').toLowerCase().includes(q)));
 // interleave people & places for quilt rhythm
 const p=list.filter(i=>i.type==='person'), v=list.filter(i=>i.type==='place'), mix=[];
 while(p.length||v.length){ if(p.length)mix.push(p.shift()); if(p.length)mix.push(p.shift()); if(v.length)mix.push(v.shift()); }
 const whole = mix.length===items.length;
 $('#quilt').innerHTML = mix.length ? (whole?medallion:'') + mix.map(square).join('') :
  `<div class="empty"><p>No blocks match yet. That might be a gap in the archive.</p><button class="btn" data-view="tell">Share a memory that fills it</button></div>`;
 $('#quiltCount').textContent = `${mix.length} of ${items.length} blocks`;
}
['fType','fDecade','fCity','fStatus'].forEach(id => $('#'+id).onchange = renderQuilt);
$('#fSearch').oninput = renderQuilt;
$('#quilt').onclick = e => { const b = e.target.closest('.sq'); if (b) openPatch(b.dataset.id); };

/* ---------- patch dialog ---------- */
const dlg = $('#patchDialog');
$('#dlgClose').onclick = () => dlg.close();
dlg.addEventListener('close', () => dlg.querySelectorAll('audio').forEach(a=>a.pause()));
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
function links(arr){ return arr.map(u=>`<a href="${esc(u)}" target="_blank" rel="noopener">${esc(host(u))}</a>`).join(', '); }
/* placeholder patch art and narration for DJ windows: no likeness of anyone */
const PALS = [['#a92f27','#e7b53c'],['#3b3f86','#cbd7ee'],['#7a3219','#f4c27a'],['#1f5c4d','#e7b53c'],['#5b2a5e','#f2c230'],['#151316','#c9a24a']];
function placeholderArt(it){
 const n = Object.keys(window.NARRATION).indexOf(it.id), [c1,c2] = PALS[n % PALS.length];
 let tri = '';
 for (let i=0;i<8;i++){ const x=i*40; tri += `<path d="M${x} 0h40l-20 24z M${x} 200h40l-20 -24z" fill="${i%2?c2:c1}"/>`; }
 const rays = Array.from({length:12},(_,i)=>`<path d="M160 100L${160+170*Math.cos(i*Math.PI/6+n*.13)} ${100+170*Math.sin(i*Math.PI/6+n*.13)}L${160+170*Math.cos(i*Math.PI/6+.26+n*.13)} ${100+170*Math.sin(i*Math.PI/6+.26+n*.13)}z" fill="${c1}"/>`).join('');
 return `<figure class="ph"><svg viewBox="0 0 320 200" role="img" aria-label="Placeholder quilt patch with a record at the center"><rect width="320" height="200" fill="#f4eee2"/>${rays}${tri}
  <circle cx="160" cy="100" r="62" fill="#151316"/><circle cx="160" cy="100" r="48" fill="none" stroke="#555" /><circle cx="160" cy="100" r="28" fill="${c2}" stroke="#f4eee2" stroke-width="3"/>
  <text x="160" y="107" text-anchor="middle" font-family="serif" font-weight="700" font-size="20" fill="#151316">${it.id==='club-q-dj'?'?':esc(initials(it.name))}</text></svg>
  <figcaption>Placeholder art, not a photo of this DJ.</figcaption></figure>`;
}
function narration(it){
 return `<div class="narr"><b>Listen</b><p class="small">Placeholder narration in an AI voice (Voice 3, Gemini Gacrux), not this DJ speaking.</p>
  <audio controls preload="none" src="audio/${it.id}.mp3" aria-label="Narration about ${esc(it.name)}"></audio>
  <details><summary>Read the transcript</summary><p>${esc(window.NARRATION[it.id])}</p></details></div>`;
}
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
  <h3 id="dlgTitle">${esc(it.name)}</h3>${window.NARRATION[it.id]?placeholderArt(it):''}<p>${esc(it.bio)}</p>${window.NARRATION[it.id]?narration(it):''}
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
const fab = k => `<span class="swatch f-${k}"></span>`;
const PIECES = [
 {id:'mango',label:'Triangle fabric',html:fab('mango')},
 {id:'soulovely',label:'Diagonal stripe fabric',html:fab('soulovely')},
 {id:'clubq',label:'Checkerboard fabric',html:fab('clubq')},
 {id:'skin',label:'Dot fabric',html:fab('skin')},
 {id:'other',label:'Tick-mark fabric',html:fab('other')},
 {id:'record',label:'Vinyl record',html:'<svg viewBox="0 0 60 60"><rect width="60" height="60" fill="#f4eee2"/><circle cx="30" cy="30" r="24" fill="#151316"/><circle cx="30" cy="30" r="18" fill="none" stroke="#444"/><circle cx="30" cy="30" r="9" fill="#e7b53c"/></svg>'},
 {id:'divine',label:'Word: feel divine',html:'<span class="word white">feel divine</span>'},
 {id:'joy',label:'Word: joy',html:'<span class="word">Joy</span>'},
 {id:'wonder',label:'Word: wonder',html:'<span class="word white">wonder</span>'},
 {id:'sunday',label:'Word: Sunday',html:'<span class="word white">SUNDAY</span>'},
 {id:'elrio',label:'Word: El Rio',html:'<span class="word blue">EL RIO</span>'},
 {id:'imagine',label:'Word: imagine',html:'<span class="word blue">imagine</span>'},
 {id:'blank',label:'Cream fabric',html:'<span class="swatch"></span>'}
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

/* ---------- nominate ---------- */
const nom = $('#nomForm'); let nomText = '';
const nomShow = done => { nom.hidden = done; $('#nomDone').hidden = !done; };
nom.onsubmit = e => {
 e.preventDefault();
 const f = new FormData(nom);
 const rows = [['DJ','dj'],['Why this lineage','why'],['Where or when','where'],['Public link','link'],['OK to name them because','basis'],['Nominated by','from']]
  .map(([l,k]) => [l, (f.get(k)||'').trim()]).filter(r => r[1]);
 $('#nomSummary').innerHTML = rows.map(([l,v]) => `<p><b>${l}:</b> ${esc(v)}</p>`).join('');
 nomText = 'Sanctuaries of Sound nomination\n\n' + rows.map(([l,v]) => `${l}: ${v}`).join('\n');
 nomShow(true); $('#nomDone').focus();
};
$('#nomSave').onclick = () => {
 const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([nomText],{type:'text/plain'}));
 a.download = 'sanctuaries-of-sound-nomination.txt'; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
$('#nomEdit').onclick = () => nomShow(false);
$('#nomAgain').onclick = () => { nom.reset(); nomShow(false); };

/* ---------- share ---------- */
// Swap this (and regenerate qr.png and story-card.png) when the public address is live.
const SHARE_URL = 'https://www.perplexity.ai/computer/a/sanctuaries-of-sound-_wHss_E5SBWE5OKlStPSMA';
const SHARE_TEXT = 'Sanctuaries of Sound: a community quilt for queer BIPOC DJs and the Bay Area dance floors that held us.';
$('#shareUrl').value = SHARE_URL;
$('#emailBtn').href = 'mailto:?subject=' + encodeURIComponent('Sanctuaries of Sound') + '&body=' + encodeURIComponent(SHARE_TEXT + '\n\n' + SHARE_URL);
const say = t => $('#shareStatus').textContent = t;
async function copyLink(){
 try { await navigator.clipboard.writeText(SHARE_URL); return true; }
 catch { $('#shareUrl').select(); try { return document.execCommand('copy'); } catch { return false; } }
}
$('#copyBtn').onclick = async () => say(await copyLink() ? 'Link copied.' : 'Press and hold the link to copy it.');
let cardFile = null;
fetch('story-card.png').then(r=>r.blob()).then(b=>cardFile=new File([b],'sanctuaries-of-sound.png',{type:'image/png'})).catch(()=>{});
$('#igBtn').onclick = async () => {
 if (cardFile && navigator.canShare && navigator.canShare({files:[cardFile]})){
  try { await navigator.share({files:[cardFile], text:SHARE_TEXT+' '+SHARE_URL}); return say('Shared.'); }
  catch(e){ if (e.name==='AbortError') return say('Sharing cancelled.'); }
 }
 say('Save the story card below, add it to your Instagram story, then paste the link with the link sticker.' + (await copyLink() ? ' The link is copied.' : ''));
};

renderQuilt(); resetTell();
})();
