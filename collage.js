/* Patch collage board. Everything stays in this browser tab. */
window.Collage = (() => {
const $ = s => document.querySelector(s);
const cv = $('#collage'), g = cv.getContext('2d'), N = cv.width;
const CREAM = '#f4eee2', INK = '#151316';

const tile = (w,h,draw) => { const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d')); return c; };
const rect = (x,c,a,b,w,h) => { x.fillStyle=c; x.fillRect(a,b,w,h); };
const FABRICS = {
 mango: {label:'Triangles', img:tile(48,24,x=>{rect(x,'#a92f27',0,0,48,24); x.fillStyle='#e7b53c'; x.beginPath(); x.moveTo(0,0); x.lineTo(48,0); x.lineTo(24,24); x.fill();})},
 soulovely: {label:'Stripes', img:tile(30,30,x=>{rect(x,'#cbd7ee',0,0,30,30); x.strokeStyle='#3b3f86'; x.lineWidth=11; for(const o of [-30,0,30]){ x.beginPath(); x.moveTo(o,0); x.lineTo(o+30,30); x.stroke(); }})},
 clubq: {label:'Checks', img:tile(48,48,x=>{rect(x,CREAM,0,0,48,48); rect(x,INK,0,0,24,24); rect(x,INK,24,24,24,24);})},
 skin: {label:'Dots', img:tile(30,30,x=>{rect(x,'#7a3219',0,0,30,30); x.fillStyle='#f4c27a'; x.beginPath(); x.arc(15,15,8,0,7); x.fill();})},
 other: {label:'Ticks', img:tile(22,22,x=>{rect(x,CREAM,0,0,22,22); rect(x,INK,0,0,8,22);})}
};
const record = tile(300,300,x=>{ const c=(r,f)=>{x.fillStyle=f;x.beginPath();x.arc(150,150,r,0,7);x.fill();}; c(148,INK); x.strokeStyle='#555'; x.lineWidth=2; for(const r of [125,100]){x.beginPath();x.arc(150,150,r,0,7);x.stroke();} c(52,'#e7b53c'); c(7,CREAM); });

let layers, bg, sel, history, textures = [];
const snap = () => ({bg, layers:layers.map(l=>({...l})), sel:layers.indexOf(sel)});
const save = () => { history.push(snap()); if(history.length>40) history.shift(); };
const texture = key => key && (key[0]==='t' ? textures[+key.slice(1)] : FABRICS[key]?.img);
const font = l => `700 ${l.s}px ${l.font}`;

function size(l){
 if (l.type==='text'){ g.font=font(l); const lines=l.text.split('\n'); return [Math.max(...lines.map(t=>g.measureText(t).width))+l.s*.7, lines.length*l.s*1.2+l.s*.35]; }
 return [l.s, l.s*(l.img.height/l.img.width)];
}
function draw(outline=true){
 g.clearRect(0,0,N,N);
 const t = texture(bg);
 g.fillStyle = t ? g.createPattern(t,'repeat') : bg; g.fillRect(0,0,N,N);
 for (const l of layers){
  const [w,h]=size(l); g.save(); g.translate(l.x,l.y); g.rotate(l.r*Math.PI/180);
  if (l.type==='text'){
   const back = texture(l.back);
   if (back || l.back){ g.fillStyle = back ? g.createPattern(back,'repeat') : l.back; g.fillRect(-w/2,-h/2,w,h); }
   g.font=font(l); g.textAlign='center'; g.textBaseline='middle'; g.fillStyle=l.color;
   const lines=l.text.split('\n'); lines.forEach((s,i)=>g.fillText(s,0,(i-(lines.length-1)/2)*l.s*1.2));
  } else if (l.type==='fabric'){ g.fillStyle=g.createPattern(l.img,'repeat'); g.fillRect(-w/2,-h/2,w,h); }
  else g.drawImage(l.img,-w/2,-h/2,w,h);
  if (outline && l===sel){ g.setLineDash([16,10]); g.lineWidth=8; g.strokeStyle='#fff'; g.strokeRect(-w/2,-h/2,w,h); g.lineDashOffset=13; g.strokeStyle=INK; g.strokeRect(-w/2,-h/2,w,h); }
  g.restore();
 }
}
const say = t => $('#cStatus').textContent = t;
function sync(){
 $('#selTools').disabled = !sel;
 $('#cUndo').disabled = !history.length;
 if (sel){
  $('#cSize').min = sel.type==='text'?24:60; $('#cSize').max = sel.type==='text'?220:1200;
  $('#cSize').value=sel.s; $('#cTurn').value=sel.r;
  if (sel.type==='text'){ $('#cText').value=sel.text; $('#cColor').value=sel.color; $('#cFont').value=sel.font;
   $('#cBack').value = !sel.back ? '' : texture(sel.back) ? sel.back : 'color';
   if (sel.back && !texture(sel.back)) $('#cBackColor').value=sel.back; }
 }
 $('#cTextBtn').textContent = sel?.type==='text' ? 'Add as new text' : 'Add text';
 $('#cBackColorWrap').hidden = $('#cBack').value!=='color';
 draw();
}
function add(l, msg){ save(); layers.push(Object.assign({x:N/2+(layers.length%5-2)*40, y:N/2+(layers.length%5-2)*40, r:0}, l)); sel=layers.at(-1); say(msg+' Drag it into place.'); sync();
 const r=cv.getBoundingClientRect(); if(r.top<60||r.bottom>innerHeight-70) cv.scrollIntoView({block:'center'}); }
const backValue = () => { const v=$('#cBack').value; return v==='color' ? $('#cBackColor').value : v; };
function addText(text){ add({type:'text', text, s:90, color:$('#cColor').value, back:backValue(), font:$('#cFont').value}, 'Text added.'); }
function setBg(v){ save(); bg=v; say('Background changed.'); sync(); }

// read a picture from the device, shrunk so phones stay quick
function read(file){
 return new Promise((ok,no)=>{ const url=URL.createObjectURL(file), img=new Image();
  img.onload=()=>{ const k=Math.min(1,1200/Math.max(img.width,img.height)); ok(tile(Math.round(img.width*k),Math.round(img.height*k),x=>x.drawImage(img,0,0,img.width*k,img.height*k))); URL.revokeObjectURL(url); };
  img.onerror=()=>{ URL.revokeObjectURL(url); no(); }; img.src=url; });
}
$('#cPhotos').onchange = async e => { for (const f of e.target.files){ try{ const img=await read(f); add({type:'img', img, s:Math.min(520,520*img.width/img.height)}, 'Photo added.'); } catch { say(`Could not open ${f.name}. Try a JPG or PNG.`); } } e.target.value=''; };
$('#cTexture').onchange = async e => { for (const f of e.target.files){ try{
   const img=await read(f), k=Math.min(1,450/Math.max(img.width,img.height));
   textures.push(tile(Math.max(1,Math.round(img.width*k)),Math.max(1,Math.round(img.height*k)),x=>x.drawImage(img,0,0,img.width*k,img.height*k)));
   say('Texture saved below. Add it as a scrap, or use it behind everything.'); } catch { say(`Could not open ${f.name}. Try a JPG or PNG.`); } } e.target.value=''; renderTrays(); };

function renderTrays(){
 const all = [...Object.entries(FABRICS).map(([k,f])=>[k,f.label,f.img]), ...textures.map((t,i)=>['t'+i,'Your texture '+(i+1),t])];
 const sw = (k,label,img,act) => `<button type="button" class="scrap" data-${act}="${k}" aria-label="${act==='add'?'Add scrap: ':'Background: '}${label}" title="${label}" style="background-image:url(${img.toDataURL()});${k[0]==='t'?'background-size:cover':''}"></button>`;
 $('#cScraps').innerHTML = all.map(([k,l,i])=>sw(k,l,i,'add')).join('') + `<button type="button" class="scrap" data-add="record" aria-label="Add a record" title="Record" style="background:center/cover url(${record.toDataURL()})"></button>`;
 $('#cBgFabrics').innerHTML = all.map(([k,l,i])=>sw(k,l,i,'bg')).join('');
 const v=$('#cBack').value;
 $('#cBack').innerHTML = '<option value="">None</option><option value="color">A color</option>' + all.map(([k,l])=>`<option value="${k}">${l}</option>`).join('');
 $('#cBack').value=v;
}
$('#cScraps').onclick = e => { const k=e.target.closest('[data-add]')?.dataset.add; if(!k)return;
 k==='record' ? add({type:'img',img:record,s:360},'Record added.') : add({type:'fabric',img:square(texture(k)),s:300},'Scrap added.'); };
const square = t => tile(Math.max(t.width,2),Math.max(t.height,2),x=>x.drawImage(t,0,0));
// scraps are square, whatever the shape of the tile that fills them
const sizeOf = size; size = l => l.type==='fabric' ? [l.s,l.s] : sizeOf(l);
document.querySelectorAll('[data-bgcolor]').forEach(b => b.onclick = () => setBg(b.dataset.bgcolor));
$('#cBg').onchange = e => setBg(e.target.value);
$('#cBgFabrics').onclick = e => { const k=e.target.closest('[data-bg]')?.dataset.bg; if(k) setBg(k); };

$('#cTextBtn').onclick = () => { const t=$('#cText').value.trim(); if(!t){ say('Type some words first.'); $('#cText').focus(); return; } addText(t); };
$('#cWords').onclick = e => { const b=e.target.closest('button'); if(b){ $('#cText').value=b.textContent; addText(b.textContent); } };
function restyle(){ $('#cBackColorWrap').hidden=$('#cBack').value!=='color'; if(sel?.type!=='text')return; save();
 Object.assign(sel,{text:$('#cText').value.trim()||sel.text, color:$('#cColor').value, back:backValue(), font:$('#cFont').value}); sync(); }
['cText','cColor','cFont','cBack','cBackColor'].forEach(id => $('#'+id).onchange = restyle);

let sliding=false;
for (const [id,key] of [['cSize','s'],['cTurn','r']]){
 $('#'+id).oninput = e => { if(!sel)return; if(!sliding){save(); sliding=true;} sel[key]=+e.target.value; draw(); };
 $('#'+id).onchange = () => { sliding=false; sync(); };
}
const move = front => { if(!sel)return; save(); layers.splice(layers.indexOf(sel),1); front?layers.push(sel):layers.unshift(sel); sync(); };
$('#cFront').onclick = () => move(true);
$('#cBackward').onclick = () => move(false);
const remove = () => { if(!sel)return; save(); layers.splice(layers.indexOf(sel),1); sel=null; say('Removed. Undo brings it back.'); sync(); };
$('#cRemove').onclick = remove;
$('#cUndo').onclick = () => { const h=history.pop(); if(!h)return; bg=h.bg; layers=h.layers; sel=layers[h.sel]||null; say('Undone.'); sync(); };
$('#cClear').onclick = () => { save(); layers=[]; bg=CREAM; sel=null; say('Board cleared. Undo brings it back.'); sync(); };

// drag by touch, pen or mouse
const at = e => { const r=cv.getBoundingClientRect(), b=cv.clientLeft; return [(e.clientX-r.left-b)*N/cv.clientWidth, (e.clientY-r.top-b)*N/cv.clientHeight]; };
let drag=null;
cv.onpointerdown = e => {
 const [x,y]=at(e);
 sel = [...layers].reverse().find(l=>{ const a=-l.r*Math.PI/180, dx=x-l.x, dy=y-l.y, [w,h]=size(l);
  return Math.abs(dx*Math.cos(a)-dy*Math.sin(a))<=w/2 && Math.abs(dx*Math.sin(a)+dy*Math.cos(a))<=h/2; }) || null;
 if (sel){ drag={dx:x-sel.x, dy:y-sel.y, before:snap(), moved:false}; cv.setPointerCapture(e.pointerId); }
 sync();
};
cv.onpointermove = e => { if(!drag||!sel)return; const [x,y]=at(e); const clamp=v=>Math.max(0,Math.min(N,v));
 if(!drag.moved){ history.push(drag.before); drag.moved=true; } sel.x=clamp(x-drag.dx); sel.y=clamp(y-drag.dy); draw(); };
cv.onpointerup = cv.onpointercancel = () => { drag=null; sync(); };
cv.onkeydown = e => { if(!sel)return; const d={ArrowLeft:[-20,0],ArrowRight:[20,0],ArrowUp:[0,-20],ArrowDown:[0,20]}[e.key];
 if(d){ e.preventDefault(); save(); sel.x+=d[0]; sel.y+=d[1]; sync(); } else if(e.key==='Delete'||e.key==='Backspace'){ e.preventDefault(); remove(); } };

const dataURL = () => { draw(false); const u=cv.toDataURL('image/png'); draw(); return u; };
$('#cSave').onclick = () => { const a=document.createElement('a'); a.href=dataURL(); a.download='sanctuaries-of-sound-patch.png'; a.click(); say('Patch saved to your device.'); };
document.fonts?.ready.then(()=>layers && draw());

return {
 dataURL,
 made: () => layers.length>0 || bg!==CREAM,
 reset(){ layers=[]; bg=CREAM; sel=null; history=[]; textures=[]; drag=null; $('#cText').value=''; $('#cBack').value=''; say(''); renderTrays(); sync(); }
};
})();
