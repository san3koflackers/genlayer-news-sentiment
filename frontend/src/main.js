import { createClient } from 'genlayer-js';
import { testnetBradbury } from 'genlayer-js/chains';

const CONTRACT = '0xcC15eb0F95a7de402837A2B4442fA57Cfe91AF07';
const EXPLORER = 'https://explorer-bradbury.genlayer.com';

const readClient = createClient({ chain: testnetBradbury });
let account = null;
let writeClient = null;

const $ = (id) => document.getElementById(id);
const link = $('contractLink');
link.textContent = CONTRACT;
link.href = `${EXPLORER}/address/${CONTRACT}`;

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

async function read(functionName, args = []) {
  return readClient.readContract({ address: CONTRACT, functionName, args });
}

async function loadStats() {
  try {
    const raw = String(await read('get_stats'));
    const parts = Object.fromEntries(raw.split('|').map((p) => p.split('=')));
    $('stats').innerHTML = [
      ['Topics', parts.topics], ['Analyses', parts.analyses], ['Paused', parts.paused],
    ].map(([k, v]) => `<div class="stat"><span>${esc(k)}</span><strong>${esc(v ?? '?')}</strong></div>`).join('');
  } catch (e) {
    $('stats').textContent = `Read failed: ${e.message}`;
  }
}

async function loadTopic(id) {
  const out = $('topicOut');
  const src = $('sourcesOut');
  out.textContent = 'Reading topic from contract…';
  src.innerHTML = '';
  try {
    const raw = String(await read('get_topic', [Number(id)]));
    // status|sources=N|processed=N|pos=N|neg=N|neu=N|score=N|creator=0x…|name
    const parts = raw.split('|');
    const [status] = parts;
    const kv = {};
    for (const p of parts.slice(1, 8)) {
      const i = p.indexOf('=');
      if (i > 0) kv[p.slice(0, i)] = p.slice(i + 1);
    }
    const name = parts.slice(8).join('|');
    const trend = String(await read('get_trend', [Number(id)]));
    out.classList.remove('muted');
    out.innerHTML = `<strong>Topic #${esc(id)}</strong> — ${esc(status)} · trend <strong>${esc(trend)}</strong><br>` +
      `sources=${esc(kv.sources ?? '?')} · processed=${esc(kv.processed ?? '?')} · ` +
      `pos=${esc(kv.pos ?? '?')} · neg=${esc(kv.neg ?? '?')} · neu=${esc(kv.neu ?? '?')} · score=${esc(kv.score ?? '?')}<br>` +
      `creator=${esc(kv.creator ?? '?')}<br><em>${esc(name)}</em>`;
    const count = Number(kv.sources || 0);
    if (count > 0) {
      const items = [];
      for (let i = 0; i < count; i++) {
        const entry = String(await read('get_source', [Number(id), i]));
        // status|sentiment|strength|contributor|url
        const [sStatus, sentiment, strength, contributor, ...urlParts] = entry.split('|');
        const url = urlParts.join('|');
        items.push(`<li>#${i} ${esc(sStatus)} · <strong>${esc(sentiment)}</strong> / ${esc(strength)} — ` +
          `<a href="${esc(url)}" target="_blank" rel="noreferrer">${esc(url)}</a> ` +
          `<span class="muted">(${esc(contributor || '')})</span></li>`);
      }
      src.innerHTML = `<h3>Sources</h3><ul>${items.join('')}</ul>`;
    }
  } catch (e) {
    out.textContent = `Read failed: ${e.message}`;
  }
}

async function connect() {
  if (!window.ethereum) throw new Error('No EVM wallet found. Install MetaMask or another browser wallet.');
  const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
  account = accounts[0];
  writeClient = createClient({ chain: testnetBradbury, account, provider: window.ethereum });
  await writeClient.connect('testnetBradbury');
  $('wallet').textContent = `Connected: ${account} on GenLayer Bradbury (4221)`;
  $('connect').textContent = 'Wallet connected';
}

async function sendTx(label, functionName, args) {
  const out = $('txOut');
  out.classList.remove('muted');
  try {
    if (!writeClient) await connect();
    out.textContent = `${label}: waiting for wallet signature…`;
    const fees = await writeClient.estimateTransactionFees().catch(() => undefined);
    const hash = await writeClient.writeContract({ address: CONTRACT, functionName, args, value: 0n, ...(fees ? { fees } : {}) });
    out.innerHTML = `${esc(label)} sent: <a href="${EXPLORER}/tx/${hash}" target="_blank" rel="noreferrer">${esc(hash)}</a><br>Status: pending…`;
    for (let i = 0; i < 90; i++) {
      await new Promise((r) => setTimeout(r, 5000));
      try {
        const tx = await readClient.getTransaction({ hash });
        const status = String(tx.statusName || tx.status || 'pending');
        out.innerHTML = `${esc(label)}: <a href="${EXPLORER}/tx/${hash}" target="_blank" rel="noreferrer">${esc(hash)}</a><br>Status: <strong>${esc(status)}</strong>${tx.resultName ? ` · ${esc(tx.resultName)}` : ''}`;
        if (['ACCEPTED', 'FINALIZED'].includes(status.toUpperCase())) {
          await loadStats();
          return hash;
        }
        if (/UNDETERMINED|CANCELED|FAILED/i.test(status)) throw new Error(`Transaction ended as ${status}`);
      } catch (e) {
        if (/UNDETERMINED|CANCELED|FAILED/.test(e.message)) throw e;
      }
    }
    out.innerHTML += '<br>Still pending after polling window; check the explorer link.';
    return hash;
  } catch (e) {
    out.textContent = `${label} failed: ${e.message}`;
    throw e;
  }
}

$('connect').addEventListener('click', () => connect().catch((e) => { $('wallet').textContent = `Connect failed: ${e.message}`; }));
$('refreshStats').addEventListener('click', loadStats);
$('lookupForm').addEventListener('submit', (e) => { e.preventDefault(); loadTopic($('lookupId').value); });
$('createForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  await sendTx('create_topic', 'create_topic', [$('topicName').value.trim()]).catch(() => {});
});
$('sourceForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = $('sourceTopicId').value;
  await sendTx('add_source', 'add_source', [Number(id), $('sourceUrl').value.trim()]).then(() => loadTopic(id)).catch(() => {});
});
$('processForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = $('processTopicId').value;
  await sendTx('process_next_source', 'process_next_source', [Number(id)]).then(() => loadTopic(id)).catch(() => {});
});
$('pauseForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = $('pauseTopicId').value;
  await sendTx('set_topic_paused', 'set_topic_paused', [Number(id), $('pauseAction').value === 'true']).then(() => loadTopic(id)).catch(() => {});
});

loadStats();
loadTopic(0);
