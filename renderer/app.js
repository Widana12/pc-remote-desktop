'use strict';

const $ = (id) => document.getElementById(id);
let current = null;
let tokenVisible = false;
let toastTimer = null;

function toast(text, bad = false) {
  const el = $('toast');
  el.textContent = text;
  el.classList.toggle('bad', bad);
  el.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

function timeAgo(at) {
  if (!at) return '';
  const seconds = Math.max(0, Math.round((Date.now() - at) / 1000));
  if (seconds < 60) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.round(hours / 24)} d ago`;
}

function render(info) {
  current = info;
  $('pcName').textContent = info.pcName || '—';
  $('address').textContent = info.url || '—';
  $('mac').textContent = info.mac || 'Not available';
  $('lastClient').textContent = info.lastClient && info.lastClient.address
    ? `${info.lastClient.address} · ${timeAgo(info.lastClient.at)}`
    : 'No phone connected yet';

  const status = $('status');
  status.classList.toggle('pill-ok', info.agentRunning);
  status.classList.toggle('pill-wait', !info.agentRunning);
  $('statusText').textContent = info.agentRunning ? 'Running' : 'Starting…';
  const logLine = $('logLine');
  if (!info.agentRunning && info.logs && info.logs.length) {
    logLine.textContent = info.logs[info.logs.length - 1];
    logLine.classList.remove('hidden');
  } else {
    logLine.classList.add('hidden');
  }

  const tokenEl = $('token');
  tokenEl.textContent = tokenVisible ? (info.token || '—') : '•'.repeat(info.token ? info.token.length : 8);
  $('toggleToken').textContent = tokenVisible ? 'Hide' : 'Show';
  $('discoveryNote').textContent = `Auto search answers on UDP ${info.discoveryPort}.`;

  document.querySelectorAll('[data-power]').forEach((button) => {
    button.disabled = !info.agentRunning;
  });
  $('loginToggle').checked = Boolean(info.openAtLogin);
  $('version').textContent = `v${info.version}${info.agentVersion ? ` · agent v${info.agentVersion}` : ''}`;
}

document.querySelectorAll('[data-copy]').forEach((button) => {
  button.addEventListener('click', async () => {
    if (!current) return;
    const kind = button.dataset.copy;
    const text = kind === 'token' ? current.token : current.url;
    if (!text) {
      toast('Nothing to copy yet', true);
      return;
    }
    await window.pcRemote.copy(text);
    toast(kind === 'token' ? 'Pairing code copied' : 'Address copied');
  });
});

$('toggleToken').addEventListener('click', () => {
  tokenVisible = !tokenVisible;
  if (current) render(current);
});

$('newToken').addEventListener('click', async () => {
  const result = await window.pcRemote.regenerateToken();
  if (!result || result.cancelled) return;
  if (result.ok === false) {
    toast(result.error || 'Could not generate a new code', true);
    return;
  }
  tokenVisible = true;
  toast('New pairing code generated — re-enter it on your phone');
});

document.querySelectorAll('[data-power]').forEach((button) => {
  button.addEventListener('click', async () => {
    const action = button.dataset.power;
    const result = await window.pcRemote.power(action);
    if (result && result.ok) {
      const labels = { lock: 'PC locked', sleep: 'Sleeping…', restart: 'Restarting in 5 seconds', shutdown: 'Shutting down in 5 seconds' };
      toast(labels[action] || 'Done');
    } else if (result && !result.cancelled) {
      toast((result && result.error) || 'Could not reach the PC agent', true);
    }
  });
});

$('loginToggle').addEventListener('change', async (event) => {
  const value = await window.pcRemote.setOpenAtLogin(event.target.checked);
  event.target.checked = Boolean(value);
  toast(value ? 'PC Remote will start hidden in the tray at login' : 'Open at login turned off');
});

$('quit').addEventListener('click', () => {
  window.pcRemote.quit();
});

window.pcRemote.onState(render);
window.pcRemote.getState().then(render).catch(() => {});
setInterval(() => {
  if (current && current.lastClient && current.lastClient.at) {
    $('lastClient').textContent = `${current.lastClient.address} · ${timeAgo(current.lastClient.at)}`;
  }
}, 15000);
