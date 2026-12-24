// Automated play-tests for The Crazy Fruits.
// Run with:  npm test   (or: node tests/play-test.mjs)
// Only some of them:  npm test -- zoo   (runs the tests with "zoo" in their name; any regular expression works)
// They start a tiny web server, open the game in a headless browser and check
// that the menus, worlds, boss fight and level ending all still work.
import http from 'node:http';
import { readdir, readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json' };

// ---------------------------------------------------------------- tiny static server
const server = http.createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\])+/, '');
  const file = path || 'index.html';
  try { const body = await readFile(join(ROOT, file)); res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' }); res.end(body); }
  catch { res.writeHead(404); res.end('not found'); }
});
await new Promise(r => server.listen(0, r));
const URL_ = `http://localhost:${server.address().port}/`;

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
let failed = 0, passed = 0;
const only = process.argv[2] && new RegExp(process.argv[2]);
async function test(name, fn) {
  if (only && !only.test(name)) return;
  try { await fn(); passed++; console.log('  ✓ ' + name); }
  catch (e) { failed++; console.log('  ✗ ' + name + '\n      ' + (e && e.message || e).split('\n').join('\n      ')); }
}
function assert(ok, msg) { if (!ok) throw new Error(msg); }

// Opens the game, skips the story and returns the page plus any page errors.
async function openMenu(viewport = { width: 960, height: 544 }, extra = {}) {
  const page = await browser.newPage({ viewport, ...extra });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL_);
  await page.waitForSelector('#skip-intro', { state: 'visible' });
  await page.click('#skip-intro');
  await page.waitForSelector('#menu:not(.hidden)');
  return { page, errors };
}
async function startPlaying(page, world = 'meadow') {
  await page.click('#play', { force: true }); // force: the Play button gently pulses
  await driveTo(page, world);
}
// In the driving game: puts the car next to a world's gate and rolls in.
async function driveTo(page, world) {
  await page.waitForFunction(() => window.__tcf.state === 'drive');
  await page.evaluate(w => { const D = __tcf.Drive, g = D.GATES.find(g => g.id === w); Object.assign(D.data.car, { x: g.x, y: g.y + 20, vx: 0, vy: 0 }); }, world);
  await page.waitForFunction(() => window.__tcf.state === 'play');
}
// Clicks a button on the pop-up panel once its pop-in animation has finished.
async function clickPanelButton(page, n = 0) {
  await page.waitForSelector('#panel:not(.hidden)');
  await page.waitForFunction(() => document.querySelector('.panel-inner').getAnimations().every(a => a.playState !== 'running'));
  // force: the main button gently pulses. A click can miss while the panel is still popping in, so try again if it is still open.
  for (let i = 0; i < 4 && await page.evaluate(() => !document.querySelector('#panel').classList.contains('hidden')); i++) {
    await page.click(`#panel-buttons button >> nth=${n}`, { force: true, timeout: 2000 }).catch(() => {});
    await page.waitForTimeout(150);
  }
}
// Runs the game forward n frames (60 frames = 1 second), quicker than waiting.
const step = (page, n) => page.evaluate(n => window.__tcf.step(n), n);

console.log('The Crazy Fruits play-tests');

await test('the game loads and shows the story with no errors', async () => {
  const page = await browser.newPage({ viewport: { width: 960, height: 544 } });
  const errors = []; page.on('pageerror', e => errors.push(String(e)));
  await page.goto(URL_);
  await page.click('#start-story');
  await page.waitForFunction(() => window.__tcf.state === 'story');
  await page.click('#skip-btn');
  await page.waitForSelector('#menu:not(.hidden)');
  assert(errors.length === 0, 'page errors: ' + errors.join(' | '));
  await page.close();
});

for (const [w, h, label, extra] of [[1280, 600, 'short laptop window', {}], [960, 544, 'small window', {}], [1366, 768, 'laptop', {}],
  [740, 360, 'phone held sideways', { hasTouch: true, isMobile: true }], [390, 844, 'phone held upright', { hasTouch: true, isMobile: true }]]) {
  await test(`the Play button is on screen on a ${label} (${w}x${h})`, async () => {
    const { page } = await openMenu({ width: w, height: h }, extra);
    const r = await page.evaluate(() => { const b = document.querySelector('#play').getBoundingClientRect(); return { top: b.top, bottom: b.bottom }; });
    assert(r.top >= 0 && r.bottom <= h, `Play button is at ${Math.round(r.top)}-${Math.round(r.bottom)}px but the screen is ${h}px tall`);
    await page.close();
  });
}

await test('the Full screen button on the start screen makes the game full screen on Android and computers', async () => {
  const page = await browser.newPage({ viewport: { width: 800, height: 360 }, hasTouch: true, isMobile: true });
  await page.goto(URL_);
  await page.waitForSelector('#fullscreen-start', { state: 'visible' });
  await page.click('#fullscreen-start');
  await page.waitForFunction(() => !!document.fullscreenElement, null, { timeout: 5000 });
  assert(/Leave/.test(await page.textContent('#fullscreen-start')), 'button should offer to leave full screen');
  await page.close();
});

await test('on iPhone the Install button explains Add to Home Screen (and Full screen is hidden)', async () => {
  const page = await browser.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' });
  await page.addInitScript(() => { delete Element.prototype.requestFullscreen; delete Element.prototype.webkitRequestFullscreen; });
  await page.goto(URL_);
  await page.waitForSelector('#install-start', { state: 'visible' });
  assert(!(await page.isVisible('#fullscreen-start')), 'Full screen button should be hidden on iPhone');
  await page.click('#install-start');
  await page.waitForSelector('#ios-tip:not(.hidden)');
  assert(/Add to Home Screen/.test(await page.textContent('#ios-tip')), 'tip text missing');
  await page.click('#ios-tip-close');
  await page.waitForSelector('#ios-tip', { state: 'hidden' });
  await page.close();
});

await test('on Android the Install button opens the real install prompt', async () => {
  const page = await browser.newPage({ viewport: { width: 800, height: 360 }, hasTouch: true, isMobile: true });
  await page.goto(URL_);
  await page.waitForSelector('#tap-start:not(.hidden)');
  assert(!(await page.isVisible('#install-start')), 'Install should stay hidden until the browser offers it');
  await page.evaluate(() => { const e = new Event('beforeinstallprompt', { cancelable: true });
    e.prompt = () => { window.__prompted = true; }; e.userChoice = Promise.resolve({ outcome: 'accepted' }); dispatchEvent(e); });
  await page.waitForSelector('#install-start', { state: 'visible' });
  await page.click('#install-start');
  await page.waitForFunction(() => window.__prompted === true);
  await page.waitForSelector('#install-start', { state: 'hidden' });
  await page.close();
});

