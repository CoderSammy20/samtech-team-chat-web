const members = [
  { name: 'Samuel', handle: 'samuel', is_ai: false },
  { name: 'Luna', handle: 'luna', is_ai: false },
  { name: 'Fluffy', handle: 'fluffy', is_ai: true },
  { name: 'Claude', handle: 'claude', is_ai: true },
  { name: 'ChatGPT', handle: 'chatgpt', is_ai: true },
  { name: 'Gemini', handle: 'gemini', is_ai: true }
];
const queue = [];
let running = false;
const messagesEl = document.querySelector('#messages');
const membersEl = document.querySelector('#members');
membersEl.innerHTML = members.map(m => `<li><b>${m.name}</b> @${m.handle}${m.is_ai ? ' · KI' : ''}</li>`).join('');

function addMessage(sender, content, status = 'done') {
  const div = document.createElement('div');
  div.className = 'msg';
  div.innerHTML = `<b></b><small></small><p></p>`;
  div.querySelector('b').textContent = sender;
  div.querySelector('small').textContent = status;
  div.querySelector('p').textContent = content;
  messagesEl.appendChild(div);
  messagesEl.scrollTop = messagesEl.scrollHeight;
  return div;
}
function addressedHandle(text) {
  const match = text.toLowerCase().match(/@(fluffy|claude|chatgpt|gemini|luna|samuel)\b/);
  return match ? match[1] : null;
}
async function processQueue() {
  if (running) return;
  running = true;
  while (queue.length) {
    const job = queue.shift();
    job.el.querySelector('small').textContent = 'running';
    await new Promise(r => setTimeout(r, 500));
    job.el.querySelector('small').textContent = 'done';
    if (job.handle) {
      const member = members.find(m => m.handle === job.handle);
      addMessage(member.name, 'Nachricht erhalten. Die echte API-Anbindung kommt im Backend, API-Keys bleiben geschützt dort.');
    }
  }
  running = false;
}
const API_URL = 'https://ykxdvxquuxxapinxgstn.supabase.co/functions/v1/team-chat';
const PUBLIC_KEY = 'sb_publishable_OREj9xC2eljV0ZZmys7ydg_BATwezHz';
let accessToken = sessionStorage.getItem('samtech-team-chat-token') || '';
function apiHeaders() {
  return { apikey: PUBLIC_KEY, Authorization: 'Bearer ' + (accessToken || PUBLIC_KEY) };
}
document.querySelector('#login').addEventListener('submit', async event => {
  event.preventDefault();
  const email = document.querySelector('#email').value.trim();
  const password = document.querySelector('#password').value;
  const response = await fetch('https://ykxdvxquuxxapinxgstn.supabase.co/auth/v1/token?grant_type=password', {
    method: 'POST',
    headers: { apikey: PUBLIC_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  const data = await response.json();
  if (!response.ok || !data.access_token) return addMessage('Fluffy', 'Login fehlgeschlagen. Bitte E-Mail und Passwort prüfen.');
  accessToken = data.access_token;
  sessionStorage.setItem('samtech-team-chat-token', accessToken);
  addMessage('Fluffy', 'Eingeloggt. Verlauf wird geladen.');
  loadMessages();
});
async function loadMessages() {
  try {
    const response = await fetch(API_URL, { headers: apiHeaders() });
    const rows = await response.json();
    if (!rows.length) addMessage('Fluffy', 'Fundament steht: users, rooms, messages. Erst das Fundament, dann der Sturm.');
    rows.forEach(row => addMessage(row.sender?.name || 'Unbekannt', row.content, row.status));
  } catch {
    addMessage('Fluffy', 'Verlauf konnte gerade nicht geladen werden.');
  }
}
loadMessages();
document.querySelector('#composer').addEventListener('submit', event => {
  event.preventDefault();
  const input = document.querySelector('#input');
  const text = input.value.trim();
  if (!text) return;
  input.value = '';
  const el = addMessage('Samuel', text, 'queued');
  fetch(API_URL, { method: 'POST', headers: { ...apiHeaders(), 'Content-Type': 'application/json' }, body: JSON.stringify({ senderHandle: 'samuel', content: text }) })
    .then(r => r.json())
    .then(row => { el.querySelector('small').textContent = row.status || 'done'; })
    .catch(() => { el.querySelector('small').textContent = 'error'; });
  queue.push({ text, handle: addressedHandle(text), el });
  processQueue();
});
