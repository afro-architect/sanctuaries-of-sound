// Paste the web app address from Google (it ends in /exec) between the quotes.
window.SUBMIT_URL = 'https://script.google.com/macros/s/AKfycbxb2EMDke1bbdzVRNLP_f4lelgJmITD6qjbM19j4P6YknhwFPFwBP4dSxPecIWUy0n6hg/exec';

// Resolves only when the sheet confirms it saved the row.
window.sendToSheet = async data => {
  if (!window.SUBMIT_URL) throw new Error('off');
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 30000);
  try {
    const res = await fetch(window.SUBMIT_URL, { method:'POST', body:new URLSearchParams(data), signal:stop.signal });
    if (!(await res.json()).ok) throw new Error('refused');
  } finally { clearTimeout(timer); }
};
window.sendProblem = e => e.message === 'off'
  ? 'Sending is not switched on yet, so nothing was sent.'
  : 'We could not confirm it arrived. Your answers are still here, so you can try again.';