await test('the service worker installs and the game still opens with no internet', async () => {
  const ctx = await browser.newContext({ viewport: { width: 960, height: 544 } });
  const page = await ctx.newPage();
  await page.goto(URL_);
  await page.evaluate(() => navigator.serviceWorker.ready); // installed, so everything the game needs is saved
  const missing = await page.evaluate(async files => { const out = []; for (const f of files) if (!await caches.match(new URL(f, location.href).href, { ignoreSearch: true })) out.push(f); return out; },
    ['', 'css/style.css', 'js/game.js', ...(await readdir(join(ROOT, 'assets'))).map(f => 'assets/' + f)]);
  assert(!missing.length, 'not saved for offline play: ' + missing);
  await page.reload(); // now controlled by the service worker
  await page.waitForSelector('#tap-start:not(.hidden)');
  await ctx.setOffline(true);
  await page.reload();
  await page.waitForSelector('#tap-start:not(.hidden)', { timeout: 10000 });
  await page.click('#skip-intro');
  await page.waitForSelector('#menu:not(.hidden)');
  await ctx.close();
});

await test('the web app manifest and its icons are in place', async () => {
  const m = JSON.parse(await readFile(join(ROOT, 'manifest.webmanifest'), 'utf8'));
  assert(m.display === 'fullscreen', 'manifest should open full screen');
  for (const i of m.icons) await readFile(join(ROOT, i.src));
});

await test('picking a hero and switching a baddie off are remembered', async () => {
  const { page } = await openMenu();
  await page.click('#heroes-kids .hero >> nth=1');
  await page.click('#baddies .baddie >> nth=0');
  await startPlaying(page);
  const r = await page.evaluate(() => ({ hero: __tcf.G.hero.id, kinds: [...new Set(__tcf.G.L.enemies.map(e => e.kind))] }));
  assert(r.hero === 'girl_blonde', 'expected Lena-Loo, got ' + r.hero);
  assert(!r.kinds.includes('broccoli'), 'Broccoli Brute was switched off but still appears');
  await page.evaluate(() => localStorage.clear());
  await page.close();
});

await test('500 random levels are all fair: worlds, bosses, jumps and spiky baddies', async () => {
  const { page } = await openMenu();
  const r = await page.evaluate(() => {
    const kinds = ['broccoli', 'banana', 'green_blob', 'spikey'], worlds = {}, problems = [];
    for (let s = 1; s <= 500 && problems.length < 5; s++) {
      const prev = ['meadow', 'desert', 'snow', 'candy', 'jungle'][s % 5];
      const L = __tcf.generateLevel(s, kinds, 1 + (s % 8), prev);
      worlds[L.biome] = (worlds[L.biome] || 0) + 1;
      if (L.biome === prev) problems.push(`seed ${s}: same world twice in a row`);
      if (!L.bossKind || !L.arenaX) problems.push(`seed ${s}: no boss arena`);
      const spiky = L.enemies.filter(e => e.kind === 'spikey' || e.kind === 'green_blob').length;
      if (spiky > 2) problems.push(`seed ${s}: ${spiky} spiky baddies`);
      if (L.totalStars < 20) problems.push(`seed ${s}: only ${L.totalStars} stars`);
      // every gap must be short enough to jump (moving platforms count as ground)
      const covered = x => L.plats.some(p => x * 16 + 16 > Math.min(p.ax, p.bx) && x * 16 < Math.max(p.ax, p.bx) + p.w);
      let gap = 0;
      for (let x = 0; x < L.arenaX; x++) {
        let solid = covered(x);
        for (let y = 0; y < 17 && !solid; y++) solid = L.grid[y * L.stride + x] !== 0;
        gap = solid ? 0 : gap + 1;
        if (gap > 4) { problems.push(`seed ${s}: a ${gap}-tile gap at x=${x}`); break; }
      }
    }
    return { worlds, problems };
  });
  assert(r.problems.length === 0, r.problems.join('; '));
  for (const w of ['meadow', 'desert', 'snow', 'candy', 'jungle']) assert(r.worlds[w] > 40, `world ${w} only appeared ${r.worlds[w] || 0} times`);
  await page.close();
});

await test('the game starts with a drive: steering with the keys reaches the chosen world', async () => {
  const { page, errors } = await openMenu();
  await page.click('#play', { force: true });
  await page.waitForFunction(() => window.__tcf.state === 'drive');
  const world = await page.evaluate(() => { // follow the road to Candy Land by pressing arrow keys
    const T = __tcf, D = T.Drive, road = D.GATES.find(g => g.id === 'candy').road, key = (c, on) => dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: c }));
    let i = 4;
    for (let n = 0; n < 3000 && T.state === 'drive'; n++) {
      const c = D.data.car, q = road[i]; if (Math.hypot(q.x - c.x, q.y - c.y) < 40 && i < road.length - 1) i++;
      key('ArrowRight', q.x - c.x > 8); key('ArrowLeft', q.x - c.x < -8); key('ArrowDown', q.y - c.y > 8); key('ArrowUp', q.y - c.y < -8);
      T.step(1);
    }
    return T.state === 'play' ? T.G.L.biome : T.state;
  });
  assert(world === 'candy', 'expected to arrive in candy, got ' + world);
  assert(errors.length === 0, errors.join(' | '));
  await page.close();
});

await test('the other fruit cars drive smoothly and never jump across the map', async () => {
  const { page } = await openMenu();
  await page.click('#play', { force: true });
  await page.waitForFunction(() => window.__tcf.state === 'drive');
  const max = await page.evaluate(() => { const T = __tcf, cars = T.Drive.data.cars; let max = 0, was = cars.map(c => [c.x, c.y]);
    for (let i = 0; i < 7200; i++) { T.step(1); cars.forEach((c, j) => { max = Math.max(max, Math.hypot(c.x - was[j][0], c.y - was[j][1])); was[j] = [c.x, c.y]; }); }
    return max; });
  assert(max < 6, `a fruit car jumped ${Math.round(max)} pixels in one frame`);
  await page.close();
});

await test('the driving game can be paused and carried on', async () => {
  const { page } = await openMenu();
  await page.click('#play', { force: true });
  await page.waitForFunction(() => window.__tcf.state === 'drive');
  await page.keyboard.press('KeyP');
  await clickPanelButton(page, 0);
  await page.waitForFunction(() => window.__tcf.state === 'drive');
  await page.close();
});

await test('pausing shows the pause menu and Keep playing carries on', async () => {
  const { page, errors } = await openMenu();
  await startPlaying(page);
  await page.keyboard.press('KeyP');
  await page.waitForSelector('#panel:not(.hidden)');
  assert((await page.textContent('#panel-title')) === 'Paused', 'pause title missing');
  await clickPanelButton(page, 0);
  await page.waitForFunction(() => window.__tcf.state === 'play');
  assert(errors.length === 0, errors.join(' | '));
  await page.close();
});

