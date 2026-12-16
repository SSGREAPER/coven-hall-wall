// Feeds the hosted Coven Hall with this box's Skylight cache. Read-only toward Skylight: it only forwards what the
// box's own hall already read. Signs in to the hosted hall as "daddy" with the first-run secret from
// var/initial-credentials.txt (read at run time, never printed). Usage: node tools/push-skylight.mjs <https://host> [everySeconds]
import { readFileSync } from 'node:fs';

const base = (process.argv[2] || process.env.COVEN_PUSH_TARGET || '').replace(/\/$/, '');
const every = Number(process.argv[3] || 180) * 1000;
if (!/^https:\/\//.test(base)) { console.error('usage: node tools/push-skylight.mjs https://host [seconds]'); process.exit(1); }
const root = new URL('../', import.meta.url);
let cookie = null;

function secretFor(user) {
  const line = readFileSync(new URL('var/initial-credentials.txt', root), 'utf8').split('\n').find((l) => new RegExp('^\\s*' + user + '\\s').test(l));
  return line?.trim().split(/\s+/)[1];
}
async function login() {
  const res = await fetch(base + '/api/session', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: 'daddy', secret: secretFor('daddy') }), signal: AbortSignal.timeout(60000) });
  if (!res.ok) throw new Error('sign-in ' + res.status);
  cookie = (res.headers.get('set-cookie') || '').split(';')[0];
}
async function push() {
  const body = readFileSync(new URL('var/skylight-cache.json', root), 'utf8');
  for (let attempt = 0; attempt < 2; attempt++) {
    if (!cookie) await login();
    const res = await fetch(base + '/api/m/coven/skylight-cache', { method: 'POST', headers: { 'content-type': 'application/json', cookie }, body, signal: AbortSignal.timeout(60000) });
    if (res.status === 401 || res.status === 403) { cookie = null; continue; }
    if (!res.ok) throw new Error('push ' + res.status);
    return await res.json();
  }
  throw new Error('could not sign in');
}
for (;;) {
  try { const r = await push(); console.log(new Date().toISOString(), 'pushed', r.events, 'events'); }
  catch (e) { console.log(new Date().toISOString(), 'push failed:', String(e.message || e)); }
  await new Promise((r) => setTimeout(r, every));
}
