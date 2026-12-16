// Screenshot + console-error driver for the Coven Hall (headless Chrome over CDP, Node >= 22).
// Usage: node tools/coven-shots.mjs <outDir> [base=http://localhost:7780] [only=substring]
// Reads the first-run sign-in for "daddy" from var/initial-credentials.txt at run time; never prints it.
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';

const out = process.argv[2] || '/tmp/shots';
const base = process.argv[3] || 'http://localhost:7780';
const only = process.argv[4] || '';
mkdirSync(out, { recursive: true });

async function cookieFor(user) {
  const creds = readFileSync(new URL('../var/initial-credentials.txt', import.meta.url), 'utf8').split('\n').find((l) => new RegExp('^\\s*' + user + '\\s').test(l));
  const secret = creds?.trim().split(/\s+/)[1];
  const login = await fetch(base + '/api/session', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: user, secret }) });
  const [cookiePair] = (login.headers.get('set-cookie') || '').split(';');
  const [name, ...val] = cookiePair.split('=');
  return { name, value: val.join('=') };
}
const daddy = await cookieFor('daddy'), little = await cookieFor('littleone');

const chrome = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--remote-debugging-port=9333', '--user-data-dir=/tmp/chrome-coven', 'about:blank'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 2500));
const target = await (await fetch('http://127.0.0.1:9333/json/new?about:blank', { method: 'PUT' })).json();
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map(); const errors = []; let loaded = () => {};
ws.onmessage = (m) => {
  const msg = JSON.parse(m.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg.result ?? msg.error); pending.delete(msg.id); return; }
  if (msg.method === 'Page.loadEventFired') loaded();
  if (msg.method === 'Runtime.exceptionThrown') errors.push('EXC ' + (msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text));
  if (msg.method === 'Runtime.consoleAPICalled' && ['error', 'assert'].includes(msg.params.type)) errors.push('console.' + msg.params.type + ' ' + msg.params.args.map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 300));
  if (msg.method === 'Log.entryAdded' && ['error'].includes(msg.params.entry.level)) errors.push('log ' + msg.params.entry.text + ' ' + (msg.params.entry.url || ''));
};
const send = (method, params = {}) => new Promise((res) => { const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params })); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable'); await send('Network.enable');
await send('Network.setCookie', { name: daddy.name, value: daddy.value, url: base, httpOnly: true });

const tab = (label) => `[...document.querySelectorAll('.coven-tab')].find(b=>b.textContent.trim()==='${label}')?.click()`;
const DESK = { w: 1280, h: 800, mobile: false, dpr: 1 }, PHONE = { w: 400, h: 860, mobile: true, dpr: 2 }, WALL = { w: 1920, h: 1080, mobile: false, dpr: 1 };
const jobs = [
  ['wall-panel-1920x1080', '/panel', WALL, 5000],
  ['wall-panel-1280x720', '/panel', { w: 1280, h: 720, mobile: false, dpr: 1 }, 5000],
  ['public-wall-1280x720', '/panel', { w: 1280, h: 720, mobile: false, dpr: 1 }, 6000],
  ['portal-home-1280x800', '/', DESK, 3500], ['portal-home-400x860', '/', PHONE, 3500],
  ['moon-stars-1280x800', '/coven', DESK, 3000], ['moon-stars-400x860', '/coven', PHONE, 3000],
  ['horoscope-1280x800', '/coven', DESK, 2500, tab('Horoscope')], ['horoscope-400x860', '/coven', PHONE, 2500, tab('Horoscope')],
  ['apothecary-1280x800', '/coven', DESK, 2500, tab('Apothecary')],
  ['star-chart-1280x800', '/coven', DESK, 3000, tab('Star Chart')], ['star-chart-400x860', '/coven', PHONE, 3000, tab('Star Chart')],
  ['almanac-1280x800', '/coven', DESK, 3000, tab('Almanac')],
  ['calendar-1280x800', '/calendar', DESK, 3500], ['quests-1280x800', '/tasks', DESK, 3500], ['larder-1280x800', '/grocery', DESK, 3000],
  ['war-map-1280x800', '/map', DESK, 4000], ['grimoire-1280x800', '/owlery', DESK, 3500], ['scrying-mirror-1280x800', '/pensieve', DESK, 3500], ['music-1280x800', '/music', DESK, 3000],
  ['spirit-meme-1280x800', '/coven', DESK, 2500, "document.querySelector('.coven-meme')?.scrollIntoView({block:'center'})"],
  ['horoscope-readings-1280x800', '/coven', DESK, 2500, tab('Horoscope') + ';setTimeout(()=>document.querySelector(\'.coven-reads\')?.scrollIntoView({block:\'center\'}),300)', 1800],
  ['little-one-moon-stars-1280x800', '/coven', DESK, 2500, "undefined"],
  ['wall-quip-daddy-1280x720', '/panel', { w: 1280, h: 720, mobile: false, dpr: 1 }, 26500],
  ['wall-quip-littleone-1280x720', '/panel', { w: 1280, h: 720, mobile: false, dpr: 1 }, 38500],
  ['spirit-deity-1280x800', '/coven', DESK, 2500, "document.querySelector('.coven-spirit')?.scrollIntoView({block:'start'})"],
  ['little-one-portal-home-1280x800', '/', DESK, 3500],
  ['little-one-meme-1280x800', '/coven', DESK, 2500, "document.querySelector('.coven-meme')?.scrollIntoView({block:'center'})"],
  ['phasing-midframe-1280x800', '/coven', DESK, 2500, "[...document.querySelectorAll('.side nav a, .side nav button')].find(a=>/War Map/.test(a.textContent))?.click()", 230],
].filter((j) => !only || j[0].includes(only));
const report = [];
for (const [name, path, v, wait, script, after] of jobs) {
  const who = name.startsWith('little-one') ? little : daddy;
  await send('Network.setCookie', { name: who.name, value: who.value, url: base, httpOnly: true });
  errors.length = 0;
  await send('Emulation.setDeviceMetricsOverride', { width: v.w, height: v.h, deviceScaleFactor: v.dpr, mobile: v.mobile });
  const done = new Promise((r) => (loaded = r));
  await send('Page.navigate', { url: base + path });
  await Promise.race([done, sleep(8000)]);
  await sleep(wait);
  if (script) { await send('Runtime.evaluate', { expression: script }); await sleep(after ?? 1500); }
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(out + '/' + name + '.png', Buffer.from(shot.data, 'base64'));
  report.push({ name, errors: [...new Set(errors)] });
  console.log(name, errors.length ? 'ERRORS: ' + [...new Set(errors)].join(' | ') : 'ok');
}
writeFileSync(out + '/console-report.json', JSON.stringify(report, null, 2));
ws.close(); chrome.kill();