await test('the jet pack can get over a staircase that reaches the top of the screen', async () => {
  const { page } = await openMenu();
  await startPlaying(page);
  await page.evaluate(() => { const G = __tcf.G, L = G.L, p = G.player, set = (x, y, t) => { L.grid[y * L.stride + x] = t; };
    L.enemies = []; L.plats = [];
    for (let x = 20; x < 60; x++) for (let y = 0; y < 17; y++) set(x, y, y >= 5 ? 1 : 0);
    for (let i = 1; i <= 4; i++) for (let h = 1; h <= i; h++) set(30 + i, 5 - h, 5);
    p.x = 29 * 16; p.y = 5 * 16 - p.h; p.vx = p.vy = 0; p.inv = 99999;
    G.jetDone = true; G.jet = { phase: 'on', t: 0, x: 0, y: 0, wait: 0, fire: false }; });
  await page.keyboard.down('Space'); await page.keyboard.down('ArrowRight');
  await step(page, 240);
  await page.keyboard.up('Space'); await page.keyboard.up('ArrowRight');
  const x = await page.evaluate(() => __tcf.G.player.x / 16);
  assert(x > 36, 'the hero got stuck at tile ' + x.toFixed(1));
  await page.close();
});

await test('25 stars flash up a button for a jet pack that flies while jump is held and leaves before the boss', async () => {
  const { page, errors } = await openMenu();
  await startPlaying(page);
  await page.evaluate(() => { __tcf.G.L.stars = []; __tcf.G.stars = 24; }); // no stars in the level: one can sit right where the hero starts
  await page.waitForTimeout(100);
  assert(!(await page.isVisible('#jet-btn')), 'the jet pack button came before 25 stars');
  await page.evaluate(() => { __tcf.G.stars = 25; __tcf.G.player.inv = 99999; });
  await page.waitForSelector('#jet-btn', { state: 'visible' });
  await step(page, 60);
  assert(await page.evaluate(() => !__tcf.G.jet), 'the jet pack should wait for the button');
  await page.click('#jet-btn', { force: true }); // force: the button pulses
  await page.waitForSelector('#jet-btn', { state: 'hidden' });
  await step(page, 60);
  assert(await page.evaluate(() => __tcf.G.jet && __tcf.G.jet.phase === 'on'), 'the jet pack did not attach');
  await page.keyboard.down('Space');
  await step(page, 90);
  const y = await page.evaluate(() => __tcf.G.player.y);
  await page.keyboard.up('Space');
  assert(y < 60 && y >= 0, 'holding jump should fly to the top of the screen, but y is ' + y);
  await page.evaluate(() => { const G = __tcf.G; G.player.x = G.L.cps.find(c => c.boss).x + 1; });
  await step(page, 90);
  assert(await page.evaluate(() => !__tcf.G.jet), 'the jet pack should leave before the boss');
  assert(errors.length === 0, errors.join(' | '));
  await page.close();
});

await test('the hero hops into the gum factory, drives into the castle and jumps out to face the boss', async () => {
  const { page, errors } = await openMenu();
  await startPlaying(page);
  await page.evaluate(() => { const G = __tcf.G, p = G.player; p.inv = 99999; p.x = G.machine.x - 30; p.y = 13 * 16 - p.h; p.vx = 0; });
  let rode = false;
  for (let i = 0; i < 40 && !rode; i++) { await page.keyboard.down('ArrowRight'); await step(page, 3); rode = await page.evaluate(() => __tcf.state === 'ride'); }
  await page.keyboard.up('ArrowRight');
  assert(rode, 'walking into the gum factory did not start the ride');
  await step(page, 600);
  const r = await page.evaluate(() => { const G = __tcf.G; return { state: __tcf.state, arena: G.arena, boss: !!G.boss,
    mx: G.machine.x, spot: (G.L.arenaX + 2) * 16, px: G.player.x, gate: G.L.arenaX * 16 }; });
  assert(r.state === 'play', 'hero did not get out, state is ' + r.state);
  assert(r.arena && r.boss, 'the boss fight did not start');
  assert(r.mx === r.spot, `factory stopped at ${r.mx}, not ${r.spot}`);
  assert(r.px > r.gate + 32, 'hero is not inside the castle');
  assert(errors.length === 0, errors.join(' | '));
  await page.close();
});

await test('the gum factory fires gum that hurts the boss', async () => {
  const { page, errors } = await openMenu();
  await startPlaying(page);
  await page.evaluate(() => { const G = __tcf.G; G.player.x = (G.L.arenaX + 4) * 16; G.player.y = 150; });
  await step(page, 160); // walk in, gate shuts, boss intro ends
  const before = await page.evaluate(() => __tcf.G.boss && __tcf.G.boss.hp);
  assert(before > 0, 'boss did not appear');
  await page.evaluate(() => { const G = __tcf.G, m = G.machine, p = G.player;
    G.boss.x = (G.L.arenaX + 24) * 16; p.inv = 9999; p.x = m.x + 74; p.y = 13 * 16 - 60; p.vy = 2; p.prevBottom = p.y + p.h; });
  await step(page, 90);
  const after = await page.evaluate(() => __tcf.G.boss && __tcf.G.boss.hp);
  assert(after === before - 1, `boss health went from ${before} to ${after}`);
  assert(errors.length === 0, errors.join(' | '));
  await page.close();
});

