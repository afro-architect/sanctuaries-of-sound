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

// Phones list cards oldest first, by the year each era starts. Undated cards go last.
const phone = window.matchMedia('(max-width:860px)');
function startYear(it){
 const m = it.era.match(/(late )?((?:19|20)\d\d)/);
 return m ? +m[2] + (m[1] ? 7 : 0) : 9999;
}
const byYear = list => [...list].sort((a,b) => startYear(a) - startYear(b));
window.byYear = byYear;
window.startYear = startYear;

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
window.fabric = fabric;
function fabric(it){
 const names = it.type==='person' ? it.spaces.join(' ') : it.name;
 return /Mango/.test(names)?'mango':/Soulovely/.test(names)?'soulovely':/Club Q/.test(names)?'clubq':/SKIN/.test(names)?'skin':'other';
}
function square(it){
 const label = it.type==='person' ? (it.status==='Lead'?'lead':it.status.toLowerCase()) : it.kind.toLowerCase();
 return `<button class="sq f-${fabric(it)} ${it.type}" data-id="${it.id}" aria-label="Open patch: ${esc(it.name)}, ${esc(it.type==='person'?it.role:it.kind)}, ${FAB[fabric(it)]} frame">
  <span class="panel"><span class="status ${it.type==='person'?it.status:''}">${esc(label)}</span>${window.SKETCHES[it.id]?`<img class="sq-art" src="${esc(window.SKETCHES[it.id].file)}" alt="">`:''}<b>${esc(it.name)}</b><small>${esc(it.era)}</small></span></button>`;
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
 const shown = phone.matches ? byYear(mix) : mix;
 $('#quilt').innerHTML = mix.length ? (whole?medallion:'') + shown.map(square).join('') :
  `<div class="empty"><p>No blocks match yet. That might be a gap in the archive.</p><button class="btn" data-view="tell">Share a memory that fills it</button></div>`;
 $('#quiltCount').textContent = `${mix.length} of ${items.length} blocks`;
}
['fType','fDecade','fCity','fStatus'].forEach(id => $('#'+id).onchange = renderQuilt);
$('#fSearch').oninput = renderQuilt;
$('#quilt').onclick = e => { const b = e.target.closest('.sq'); if (b) openPatch(b.dataset.id); };

