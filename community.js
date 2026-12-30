// Community quilt: checked artists, plus the memories approved in the Google Sheet.
(() => {
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const artists = window.ARCHIVE.people.filter(p => /DJ|MC/.test(p.role) && p.id !== 'club-q-dj');
const places = [...window.ARCHIVE.places].sort((a,b) => a.name.replace(/^The /,'').localeCompare(b.name.replace(/^The /,'')));
const all = [...artists, ...places];
const chosen = new Set();   // which boxes are ticked
let memories = [], loaded = false;
const PALS = ['#a92f27','#3b3f86','#7a3219','#1f5c4d','#5b2a5e','#151316'];
const thumb = id => `https://drive.google.com/thumbnail?id=${encodeURIComponent(id)}&sz=w600`;
// A "Link: ..." line in the story becomes a player; the rest stays as words.
const split = m => {
  const found = String(m.story || '').match(/^Link: (\S+)\s*$/m), link = found && window.parseLink(found[1]);
  return { link, words: link ? m.story.replace(found[0], '').trim() : m.story };
};
const names = m => m.memory_of.split(/,\s*/);

const chips = list => list.map(a => `<label class="chip cq-chip"><input type="checkbox" value="${a.id}"> ${esc(a.name)}</label>`).join('');
$('#cqList').innerHTML = chips(artists);
$('#cqPlaces').innerHTML = chips(places);
const boxes = () => document.querySelectorAll('#cqList input, #cqPlaces input');

let fetched = false;
// The line above the quilt counts one artist's or place's memories when only that one is ticked.
function count(){
  if (!fetched) return;
  const who = chosen.size === 1 && all.find(a => chosen.has(a.id));
  const n = who ? memories.filter(m => names(m).includes(who.name)).length : memories.length;
  const of = who ? ` of ${who.name}` : '';
  $('#cqStatus').textContent = n ? `${n} ${n === 1 ? 'memory' : 'memories'}${of} so far.` : `No memories${of} yet. Yours could be the first.`;
}

function blocks(){
  const out = [], used = new Set();
  // One timeline, oldest first, so the quilt reads as a lineage. Undated squares go last.
  window.byYear(all.filter(a => chosen.has(a.id))).forEach(({id}) => {
    const i = all.findIndex(a => a.id === id), a = all[i], art = window.SKETCHES[id];
    // Venues and parties wear the same fabric frame and dark panel as on the main quilt.
    if (places.includes(a)) out.push({t:window.startYear(a), key:'a-'+id, html:`<button type="button" class="cq-block cq-place f-${window.fabric(a)}" data-artist="${id}" aria-label="Open patch: ${esc(a.name)}"><span class="panel"><b>${esc(a.name)}</b><small>${esc(a.era)}</small></span></button>`});
    else out.push({t:window.startYear(a), key:'a-'+id, html:`<button type="button" class="cq-block cq-artist" data-artist="${id}" aria-label="Open patch: ${esc(a.name)}" style="--c:${PALS[i % PALS.length]}">${art ? `<img src="${esc(art.file)}" alt="${esc(art.alt)}">` : `<b>${esc(a.name)}</b>`}<small>${art ? esc(a.name) : esc(a.era)}</small></button>`});
    memories.forEach((m,n) => {
      if (used.has(n) || !names(m).includes(a.name)) return;
      used.add(n);
      const pic = m.files.find(f => f.kind === 'image') || m.files.find(f => f.kind === 'video');
      const clips = m.files.filter(f => f.kind !== 'image');
      const { link, words } = split(m), src = pic ? thumb(pic.id) : link && link.thumb;
      out.push({t:+(String(m.year).match(/(19|20)\d\d/) || [9999])[0], key:'m-'+n, html:`<button type="button" class="cq-block cq-memory" data-memory="${n}" style="--c:${PALS[i % PALS.length]}" aria-label="Memory of ${esc(m.memory_of)} from ${esc(m.credit)}">
        ${src ? `<img src="${esc(src)}" alt="">` : `<span>${esc(words.slice(0,110) || (link ? link.site + ' link' : 'A recorded memory'))}</span>`}
        <small>${clips.length || link ? '&#9654; ' : ''}${esc(m.memory_of)}</small></button>`});
    });
  });
  // In the same year, the artist or place comes before its memories.
  return out.sort((a,b) => a.t - b.t || a.key.startsWith('m-') - b.key.startsWith('m-'));
}

// Draws the quilt and slides each block from its old spot to its new one.
function draw(){
  count();
  const box = $('#cq'), before = {};
  box.querySelectorAll('[data-key]').forEach(el => before[el.dataset.key] = el.getBoundingClientRect());
  const list = blocks(), most = window.innerWidth < 600 ? 3 : 6;
  box.style.setProperty('--cols', Math.min(most, Math.max(2, Math.ceil(Math.sqrt(list.length)))));
  box.innerHTML = list.length ? list.map(b => `<div class="cq-cell" data-key="${b.key}">${b.html}</div>`).join('')
    : '<p class="cq-empty">Check an artist, venue or party above to start your quilt.</p>';
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) box.querySelectorAll('[data-key]').forEach(el => {
    const was = before[el.dataset.key], now = el.getBoundingClientRect();
    el.animate(was ? [{transform:`translate(${was.left-now.left}px,${was.top-now.top}px) scale(${was.width/now.width})`, transformOrigin:'0 0'}, {transform:'none', transformOrigin:'0 0'}]
      : [{opacity:0, transform:'scale(.6)'}, {opacity:1, transform:'none'}], {duration:450, easing:'ease'});
  });
}

async function load(){
  if (loaded) return;
  loaded = true;
  $('#cqStatus').textContent = 'Looking for memories…';
  try {
    const out = await (await fetch(window.SUBMIT_URL + '?list=approved')).json();
    if (!out.ok) throw new Error();
    memories = out.items.filter(m => !names(m).some(n => window.HIDDEN_NAMES.includes(n)));
    fetched = true;
  } catch { loaded = false; $('#cqStatus').textContent = 'Memories cannot be loaded yet. You can still arrange the squares.'; }
  draw();
}

// Opened from an artist's or place's pop-up: tick just that one.
window.seeMemories = id => {
  chosen.clear(); chosen.add(id);
  boxes().forEach(i => i.checked = i.value === id);
  load(); draw();
  $('#cqStatus').scrollIntoView({block:'start'});
};

$('#cqList').onchange = $('#cqPlaces').onchange = e => { e.target.checked ? chosen.add(e.target.value) : chosen.delete(e.target.value); draw(); };
const setAll = on => { boxes().forEach(i => { i.checked = on; on ? chosen.add(i.value) : chosen.delete(i.value); }); draw(); };
$('#cqAll').onclick = () => setAll(true);
$('#cqNone').onclick = () => setAll(false);
document.addEventListener('click', e => { if (e.target.closest('[data-view="community"]')) load(); });

$('#cq').onclick = e => {
  const artist = e.target.closest('[data-artist]'); if (artist) return openPatch(artist.dataset.artist);
  const b = e.target.closest('[data-memory]'); if (!b) return;
  const m = memories[b.dataset.memory], { link, words } = split(m);
  $('#dlgBody').innerHTML = `<p class="step-tag">Community memory</p><h3 id="dlgTitle">${esc(m.memory_of)}</h3>
    ${m.files.map(f => f.kind === 'image' ? `<img class="cq-full" src="${thumb(f.id)}" alt="Patch or picture shared with this memory">`
      : `<iframe class="cq-media ${f.kind}" src="https://drive.google.com/file/d/${encodeURIComponent(f.id)}/preview" title="Shared ${f.kind}" allow="autoplay; fullscreen"></iframe>`).join('')}
    ${link ? `<iframe class="cq-media ${link.site.toLowerCase()}" src="${link.embed}" title="${link.site} player" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>
    <p class="small"><a href="${esc(link.url)}" target="_blank" rel="noopener">Open on ${link.site}</a></p>` : ''}
    <p>${esc(words).replace(/\n/g,'<br>')}</p><p class="small">${esc(m.credit)}${m.year ? ' · ' + esc(m.year) : ''}</p>
    ${all.filter(a => names(m).includes(a.name)).map(a => `<button type="button" class="btn" data-open="${a.id}">Back to ${esc(a.name)}</button>`).join(' ')}`;
  $('#patchDialog').showModal();
};
$('#patchDialog').addEventListener('close', () => $('#patchDialog').querySelectorAll('iframe').forEach(f => f.remove()));
draw();
})();