await test('beating the boss leads to the pod cars, the win screen and a new world on level 2', async () => {
  const { page, errors } = await openMenu();
  await startPlaying(page);
  const world1 = await page.evaluate(() => __tcf.G.L.biome);
  await page.evaluate(() => { const G = __tcf.G; G.player.x = (G.L.arenaX + 4) * 16; G.player.y = 150; G.player.inv = 99999; });
  await step(page, 160);
  for (let i = 0; i < 12 && await page.evaluate(() => !!__tcf.G.boss && __tcf.G.boss.state !== 'dying'); i++) {
    await page.evaluate(() => { const G = __tcf.G, b = G.boss, p = G.player; b.inv = 0; p.inv = 99999;
      p.x = b.x + b.w / 2 - p.w / 2; p.y = b.y - p.h - 2; p.vy = 3; p.prevBottom = p.y + p.h; });
    await step(page, 70);
  }
  await step(page, 150); // boss falls over, trophy drops
  await page.evaluate(() => { const G = __tcf.G, t = G.trophy; if (t) { G.player.x = t.x; G.player.y = t.y; } });
  await step(page, 5);
  assert(await page.evaluate(() => window.__tcf.state === 'outro'), 'the pod-car ending did not start');
  await step(page, 900);
  await page.waitForSelector('#panel:not(.hidden)');
  const title = await page.textContent('#panel-title');
  assert(title === 'Level 1 complete!', 'win screen title was: ' + title);
  assert(await page.locator('.rating span').count() === 3, 'star rating missing');
  await clickPanelButton(page, 0);
  await page.waitForFunction(() => window.__tcf.state === 'drive');
  await page.evaluate(w => { const D = __tcf.Drive, g = D.GATES.find(g => g.id === w); Object.assign(D.data.car, { x: g.x, y: g.y + 20 }); }, world1);
  await step(page, 120);
  assert(await page.evaluate(() => window.__tcf.state === 'drive'), 'the world just played should be closed');
  await driveTo(page, 'desert');
  try { await page.waitForFunction(() => window.__tcf.state === 'play' && __tcf.G.run.level === 2, null, { timeout: 5000 }); }
  catch (e) { throw new Error('level 2 did not start: ' + JSON.stringify(await page.evaluate(() => [window.__tcf.state, __tcf.G && __tcf.G.run.level, document.querySelector('#panel').className, document.querySelector('#panel-title').textContent]))); }
  const world2 = await page.evaluate(() => __tcf.G.L.biome);
  assert(world2 !== world1, `level 2 used the same world (${world1}) again`);
  assert(errors.length === 0, errors.join(' | '));
  await page.close();
});

await test('losing every life shows the game over screen', async () => {
  const { page, errors } = await openMenu();
  await startPlaying(page);
  await page.evaluate(() => { const G = __tcf.G; G.lives = 1; G.player.y = 17 * 16 + 40; });
  await step(page, 200);
  await page.waitForSelector('#panel:not(.hidden)');
  const title = await page.textContent('#panel-title');
  assert(/game over/i.test(title), 'game over title was: ' + title);
  assert(errors.length === 0, errors.join(' | '));
  await page.close();
});

// ---------------------------------------------------------------- littlies mode
async function openLittlies(world, hero) {
  const o = await openMenu();
  if (hero) await o.page.click(`#heroes-fruits .hero:has-text("${hero}")`, { force: true });
  await o.page.click('#littlies');
  await startPlaying(o.page, world);
  return o;
}

await test('the Littlies mode button switches on and off and is remembered', async () => {
  const { page } = await openMenu({ width: 740, height: 360 }, { hasTouch: true, isMobile: true });
  const label = () => page.textContent('#littlies'), saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('tcf-settings')).littlies);
  assert(/off/.test(await label()), 'should start switched off');
  await page.click('#littlies');
  assert(/ON/.test(await label()) && await saved() === true, 'did not switch on');
  await page.click('#littlies');
  assert(/off/.test(await label()) && await saved() === false, 'did not switch off');
  await page.close();
});

await test('500 littlies levels have no drops, no steps to jump and nothing in the way', async () => {
  const { page } = await openMenu();
  const r = await page.evaluate(() => {
    const kinds = ['broccoli', 'banana', 'green_blob', 'spikey'], problems = []; let ramps = 0;
    for (let s = 1; s <= 500 && problems.length < 5; s++) {
      const L = __tcf.generateLevel(s, kinds, 1 + (s % 8), null, null, true), at = (x, y) => L.grid[y * L.stride + x];
      if (L.plats.length) problems.push(`seed ${s}: moving platforms`);
      if (L.stars.length < 20) problems.push(`seed ${s}: only ${L.stars.length} stars`);
      let up = 0;
      for (let x = 0; x < L.arenaX; x++) {
        const a = L.floor[x], b = L.floor[x + 1], top = Math.floor(Math.min(a, b) / 16 + 1e-6);
        if (at(x, 16) !== 1) { problems.push(`seed ${s}: a drop at x=${x}`); break; }
        if (Math.abs(a - b) > 8.01) { problems.push(`seed ${s}: too steep at x=${x}`); break; }
        if (a !== b) up++;
        for (let y = top - 3; y < top; y++) if (at(x, y)) { problems.push(`seed ${s}: something in the way at x=${x}`); break; }
      }
      if (up < 12) problems.push(`seed ${s}: hardly any ramps`); ramps += up;
    }
    return { problems, ramps };
  });
  assert(r.problems.length === 0, r.problems.join('; '));
  await page.close();
});

const WORLD_HEROES = [['meadow'], ['desert', 'Blueberry'], ['snow'], ['candy'], ['jungle']];
await Promise.all(WORLD_HEROES.map(([world, hero]) => test(`littlies mode: just holding right finishes a whole level (${world}${hero ? ', ' + hero : ''}) and goes back to driving`, async () => {
  const { page, errors } = await openLittlies(world, hero);
  await page.keyboard.down('ArrowRight');
  const r = await page.evaluate(() => {
    const T = __tcf, G = T.G, p = G.player, hearts = p.hearts, lives = G.lives, seen = new Set(); let whacked = 0, n = 0;
    for (; n < 12000 && T.state !== 'drive'; n++) { T.step(1); seen.add(T.state); whacked = G.squashed; }
    return { state: T.state, seen: [...seen], n, whacked, hurt: p.hearts < hearts || G.lives < lives, stars: G.stars, level: T.Drive.data && T.Drive.data.run.level,
      x: p.x / 16, arena: G.L.arenaX, hp: G.boss && G.boss.hp, panel: !document.querySelector('#panel').classList.contains('hidden') };
  });
  await page.keyboard.up('ArrowRight');
  assert(r.state === 'drive', 'did not get back to driving: ' + JSON.stringify(r));
  assert(!r.seen.includes('dying') && !r.hurt, 'the hero got hurt');
  assert(!r.panel, 'a pop-up is showing');
  assert(r.level === 2, 'should be on level 2, not ' + r.level);
  assert(r.whacked >= 2, `only ${r.whacked} whacked`);
  assert(r.stars >= 10, `only ${r.stars} stars collected by walking`);
  await page.waitForTimeout(200); // let the page draw the driving game
  assert(errors.length === 0, errors.join(' | '));
  await page.close();
})));

await test('littlies mode: standing still, the hero whacks the boss without being hurt and the big star comes to them', async () => {
  const { page, errors } = await openLittlies('meadow');
  const r = await page.evaluate(() => { const T = __tcf, G = T.G, p = G.player; p.x = G.machine.x - 4; p.y = 13 * 16 - p.h;
    let n = 0; for (; n < 9000 && T.state !== 'drive'; n++) T.step(1);
    return { state: T.state, n, hearts: p.hearts }; });
  assert(r.state === 'drive', 'the boss fight did not finish by itself: ' + JSON.stringify(r));
  assert(r.hearts === 3, 'the hero got hurt');
  assert(errors.length === 0, errors.join(' | '));
  await page.close();
});

