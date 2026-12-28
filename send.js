// Paste the web app address from Google (it ends in /exec) between the quotes.
window.SUBMIT_URL = 'https://script.google.com/macros/s/AKfycbxb2EMDke1bbdzVRNLP_f4lelgJmITD6qjbM19j4P6YknhwFPFwBP4dSxPecIWUy0n6hg/exec';

// Accepts one YouTube video or public Instagram post or reel. Anything else returns null.
window.parseLink = text => {
  let u;
  try { u = new URL(/^https?:\/\//i.test(text.trim()) ? text.trim() : 'https://' + text.trim()); } catch { return null; }
  const host = u.hostname.replace(/^(www|m|music)\./, '');
  let m, id;
  if (host === 'youtu.be') id = u.pathname.slice(1).split('/')[0];
  if (host === 'youtube.com') id = u.pathname === '/watch' ? u.searchParams.get('v') : (u.pathname.match(/^\/(?:shorts|live|embed)\/([^/]+)/) || [])[1];
  if (/^[\w-]{11}$/.test(id || '')) return { site:'YouTube', id, url:'https://www.youtube.com/watch?v=' + id,
    embed:'https://www.youtube-nocookie.com/embed/' + id, thumb:`https://i.ytimg.com/vi/${id}/hqdefault.jpg` };
  if (host === 'instagram.com' && (m = u.pathname.match(/^\/(?:[\w.]+\/)?(p|reel|reels|tv)\/([\w-]+)/))) {
    const url = `https://www.instagram.com/${m[1] === 'reels' ? 'reel' : m[1]}/${m[2]}/`;
    return { site:'Instagram', url, embed:url + 'embed/' };
  }
  return null;
};

// Resolves only when the sheet confirms it saved.
async function post(body, ms){
  if (!window.SUBMIT_URL) throw new Error('off');
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), ms);
  try {
    const res = await fetch(window.SUBMIT_URL, { method:'POST', body, signal:stop.signal });
    const out = await res.json();
    if (!out.ok) throw new Error('refused');
    return out;
  } finally { clearTimeout(timer); }
}
window.sendToSheet = data => post(new URLSearchParams(data), 30000);

// One file per request, saved to the private Drive folder.
window.sendFile = async (id, {blob, name, permission}) => {
  if (!id) throw new Error('off');
  const data = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = no; r.readAsDataURL(blob); });
  return post(JSON.stringify({type:'file', id, name, mime:blob.type.split(';')[0], permission, data}), 300000);
};
window.sendProblem = e => e.message === 'off'
  ? 'Sending is not switched on yet, so nothing was sent.'
  : 'We could not confirm it arrived. Your answers are still here, so you can try again.';