/* ---------- patch dialog ---------- */
const dlg = $('#patchDialog');
$('#dlgClose').onclick = () => dlg.close();
dlg.addEventListener('close', () => dlg.querySelectorAll('audio, video').forEach(a=>a.pause()));
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
function links(arr){ return arr.map(u=>`<a href="${esc(u)}" target="_blank" rel="noopener">${esc(host(u))}</a>`).join(', '); }
/* placeholder patch art and narration for DJ windows: no likeness of anyone */
const PALS = [['#a92f27','#e7b53c'],['#3b3f86','#cbd7ee'],['#7a3219','#f4c27a'],['#1f5c4d','#e7b53c'],['#5b2a5e','#f2c230'],['#151316','#c9a24a']];
function placeholderArt(it){
 const n = Object.keys(window.NARRATION).indexOf(it.id), [c1,c2] = PALS[n % PALS.length], sk = window.SKETCHES[it.id];
 const pt = (r,a) => `${160+r*Math.cos(a)} ${160+r*Math.sin(a)}`;
 const rays = Array.from({length:12},(_,i)=>{ const t=i*Math.PI/6+n*.13; return `<path d="M160 160L${pt(240,t)}L${pt(240,t+.26)}z" fill="${c1}"/>`; }).join('');
 const grooves = [138,127,116].map(r=>`<circle cx="160" cy="160" r="${r}" fill="none" stroke="#555"/>`).join('');
 // a finished drawing gets 7-inch single proportions: the label is about half the disc
 if (sk) return `<figure class="ph rec"><div class="rec-disc"><svg viewBox="0 0 320 320" role="img" aria-label="${esc(sk.alt)}, on the center label of a record"><rect width="320" height="320" fill="#f4eee2"/>${rays}
  <circle cx="160" cy="160" r="156" fill="#151316"/>${Array.from({length:19},(_,i)=>`<circle cx="160" cy="160" r="${88+i*3.5}" fill="none" stroke="${i%6===5?'#66636b':'#37353c'}" stroke-width="${i%6===5?1.1:.7}"/>`).join('')}
  <circle cx="160" cy="160" r="82" fill="#fbf8f1" stroke="${c2}" stroke-width="2.5"/><image href="${esc(sk.file)}" x="79" y="79" width="162" height="162" clip-path="circle(50%)"/>
  <circle cx="160" cy="160" r="3.2" fill="#151316" stroke="#fbf8f1" stroke-width="1"/></svg>${sk.loop && !matchMedia('(prefers-reduced-motion: reduce)').matches ? `<video class="rec-loop" src="${esc(sk.loop)}" poster="${esc(sk.file)}" autoplay muted loop playsinline aria-hidden="true"></video>` : ''}</div>
  <figcaption>${esc(sk.credit)} <a href="${esc(sk.file)}" target="_blank" rel="noopener">View the full drawing</a></figcaption></figure>`;
 const center = `<text x="160" y="170" text-anchor="middle" font-family="serif" font-weight="700" font-size="54" fill="#151316">${it.id==='club-q-dj'?'?':esc(initials(it.name))}</text>
   <text x="160" y="206" text-anchor="middle" font-family="monospace" font-size="13" fill="#4a4655">sketch to come</text>`;
 return `<figure class="ph"><svg viewBox="0 0 320 320" role="img" aria-label="Placeholder quilt patch at the center of a record"><rect width="320" height="320" fill="#f4eee2"/>${rays}
  <circle cx="160" cy="160" r="150" fill="#151316"/>${grooves}<circle cx="160" cy="160" r="108" fill="#fbf8f1" stroke="${c2}" stroke-width="6"/>${center}</svg>
  <figcaption>Placeholder art, not a photo of this DJ.</figcaption></figure>`;
}
function narration(it){
 return `<div class="narr"><b>Listen</b><p class="small">Placeholder narration in an AI voice (Voice 3, Gemini Gacrux), not this DJ speaking.${window.SKETCHES[it.id]?.music ? ' Her music fades in after the narration.' : ''}</p>
  <div class="player"><audio preload="metadata" src="${window.SKETCHES[it.id]?.music || `audio/${it.id}.mp3`}"></audio>
  <button type="button" class="play" aria-label="Play narration about ${esc(it.name)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="i-play" d="M8 5l12 7-12 7z"/><path class="i-pause" d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg></button>
  <div class="wave"><div class="bars" aria-hidden="true">${window.PEAKS[it.id].map(h=>`<i style="height:${h}%"></i>`).join('')}</div>
  <input type="range" class="seek" min="0" max="100" step="0.1" value="0" aria-label="Position in narration"></div>
  <span class="time">0:00</span></div>
  <details><summary>Read the transcript</summary><p>${esc(window.NARRATION[it.id])}</p></details></div>`;
}
// narration player in the quilt's colors
const clock = s => `${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;
const fillWave = (p, pct) => p.querySelectorAll('.bars i').forEach((bar,i,all) => bar.classList.toggle('on', i/all.length*100 < pct));
function paintPlayer(e){
 const au = e.target; if (au.tagName!=='AUDIO') return;
 const p = au.closest('.player'), d = au.duration || 0, seek = p.querySelector('.seek'), pct = d ? au.currentTime/d*100 : 0;
 p.classList.toggle('playing', !au.paused && !au.ended);
 p.querySelector('.play').setAttribute('aria-label', (au.paused?'Play':'Pause')+' narration');
 seek.value = pct; fillWave(p, pct);
 p.querySelector('.time').textContent = clock(au.currentTime) + (d ? ' / '+clock(d) : '');
}
// same player in the pop-ups and in Quilt lineage
$('#view-lineage .bars').innerHTML = window.PEAKS['quilt-intent'].map(h=>`<i style="height:${h}%"></i>`).join('');
[$('#dlgBody'), $('#view-lineage')].forEach(box => {
['loadedmetadata','timeupdate','play','pause','ended'].forEach(t => box.addEventListener(t, paintPlayer, true));
box.addEventListener('click', e => { const b = e.target.closest('.play'); if (!b) return; const au = b.parentElement.querySelector('audio'); au.paused ? au.play().catch(()=>{ b.parentElement.querySelector('.time').textContent='Could not play'; }) : au.pause(); });
box.addEventListener('input', e => { if (!e.target.matches('.seek')) return; const au = e.target.closest('.player').querySelector('audio'); if (au.duration) au.currentTime = e.target.value/100*au.duration; fillWave(e.target.closest('.player'), +e.target.value); });
});
const social = it => it.links ? `<p class="social">${it.links.map(([l,u])=>`<a href="${esc(u)}" target="_blank" rel="noopener" aria-label="${esc(it.name)} on ${esc(l)}">${esc(l)}</a>`).join('')}</p>` : '';
const fixLink = it => `mailto:theafroarchitect@gmail.com?subject=${encodeURIComponent('Sanctuaries of Sound correction: '+it.name)}&body=${encodeURIComponent('Card: '+it.name+'\n\nWhat should change:\n\nWhere we can check it (link, optional):\n\nYour connection to this card (optional):\n')}`;
window.openPatch = openPatch;
function openPatch(id){
 const it = items.find(i => i.id === id);
 const rows = [];
 if (it.type==='person'){
  rows.push(['Role',esc(it.role)],['Research status',`<span class="pill ${it.status}">${it.status}</span>`],['Era',esc(it.era)],['Spaces',esc(it.spaces.join(', '))]);
  if (!it.spaces.length) rows.pop();
 } else {
  rows.push(['Type',esc(it.kind)],['Era',esc(it.era)],['Where',esc(it.hood)]);
  if (it.recording) rows.push(['Recording or oral history',`<a href="${esc(it.recording)}" target="_blank" rel="noopener">${esc(it.recordingLabel)}</a>`]);
  const ppl = A.people.filter(p => p.spaces.some(s => s===it.name || s.startsWith(it.name)));
  if (ppl.length) rows.push(['People here', ppl.map(p=>`<button class="linkish" data-open="${p.id}">${esc(p.name)}</button>`).join(', ')]);
 }
 if (it.genres) rows.push(['Sound',esc(it.genres.join(', '))]);
 if (it.image) rows.push(['Image lead',`<a href="${esc(it.image)}" target="_blank" rel="noopener">${esc(host(it.image))}</a> <span class="small">(candidate, not a permission)</span>`]);
 if (it.sources.length) rows.push(['Sources',links(it.sources)]);
 if (it.next) rows.push(['Still needed',esc(it.next)]);
 if (it.links) rows.unshift(['Find online',social(it)]);
 $('#dlgBody').innerHTML = `<p class="step-tag">${it.type==='person'?'DJ & people patch':'Venue & party patch'}</p>
  <h3 id="dlgTitle">${esc(it.name)}</h3>${window.NARRATION[it.id]?placeholderArt(it):''}<p>${esc(it.bio)}</p>${window.NARRATION[it.id]?narration(it):''}
  <dl>${rows.map(([k,v])=>`<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
  <p class="fix"><a class="btn" href="${fixLink(it)}">Suggest a correction</a> <span class="small">Or email theafroarchitect@gmail.com.</span></p>
  <div class="memory-slot"><b>Community memories</b><p class="small">Were you there?</p>
  ${it.type!=='person' || (/DJ|MC/.test(it.role) && it.id!=='club-q-dj') ? `<button class="btn" data-memories="${it.id}">See memories</button>` : ''}</div>
  <button class="btn primary share-below" data-remember="${it.id}">Share a memory of ${esc(it.name)}</button>`;
 if (!dlg.open) dlg.showModal();
 $('#dlgBody').querySelector('.rec-loop')?.play().catch(()=>{}); // the poster stays if the browser blocks autoplay
}
$('#dlgBody').addEventListener('click', e => {
 const o = e.target.closest('[data-open]'); if (o) openPatch(o.dataset.open);
 const s = e.target.closest('[data-memories]');
 if (s){ dlg.close(); show('community'); window.seeMemories(s.dataset.memories); }
 const r = e.target.closest('[data-remember]');
 if (r){ dlg.close(); resetTell(); const it=items.find(i=>i.id===r.dataset.remember); state.memories.add(it.name); renderChips(); show('tell'); }
});

/* ---------- directory cards ---------- */
$('#peopleList').innerHTML = A.people.map(p => `<article class="card"><div><span class="pill ${p.status}">${p.status}</span><span class="meta">${esc(p.role)}</span></div>
 ${window.SKETCHES[p.id]?`<img class="card-art" src="${esc(window.SKETCHES[p.id].file)}" alt="${esc(window.SKETCHES[p.id].alt)}" loading="lazy">`:''}<h3>${esc(p.name)}</h3><p>${esc(p.bio)}</p><p class="meta">${esc([p.era, p.spaces.join(', ')].filter(Boolean).join(' · '))}</p>${social(p)}
 <button class="btn" data-open-card="${p.id}">Open patch</button></article>`).join('');
$('#placesList').innerHTML = A.places.map(p => `<article class="card"><div><span class="pill Context">${esc(p.kind)}</span></div>
 <h3>${esc(p.name)}</h3><p>${esc(p.bio)}</p><p class="meta">${esc(p.era)} · ${esc(p.hood)}</p>${social(p)}
 <button class="btn" data-open-card="${p.id}">Open patch</button></article>`).join('');
function orderCards(){
 [['#peopleList',A.people],['#placesList',A.places]].forEach(([sel,list]) => {
  const box = $(sel);
  (phone.matches ? byYear(list) : list).forEach(x => box.append(box.querySelector(`[data-open-card="${x.id}"]`).closest('.card')));
 });
}
orderCards();
phone.addEventListener('change', () => { orderCards(); renderQuilt(); });
document.querySelectorAll('[data-open-card]').forEach(b => b.onclick = () => openPatch(b.dataset.openCard));
$('#leadList').innerHTML = A.people.filter(p=>p.status==='Lead').map(p=>`<li><b>${esc(p.name)}:</b> ${esc(p.next)}</li>`).join('');

/* ---------- tell a story ---------- */
const state = { step:0, memories:new Set(), audioURL:null, audio:null };
const MAX_MB = 30, mFiles = $('#mFiles');
const picked = () => [...mFiles.files];
const filesProblem = () => picked().length > 3 ? 'Please choose 3 files or fewer.'
 : picked().some(f => f.size > MAX_MB*1048576) ? `Each file needs to be ${MAX_MB} MB or smaller.`
 : picked().some(f => !/^(video|audio)\//.test(f.type)) ? 'Please choose video or audio files.' : '';
mFiles.onchange = () => $('#mFileStatus').textContent = filesProblem() || picked().map(f => f.name).join(', ');
const STEPS = 5;
const linkText = () => $('#tellForm').elements.link.value.trim();
const linkProblem = () => linkText() && !window.parseLink(linkText()) ? 'That link will not work here. Use a YouTube video, or an Instagram post or reel.' : '';
$('#tellForm').elements.link.oninput = () => $('#linkStatus').textContent = '';
function renderChips(){
 // People A to Z, then places A to Z, ignoring a leading "DJ" or "The".
 const az = list => list.map(p=>p.name).sort((a,b)=>a.replace(/^(DJ|The) /,'').localeCompare(b.replace(/^(DJ|The) /,'')));
 const names = [...az(A.people), ...az(A.places)];
 $('#memoryChips').innerHTML = names.map(n=>`<button type="button" class="chip" aria-pressed="${state.memories.has(n)}">${esc(n)}</button>`).join('');
}
$('#memoryChips').onclick = e => { const c=e.target.closest('.chip'); if(!c)return; const n=c.textContent; state.memories.has(n)?state.memories.delete(n):state.memories.add(n); c.setAttribute('aria-pressed',state.memories.has(n)); };
$('#promptList').innerHTML = A.prompts.map(p=>`<button type="button">${esc(p)}</button>`).join('');
$('#promptList').onclick = e => { const b=e.target.closest('button'); if(!b)return; const ta=document.querySelector('[name=story]'); ta.value += (ta.value?'\n\n':'') + b.textContent + '\n'; ta.focus(); };

// permissions
const PERMS = [['story','Your written story and pasted link'],['audio','Your recording, audio and video'],['images','Your patch and images']];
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
   state.audio = new Blob(chunks,{type:rec.mimeType}); state.audioURL = URL.createObjectURL(state.audio); const a=$('#recPlayback'); a.src=state.audioURL; a.hidden=false;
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
 $('#skipBtn').hidden = !(state.step===1 || state.step===2);
 $('#skipBtn').textContent = state.step===1 ? 'Skip the story' : 'Skip the patch';
 $('#nextBtn').textContent = state.step===STEPS-1 ? 'Send for review' : 'Next';
 if (state.step===4) renderReview();
}
function renderReview(){
 const f = new FormData($('#tellForm'));
 const mem = [...state.memories, f.get('other')].filter(Boolean).join(', ') || 'Not chosen';
 const permLabel = v => ({public:'Public, with credit',anon:'Public, anonymous',archive:'Archive only',none:'Do not keep'})[v];
 const credit = f.get('credit')==='anon' ? 'Anonymous' : (f.get('creditName') || '(name not given yet)');
 $('#reviewBox').innerHTML = `<div><b>Memory of:</b> ${esc(mem)}${f.get('year')?' · '+esc(f.get('year')):''}</div>
  <div><b>Story:</b> ${f.get('story') && !state.skipStory ? esc(f.get('story')).replace(/\n/g,'<br>') : `<span class="small">${state.skipStory?'Skipped':'No written story'}</span>`}</div>
  <div><b>Link:</b> ${window.parseLink(linkText()) ? esc(window.parseLink(linkText()).url) : '<span class="small">None</span>'}</div>
  <div><b>Recording:</b> ${state.audioURL?`<audio controls src="${state.audioURL}"></audio>`:'<span class="small">None</span>'}</div>
  <div><b>Files:</b> ${picked().length ? esc(picked().map(f=>f.name).join(', ')) : '<span class="small">None</span>'}</div>
  <div><b>Patch:</b> ${Collage.made() && !state.skipPatch?`<img class="patch-thumb" src="${Collage.dataURL()}" alt="Your patch">`:`<span class="small">${state.skipPatch?'Skipped':'No patch made'}</span>`}</div>
  <div><b>Permissions:</b> story: ${permLabel(f.get('perm-story'))}; recording: ${permLabel(f.get('perm-audio'))}; images: ${permLabel(f.get('perm-images'))}</div>
  <div><b>Credit:</b> ${esc(credit)}</div>`;
}
async function sendMemory(){
 const f = new FormData($('#tellForm')), say = t => $('#tellStatus').textContent = t;
 const permission = f.get('perm-story'), link = window.parseLink(linkText());
 const words = state.skipStory ? '' : (f.get('story')||'').trim();
 // The link travels inside the story text, so it follows the story permission.
 const story = permission==='none' ? '' : [words, link && 'Link: ' + link.url].filter(Boolean).join('\n\n');
 const files = [];
 if (f.get('perm-audio')!=='none'){
  picked().forEach(x => files.push({blob:x, name:x.name, permission:f.get('perm-audio')}));
  if (state.audio) files.push({blob:state.audio, name:'recording', permission:f.get('perm-audio')});
 }
 if (f.get('perm-images')!=='none' && !state.skipPatch && Collage.made()) files.push({blob:await (await fetch(Collage.dataURL())).blob(), name:'patch.png', permission:f.get('perm-images')});
 if (!story && !files.length) return say('There is nothing to send yet. Add a story, a link, a patch, a recording or a file, and check your permissions.');
 if (f.get('perm-audio')!=='none' && picked().length){
  if (filesProblem()) return say(filesProblem());
  if (!$('#mRights').checked) return say('Go back to "Tell" and confirm you may share your files.');
 }
 const anon = f.get('credit')==='anon';
 $('#nextBtn').disabled = $('#backBtn').disabled = true; say('Sending…');
 let sent;
 try {
  sent = await window.sendToSheet({type:'memory', memory_of:[...state.memories, f.get('other')].filter(Boolean).join(', '), year:f.get('year'),
   story, permission, files:files.length, credit:f.get('credit'), credit_name:anon?'':f.get('creditName'), contact:f.get('contact')});
 } catch(e){ say(window.sendProblem(e)); $('#nextBtn').disabled = $('#backBtn').disabled = false; return; }
 let failed = 0;
 for (const [n,x] of files.entries()){
  say(`Sending file ${n+1} of ${files.length}. Keep this page open.`);
  try { await window.sendFile(sent.id, x); } catch { failed++; }
 }
 say(''); $('#tellForm').hidden=true; $('#stepper').hidden=true; $('#thanks').hidden=false;
 $('#thanksFiles').textContent = failed ? `Your details arrived, but ${failed} of ${files.length} files did not. Email us and we will help.` : '';
 $('#nextBtn').disabled = $('#backBtn').disabled = false;
}
function advance(){ state.step++; $('#tellStatus').textContent=''; renderStep(); $('#h-tell').scrollIntoView({block:'start'}); }
$('#skipBtn').onclick = () => {
 if (state.step===2) state.skipPatch = true;
 if (state.step===1) state.skipStory = true;
 advance();
};
$('#nextBtn').onclick = () => {
 if (state.step===1 && linkProblem()) return $('#linkStatus').textContent = linkProblem();
 if (state.step===1) state.skipStory = false;
 if (state.step===2) state.skipPatch = false;
 if (state.step < STEPS-1){ advance(); }
 else sendMemory();
};
$('#backBtn').onclick = () => { if(state.step>0){state.step--; renderStep();} };
function resetTell(){
 $('#tellForm').reset(); $('#tellStatus').textContent=''; state.step=0; state.skipStory=state.skipPatch=false; state.memories.clear(); Collage.reset();
 if(state.audioURL){URL.revokeObjectURL(state.audioURL); state.audioURL=null; state.audio=null;} $('#mFileStatus').textContent=''; $('#linkStatus').textContent=''; $('#recPlayback').hidden=true; $('#recStatus').textContent='Not recording'; $('#recBtn').textContent='Start recording';
 $('#tellForm').hidden=false; $('#stepper').hidden=false; $('#thanks').hidden=true; $('#creditNameWrap').hidden=false;
 renderChips(); renderStep();
}
$('#againBtn').onclick = resetTell;

/* ---------- nominate ---------- */
const nom = $('#nomForm'); let nomText = '', nomData = null;
function nomState(sent){
 $('#nomSend').hidden = $('#nomEdit').hidden = sent; $('#nomSend').disabled = $('#nomEdit').disabled = $('#nomAgain').disabled = false;
 $('#nomStatus').textContent = sent ? 'Sent to the private review queue. Save a copy if you want one.' : 'Not sent yet. Check it over, then send.';
}
const nomShow = done => { nom.hidden = done; $('#nomDone').hidden = !done; };
const LINK_FIELDS = [['l_web','Website'],['l_ig','Instagram'],['l_sc','SoundCloud'],['l_bc','Bandcamp'],['l_yt','YouTube'],['l_other','Other']];
nom.onsubmit = e => {
 e.preventDefault();
 const f = new FormData(nom);
 // the sheet has one link column, so every address is gathered into it
 f.set('link', LINK_FIELDS.map(([k,l]) => [l, (f.get(k)||'').trim()]).filter(r => r[1]).map(r => r.join(': ')).join(' | '));
 LINK_FIELDS.forEach(([k]) => f.delete(k));
 const rows = [['DJ','dj'],['Why this lineage','why'],['Where or when','where'],['Links','link'],['OK to name them because','basis'],['Nominated by','from']]
  .map(([l,k]) => [l, (f.get(k)||'').trim()]).filter(r => r[1]);
 $('#nomSummary').innerHTML = rows.map(([l,v]) => `<p><b>${l}:</b> ${esc(v)}</p>`).join('');
 nomText = 'Sanctuaries of Sound nomination\n\n' + rows.map(([l,v]) => `${l}: ${v}`).join('\n');
 nomData = {type:'nomination', ...Object.fromEntries(f)}; nomState(false);
 nomShow(true); $('#nomDone').focus();
};
$('#nomSend').onclick = async () => {
 $('#nomSend').disabled = $('#nomEdit').disabled = $('#nomAgain').disabled = true; $('#nomStatus').textContent = 'Sending…';
 try { await window.sendToSheet(nomData); nomState(true); }
 catch(e){ nomState(false); $('#nomStatus').textContent = window.sendProblem(e); }
};
$('#nomSave').onclick = () => {
 const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([nomText],{type:'text/plain'}));
 a.download = 'sanctuaries-of-sound-nomination.txt'; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
$('#nomEdit').onclick = () => nomShow(false);
$('#nomAgain').onclick = () => { nom.reset(); nomShow(false); };

/* ---------- share ---------- */
// If this address changes, regenerate qr.png and story-card.png.
const SHARE_URL = 'https://afro-architect.github.io/sanctuaries-of-sound/';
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