await test('littlies mode: at 25 stars the jet pack clips on by itself, flies, and leaves before the boss', async () => {
  const { page, errors } = await openLittlies('meadow');
  await page.evaluate(() => { __tcf.G.L.stars = []; __tcf.G.stars = 24; });
  await step(page, 30);
  assert(await page.evaluate(() => !__tcf.G.jet), 'the jet pack came before 25 stars');
  await page.evaluate(() => { __tcf.G.stars = 25; });
  await step(page, 80);
  assert(await page.evaluate(() => __tcf.G.jet && __tcf.G.jet.phase === 'on'), 'the jet pack did not attach by itself');
  await page.waitForTimeout(100);
  assert(!(await page.isVisible('#jet-btn')), 'the jet pack button is showing');
  assert(await page.evaluate(() => !__tcf.G.msg), 'there is a message to read');
  await page.keyboard.down('Space');
  await step(page, 90);
  const y = await page.evaluate(() => __tcf.G.player.y);
  await page.keyboard.up('Space');
  assert(y < 60 && y >= 0, 'holding jump should fly to the top of the screen, but y is ' + y);
  await page.evaluate(() => { const G = __tcf.G; G.player.x = G.L.cps.find(c => c.boss).x + 1; });
  await step(page, 90);
  assert(await page.evaluate(() => !__tcf.G.jet), 'the jet pack should leave before the boss');
  assert(errors.length === 0, errors.join(' | '));
  await page.close();
});

// ---------------------------------------------------------------- the petting zoo
async function openZoo(littlies, viewport, extra) {
  const o = await openMenu(viewport, extra);
  if (littlies) await o.page.click('#littlies');
  await o.page.click('#play', { force: true });
  await o.page.waitForFunction(() => window.__tcf.state === 'drive');
  await o.page.evaluate(() => { const D = __tcf.Drive, g = D.GATES.find(g => g.id === 'farm'); D.data.run.prevBiome = 'candy'; Object.assign(D.data.car, { x: g.x, y: g.y - 30, vx: 0, vy: 0 }); });
  await o.page.waitForFunction(() => window.__tcf.state === 'farm');
  // stand next to an animal, with or without some food
  o.standBy = (kind, food) => o.page.evaluate(([kind, food]) => { const { G, Farm } = __tcf, a = Farm.data.animals.find(a => a.kind === kind);
    G.player.x = a.x - 27; G.player.vx = 0; Farm.data.food = food; __tcf.step(1); return Farm.data.animals.indexOf(a); }, [kind, food || null]);
  return o;
}

await test('petting zoo: the wheel gives the food it stops on, and every food turns up', async () => {
  const { page, errors } = await openZoo();
  await page.evaluate(() => { __tcf.G.player.x = __tcf.Farm.WHEEL - 7; __tcf.step(1); });
  await page.keyboard.press('KeyE');
  assert(await page.evaluate(() => __tcf.Farm.data.wheel.t > 0), 'the E key did not spin the wheel');
  const r = await page.evaluate(() => { const T = __tcf, F = T.Farm, got = new Set(), wrong = [];
    for (let i = 0; i < 80; i++) { T.step(260); const w = F.data.wheel, S = Math.PI * 2 / 6, turn = (-Math.PI / 2 - w.a) / S, under = F.FOODS[((Math.round(turn) % 6) + 6) % 6];
      if (!F.data.food || under !== F.data.food) wrong.push(under + ' / ' + F.data.food); got.add(F.data.food); F.act(); }
    return { got: [...got], wrong }; });
  assert(!r.wrong.length, 'wheel and food differ: ' + r.wrong.slice(0, 3).join(', '));
  assert(r.got.length === 6, 'only these foods turned up: ' + r.got.join(', '));
  assert(errors.length === 0, errors.join(' | '));
  await page.close();
});

await test('petting zoo: all six animals eat their own food and spit out the wrong one', async () => {
  const { page, errors, standBy } = await openZoo();
  const kinds = await page.evaluate(() => Object.entries(__tcf.Farm.KINDS).map(([k, v]) => [k, v.food]));
  assert(kinds.map(k => k[0]).sort().join() === 'chicken,cow,duck,horse,pig,sheep', 'animals: ' + kinds.join(' '));
  for (const [i, [kind, food]] of kinds.entries()) {
    let id = await standBy(kind, kinds[(i + 1) % 6][1]);
    await page.keyboard.press('KeyE'); await step(page, 70);
    let s = await page.evaluate(id => ({ a: __tcf.Farm.data.animals[id].state, splat: !!__tcf.Farm.data.splat, food: __tcf.Farm.data.food }), id);
    assert(s.a === 'spit' && s.splat && !s.food, `${kind} should spit out the wrong food: ` + JSON.stringify(s));
    await step(page, 250);
    id = await standBy(kind, food); const stars = await page.evaluate(() => __tcf.G.stars);
    await page.keyboard.press('KeyE'); await step(page, 60);
    s = await page.evaluate(id => ({ a: __tcf.Farm.data.animals[id].state, splat: !!__tcf.Farm.data.splat, stars: __tcf.G.stars }), id);
    assert(s.a === 'happy' && !s.splat && s.stars === stars + 3, `${kind} should like ${food}: ` + JSON.stringify(s));
    await step(page, 100);
  }
  await page.waitForTimeout(100);
  assert(errors.length === 0, errors.join(' | '));
  await page.close();
});

await test('petting zoo: with empty hands the button pets, on a phone too, and does not sit on the other buttons', async () => {
  for (const [w, h] of [[740, 360], [390, 844]]) {
    const { page, errors, standBy } = await openZoo(false, { width: w, height: h }, { hasTouch: true, isMobile: true });
    const id = await standBy('sheep');
    await page.waitForFunction(() => document.querySelector('#act-btn').textContent.includes('PET'));
    const hit = await page.evaluate(() => { const box = s => document.querySelector(s).getBoundingClientRect(), a = box('#act-btn');
      return ['#jump-btn', '#pad', '#pause-btn'].filter(s => { const b = box(s); return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top; }); });
    assert(!hit.length, `${w}x${h}: the button overlaps ${hit}`);
    await page.tap('#act-btn');
    assert(await page.evaluate(id => __tcf.Farm.data.animals[id].state === 'pet', id), 'the sheep was not petted');
    assert(errors.length === 0, errors.join(' | '));
    await page.close();
  }
});

