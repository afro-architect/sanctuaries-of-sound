// Paste the web app address from Google (it ends in /exec) between the quotes.
window.SUBMIT_URL = 'https://script.google.com/macros/s/AKfycbxb2EMDke1bbdzVRNLP_f4lelgJmITD6qjbM19j4P6YknhwFPFwBP4dSxPecIWUy0n6hg/exec';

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