await test('petting zoo: jump on a horse to ride it, jump again to get off, and pause works', async () => {
  const { page, errors } = await openZoo();
  await page.evaluate(() => { const { G, Farm } = __tcf; G.player.x = Farm.data.animals.find(a => a.kind === 'horse').x - 40; __tcf.step(1); });
  const riding = () => page.evaluate(() => !!__tcf.Farm.data.ride);
  await page.keyboard.down('ArrowRight'); await page.keyboard.down('Space');
  for (let i = 0; i < 60 && !await riding(); i++) await step(page, 1);
  await page.keyboard.up('Space');
  assert(await riding(), 'jumping on the horse did not start a ride');
  const x = await page.evaluate(() => __tcf.Farm.data.ride.x); await step(page, 60);
  assert(await page.evaluate(() => __tcf.Farm.data.ride.x) > x + 100, 'the horse did not go anywhere');
  await page.keyboard.up('ArrowRight');
  await page.keyboard.press('KeyP');
  assert(await page.evaluate(() => __tcf.state) === 'paused', 'did not pause');
  await clickPanelButton(page, 0);
  await page.waitForFunction(() => __tcf.state === 'farm');
  await page.keyboard.press('Space'); await step(page, 60);
  assert(!await riding() && await page.evaluate(() => __tcf.G.player.onGround), 'did not get off the horse');
  assert(errors.length === 0, errors.join(' | '));
  await page.close();
});

await test('petting zoo: the animals stay in their pens, and a horse left outside goes home', async () => {
  const { page } = await openZoo();
  const r = await page.evaluate(() => { const T = __tcf, A = T.Farm.data.animals, out = new Set(); T.G.player.x = 20;
    const horse = A.find(a => a.kind === 'horse'); horse.x = 1200; horse.back = 0;
    for (let i = 0; i < 6000; i++) { T.step(1); for (const a of A) if (a !== horse && (a.x < a.pen[0] + 15 || a.x > a.pen[1] - 15)) out.add(a.kind); }
    return { out: [...out], home: horse.x > horse.pen[0] && horse.x < horse.pen[1] && horse.back > 7 }; });
  assert(!r.out.length, 'got out: ' + r.out); assert(r.home, 'the horse did not go back to its pen');
  await page.close();
});

// ---- show jumping
async function openShow(littlies, viewport, extra) { // gets on a horse and presses Go riding
  const o = await openZoo(littlies, viewport, extra);
  assert(!(await o.page.isVisible('#ride-btn')), 'Go riding should only show on a horse');
  await o.page.evaluate(() => { const { G, Farm } = __tcf, h = Farm.data.animals.find(a => a.kind === 'horse'); G.player.x = h.x - 7; G.player.y = 100; G.player.vy = 1; __tcf.step(30); });
  await o.page.waitForSelector('#ride-btn', { state: 'visible' });
  await o.page.click('#ride-btn', { force: true }); // force: it gently pulses
  assert(await o.page.evaluate(() => !!__tcf.Farm.data.show), 'Go riding did not open the course');
  return o;
}
// Rides the whole course holding right. jumps: press jump in time for each fence. Returns how it went.
const rideCourse = (page, jumps) => page.evaluate(jumps => { const T = __tcf, key = (code, on) => dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code })); let s = T.Farm.data.show, n = 0;
  key('ArrowRight', true);
  for (; n < 6000 && T.Farm.data.show; n++) { const f = s.fences.find(f => !f.down && !f.cleared);
    if (jumps && f && !s.y && f.x - s.x <= 19 * s.v) key('Space', true); if (s.y && s.vy > 0) key('Space', false);
    T.step(1); }
  key('ArrowRight', false); key('Space', false);
  return { n, state: T.state, riding: !!T.Farm.data.ride, faults: s.faults, down: s.fences.filter(f => f.down).length, clock: s.clock, total: s.total, best: Number(localStorage.getItem('tcf-show-best')) || 0, types: s.fences.map(f => f.type) }; }, jumps);

await test('show jumping: a clear round is timed, saved as the best time and ends back on the farm', async () => {
  const { page, errors } = await openShow();
  const r = await rideCourse(page, true);
  assert(r.state === 'farm' && r.riding, 'did not get back to the farm: ' + JSON.stringify(r));
  assert(r.down === 0 && r.faults === 0 && r.total === r.clock && r.best === r.total, 'should be a clear round: ' + JSON.stringify(r));
  assert(r.clock > 600 && r.clock < 1800, `it took ${r.clock / 60} seconds`);
  for (const t of ['cross', 'upright', 'brush', 'gate', 'oxer', 'water', 'wall', 'planks', 'triple', 'ditch']) assert(r.types.includes(t), 'no ' + t);
  await page.waitForTimeout(100);
  assert(await page.isVisible('#act-btn'), 'the zoo button did not come back');
  assert(errors.length === 0, errors.join(' | '));
  await page.close();
});

await test('show jumping: without jumping every fence falls and adds 4 seconds, but you still finish', async () => {
  const { page, errors } = await openShow();
  await page.evaluate(() => localStorage.setItem('tcf-show-best', '900'));
  const r = await rideCourse(page, false);
  assert(r.state === 'farm' && r.faults === 12 && r.total === r.clock + 12 * 240, JSON.stringify(r));
  assert(r.best === 900, 'a slower round replaced the best time');
  assert(errors.length === 0, errors.join(' | '));
  await page.close();
});

await test('show jumping: in littlies mode just holding right clears the whole course', async () => {
  const { page, errors } = await openShow(true);
  const r = await rideCourse(page, false);
  assert(r.state === 'farm' && r.down === 0 && r.best === 0, JSON.stringify(r));
  assert(errors.length === 0, errors.join(' | '));
  await page.close();
});

await test('show jumping: works by touch, and the pause menu can go back to the farm', async () => {
  for (const [width, height] of [[740, 360], [390, 844]]) {
    const { page, errors } = await openShow(false, { width, height }, { hasTouch: true, isMobile: true });
    await page.waitForSelector('#act-btn', { state: 'hidden' });
    await page.evaluate(() => { const e = new Event('touchstart', { cancelable: true }); document.querySelector('#jump-btn').dispatchEvent(e); });
    await step(page, 5);
    assert(await page.evaluate(() => __tcf.Farm.data.show.y > 10), 'JUMP did not make the horse jump');
    await page.tap('#pause-btn');
    await clickPanelButton(page, 1);
    await page.waitForFunction(() => __tcf.state === 'farm' && !__tcf.Farm.data.show);
    assert(errors.length === 0, errors.join(' | '));
    await page.close();
  }
});

for (const littlies of [false, true]) await test(`petting zoo: walking to the right-hand end goes back to driving${littlies ? ' (littlies mode)' : ''}`, async () => {
  const { page, errors } = await openZoo(littlies);
  await page.keyboard.down('ArrowRight');
  const r = await page.evaluate(() => { const T = __tcf; let n = 0; for (; n < 2400 && T.state === 'farm'; n++) T.step(1); const d = T.Drive.data; return { n, state: T.state, run: d.run }; });
  await page.keyboard.up('ArrowRight');
  assert(r.state === 'drive', 'did not get back to driving: ' + JSON.stringify(r));
  assert(r.n < 1200, `it took ${r.n} frames, which is not short`);
  assert(r.run.level === 1 && r.run.lives === 3 && r.run.prevBiome === 'candy', 'a zoo visit should not change the level, lives or last world: ' + JSON.stringify(r.run));
  await step(page, 400);
  assert(await page.evaluate(() => __tcf.state) === 'drive', 'the car rolled back into the zoo by itself');
  await driveTo(page, 'meadow');
  assert(!(await page.isVisible('#act-btn')), 'the zoo button is still showing in a normal level');
  assert(errors.length === 0, errors.join(' | '));
  await page.close();
});

// ---------------------------------------------------------------- kart races
async function driveToKarts(page) {
  await page.waitForFunction(() => window.__tcf.state === 'drive');
  await page.evaluate(() => { const D = __tcf.Drive, g = D.GATES.find(g => g.id === 'kart'); D.data.run.prevBiome = 'candy'; Object.assign(D.data.car, { x: g.x, y: g.y + 20, vx: 0, vy: 0 }); });
  await page.waitForSelector('#kart-pick:not(.hidden)');
}
async function openKarts(littlies, viewport, extra) { // drives through the Kart Races gate to the track picker
  const o = await openMenu(viewport, extra);
  if (littlies) await o.page.click('#littlies');
  await o.page.click('#play', { force: true });
  await driveToKarts(o.page);
  return o;
}
// Races until the finish. how: 'steer' = hold the gas, keep to the middle and line up with ramps, using the arrow keys; 'right' = only hold right; 'none' = touch nothing.
const raceTo = (page, id, how) => page.evaluate(([id, how]) => { const T = __tcf, key = (code, on) => dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code }));
  T.Kart.race(id); const K = T.Kart.data, len = K.track.len, seen = { air: 0, boost: 0, spin: 0, thrown: 0, whacked: 0, bad: 0, text: 0 }; let n = 0, stick = 0;
  if (how === 'right') key('ArrowRight', true); if (how === 'steer') key('ArrowUp', true);
  for (; n < 20000 && K.phase !== 'done'; n++) { const m = K.me, pos = ((m.z % len) + len) % len;
    if (how === 'steer') { const r = K.track.rampList.find(r => r.s * 200 > pos && r.s * 200 - pos < 6000), d = (r ? r.x : 0) - m.x; key('ArrowRight', d > 0.06); key('ArrowLeft', d < -0.06); }
    T.step(1); if (m.big) seen.air++; if (m.boost) seen.boost++; if (m.spin || m.stuck) seen.spin++; seen.thrown = Math.max(seen.thrown, K.items.length); if (K.whack === 1) seen.whacked++;
    if (K.msg) seen.text++; for (const r of K.all) if (!Number.isFinite(r.x + r.y + r.z + r.v) || Math.abs(r.x) > 1.5) seen.bad++; }
  key('ArrowRight', false); key('ArrowLeft', false); key('ArrowUp', false);
  return { ...seen, n, phase: K.phase, place: K.place, secs: K.clock / 60, stars: K.stars.filter(s => s.got).length, laps: Math.floor(K.me.z / len) }; }, [id, how]);

await test('kart races: four tracks to pick, by mouse or keyboard, and a way back to the map', async () => {
  const { page, errors } = await openKarts();
  assert(await page.locator('.kart-track').count() === 4, 'there should be 4 tracks');
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('Enter');
  await page.waitForFunction(() => __tcf.Kart.data.phase === 'count');
  assert(await page.evaluate(() => __tcf.Kart.data.track.id) === 'candy', 'the arrow keys and Enter picked the wrong track');
  await page.keyboard.press('KeyP');
  await clickPanelButton(page, 2);
  await page.waitForSelector('#kart-pick:not(.hidden)');
  await page.click('.kart-track[data-track=desert]');
  assert(await page.evaluate(() => __tcf.Kart.data.track.id) === 'desert', 'clicking picked the wrong track');
  await page.keyboard.press('KeyP'); await clickPanelButton(page, 2);
  await page.click('#kart-back');
  await page.waitForFunction(() => __tcf.state === 'drive'); await step(page, 60);
  assert(await page.evaluate(() => __tcf.state) === 'drive', 'the gate pulled the car straight back in');
  assert(errors.length === 0, errors.join(' | '));
  await page.close();
});

await test('kart races: every track joins up, and has boosts, jumps, stars and baddies on the sidelines', async () => {
  const { page } = await openKarts();
  const problems = await page.evaluate(() => __tcf.Kart.TRACKS.flatMap(t => { __tcf.Kart.build(t); const bad = [], say = m => bad.push(t.id + ': ' + m);
    if (Math.abs(t.y[t.n - 1]) > 40) say('the road does not end at the height it starts: ' + t.y[t.n - 1]);
    if (t.rampList.length < 2 || t.padList.length < 4 || t.starList.length < 40 || t.foes.length < 4) say('something is missing');
    for (const r of t.rampList) { if (r.s + 60 > t.n) say('a ramp is too near the finish'); for (const p of t.padList) if (p.s + 4 > r.s && p.s < r.s + 8) say('a boost pad is under a ramp'); }
    return bad; }));
  assert(!problems.length, problems.join('; '));
  await page.close();
});

for (const id of ['meadow', 'desert', 'candy', 'castle']) await test(`kart races: ${id} can be raced to the end, with jumps, boosts and things being thrown`, async () => {
  const { page, errors } = await openKarts();
  const r = await raceTo(page, id, 'steer');
  assert(r.phase === 'done' && r.laps === 3 && !r.bad, 'did not finish 3 laps: ' + JSON.stringify(r));
  assert(r.air > 60 && r.boost > 60 && r.thrown > 0 && r.stars > 10, 'something never happened: ' + JSON.stringify(r));
  assert(r.secs > 45 && r.secs < 150, `the race took ${r.secs} seconds`);
  await step(page, 200);
  await page.waitForSelector('#panel:not(.hidden)');
  assert(await page.evaluate(id => JSON.parse(localStorage.getItem('tcf-kart-best'))[id].t > 0, id), 'the best time was not saved');
  await clickPanelButton(page, 2);
  await page.waitForFunction(() => __tcf.state === 'drive');
  assert(await page.evaluate(() => __tcf.Drive.data.run.stars) >= r.stars, 'the stars were lost on the way back to the map');
  assert(errors.length === 0, errors.join(' | '));
  await page.close();
});

await test('kart races: a banana skin spins you round, and hopping clears it', async () => {
  const { page, errors } = await openKarts();
  const go = hop => page.evaluate(hop => { const T = __tcf; T.Kart.race('meadow'); const K = T.Kart.data, m = K.me; T.step(180); K.foes = []; K.rivals.forEach(r => { r.z += 30000; });
    m.x = 0; m.v = 150; K.items = [{ kind: 'banana', item: 'peel', say: 'SPLAT!', z: m.z + 1500, x: 0, y: 0, t: 99, down: true, life: 900 }];
    if (hop) { T.step(4); dispatchEvent(new KeyboardEvent('keydown', { code: 'Space' })); } T.step(12); dispatchEvent(new KeyboardEvent('keyup', { code: 'Space' })); return m.spin; }, hop);
  assert(await go(false) > 0, 'the banana skin did nothing');
  assert(await go(true) === 0, 'hopping over the banana skin did not work');
  assert(errors.length === 0, errors.join(' | '));
  await page.close();
});

await test('kart races: the pause and result panels fit on the screen without scrolling', async () => {
  for (const [w, h, extra] of [[960, 544, {}], [740, 360, { hasTouch: true, isMobile: true }], [390, 844, { hasTouch: true, isMobile: true }]]) {
    const { page, errors } = await openKarts(false, { width: w, height: h }, extra);
    const fits = async what => { await page.waitForSelector('#panel:not(.hidden)'); const s = await page.evaluate(() => { const p = document.querySelector('.panel-inner'); return [p.scrollHeight, p.clientHeight]; }); assert(s[0] <= s[1] + 1, `${w}x${h} ${what}: ${s[0]}px of panel in ${s[1]}px`); };
    await page.evaluate(() => __tcf.Kart.race('meadow'));
    await page.keyboard.press('KeyP'); await fits('pause'); await clickPanelButton(page, 0);
    await page.evaluate(() => { const K = __tcf.Kart.data; __tcf.step(200); K.me.z = K.track.len * 3 - 100; K.me.v = 150; __tcf.step(200); });
    await fits('result');
    assert(errors.length === 0, errors.join(' | '));
    await page.close();
  }
});

await test('kart races: baddies switched off on the menu stay away', async () => {
  const { page } = await openMenu();
  for (let i = 0; i < 4; i++) await page.click(`#baddies .baddie >> nth=${i}`);
  await page.click('#play', { force: true });
  await driveToKarts(page);
  const kinds = await page.evaluate(() => __tcf.Kart.TRACKS.flatMap(t => { __tcf.Kart.race(t.id); return __tcf.Kart.data.foes.map(f => f.kind); }));
  assert(kinds.length && kinds.every(k => k.startsWith('boss')), 'still there: ' + kinds);
  await page.close();
});

await test('kart races: in littlies mode only holding right finishes, everything is whacked away, and it goes straight back to driving', async () => {
  const { page, errors } = await openKarts(true);
  for (const id of ['meadow', 'desert', 'candy', 'castle']) for (const how of ['right', 'none']) {
    const r = await raceTo(page, id, how);
    assert(r.phase === 'done' && r.laps === 2 && r.spin === 0 && r.text === 0 && !r.bad, `${id} ${how}: ` + JSON.stringify(r)); }
  await step(page, 200);
  assert(await page.evaluate(() => __tcf.state) === 'drive', 'should be back on the driving map');
  assert(!(await page.isVisible('#panel')), 'there is a panel to read');
  assert(await page.evaluate(() => !localStorage.getItem('tcf-kart-best')), 'littlies races should not be timed');
  assert(errors.length === 0, errors.join(' | '));
  await page.close();
});

await test('kart races: steer and jump by touch, and the track picker fits a phone', async () => {
  for (const [w, h] of [[740, 360], [390, 844]]) {
    const { page, errors } = await openKarts(false, { width: w, height: h }, { hasTouch: true, isMobile: true });
    const out = await page.evaluate(() => [...document.querySelectorAll('#kart-pick button')].filter(b => { const r = b.getBoundingClientRect(); return r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight; }).length);
    assert(!out, `${w}x${h}: ${out} buttons are off the screen`);
    await page.tap('.kart-track[data-track=meadow]');
    const hit = await page.evaluate(() => { const all = ['#gas-btn', '#jump-btn', '#pad', '#pause-btn'].map(s => [s, document.querySelector(s).getBoundingClientRect()]);
      return all.flatMap(([s, a], i) => [...(a.width && a.left >= 0 && a.right <= innerWidth ? [] : [s + ' off screen']), ...all.slice(i + 1).filter(([, b]) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top).map(([q]) => s + ' on ' + q)]); });
    assert(!hit.length, `${w}x${h}: ${hit}`);
    const gas = on => page.evaluate(on => { const b = document.querySelector('#gas-btn'), t = new Touch({ identifier: 3, target: b }); b.dispatchEvent(new TouchEvent(on ? 'touchstart' : 'touchend', { touches: on ? [t] : [], changedTouches: [t], bubbles: true, cancelable: true })); }, on);
    await step(page, 260);
    assert(await page.evaluate(() => __tcf.Kart.data.me.v) === 0, 'the car moved without the gas pedal');
    await gas(true); await step(page, 90);
    assert(await page.evaluate(() => __tcf.Kart.data.me.v) > 100, 'the GAS button did not make it go');
    await page.evaluate(() => { __tcf.Kart.data.me.x = 0; });
    await page.evaluate(() => { const b = document.querySelector('#pad .left'), r = b.getBoundingClientRect(), t = new Touch({ identifier: 1, target: b, clientX: r.left + 20, clientY: r.top + 20 });
      b.dispatchEvent(new TouchEvent('touchstart', { touches: [t], changedTouches: [t], bubbles: true, cancelable: true })); __tcf.step(20);
      b.dispatchEvent(new TouchEvent('touchend', { touches: [], changedTouches: [t], bubbles: true, cancelable: true })); });
    assert(await page.evaluate(() => __tcf.Kart.data.me.x) < -0.1, 'the left button did not steer');
    await page.evaluate(() => { const b = document.querySelector('#jump-btn'), t = new Touch({ identifier: 2, target: b }); b.dispatchEvent(new TouchEvent('touchstart', { touches: [t], changedTouches: [t], bubbles: true, cancelable: true })); __tcf.step(3); });
    assert(await page.evaluate(() => __tcf.Kart.data.me.y) > 0, 'the JUMP button did not hop');
    await gas(false); await step(page, 400);
    assert(await page.evaluate(() => __tcf.Kart.data.me.v) === 0, 'letting go of GAS did not stop the car');
    assert(errors.length === 0, errors.join(' | '));
    await page.close();
  }
});

await browser.close();
server.close();
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
