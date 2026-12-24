/* The Crazy Fruits - a small original platformer. Plain JS + canvas, no build step. */
(() => {
'use strict';

// ---------------------------------------------------------------- constants
const T = 16, ROWS = 17, VH = ROWS * T;            // tile size, rows, view height (272)
const E = 0, GROUND = 1, BRICK = 2, SBLOCK = 3, USED = 4, STONE = 5, CLOUD = 6, STUMP = 7, GATE = 8, RAMP = 9;
const SOLID = [false, true, true, true, true, true, false, true, true, false];
const GRAV = 0.36, MAXFALL = 7.5, JUMPV = -7.2, MAXSPD = 2.2;
const START_LIVES = 3, MAX_HEARTS = 3;
const JET_STARS = 25;                             // stars in one level that call in the jet pack

const HEROES = [
  { id: 'strawberry', name: 'Strawberry', team: 'fruits', h: 28 },
  { id: 'watermelon', name: 'Watermelon', team: 'fruits', h: 28 },
  { id: 'orange', name: 'Orange', team: 'fruits', h: 28 },
  { id: 'pear', name: 'Pear', team: 'fruits', h: 28 },
  { id: 'blueberry', name: 'Blueberry', team: 'fruits', h: 22 },
  { id: 'girl_red_hair', name: 'Albers', team: 'kids', h: 28 },
  { id: 'girl_blonde', name: 'Lena-Loo', team: 'kids', h: 28 },
  { id: 'girl_blue_dress', name: 'Amie', team: 'kids', h: 28 },
  { id: 'boy_ginger', name: 'Z-Man', team: 'kids', h: 28 },
];
const MINIONS = {
  broccoli:   { name: 'Broccoli Brute', w: 16, h: 28, fh: 37, speed: 0.45, stomp: true, ledge: true },
  banana:     { name: 'Bad Banana',     w: 14, h: 28, speed: 0.7,  stomp: true, taunt: true, ledge: true },
  green_blob: { name: 'Sticky Lime',    w: 18, h: 22, speed: 0.55, stomp: false, hop: true, ledge: true },
  spikey:     { name: 'Spikey',         w: 18, h: 20, speed: 0.4,  stomp: false, ledge: true },
};
const BOSS_W = 20, BOSS_H = 46, BOSS_SCALE = 1; // small enough to hop on easily (heroes are 28 tall)
const PLAT_TILES = 5;                             // width of clouds, moving platforms and lifts
const BOSSES = {
  boss_red_hair:    { name: 'Captain Cackle', attack: 'ha' },
  boss_purple_cape: { name: 'The Mauve Wizard', attack: 'spark', fh: 53 },
};
// Worlds: the player drives to the one they want (see Drive), but never the same one twice in a row.
const BIOMES = {
  meadow: { name: 'Sunny Meadow', sky: ['#4fa8f0', '#a8dcff', '#e6f6ff'], sun: '#fff3a0',
    far: '#8fa8d8', cap: '#f4f8ff', hill1: '#a6dc8e', hill2: '#6cc456', farTree: '#4f9e46', farShape: 'tree',
    top: ['#5cc43f', '#3d9a2b', '#8be06a'], dirt: ['#a8662f', '#8a4f22', '#c27c3d'], leaf: ['#3d9a2b', '#5cc43f', '#2f8a3a'],
    decor: ['bush', 'flower', 'flower', 'tree', 'grass', 'grass', 'rock', 'mushroom', 'fence', 'tree2'] },
  desert: { name: 'Sandy Desert', sky: ['#f39a5b', '#ffcf8f', '#fff0cf'], sun: '#fff8d0',
    far: '#e3a868', cap: null, hill1: '#efcd86', hill2: '#e0b56a', farTree: '#5f9a48', farShape: 'cactus',
    top: ['#f4d98f', '#d9b064', '#fff0bf'], dirt: ['#d89a55', '#b97a3c', '#eab676'], leaf: ['#4f8a3c', '#6fae52', '#3f7a32'],
    decor: ['cactus', 'cactus', 'rock', 'drygrass', 'drygrass', 'palm', 'cactus2'] },
  snow: { name: 'Snowy Peaks', sky: ['#7fb2e0', '#cfe4f7', '#f4fbff'], sun: '#fffbe6',
    far: '#a9bde2', cap: '#ffffff', hill1: '#e3eef9', hill2: '#cddff0', farTree: '#4f7f8a', farShape: 'pine',
    top: ['#f6fbff', '#c9dcef', '#ffffff'], dirt: ['#8495b5', '#6a7a99', '#a2b2cf'], leaf: ['#3f7a6a', '#5f9a8a', '#2f6a5a'],
    decor: ['pine', 'pine', 'snowman', 'rock', 'snowbush', 'snowbush'], weather: 'snow' },
  candy: { name: 'Candy Land', sky: ['#ff9ccf', '#ffd0ea', '#fff2fa'], sun: '#fff6c8',
    far: '#f6a6d2', cap: '#ffffff', hill1: '#ffc7e4', hill2: '#f59ac8', farTree: '#ff6fa8', farShape: 'lolly',
    top: ['#ff8fc0', '#d9609a', '#ffd0e6'], dirt: ['#8a5a3c', '#6b4228', '#a8754f'], leaf: ['#ff6fa8', '#ffb3d9', '#e84a8a'],
    decor: ['lolly', 'cane', 'gumdrop', 'gumdrop', 'lolly', 'cane'], sprinkles: true },
  jungle: { name: 'Jungle Jumble', sky: ['#3fae8f', '#9fe0c0', '#e2fff0'], sun: '#fff3a0',
    far: '#4f9a7a', cap: null, hill1: '#4fae62', hill2: '#2f9a4a', farTree: '#20703a', farShape: 'palm',
    top: ['#3fbf3a', '#2a8a28', '#7fe06a'], dirt: ['#6b4422', '#52321a', '#875a32'], leaf: ['#2a8a3a', '#3fae4a', '#1f6a2c'],
    decor: ['palm', 'fern', 'fern', 'bush', 'flower', 'mushroom', 'palm'] },
};
const BIOME_IDS = Object.keys(BIOMES);
// The petting zoo looks like a world on the map but has its own rules (see Farm), so it is never picked for a normal level.
BIOMES.farm = Object.assign({}, BIOMES.meadow, { name: 'Petting Zoo', sky: ['#6cc0f5', '#c4e9ff', '#fff6dc'], hill1: '#c4e08a', hill2: '#a4d068',
  top: ['#84cc4a', '#5a9f34', '#b4e87a'], dirt: ['#b07a45', '#93602f', '#c99560'] });
// The kart tracks sit behind one gate on the map; each track then borrows the look of a real world (see Kart).
BIOMES.kart = Object.assign({}, BIOMES.meadow, { name: 'Kart Races', top: ['#9d97b8', '#7b7596', '#c4bfda'], leaf: ['#e8483b', '#ffd23f', '#e8483b'] });
const biome = () => BIOMES[(G && G.L.biome) || 'meadow'];

// ---------------------------------------------------------------- helpers
const $ = s => document.querySelector(s);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

// ---------------------------------------------------------------- canvas
const canvas = $('#game');
let ctx = canvas.getContext('2d'); // Kart points this at a small canvas for a moment while it makes its pictures
let VW = 480;
function resize() {
  const ar = innerWidth / innerHeight;
  VW = Math.round(clamp(VH * ar, 320, 640) / 2) * 2;
  canvas.width = VW; canvas.height = VH;
  const s = Math.min(innerWidth / VW, innerHeight / VH);
  canvas.style.width = Math.floor(VW * s) + 'px';
  canvas.style.height = Math.floor(VH * s) + 'px';
  ctx.imageSmoothingEnabled = false;
  $('#rotate').classList.toggle('hidden', !(isTouch && innerHeight > innerWidth && state !== 'menu'));
}

// ---------------------------------------------------------------- images
const IMG = {};
const ASSET_V = 17; // bump when sprites change so browsers fetch the new files
const GAME_VERSION = 'v29';
function loadImages() {
  const ids = [...HEROES.map(h => h.id), ...Object.keys(MINIONS), ...Object.keys(BOSSES)];
  return Promise.all(ids.map(id => new Promise(res => {
    const im = new Image(); im.onload = () => res(); im.onerror = () => res();
    im.src = 'assets/' + id + '.png?v=' + ASSET_V; IMG[id] = im;
  })));
}
// draw a frame from a horizontal strip, centred on cx with its bottom at `bottom`
function drawFrame(img, frame, fw, fh, cx, bottom, flip, scale = 1, alpha = 1) {
  const w = fw * scale, h = fh * scale;
  const dx = Math.round(cx - w / 2), dy = Math.round(bottom - h);
  ctx.save();
  ctx.globalAlpha = alpha;
  if (flip) { ctx.translate(dx + w, dy); ctx.scale(-1, 1); ctx.drawImage(img, frame * fw, 0, fw, fh, 0, 0, w, h); }
  else ctx.drawImage(img, frame * fw, 0, fw, fh, dx, dy, w, h);
  ctx.restore();
}

// ---------------------------------------------------------------- sound
const Sound = {
  ac: null, master: null, muted: false,
  init() {
    if (this.ac) { if (this.ac.state === 'suspended') this.ac.resume(); return; }
    try {
      this.ac = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ac.createGain(); this.master.gain.value = 0.35; this.master.connect(this.ac.destination);
    } catch (e) { this.ac = null; }
  },
  note(freq, dur, type, vol, when, slide) {
    if (!this.ac || this.muted) return;
    const t = when || this.ac.currentTime;
    const o = this.ac.createOscillator(), g = this.ac.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(vol || 0.2, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.03);
  },
  seq(notes, step, type, vol) { if (!this.ac) return; const t = this.ac.currentTime;
    notes.forEach((n, i) => n && this.note(midi(n), step * 1.2, type || 'square', vol || 0.15, t + i * step)); },
  jump() { this.note(320, 0.16, 'square', 0.12, 0, 380); },
  star() { if (!this.ac) return; const t = this.ac.currentTime; this.note(988, 0.07, 'square', 0.1, t); this.note(1319, 0.14, 'square', 0.1, t + 0.06); },
  stomp() { this.note(220, 0.14, 'triangle', 0.4, 0, -160); },
  whack() { this.note(1100, 0.05, 'square', 0.2, 0, -700); this.note(240, 0.16, 'triangle', 0.4, 0, -170); },
  bump() { this.note(110, 0.09, 'square', 0.2); },
  hurt() { this.note(440, 0.35, 'sawtooth', 0.15, 0, -330); },
  bossHit() { this.note(160, 0.3, 'sawtooth', 0.25, 0, -110); this.note(90, 0.4, 'triangle', 0.4); },
  attack() { this.note(600, 0.2, 'triangle', 0.15, 0, 500); },
  honk() { this.note(392, 0.12, 'square', 0.12); this.note(494, 0.12, 'square', 0.1); },
  splash() { this.note(700, 0.18, 'triangle', 0.18, 0, -500); },
  boost() { this.note(200, 0.45, 'sawtooth', 0.13, 0, 700); },
  jetIn() { this.note(140, 0.8, 'sawtooth', 0.12, 0, 900); this.note(90, 0.8, 'triangle', 0.25, 0, 300); },
  jetOn() { this.note(130, 0.1, 'square', 0.25); this.seq([72, 79, 84, 91], 0.06); },
  jetBurn() { this.note(110, 0.13, 'sawtooth', 0.07, 0, -50); },
  check() { this.seq([72, 76, 79, 84], 0.08); },
  oneUp() { this.seq([76, 79, 88, 84, 86, 91], 0.07); },
  die() { this.seq([71, 77, 77, 77, 76, 74, 72], 0.13, 'square', 0.15); },
  win() { this.seq([67, 72, 76, 79, 84, 88, 0, 84, 88, 91], 0.11, 'square', 0.15); },
};
const midi = n => 440 * Math.pow(2, (n - 69) / 12);
const Music = {
  songs: {
    level: { step: 0.15,
      mel:  [72,0,76,0,79,0,76,0, 77,0,74,0,71,0,74,0, 72,0,76,0,79,0,84,0, 81,0,79,0,76,0,0,0,
             74,0,77,0,81,0,77,0, 76,0,72,0,67,0,72,0, 74,0,76,0,77,0,79,0, 72,0,0,0,72,0,0,0],
      bass: [48,0,0,0,55,0,0,0, 50,0,0,0,55,0,0,0, 48,0,0,0,52,0,0,0, 53,0,0,0,55,0,0,0,
             50,0,0,0,53,0,0,0, 48,0,0,0,52,0,0,0, 50,0,0,0,55,0,0,0, 48,0,0,0,43,0,0,0] },
    boss: { step: 0.11,
      mel:  [69,0,72,69,76,0,72,0, 69,0,72,69,77,0,76,0, 69,0,72,69,76,0,81,0, 79,77,76,74,72,0,71,0],
      bass: [45,0,45,0,45,0,45,0, 41,0,41,0,41,0,41,0, 43,0,43,0,43,0,43,0, 40,0,40,0,44,0,44,0] },
    drive: { step: 0.14,
      mel:  [67,0,72,0,76,0,72,0, 79,0,76,0,72,0,0,0, 69,0,72,0,77,0,72,0, 81,0,77,0,72,0,0,0,
             67,0,71,0,74,0,71,0, 79,0,77,0,74,0,0,0, 76,0,79,0,84,0,79,0, 76,0,74,0,72,0,0,0],
      bass: [48,0,55,0,48,0,55,0, 48,0,55,0,48,0,55,0, 53,0,60,0,53,0,60,0, 53,0,60,0,53,0,60,0,
             55,0,50,0,55,0,50,0, 55,0,50,0,55,0,50,0, 48,0,55,0,48,0,55,0, 48,0,55,0,48,0,43,0] },
    farm: { step: 0.3, // Old MacDonald (traditional)
      mel:  [67,67,67,62,64,64,62,0, 71,71,69,69,67,0,0,62, 67,67,67,62,64,64,62,0, 71,71,69,69,67,0,0,0],
      bass: [43,0,50,0,48,0,43,0, 43,0,50,0,43,0,0,0, 43,0,50,0,48,0,43,0, 43,0,50,0,43,0,0,0] },
    gallop: { step: 0.105, // the William Tell gallop (Rossini)
      mel:  [67,67,67,0,67,67,67,0, 67,67,72,0,74,0,76,0, 67,67,67,0,67,67,72,0, 76,76,74,0,71,0,67,0,
             67,67,67,0,67,67,67,0, 67,67,72,0,74,0,76,0, 72,76,79,0,0,0,77,76, 74,0,72,0,76,0,72,0],
      bass: [48,0,55,0,48,0,55,0, 48,0,55,0,48,0,55,0, 48,0,55,0,48,0,55,0, 43,0,50,0,43,0,50,0,
             48,0,55,0,48,0,55,0, 48,0,55,0,48,0,55,0, 48,0,55,0,48,0,55,0, 43,0,50,0,48,0,48,0] },
    kart: { step: 0.115,
      mel:  [72,0,72,76,0,79,0,76, 81,0,79,0,76,0,74,0, 72,0,72,76,0,79,0,84, 83,0,79,0,74,0,0,0,
             77,0,77,81,0,84,0,81, 79,0,76,0,72,0,76,0, 74,0,76,77,0,79,0,81, 83,0,86,0,79,0,0,0],
      bass: [48,0,55,48,0,55,48,0, 45,0,52,45,0,52,45,0, 48,0,55,48,0,55,48,0, 43,0,50,43,0,50,43,0,
             53,0,60,53,0,60,53,0, 48,0,55,48,0,55,48,0, 50,0,57,50,0,57,50,0, 43,0,50,43,0,50,43,0] },
    story: { step: 0.2,
      mel:  [76,0,79,0,81,0,79,76, 74,0,72,0,74,0,0,0, 76,0,79,0,84,0,81,79, 76,0,74,0,72,0,0,0],
      bass: [48,0,0,0,52,0,0,0, 43,0,0,0,47,0,0,0, 45,0,0,0,48,0,0,0, 43,0,0,0,48,0,0,0] },
  },
  timer: null, song: null, i: 0, next: 0,
  start(name) {
    if (!Sound.ac) return; this.stop(); this.song = this.songs[name]; this.i = 0;
    this.next = Sound.ac.currentTime + 0.05; this.timer = setInterval(() => this.tick(), 40);
  },
  stop() { clearInterval(this.timer); this.timer = null; },
  tick() {
    const s = this.song, ac = Sound.ac;
    while (this.next < ac.currentTime + 0.15) {
      if (state !== 'paused') {
        const m = s.mel[this.i % s.mel.length], b = s.bass[this.i % s.bass.length];
        if (m) Sound.note(midi(m), s.step * 0.9, 'square', 0.05, this.next);
        if (b) Sound.note(midi(b), s.step * 2.5, 'triangle', 0.14, this.next);
      }
      this.next += s.step; this.i++;
    }
  },
};

// ---------------------------------------------------------------- input
const canPause = () => state === 'play' || state === 'drive' || state === 'farm' || (state === 'kart' && Kart.racing);
const input = { left: false, right: false, jump: false, gas: false, jumpBuf: 0 }; // gas: only in the kart races
const keys = {};
const KEYMAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  Space: 'jump', ArrowUp: 'jump', KeyW: 'jump', KeyZ: 'jump', KeyK: 'jump' };
const touchState = { left: false, right: false, jump: false, gas: false };
function syncInput() {
  const k = a => Object.keys(KEYMAP).some(c => KEYMAP[c] === a && keys[c]);
  input.left = k('left') || touchState.left;
  input.right = k('right') || touchState.right;
  input.jump = k('jump') || touchState.jump;
  input.gas = !!(keys.ArrowUp || keys.KeyW) || touchState.gas;
}
addEventListener('keydown', e => {
  if (state === 'story') { if (['Space', 'Enter', 'Escape', 'ArrowRight'].includes(e.code)) { e.preventDefault(); e.code === 'Escape' ? Story.skip() : Story.next(); } return; }
  if (state === 'drive' && Drive.key(e.code, true)) { e.preventDefault(); return; }
  if (state === 'kart' && Kart.data.phase === 'pick') { if (Kart.pickKey(e.code)) e.preventDefault(); return; }
  if (KEYMAP[e.code]) {
    e.preventDefault();
    if (KEYMAP[e.code] === 'jump' && !keys[e.code] && !(state === 'kart' && (e.code === 'ArrowUp' || e.code === 'KeyW'))) input.jumpBuf = 8;
    keys[e.code] = true; syncInput();
  }
  if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) {
    if (canPause()) pauseGame(); else if (state === 'paused') resumeGame();
  }
  if (e.code === 'Enter' && state === 'play' && jetReady()) { e.preventDefault(); callJet(); }
  if (state === 'farm' && !e.repeat && ['KeyE', 'KeyX', 'Enter'].includes(e.code)) { e.preventDefault(); Farm.act(); }
  if (state === 'farm' && !e.repeat && e.code === 'KeyR') { e.preventDefault(); Farm.goRiding(); }
  if (e.code === 'Enter' && state === 'menu') { e.preventDefault(); startDrive(); }
  if ((e.code === 'Enter' || e.code === 'Space') && state === 'intro') { e.preventDefault(); $('#start-story').click(); }
});
addEventListener('keyup', e => { Drive.key(e.code, false); if (KEYMAP[e.code]) { keys[e.code] = false; syncInput(); } });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; syncInput(); if (canPause()) pauseGame(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && canPause()) pauseGame(); });
// driving: hold a finger (or the mouse button) where the car should go
canvas.addEventListener('pointerdown', e => { if (state === 'drive') { e.preventDefault(); Drive.point(e); } });
addEventListener('pointermove', e => Drive.point(e, true));
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, e => Drive.unpoint(e));

$('#jet-btn').addEventListener('pointerdown', e => { e.preventDefault(); callJet(); });
$('#ride-btn').addEventListener('pointerdown', e => { e.preventDefault(); if (state === 'farm') Farm.goRiding(); });
$('#act-btn').addEventListener('pointerdown', e => { e.preventDefault(); if (state === 'farm') Farm.act(); });
const isTouch = ('ontouchstart' in window) || matchMedia('(pointer: coarse)').matches;
if (isTouch) document.body.classList.add('touch');
function setupTouch() {
  const pad = $('#pad'), jb = $('#jump-btn');
  const lb = pad.querySelector('.left'), rb = pad.querySelector('.right');
  const padTouches = e => {
    e.preventDefault();
    const r = pad.getBoundingClientRect(); let l = false, rr = false;
    for (const t of e.touches) {
      if (t.target !== pad && !pad.contains(t.target)) continue;
      if (t.clientX < r.left + r.width / 2) l = true; else rr = true;
    }
    touchState.left = l; touchState.right = rr;
    lb.classList.toggle('on', l); rb.classList.toggle('on', rr); syncInput();
  };
  ['touchstart', 'touchmove', 'touchend', 'touchcancel'].forEach(ev => pad.addEventListener(ev, padTouches, { passive: false }));
  jb.addEventListener('touchstart', e => { e.preventDefault(); touchState.jump = true; input.jumpBuf = 8; jb.classList.add('on'); syncInput(); }, { passive: false });
  const up = e => { e.preventDefault(); touchState.jump = false; jb.classList.remove('on'); syncInput(); };
  jb.addEventListener('touchend', up, { passive: false }); jb.addEventListener('touchcancel', up, { passive: false });
  const gb = $('#gas-btn'), gas = on => e => { e.preventDefault(); touchState.gas = on; gb.classList.toggle('on', on); syncInput(); };
  gb.addEventListener('touchstart', gas(true), { passive: false }); for (const ev of ['touchend', 'touchcancel']) gb.addEventListener(ev, gas(false), { passive: false });
  $('#pause-btn').addEventListener('touchstart', e => { e.preventDefault(); if (canPause()) pauseGame(); }, { passive: false });
  $('#pause-btn').addEventListener('click', () => { if (canPause()) pauseGame(); });
}

// ---------------------------------------------------------------- settings
const settings = Object.assign({ hero: 'strawberry', enabled: { broccoli: true, banana: true, green_blob: true, spikey: true }, muted: false, littlies: false },
  JSON.parse(localStorage.getItem('tcf-settings') || '{}'));
const saveSettings = () => localStorage.setItem('tcf-settings', JSON.stringify(settings));
Sound.muted = settings.muted;

// ---------------------------------------------------------------- level generation
function generateLevel(seed, kinds, level = 1, prevBiome = null, chosen = null, littlies = false) {
  const R = rng(seed), ri = (a, b) => a + Math.floor(R() * (b - a + 1));
  const pick = a => a[Math.floor(R() * a.length)], chance = p => R() < p;
  const rolled = pick(BIOME_IDS.filter(b => b !== prevBiome)), biomeId = chosen || rolled, BI = BIOMES[biomeId];
  const STRIDE = 420, MAIN = 210, ARENA = 30;
  const grid = new Uint8Array(STRIDE * ROWS);
  const L = { grid, stride: STRIDE, W: STRIDE, stars: [], enemies: [], plats: [], cps: [], decor: [], seed, biome: biomeId };
  const set = (x, y, t) => { if (x >= 0 && x < STRIDE && y >= 0 && y < ROWS) grid[y * STRIDE + x] = t; };
  if (littlies) L.floor = new Array(STRIDE + 1).fill(13 * T); // ground height (px) at the left edge of every column, see floorAt
  const col = (x, g) => { for (let y = g; y < ROWS; y++) set(x, y, GROUND); if (littlies) L.floor[x] = L.floor[x + 1] = g * T; };
  const star = (tx, ty) => { if (ty >= 0) L.stars.push({ x: tx * T + 8, y: ty * T + 8, got: false }); };
  let spikeys = 0; // only a couple of spiky baddies per level
  const enemy = (tx, g) => {
    if (!kinds.length) return;
    // spiky baddies (Spikey and Sticky Lime, the ones you can't squash): at most 2 per level in total
    let k = pick(kinds);
    if (!MINIONS[k].stomp && spikeys >= 2) { const rest = kinds.filter(x => MINIONS[x].stomp); if (!rest.length) return; k = pick(rest); }
    if (!MINIONS[k].stomp) spikeys++;
    const m = MINIONS[k];
    L.enemies.push({ kind: k, x: tx * T + (T - m.w) / 2, y: g * T - m.h, w: m.w, h: m.h, vx: 0, vy: 0,
      dir: -1, state: 'walk', t: ri(0, 200), active: false, onGround: false });
  };
  const decor = (tx, g) => { if (chance(0.32)) L.decor.push({ x: tx * T, y: g * T, v: ri(0, 99), type: pick(BI.decor) }); };

  function flat(x, g, d, n, o = {}) {
    n = n || ri(6, 11);
    for (let i = 0; i < n; i++) { col(x + i, g); decor(x + i, g); }
    if (!o.noEnemy) { const c = chance(0.55 + d * 0.4) ? 1 + (chance(0.25 + d * 0.5) ? 1 : 0) : 0; for (let i = 0; i < c; i++) enemy(x + ri(3, n - 2), g); }
    if (chance(0.7)) { const len = ri(3, 5), s = x + ri(1, Math.max(1, n - len - 1)); for (let i = 0; i < len && s + i < x + n; i++) star(s + i, g - 2); }
    return [x + n, g];
  }
  function blocks(x, g, d) {
    const n = ri(11, 15); for (let i = 0; i < n; i++) { col(x + i, g); decor(x + i, g); }
    const by = g - 4, len = ri(5, 8), bx = x + ri(2, n - len - 1);
    let has = false;
    for (let i = 0; i < len; i++) { const sb = chance(0.35); set(bx + i, by, sb ? SBLOCK : BRICK); has = has || sb; }
    if (!has) set(bx + ri(0, len - 1), by, SBLOCK);
    if (by - 4 >= 1 && chance(0.5)) {
      const ul = ri(3, len - 1), ux = bx + ri(1, len - ul);
      for (let i = 0; i < ul; i++) { set(ux + i, by - 4, chance(0.4) ? SBLOCK : BRICK); star(ux + i, by - 5); }
    } else if (chance(0.5)) for (let i = 0; i < len; i++) star(bx + i, by - 1);
    if (chance(0.6 + d * 0.3)) enemy(x + ri(2, n - 2), g);
    if (chance(0.3 + d * 0.3)) enemy(x + ri(2, n - 2), g);
    return [x + n, g];
  }
  function pit(x, g, d) {
    const pre = ri(2, 4); for (let i = 0; i < pre; i++) col(x + i, g);
    const gap = Math.min(4, 2 + Math.floor(R() * (1 + d * 2.5)));
    const g2 = clamp(g + ri(-1, 2), 7, 14);
    const post = ri(3, 5); for (let i = 0; i < post; i++) col(x + pre + gap + i, g2);
    for (let i = 0; i < gap; i++) star(x + pre + i, Math.min(g, g2) - 3 - (i > 0 && i < gap - 1 ? 1 : 0));
    if (chance(0.25 + d * 0.35)) enemy(x + pre + gap + post - 1, g2);
    return [x + pre + gap + post, g2];
  }
  function step(x, g, d) {
    const dir = g <= 9 ? 1 : g >= 14 ? -1 : (chance(0.5) ? 1 : -1);
    const g2 = clamp(g + dir * ri(1, 3), 6, 14);
    const n = ri(4, 8); for (let i = 0; i < n; i++) { col(x + i, g2); decor(x + i, g2); }
    if (n > 4 && chance(0.45 + d * 0.3)) enemy(x + ri(2, n - 1), g2);
    if (chance(0.5)) for (let i = 1; i < n - 1; i++) star(x + i, g2 - 2);
    return [x + n, g2];
  }
  function stairs(x, g, d) {
    const k = ri(3, 4); let cx = x;
    for (let i = 0; i < 3; i++) col(cx++, g);
    if (chance(0.4 + d * 0.3)) enemy(x + 1, g);
    for (let i = 1; i <= k; i++) { col(cx, g); for (let h = 1; h <= i; h++) set(cx, g - h, STONE); star(cx, g - i - 2); cx++; }
    if (chance(0.5)) { const gap = ri(2, 3); for (let i = 0; i < gap; i++) star(cx + i, g - k - 2); cx += gap; }
    for (let i = k; i >= 1; i--) { col(cx, g); for (let h = 1; h <= i; h++) set(cx, g - h, STONE); cx++; }
    for (let i = 0; i < 2; i++) col(cx++, g);
    return [cx, g];
  }
  function stumps(x, g, d) {
    let cx = x; const c = ri(2, 3);
    for (let s = 0; s < c; s++) {
      const run = ri(3, 5); for (let i = 0; i < run; i++) { col(cx + i, g); decor(cx + i, g); }
      if (s > 0 && chance(0.5 + d * 0.3)) enemy(cx + ri(1, run - 1), g);
      cx += run;
      const h = ri(2, 3);
      for (let j = 0; j < 2; j++) { col(cx + j, g); for (let y = 1; y <= h; y++) set(cx + j, g - y, STUMP); star(cx + j, g - h - 2); }
      cx += 2;
    }
    for (let i = 0; i < 3; i++) col(cx++, g);
    return [cx, g];
  }
  function movingH(x, g, d) {
    const pre = ri(2, 3); for (let i = 0; i < pre; i++) col(x + i, g);
    const P = PLAT_TILES + ri(4, 7), sx = x + pre;
    L.plats.push({ x: sx * T, y: g * T, w: PLAT_TILES * T, h: 8, ax: sx * T, bx: (sx + P - PLAT_TILES) * T, ay: g * T, by: g * T, sp: 0.7 + d * 0.6, ph: R() * 2, dx: 0, dy: 0 });
    for (let i = 1; i < P - 1; i++) star(sx + i, g - 3);
    const post = ri(3, 5); for (let i = 0; i < post; i++) col(sx + P + i, g);
    return [sx + P + post, g];
  }
  function floats(x, g, d) {
    const pre = ri(2, 3); for (let i = 0; i < pre; i++) col(x + i, g);
    let cx = x + pre + ri(1, 2);
    const N = ri(3, 4);
    for (let n = 0; n < N; n++) {
      const r = g - ri(0, 3);
      for (let j = 0; j < PLAT_TILES; j++) set(cx + j, r, CLOUD);
      star(cx + (PLAT_TILES >> 1), r - 2);
      cx += PLAT_TILES + ri(1, 2 + Math.round(d));
    }
    const post = ri(3, 5); for (let i = 0; i < post; i++) col(cx + i, g);
    return [cx + post, g];
  }
  function lift(x, g, d) {
    const g2 = g - 6, W = PLAT_TILES;
    for (let i = 0; i <= W; i++) col(x + i, g);
    L.plats.push({ x: x * T, y: g * T - 8, w: W * T, h: 8, ax: x * T, bx: x * T, ay: g * T - 8, by: g2 * T, sp: 0.6, ph: 0, dx: 0, dy: 0 });
    for (let y = g2 - 1; y < g - 2; y += 2) star(x + (W >> 1), y);
    const n = ri(7, 10); for (let i = 0; i < n; i++) { col(x + W + i, g2); decor(x + W + i, g2); }
    if (chance(0.5 + d * 0.3)) enemy(x + W + ri(3, n - 1), g2);
    return [x + W + n, g2];
  }
  function gauntlet(x, g, d) {
    const n = ri(12, 16); for (let i = 0; i < n; i++) { col(x + i, g); decor(x + i, g); }
    const c = ri(2, 3 + Math.round(d));
    for (let k = 0; k < c; k++) enemy(x + 3 + Math.floor((n - 5) * k / c) + ri(0, 1), g);
    for (let i = 1; i < n - 1; i += 2) if (chance(0.5)) star(x + i, g - 2);
    return [x + n, g];
  }

  // ---- littlies mode: rolling hills with ramps to walk up and down, no drops and nothing to jump over
  function ramp(x, g, g2) { // `per` columns for every tile of height
    const per = ri(2, 3), n = Math.abs(g2 - g) * per, y = i => g * T + (g2 - g) * T * i / n;
    for (let i = 0; i < n; i++) {
      const full = Math.ceil(Math.max(y(i), y(i + 1)) / T - 1e-6);
      col(x + i, full); set(x + i, full - 1, RAMP);
      L.floor[x + i] = y(i); L.floor[x + i + 1] = y(i + 1);
      if (i % 2) star(x + i, y(i + 0.5) / T - 2);
    }
    return [x + n, g2];
  }
  function slope(x, g, d) { // up or down to a new height
    const g2 = g <= 8 ? g + ri(2, 4) : g >= 12 ? g - ri(2, 4) : g + pick([-2, 2]);
    [x, g] = ramp(x, g, g2);
    return flat(x, g, d);
  }
  function hill(x, g, d) { // up, along the top and down again
    const top = g - ri(2, Math.min(5, g - 7)), n = ri(5, 8);
    [x] = ramp(x, g, top); [x] = flat(x, top, d, n); [x] = ramp(x, top, g);
    for (let i = 0; i < 3; i++) col(x + i, g);
    return [x + 3, g];
  }

  const chunks = littlies ? [
    [flat, 1.6, 0], [blocks, 1.4, 0], [gauntlet, 1.2, 0], [slope, 3, 0], [hill, 2.4, 0, g => g >= 9],
  ] : [
    [flat, 2.6, 0], [blocks, 2.2, 0], [pit, 2, 0], [step, 1.5, 0], [stairs, 1, 0.05, g => g >= 8], [stumps, 1.2, 0],
    [movingH, 1.4, 0.1], [floats, 1.1, 0.2], [lift, 0.9, 0.15, g => g >= 11], [gauntlet, 1.3, 0.15],
  ];
  let x, g = 13, last = null, cpi = 0;
  const CPS = [0.25, 0.5, 0.75]; // checkpoints every quarter of the level (plus one before the boss)
  [x, g] = flat(0, 13, 0, 12, { noEnemy: true });
  while (x < MAIN) {
    const d = Math.min(1, x / MAIN + (level - 1) * 0.08);
    if (cpi < CPS.length && x >= MAIN * CPS[cpi]) { const s = x; [x, g] = flat(x, g, d, 8, { noEnemy: true }); L.cps.push({ x: (s + 3) * T, g, got: false }); cpi++; continue; }
    const opts = chunks.filter(c => c[0] !== last && d >= c[2] && (!c[3] || c[3](g)));
    let tot = opts.reduce((a, c) => a + c[1], 0), r = R() * tot, ch = opts[0];
    for (const c of opts) { r -= c[1]; if (r <= 0) { ch = c; break; } }
    [x, g] = ch[0](x, g, d); last = ch[0];
  }
  // final approach + checkpoint before the boss
  if (littlies && g !== 13) [x, g] = ramp(x, g, 13);
  const s = x; [x, g] = flat(x, 13, 1, 15, { noEnemy: true }); L.cps.push({ x: (s + 3) * T, g: 13, got: false, boss: true });
  L.arenaX = x;
  L.parkX = (x - 7) * T; // the gum factory waits here, on its wheels
  for (let i = 0; i < ARENA + 26; i++) col(x + i, 13);
  for (let y = 0; y < 13; y++) set(x + ARENA - 1, y, STONE);
  L.wallX = x + ARENA - 1;
  L.camMax = (x + ARENA) * T;
  L.stars = L.stars.filter(st => st.x < L.parkX - 8 || st.x > L.parkX + 100); // keep the parked factory clear
  L.W = x + ARENA + 26;
  L.bossKind = pick(Object.keys(BOSSES));
  L.totalStars = L.stars.length + grid.reduce((a, t) => a + (t === SBLOCK ? 1 : 0), 0);
  return L;
}

// ---------------------------------------------------------------- tile graphics
const TILES = {};
function mk(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d')); return c; }
function buildTiles() {
  for (const id of Object.keys(BIOMES)) {
    const B = BIOMES[id], [d0, d1, d2] = B.dirt, [t0, t1, t2] = B.top;
    const dirt = (g) => { g.fillStyle = d0; g.fillRect(0, 0, 16, 16); g.fillStyle = d1;
      [[2, 3], [9, 6], [5, 11], [12, 13], [13, 2], [1, 14]].forEach(([a, b]) => g.fillRect(a, b, 2, 2)); g.fillStyle = d2; g.fillRect(6, 1, 2, 1); g.fillRect(11, 9, 2, 1);
      if (B.sprinkles) [['#7ec8ff', 3, 7], ['#ffd23f', 10, 3], ['#8be06a', 7, 13], ['#fff', 13, 9]].forEach(([c, a, b]) => { g.fillStyle = c; g.fillRect(a, b, 2, 1); }); };
    TILES['dirt_' + id] = mk(16, 16, dirt);
    TILES['grass_' + id] = mk(16, 16, g => { dirt(g); g.fillStyle = t0; g.fillRect(0, 0, 16, 5);
      g.fillStyle = t1; for (let i = 0; i < 16; i += 3) g.fillRect(i, 5, 2, 1 + (i % 2));
      if (B.sprinkles) { g.fillStyle = t0; g.fillRect(2, 5, 3, 3); g.fillRect(10, 5, 2, 4); } // dripping icing
      g.fillStyle = t2; g.fillRect(0, 0, 16, 1); g.fillRect(3, 1, 2, 1); g.fillRect(10, 1, 3, 1); });
    // castle courtyard: stone slabs laid over this world's dirt
    TILES['path_' + id] = mk(16, 16, g => { dirt(g); g.fillStyle = '#3c3850'; g.fillRect(0, 0, 16, 7);
      g.fillStyle = '#8c86a8'; g.fillRect(0, 0, 7, 6); g.fillRect(8, 0, 8, 6); g.fillStyle = '#b5b0cc'; g.fillRect(0, 0, 7, 1); g.fillRect(8, 0, 8, 1);
      g.fillStyle = '#6d6789'; g.fillRect(2, 3, 2, 1); g.fillRect(11, 2, 2, 1); });
  }
  TILES.brick = mk(16, 16, g => { g.fillStyle = '#c4532f'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#7a2c16';
    g.fillRect(0, 7, 16, 1); g.fillRect(0, 15, 16, 1); g.fillRect(7, 0, 1, 7); g.fillRect(3, 8, 1, 7); g.fillRect(11, 8, 1, 7);
    g.fillStyle = '#e67a4f'; g.fillRect(0, 0, 7, 1); g.fillRect(8, 0, 8, 1); g.fillRect(0, 8, 3, 1); g.fillRect(4, 8, 7, 1); });
  const starPath = (g, cx, cy, r, ri) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? ri : r; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.closePath(); };
  for (const v of [0, 1]) TILES['sblock' + v] = mk(16, 16, g => {
    g.fillStyle = '#3a2a10'; g.fillRect(0, 0, 16, 16); g.fillStyle = v ? '#ffd23f' : '#f5b82e'; g.fillRect(1, 1, 14, 14);
    g.fillStyle = v ? '#fff1a8' : '#ffd96b'; g.fillRect(1, 1, 14, 1); g.fillRect(1, 1, 1, 14);
    g.fillStyle = '#3a2a10'; [[2, 2], [13, 2], [2, 13], [13, 13]].forEach(([a, b]) => g.fillRect(a, b, 1, 1));
    starPath(g, 8, 8.5, 5.5, 2.4); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#c0392b'; g.lineWidth = 1; g.stroke(); });
  TILES.used = mk(16, 16, g => { g.fillStyle = '#3a2a10'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#9b7a4c'; g.fillRect(1, 1, 14, 14);
    g.fillStyle = '#3a2a10'; [[2, 2], [13, 2], [2, 13], [13, 13]].forEach(([a, b]) => g.fillRect(a, b, 1, 1)); });
  TILES.stone = mk(16, 16, g => { g.fillStyle = '#5d5873'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#9d97b8'; g.fillRect(0, 0, 15, 1); g.fillRect(0, 0, 1, 15);
    g.fillStyle = '#7b7596'; g.fillRect(1, 1, 14, 14); g.fillStyle = '#3c3850'; g.fillRect(15, 0, 1, 16); g.fillRect(0, 15, 16, 1); g.fillStyle = '#8c86a8'; g.fillRect(4, 4, 3, 2); g.fillRect(9, 9, 3, 2); });
  TILES.cloud = mk(16, 16, g => { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(4, 5, 4, 0, 7); g.arc(12, 5, 4, 0, 7); g.arc(8, 4, 4.5, 0, 7); g.fill(); g.fillRect(0, 5, 16, 4);
    g.fillStyle = '#cfe6ff'; g.fillRect(0, 8, 16, 2); });
  TILES.stumpTop = mk(16, 16, g => { g.fillStyle = '#7a4a22'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#e0b27a'; g.fillRect(0, 0, 16, 5); g.fillStyle = '#b98550'; g.fillRect(3, 1, 10, 3); g.fillStyle = '#e0b27a'; g.fillRect(5, 2, 6, 1);
    g.fillStyle = '#5c3417'; g.fillRect(4, 7, 1, 9); g.fillRect(10, 6, 1, 10); });
  TILES.stump = mk(16, 16, g => { g.fillStyle = '#7a4a22'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#5c3417'; g.fillRect(4, 0, 1, 16); g.fillRect(10, 0, 1, 16); g.fillStyle = '#946032'; g.fillRect(7, 3, 1, 6); });
  TILES.gate = mk(16, 16, g => { g.fillStyle = '#3b2f5c'; g.fillRect(0, 0, 16, 16); g.fillStyle = '#8d7fc6'; g.fillRect(2, 0, 2, 16); g.fillRect(7, 0, 2, 16); g.fillRect(12, 0, 2, 16); g.fillRect(0, 6, 16, 2); });
  TILES.starPath = starPath;
}

// ---------------------------------------------------------------- game state
let state = 'loading';
let G = null;

function newGame(seed, run, world) {
  run = run || { level: 1, stars: 0, lives: START_LIVES, squashed: 0 };
  const hero = HEROES.find(h => h.id === settings.hero) || HEROES[0];
  const kinds = Object.keys(MINIONS).filter(k => settings.enabled[k]);
  seed = seed == null ? (Math.random() * 1e9) | 0 : seed;
  const L = world === 'farm' ? Farm.level() : world === 'kart' ? Object.assign(Farm.level(), { farm: false, kart: true }) : generateLevel(seed, kinds, run.level, run.prevBiome, world, settings.littlies);
  G = { L, seed, hero, run, littlies: settings.littlies, stars: 0, squashed: 0, lives: run.lives, frame: 0, time: 0,
    cam: 0, parts: [], pops: [], texts: [], bumps: [], projs: [], boss: null, trophy: null,
    arena: false, bossDone: false, banner: 0, msg: null, shake: 0, nextLifeAt: (Math.floor(run.stars / 50) + 1) * 50,
    respawn: { x: 2 * T, g: 13 }, deathT: 0, starPulse: 0, outro: null,
    spd: settings.littlies ? 0.8 : 1 + Math.min(0.4, (run.level - 1) * 0.08),
    machine: { x: L.parkX, cd: 0, press: 0, v: 0, spin: 0 }, ride: null,
    jet: null, jetDone: false, jetOffered: false }; // jet: null | { phase: 'in' | 'on' | 'off', t, ... }
  G.player = makePlayer(hero);
  placePlayer();
  G.cam = 0;
}
const totalStars = () => G.run.stars + G.stars;
function makePlayer(hero) { return { x: 0, y: 0, w: 14, h: hero.h, vx: 0, vy: 0, facing: 1, onGround: false, coyote: 0, jumping: false,
  platform: null, inv: 0, hurtT: 0, whackT: 0, whackDir: 1, hearts: MAX_HEARTS, anim: 0 }; }
function placePlayer() {
  const p = G.player;
  p.x = G.respawn.x; p.y = G.respawn.g * T - p.h; p.vx = p.vy = 0; p.hearts = MAX_HEARTS; p.inv = 60; p.platform = null; p.facing = 1;
}

// tiles
const tileAt = (tx, ty) => { const L = G.L; if (tx < 0 || tx >= L.W) return STONE; if (ty < 0 || ty >= ROWS) return E; return L.grid[ty * L.stride + tx]; };
const setTile = (tx, ty, t) => { const L = G.L; if (tx >= 0 && tx < L.W && ty >= 0 && ty < ROWS) L.grid[ty * L.stride + tx] = t; };
const solidAt = (tx, ty) => SOLID[tileAt(tx, ty)];
// Littlies mode: the ground is a smooth line with ramps (L.floor), so ground tiles are only scenery there.
const blocksAt = (tx, ty) => { const t = tileAt(tx, ty); return SOLID[t] && !(t === GROUND && G.L.floor); };
function floorAt(x) { const f = G.L.floor, c = clamp(x / T, 0, G.L.W - 0.001), i = Math.floor(c); return f[i] + (f[i + 1] - f[i]) * (c - i); }

function moveX(e, dx) {
  if (!dx) return false;
  e.x += dx;
  const top = Math.floor(e.y / T), bot = Math.floor((e.y + e.h - 0.01) / T);
  if (dx > 0) { const tx = Math.floor((e.x + e.w - 0.01) / T); for (let ty = top; ty <= bot; ty++) if (blocksAt(tx, ty)) { e.x = tx * T - e.w; return true; } }
  else { const tx = Math.floor(e.x / T); for (let ty = top; ty <= bot; ty++) if (blocksAt(tx, ty)) { e.x = (tx + 1) * T; return true; } }
  return false;
}
// returns head-hit tile {tx,ty} or null
function moveY(e, dy) {
  const wasOnGround = e.onGround;
  e.onGround = false;
  const prevBottom = e.y + e.h;
  e.y += dy;
  const l = Math.floor(e.x / T), r = Math.floor((e.x + e.w - 0.01) / T);
  if (G.L.floor) { // stand on the ramps, and stick to them when walking down
    const fy = floorAt(e.x + e.w / 2), bottom = e.y + e.h;
    if (bottom >= fy || (wasOnGround && dy > 0 && prevBottom >= fy - 5)) {
      e.y = fy - e.h; if (dy > 0) { e.vy = 0; e.onGround = true; } return null;
    }
  }
  if (dy > 0) {
    const ty = Math.floor((e.y + e.h - 0.01) / T);
    if (ty >= 0 && ty < ROWS) for (let tx = l; tx <= r; tx++) {
      const t = tileAt(tx, ty);
      if (blocksAt(tx, ty) || (t === CLOUD && prevBottom <= ty * T + 0.5)) { e.y = ty * T - e.h; e.vy = 0; e.onGround = true; return null; }
    }
  } else if (dy < 0) {
    const ty = Math.floor(e.y / T);
    if (ty >= 0 && ty < ROWS) {
      let best = null, bd = 1e9; const cx = e.x + e.w / 2;
      for (let tx = l; tx <= r; tx++) if (blocksAt(tx, ty)) { const dd = Math.abs(tx * T + 8 - cx); if (dd < bd) { bd = dd; best = { tx, ty }; } }
      if (best) { e.y = (ty + 1) * T; e.vy = 0; return best; }
    }
  }
  return null;
}

// ---------------------------------------------------------------- effects
function burst(x, y, color, n = 8, spd = 2) { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = Math.random() * spd + 0.5;
  G.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1, life: 30 + Math.random() * 20, color, size: 2 + (Math.random() * 2 | 0) }); } }
function floatText(x, y, text, color = '#fff') { G.texts.push({ x, y, text, color, life: 50 }); }
function addStar(x, y) {
  G.stars++; Sound.star(); G.starPulse = 14;
  if (!G.littlies && totalStars() >= G.nextLifeAt) { G.lives++; G.nextLifeAt += 50; Sound.oneUp(); floatText(x, y - 14, '1 UP!', '#8be06a'); }
}

// ---------------------------------------------------------------- update
function update() {
  G.frame++;
  if (state === 'dying') { if (G.jet) G.jet.fire = false; updateDying(); updateFx(); return; }
  if (state === 'outro') { updateOutro(); return; }
  if (state === 'ride') { updateRide(); return; }
  if (state === 'farm') { Farm.update(); return; }
  if (state === 'kart') { Kart.update(); return; }
  G.time++;
  updatePlatforms();
  updatePlayer();
  if (G.littlies) updateWhack();
  updateEnemies();
  updateStars();
  updateCheckpoints();
  updateJet();
  updateArena();
  if (state === 'ride') return;
  updateBoss();
  updateMachine();
  updateProjs();
  updateTrophy();
  updateFx();
  updateCamera();
  if (G.banner > 0) G.banner--;
  if (G.msg && --G.msg.t <= 0) G.msg = null;
  if (G.shake > 0) G.shake--;
  if (G.starPulse > 0) G.starPulse--;
}
function updatePlatforms() {
  for (const p of G.L.plats) {
    const dist = Math.max(Math.abs(p.bx - p.ax), Math.abs(p.by - p.ay));
    p.ph += p.sp / dist;
    const k = (1 - Math.cos(p.ph * Math.PI)) / 2;
    const nx = p.ax + (p.bx - p.ax) * k, ny = p.ay + (p.by - p.ay) * k;
    p.dx = nx - p.x; p.dy = ny - p.y; p.x = nx; p.y = ny;
  }
}
function updatePlayer() {
  const p = G.player;
  const ax = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (ax) {
    const turning = Math.sign(p.vx) === -ax;
    p.vx += ax * (p.onGround ? (turning ? 0.4 : 0.2) : 0.15); p.facing = ax;
  } else { const f = p.onGround ? 0.2 : 0.04; p.vx = Math.abs(p.vx) <= f ? 0 : p.vx - Math.sign(p.vx) * f; }
  p.vx = clamp(p.vx, -MAXSPD, MAXSPD);

  if (p.onGround) p.coyote = 7; else if (p.coyote > 0) p.coyote--;
  if (input.jumpBuf > 0) input.jumpBuf--;
  if (input.jumpBuf > 0 && p.coyote > 0) {
    p.vy = JUMPV - Math.abs(p.vx) * 0.15; p.coyote = 0; input.jumpBuf = 0; p.jumping = true; p.platform = null; Sound.jump();
  }
  if (p.jumping && !input.jump && p.vy < -2.5) { p.vy = -2.5; p.jumping = false; }
  if (p.vy >= 0) p.jumping = false;
  jetBoost(p);
  p.vy = Math.min(p.vy + GRAV, MAXFALL);

  if (p.platform) { moveX(p, p.platform.dx); p.y += p.platform.dy; }
  const prevBottom = p.y + p.h;
  p.prevBottom = prevBottom;
  if (moveX(p, p.vx)) p.vx = 0;
  const head = moveY(p, p.vy);
  if (head) { hitBlock(head.tx, head.ty); if (G.jet) G.jet.wait = 14; } // let go for a moment, or the block gets bumped every frame
  if (G.jet && p.y < jetCeiling(p)) p.vy = Math.max(0, p.vy);             // don't fly off the top of the screen
  p.platform = null;
  if (p.vy >= 0) for (const pl of G.L.plats) {
    if (p.x + p.w > pl.x + 1 && p.x < pl.x + pl.w - 1 && prevBottom <= pl.y + 4 + Math.abs(pl.dy) && p.y + p.h >= pl.y) {
      p.y = pl.y - p.h; p.vy = 0; p.onGround = true; p.platform = pl; break;
    }
  }
  if (p.x < G.cam - 2 && G.arena) p.x = G.cam - 2;
  p.anim += Math.abs(p.vx);
  if (p.inv > 0) p.inv--;
  if (p.hurtT > 0) p.hurtT--;
  if (p.y > VH + 40) killPlayer();
}
// ---------------------------------------------------------------- jet pack
// Collect JET_STARS stars in a level and a button flashes up. Press it and a jet pack swooshes in and clips onto the hero's back.
// Hold jump to fly. It zooms off by itself at the checkpoint before the boss.
const jetSpot = p => ({ x: p.x + p.w / 2 - p.facing * 10, y: p.y + p.h - 11 });
const bossCheckpointX = () => G.L.cps.find(c => c.boss).x;
// How high the jet pack may fly: the top of the screen, or a bit above it to clear blocks that are right at the top.
function jetCeiling(p) {
  for (let tx = Math.floor((p.x - 20) / T); tx <= Math.floor((p.x + p.w + 20) / T); tx++) if (solidAt(tx, 0) || solidAt(tx, 1)) return -p.h - 4;
  return 2;
}
// At JET_STARS stars a flashing button offers the jet pack; pressing it calls the jet pack in.
const jetReady = () => !!G && state === 'play' && !G.jetDone && G.stars >= JET_STARS && !G.arena && !G.bossDone && G.player.x < bossCheckpointX();
function callJet() {
  if (!jetReady()) return;
  G.jetDone = true; G.jet = { phase: 'in', t: 0, sx: G.cam - 30, sy: 30, x: G.cam - 30, y: 30, wait: 0, fire: false };
  Sound.jetIn(); showJetButton();
}
function showJetButton() { $('#jet-btn').classList.toggle('hidden', G && G.littlies || !jetReady()); }
function jetBoost(p) {
  const j = G.jet; if (!j) return;
  j.fire = false;
  if (j.wait > 0) j.wait--;
  if (j.phase !== 'on' || j.wait > 0 || !input.jump || p.onGround || p.hurtT > 0 || p.vy <= -3 || p.y < jetCeiling(p)) return;
  p.vy = Math.max(-3, p.vy - 0.8); j.fire = true;
}
function updateJet() {
  const p = G.player, j = G.jet;
  if (!j) {
    if (G.littlies) { callJet(); return; } // littlies: no button, it flies in and clips on by itself (callJet checks the stars)
    if (!G.jetOffered && jetReady()) { G.jetOffered = true; Sound.oneUp(); }
    return;
  }
  j.t++;
  const s = jetSpot(p);
  if (j.phase !== 'off' && p.x >= bossCheckpointX()) { dropJet(); return; }
  if (j.phase === 'in') {
    const k = Math.min(1, j.t / 50), e = k * k * (3 - 2 * k);
    j.x = j.sx + (s.x - j.sx) * e; j.y = j.sy + (s.y - j.sy) * e + Math.sin(k * Math.PI) * 26;
    G.parts.push({ x: j.x, y: j.y + 7, vx: -1, vy: 0.4, life: 22, color: G.frame % 2 ? '#ffd23f' : '#ff9a3c', size: 3 });
    if (k >= 1) { j.phase = 'on'; j.t = 0; Sound.jetOn(); burst(s.x, s.y, '#ffd23f', 16, 2.5); if (!G.littlies) G.msg = { text: 'JET PACK! Hold jump to fly!', t: 200 }; }
  } else if (j.phase === 'on') {
    j.x = s.x; j.y = s.y;
    if (j.fire) {
      G.parts.push({ x: s.x - 1 + (Math.random() * 4 - 2), y: s.y + 12, vx: -p.vx * 0.2, vy: 1.6, life: 16, color: ['#ffd23f', '#ff9a3c', '#d9d4e8'][G.frame % 3], size: 2 });
      if (G.frame % 5 === 0) Sound.jetBurn();
    }
  } else {
    j.vy -= 0.18; j.x += 1.2; j.y += j.vy;
    G.parts.push({ x: j.x, y: j.y + 10, vx: 0, vy: 1, life: 20, color: G.frame % 2 ? '#ffd23f' : '#d9d4e8', size: 3 });
    if (j.y < -40) G.jet = null;
  }
}
function dropJet() {
  const j = G.jet;
  j.phase = 'off'; j.t = 0; j.vy = 0; j.fire = false; Sound.jetIn();
  if (!G.littlies) G.msg = { text: 'Bye bye jet pack! Boss ahead...', t: 150 };
}
function hitBlock(tx, ty) {
  const t = tileAt(tx, ty);
  if (t === SBLOCK) {
    setTile(tx, ty, USED); G.pops.push({ x: tx * T + 8, y: ty * T, vy: -4.5, life: 26 }); addStar(tx * T + 8, ty * T);
  } else if (t !== BRICK) { Sound.bump(); return; }
  else Sound.bump();
  G.bumps.push({ tx, ty, t: 10 });
  // knock enemies standing on top
  for (const e of G.L.enemies) if (e.state === 'walk' && e.onGround && Math.abs(e.y + e.h - ty * T) < 2 && e.x + e.w > tx * T && e.x < tx * T + T) squash(e, true);
}
function hurtPlayer() {
  const p = G.player;
  if (G.littlies || p.inv > 0 || state !== 'play') return;
  p.hearts--; Sound.hurt(); p.hurtT = 20; p.inv = 100; G.shake = 8;
  p.vy = -4; p.vx = -p.facing * 2;
  if (p.hearts <= 0) killPlayer();
}
function killPlayer() {
  if (state !== 'play') return;
  if (G.littlies) { placePlayer(); return; } // can't happen (no drops), but never lose a life
  state = 'dying'; G.deathT = 0; Music.stop(); Sound.die();
  const p = G.player; p.vy = -6; p.vx = 0; p.hurtT = 999;
}
function updateDying() {
  const p = G.player; G.deathT++;
  if (G.deathT > 30) { p.vy = Math.min(p.vy + GRAV, MAXFALL); p.y += p.vy; }
  if (G.deathT > 140) {
    G.lives--;
    if (G.lives <= 0) { state = 'over'; showGameOver(); return; }
    // reset the boss arena if we died in it
    if (G.arena && !G.bossDone) {
      for (let y = 0; y < 13; y++) setTile(G.L.arenaX, y, E);
      G.arena = false; G.boss = null; G.projs = []; G.machine.cd = 0;
      Object.assign(G.machine, { x: G.L.parkX, v: 0 });
    }
    placePlayer(); p.hurtT = 0;
    G.cam = clamp(p.x - VW * 0.35, 0, G.L.camMax - VW);
    state = 'play'; Music.start('level');
  }
}
// ---------------------------------------------------------------- littlies mode: the hockey stick
// Get near a baddie or the boss and the hero whacks them with a hockey stick, all by itself.
const WHACK_LEN = 22, WHACK_HIT = 6, WHACK_REACH = 22; // frames of a swing, the frame it lands, reach in px
const nearHero = e => { const p = G.player; return overlap({ x: p.x - WHACK_REACH, y: p.y - 24, w: p.w + WHACK_REACH * 2, h: p.h + 40 }, e); };
const whackable = b => !!b && b.inv === 0 && b.state !== 'intro' && b.state !== 'dying';
function updateWhack() {
  const p = G.player, foes = G.L.enemies.filter(e => e.active && e.state !== 'dead' && nearHero(e));
  if (whackable(G.boss) && nearHero(G.boss)) foes.push(G.boss);
  const side = e => (e.x + e.w / 2 < p.x + p.w / 2 ? -1 : 1);
  if (p.whackT === 0) {
    if (!foes.length) return;
    const gap = e => Math.abs(e.x + e.w / 2 - p.x - p.w / 2);
    p.whackDir = side(foes.reduce((a, b) => gap(b) < gap(a) ? b : a));
  }
  p.whackT++;
  if (p.whackT === WHACK_HIT) for (const e of foes) {
    if (e === G.boss) { Sound.whack(); hitBoss(e, 'whack'); } else whack(e, side(e));
  }
  if (p.whackT > WHACK_LEN) p.whackT = 0;
}
function whack(e, dir) { // send it spinning off the screen
  e.state = 'dead'; e.t = 0; e.knocked = true; e.vx = dir * 4.5; e.vy = -6; e.spin = dir * 0.3; G.squashed++;
  Sound.whack(); burst(e.x + e.w / 2, e.y + e.h / 2, '#ffd23f', 10, 2.5); floatText(e.x + e.w / 2, e.y - 4, 'WHACK!', '#ffd23f');
}
function squash(e, knocked) {
  e.state = 'dead'; e.t = 0; e.knocked = !!knocked; G.squashed++;
  if (knocked) { e.vy = -4; }
  Sound.stomp(); burst(e.x + e.w / 2, e.y + e.h - 4, '#ffffff', 6, 1.5); floatText(e.x + e.w / 2, e.y - 4, 'SQUASH!', '#ffd23f');
}
function updateEnemies() {
  const p = G.player, L = G.L;
  for (const e of L.enemies) {
    if (!e.active) { if (e.x < G.cam + VW + 24) { e.active = true; e.dir = (p.x < e.x) ? -1 : 1; } else continue; }
    const m = MINIONS[e.kind];
    e.t++;
    if (e.state === 'dead') {
      if (e.knocked) { e.vy += GRAV; e.y += e.vy; if (e.spin) e.x += e.vx; }
      if (e.t > (e.spin ? 70 : 40)) e.remove = true; continue;
    }
    if (e.state === 'taunt') { e.vx = 0; if (e.t > 60) { e.state = 'walk'; e.t = 0; } }
    else {
      e.vx = e.dir * m.speed * G.spd;
      if (m.taunt && e.t > 180 && e.onGround && Math.abs(p.x - e.x) < 160) { e.state = 'taunt'; e.t = 0; }
      if (m.hop && e.onGround && e.t % 120 === 60) e.vy = -4.5;
    }
    e.vy = Math.min(e.vy + GRAV, MAXFALL);
    if (!e.onGround && m.hop) e.vx = 0;
    if (moveX(e, e.vx)) e.dir *= -1;
    moveY(e, e.vy);
    if (m.ledge && e.onGround && !L.floor) {
      const fx = e.dir > 0 ? e.x + e.w + 1 : e.x - 1, ty = Math.floor((e.y + e.h + 2) / T), t = tileAt(Math.floor(fx / T), ty);
      if (!SOLID[t] && t !== CLOUD) e.dir *= -1;
    }
    if (e.y > VH + 40) { e.remove = true; continue; }
    // player collision
    if (state === 'play' && !G.littlies && overlap(p, e)) {
      const stomp = p.vy > 0 && p.prevBottom <= e.y + 8;
      if (stomp && m.stomp) { squash(e); p.vy = input.jump ? -7.5 : -5; p.jumping = input.jump; }
      else if (stomp) { p.vy = -5.5; hurtPlayer(); floatText(e.x + e.w / 2, e.y - 4, 'OUCH! SPIKY!', '#ff8080'); }
      else hurtPlayer();
    }
  }
  L.enemies = L.enemies.filter(e => !e.remove);
}
function updateStars() {
  const p = G.player;
  for (const s of G.L.stars) if (!s.got && Math.abs(s.x - (p.x + p.w / 2)) < 12 && Math.abs(s.y - (p.y + p.h / 2)) < p.h / 2 + 6) {
    s.got = true; addStar(s.x, s.y); burst(s.x, s.y, '#ffd23f', 5, 1.2);
  }
}
function updateCheckpoints() {
  const p = G.player;
  for (const c of G.L.cps) if (!c.got && p.x > c.x) {
    c.got = true; G.respawn = { x: c.x, g: c.g }; Sound.check();
    if (!G.littlies) G.msg = { text: c.boss ? 'Checkpoint! Boss ahead...' : 'Checkpoint!', t: 120 };
    burst(c.x + 4, c.g * T - 40, '#8be06a', 14, 2);
  }
}
function updateArena() {
  const L = G.L, p = G.player;
  updateArenaGate();
  if (G.arena || G.bossDone) return;
  const m = G.machine;
  // walk into the parked gum factory: hop in and drive it into the castle
  if (state === 'play' && m.x === L.parkX && p.x + p.w > m.x + 6 && p.x < m.x + 92 && p.y + p.h > 13 * T - 80) { startRide(); return; }
  if (p.x > (L.arenaX + 2) * T) { m.x = arenaSpot(); m.v = 0; startArena(); } // got in some other way
}
const arenaSpot = () => (G.L.arenaX + 2) * T;
const SEAT_H = 14, seatSink = () => Math.min(11, G.player.h * 0.45);
const seatY = () => 13 * T - 52 - SEAT_H - G.player.h + seatSink();
function startArena() {
  G.jet = null; G.arena = true; G.gateT = 0;
  for (let y = 0; y < 13; y++) setTile(G.L.arenaX, y, GATE);
  spawnBoss();
}
function startRide() {
  const p = G.player; G.jet = null;
  state = 'ride'; p.vx = 0; p.vy = 0; p.facing = 1; p.inv = 0; p.platform = null;
  G.ride = { phase: 'hop', t: 0, sx: p.x, sy: p.y };
  Sound.jump && Sound.jump();
}
function updateRide() {
  const r = G.ride, p = G.player, m = G.machine; r.t++;
  G.time++;
  updatePlatforms(); updateEnemies();
  const seatX = () => m.x + 21 - p.w / 2;
  if (r.phase === 'hop') {
    const k = Math.min(1, r.t / 30);
    p.x = r.sx + (seatX() - r.sx) * k;
    p.y = r.sy + (seatY() - r.sy) * k - Math.sin(k * Math.PI) * 40;
    p.anim++;
    if (k >= 1) { r.phase = 'wait'; r.t = 0; Sound.bump(); burst(m.x + 21, 13 * T - 58, '#ff8fc0', 8, 1.5); }
  } else if (r.phase === 'wait') {
    p.x = seatX(); p.y = seatY();
    if (r.t > 24) { r.phase = 'drive'; r.t = 0; Sound.note(110, 0.4, 'sawtooth', 0.15, 0, 180); }
  } else if (r.phase === 'drive') {
    m.v = Math.min(3, m.v + 0.06);
    m.x = Math.min(arenaSpot(), m.x + m.v);
    if (G.frame % 4 === 0) G.parts.push({ x: m.x - 2, y: 13 * T - 4 - Math.random() * 6, vx: -0.6, vy: -0.3, life: 24, color: '#d9d4e8', size: 3 });
    p.x = seatX(); p.y = seatY() - Math.abs(Math.sin(G.frame * 0.4)) * 1.5;
    if (m.x >= arenaSpot()) { m.v = 0; r.phase = 'stop'; r.t = 0; startArena(); }
  } else if (r.phase === 'stop') {
    p.x = seatX(); p.y = seatY();
    if (r.t > 30) { r.phase = 'out'; r.t = 0; r.sx = p.x; r.sy = p.y; Sound.jump && Sound.jump(); }
  } else if (r.phase === 'out') {
    const k = Math.min(1, r.t / 34), tx = m.x + 112, ty = 13 * T - p.h;
    p.x = r.sx + (tx - r.sx) * k;
    p.y = r.sy + (ty - r.sy) * k - Math.sin(k * Math.PI) * 48;
    p.anim++;
    if (k >= 1) { p.x = tx; p.y = ty; p.vx = 0; p.vy = 0; p.onGround = true; p.jumping = false; G.ride = null; state = 'play'; }
  }
  m.spin += m.v / 6;
  if (G.arena) { updateArenaGate(); updateBoss(); updateProjs(); }
  updateFx(); updateCamera();
  if (G.starPulse > 0) G.starPulse--;
}
function updateArenaGate() {
  if (G.arena && G.gateT < 24 && ++G.gateT === 24) { burst(G.L.arenaX * T + 8, 12 * T, '#8d7fc6', 16, 2); Sound.bump(); }
}
function updateCamera() {
  const p = G.player, L = G.L;
  const target = p.x + p.w / 2 - VW * 0.42 + p.facing * 24;
  G.cam += (target - G.cam) * 0.1;
  // On wide screens the view is wider than the arena; the lower limit must never be above the upper
  // one, or the camera flips between two spots every frame (the 'doubled boss / gum machine' flash).
  const max = L.camMax - VW;
  let min = 0;
  if (G.arena || G.bossDone) min = Math.min(L.arenaX * T, max);
  min = Math.min(min, max);
  if (G.cam < min) G.cam += Math.min(min - G.cam, Math.max(1.5, (min - G.cam) * 0.08)); // glide, don't snap
  G.cam = Math.min(G.cam, max);
}

// ---------------------------------------------------------------- boss
function spawnBoss() {
  const L = G.L, hp = G.littlies ? 3 : 5 + Math.min(3, G.run.level - 1);
  G.boss = { kind: L.bossKind, x: (L.arenaX + 21) * T, y: 13 * T - BOSS_H, w: BOSS_W, h: BOSS_H, vx: 0, vy: 0, dir: -1,
    hp, max: hp, state: 'intro', t: 0, inv: 0, onGround: false, anim: 0, gummed: 0 };
  G.banner = 170; Music.start('boss');
}
function hitBoss(b, how) {
  if (b.inv > 0 || b.state === 'intro' || b.state === 'dying') return false;
  b.hp--; b.inv = 60; b.t = 0; G.shake = 8; Sound.bossHit();
  burst(b.x + b.w / 2, b.y + 6, how === 'gum' ? '#ff8fc0' : '#ffffff', 14, 2.5);
  floatText(b.x + b.w / 2, b.y - 10, { gum: 'GUMMED!', whack: 'WHACK!' }[how] || 'BONK!', how === 'gum' ? '#ff8fc0' : '#ffd23f');
  b.state = b.hp <= 0 ? 'dying' : 'hurt';
  if (b.hp <= 0) {
    G.squashed++; Music.stop(); G.projs = [];
    // open the far wall so the pod cars can drive out
    for (let y = 0; y < 13; y++) setTile(G.L.wallX, y, E);
  }
  return true;
}
function updateBoss() {
  const b = G.boss, p = G.player; if (!b) return;
  b.t++; if (b.inv > 0) b.inv--; if (b.gummed > 0) b.gummed--;
  const towards = (p.x + p.w / 2 < b.x + b.w / 2) ? -1 : 1;
  const rage = b.max - b.hp;
  switch (b.state) {
    case 'intro': b.vx = 0; b.dir = towards; if (b.t > 110) { b.state = 'walk'; b.t = 0; } break;
    case 'walk':
      b.dir = towards; b.vx = b.dir * (0.55 + rage * 0.15) * (b.gummed > 0 ? 0.4 : 1);
      if (b.t > 130 - rage * 15) { b.state = 'attack'; b.t = 0; }
      break;
    case 'attack':
      b.vx = 0; if (b.t < 5) b.dir = towards;
      if (b.t === 20) bossAttack(b);
      if (b.t === 38 && b.hp <= 2 && BOSSES[b.kind].attack === 'ha') bossAttack(b, true);
      if (b.t > 55) { b.state = 'walk'; b.t = 0; if (b.hp <= 3 && b.onGround) b.vy = -6.5; }
      break;
    case 'hurt':
      b.vx = b.t < 20 ? -b.dir * 1.5 : 0;
      if (b.t > 45) { b.state = 'walk'; b.t = 0; if (b.onGround) b.vy = -6; }
      break;
    case 'dying':
      b.vx = 0;
      if (b.t % 8 === 0) burst(b.x + Math.random() * b.w, b.y + Math.random() * b.h, ['#ffd23f', '#e8483b', '#8d7fc6'][b.t % 3], 6, 2);
      if (b.t > 110) {
        G.boss = null; G.bossDone = true; G.projs = [];
        G.trophy = { x: (G.L.arenaX + 16) * T - 12, y: -30, w: 24, h: 24, vy: 0, t: 0 };
        Sound.oneUp();
      }
      break;
  }
  b.vy = Math.min(b.vy + GRAV, MAXFALL);
  if (b.state !== 'dying') { moveX(b, b.vx); moveY(b, b.vy); } else if (!b.onGround) moveY(b, b.vy);
  b.anim += Math.abs(b.vx);

  if (state === 'play' && b.state !== 'dying') {
    // generous head zone for stomping, smaller body zone for getting hurt
    const head = { x: b.x - 12, y: b.y - 6, w: b.w + 24, h: 30 };
    const body = { x: b.x + 3, y: b.y + 22, w: b.w - 6, h: b.h - 22 };
    if (p.vy > 0 && overlap(p, head) && p.prevBottom <= b.y + 24) {
      p.vy = -7.5; p.vx = towards < 0 ? 2.4 : -2.4; p.jumping = false;
      hitBoss(b, 'stomp');
    } else if (overlap(p, body) && b.inv === 0 && b.state !== 'intro') hurtPlayer();
  }
}
function bossAttack(b, extra) {
  const info = BOSSES[b.kind]; Sound.attack();
  const rage = b.max - b.hp;
  if (info.attack === 'ha') {
    const x = b.dir > 0 ? b.x + b.w : b.x - 22;
    G.projs.push({ kind: 'ha', x, y: 13 * T - (extra ? 42 : 16), w: 22, h: 12, vx: b.dir * (2.2 + rage * 0.2), vy: 0, life: 400 });
  } else {
    const p = G.player, sx = b.x + b.w / 2 + b.dir * 14, sy = b.y + 8;
    const base = Math.atan2(p.y + p.h / 2 - sy, p.x + p.w / 2 - sx);
    const n = 1; // a single magic spark, easy to dodge
    for (let i = 0; i < n; i++) { const a = base, s = 1.8 + rage * 0.12;
      G.projs.push({ kind: 'spark', x: sx - 5, y: sy - 5, w: 10, h: 10, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 360 }); }
  }
}
// The gum shooter from Elena's story: jump on the lever to fire gum at the boss.
const MACHINE_CD = 270;
function leverRect() { const m = G.machine; return { x: m.x + 70, y: 13 * T - 36, w: 22, h: 10 }; }
function nozzle() { const m = G.machine, a = -0.75; return { x: m.x + 44 + Math.cos(a) * 40, y: 13 * T - 52 + Math.sin(a) * 40 }; }
function updateMachine() {
  const m = G.machine, p = G.player;
  if (m.press > 0) m.press--;
  if (!G.arena || !G.boss) return;
  if (m.cd > 0) m.cd--;
  const lv = leverRect();
  if (state === 'play' && p.vy > 0 && overlap(p, lv) && p.prevBottom <= lv.y + 8) {
    p.y = lv.y - p.h; p.vy = -6; p.jumping = false; m.press = 24;
    if (m.cd === 0 && G.boss.state !== 'dying') {
      m.cd = MACHINE_CD; const n = nozzle();
      G.projs.push({ kind: 'gum', sx: n.x, sy: n.y, x: n.x, y: n.y, w: 14, h: 14, t: 0, dur: 60, life: 999, vx: 0, vy: 0 });
      Sound.note(180, 0.25, 'square', 0.25, 0, 500); Sound.note(90, 0.3, 'triangle', 0.35);
      burst(n.x, n.y, '#ff8fc0', 10, 2);
    } else Sound.bump();
  }
}
function updateGum(q) {
  const b = G.boss;
  q.t++;
  if (b) { q.ex = b.x + b.w / 2; q.ey = b.y + 8; }
  const k = Math.min(1, q.t / q.dur), cx = (q.sx + q.ex) / 2, cy = Math.min(q.sy, q.ey) - 120;
  const a = (1 - k) * (1 - k), bb = 2 * (1 - k) * k, c = k * k;
  q.x = a * q.sx + bb * cx + c * q.ex - 7; q.y = a * q.sy + bb * cy + c * q.ey - 7;
  if (G.frame % 2 === 0) G.parts.push({ x: q.x + 7, y: q.y + 7, vx: 0, vy: 0, life: 18, color: '#ff8fc0', size: 3 });
  if (k >= 1) {
    q.life = 0;
    if (b) { b.gummed = 150; b.inv = 0; hitBoss(b, 'gum'); }
    burst(q.x + 7, q.y + 7, '#ff8fc0', 16, 2.5); Sound.stomp();
  }
}
// ---------------------------------------------------------------- level-complete ending: drive off in the pod cars
const FRUIT_IDS = HEROES.filter(h => h.team === 'fruits').map(h => h.id);
function startOutro() {
  state = 'outro'; Sound.win(); Music.stop();
  const others = FRUIT_IDS.filter(id => id !== G.hero.id);
  const cars = [], front = G.cam + VW * 0.66;
  for (let i = 0; i <= others.length; i++)
    cars.push({ id: i === 0 ? null : others[i - 1], x: G.cam - 40 - i * 52, tx: front - i * 52, y: 13 * T - 5, v: 0 });
  G.outro = { t: 0, phase: 'arrive', cars };
  G.projs = [];
}
function updateOutro() {
  const o = G.outro, p = G.player; o.t++; G.frame++;
  const fall = () => { p.vy = Math.min(p.vy + GRAV, MAXFALL); moveY(p, p.vy); };
  if (o.phase === 'arrive') {
    let all = true;
    for (const c of o.cars) if (c.x < c.tx) { c.x = Math.min(c.tx, c.x + 3.2); all = false; }
    p.vx = 0; fall();
    if (all && o.t > 30) { o.phase = 'walk'; o.t = 0; }
  } else if (o.phase === 'walk') {
    const car = o.cars[0], dx = car.x - (p.x + p.w / 2);
    if (Math.abs(dx) > 26 && o.t < 400) { p.facing = Math.sign(dx); p.vx = p.facing * 1.6; moveX(p, p.vx); p.anim += 1.6; fall(); }
    else { o.phase = 'hop'; o.hop = { t: 0, x0: p.x, y0: p.y }; p.vx = 0; Sound.jump(); }
  } else if (o.phase === 'hop') {
    const h = o.hop, car = o.cars[0]; h.t++;
    const k = Math.min(1, h.t / 32), ex = car.x - p.w / 2, ey = car.y - 3 - p.h;
    p.x = h.x0 + (ex - h.x0) * k; p.y = h.y0 + (ey - h.y0) * k - Math.sin(k * Math.PI) * 44; p.onGround = false;
    if (k >= 1) { o.phase = 'board'; car.id = G.hero.id; o.t = 0; burst(car.x, car.y - 20, '#ffd23f', 12, 2); }
  } else if (o.phase === 'board') {
    if (o.t > 45) { o.phase = 'drive'; o.t = 0; Sound.seq([72, 76, 79, 84, 79, 84], 0.09); }
  } else if (o.phase === 'drive') {
    for (const c of o.cars) { c.v = Math.min(6.5, c.v + 0.12); c.x += c.v; }
    if (o.cars.every(c => c.x > G.cam + VW + 70) && o.t > 60) { o.phase = 'done'; showWin(); return; }
  }
  updateFx();
}
function updateProjs() {
  const p = G.player;
  for (const q of G.projs) {
    if (q.kind === 'gum') { updateGum(q); continue; }
    q.x += q.vx; q.y += q.vy; q.life--;
    if (solidAt(Math.floor((q.x + q.w / 2) / T), Math.floor((q.y + q.h / 2) / T))) { q.life = 0; burst(q.x + q.w / 2, q.y + q.h / 2, '#ffffff', 4, 1); }
    if (state === 'play' && q.life > 0 && overlap(p, { x: q.x + 2, y: q.y + 2, w: q.w - 4, h: q.h - 4 })) { q.life = 0; hurtPlayer(); }
  }
  G.projs = G.projs.filter(q => q.life > 0);
}
function updateTrophy() {
  const tr = G.trophy; if (!tr) return;
  tr.t++;
  if (!tr.landed) { tr.vy = Math.min(tr.vy + 0.15, 3); tr.y += tr.vy; if (tr.y + tr.h >= 13 * T - 6) { tr.y = 13 * T - 6 - tr.h; tr.landed = true; } }
  if (G.littlies && tr.landed && tr.t > 100) { // littlies: the star flies to the hero, no need to find it
    const p = G.player, dx = p.x + p.w / 2 - tr.x - 12, dy = p.y + p.h / 2 - tr.y - 12, d = Math.hypot(dx, dy) || 1, v = Math.min(4, d);
    tr.x += dx / d * v; tr.y += dy / d * v;
  }
  if (state === 'play' && overlap(G.player, tr)) {
    G.trophy = null; startOutro();
    for (let i = 0; i < 4; i++) burst(tr.x + 12, tr.y + 12, ['#ffd23f', '#e8483b', '#8be06a', '#7ec8ff'][i], 14, 3);
  }
}
function updateFx() {
  for (const q of G.parts) { q.x += q.vx; q.y += q.vy; q.vy += 0.15; q.life--; }
  G.parts = G.parts.filter(q => q.life > 0);
  for (const q of G.pops) { q.y += q.vy; q.vy += 0.3; q.life--; }
  G.pops = G.pops.filter(q => q.life > 0);
  for (const q of G.texts) { q.y -= 0.6; q.life--; }
  G.texts = G.texts.filter(q => q.life > 0);
  for (const q of G.bumps) q.t--;
  G.bumps = G.bumps.filter(q => q.t > 0);
}

// ---------------------------------------------------------------- drawing
const CLOUDS = Array.from({ length: 8 }, (_, i) => ({ x: i * 137 + (i * 53 % 40), y: 20 + (i * 37 % 70), s: 0.7 + (i % 3) * 0.25 }));
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
function drawSky(cam, dusk, B = biome()) {
  const g = ctx.createLinearGradient(0, 0, 0, VH);
  if (dusk) { g.addColorStop(0, '#2b2050'); g.addColorStop(0.6, '#7a4a8a'); g.addColorStop(1, '#e88a8a'); }
  else { g.addColorStop(0, B.sky[0]); g.addColorStop(0.7, B.sky[1]); g.addColorStop(1, B.sky[2]); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
  const fr = G ? G.frame : 0;
  if (dusk) { // twinkling stars and a moon
    for (let i = 0; i < 40; i++) { const x = (hash(i) * VW * 1.3 - cam * 0.02) % VW, y = hash(i + 50) * 120;
      ctx.fillStyle = `rgba(255,255,255,${0.4 + 0.4 * Math.sin(fr * 0.05 + i)})`; ctx.fillRect(x < 0 ? x + VW : x, y, 1.5, 1.5); }
    ctx.fillStyle = '#fff6d8'; ctx.beginPath(); ctx.arc(VW * 0.8, 46, 16, 0, 7); ctx.fill();
    ctx.fillStyle = '#2b2050'; ctx.beginPath(); ctx.arc(VW * 0.8 + 7, 41, 14, 0, 7); ctx.fill();
  } else { // sun with slow rays
    const sx = VW * 0.82, sy = 44;
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(fr * 0.004); ctx.fillStyle = 'rgba(255,240,150,.35)';
    for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.beginPath(); ctx.moveTo(-3, 18); ctx.lineTo(3, 18); ctx.lineTo(0, 34); ctx.fill(); }
    ctx.restore();
    ctx.fillStyle = B.sun; ctx.beginPath(); ctx.arc(sx, sy, 17, 0, 7); ctx.fill(); ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.arc(sx, sy, 13, 0, 7); ctx.fill();
  }
  if (dusk) { drawDuskHills(cam); return; }
  // far mountains with snow caps
  const mpar = 0.08, mw = 110, off = cam * mpar;
  for (let i = Math.floor(off / mw) - 1; i < Math.floor((off + VW) / mw) + 2; i++) {
    const cx = i * mw - off + hash(i) * 40, h = 60 + hash(i + 9) * 55, base = 185;
    ctx.fillStyle = B.far; ctx.beginPath(); ctx.moveTo(cx - 80, base); ctx.lineTo(cx, base - h); ctx.lineTo(cx + 80, base); ctx.fill();
    if (!B.cap) continue;
    ctx.fillStyle = B.cap; ctx.beginPath(); ctx.moveTo(cx - 18, base - h + 18 * h / 80); ctx.lineTo(cx, base - h); ctx.lineTo(cx + 18, base - h + 18 * h / 80);
    ctx.lineTo(cx + 8, base - h + 22); ctx.lineTo(cx, base - h + 16); ctx.lineTo(cx - 8, base - h + 24); ctx.fill();
  }
  // background clouds (soft, no outline, so the stand-on clouds look different)
  ctx.fillStyle = dusk ? 'rgba(255,220,240,.25)' : 'rgba(255,255,255,.7)';
  const span = 1100;
  for (const c of CLOUDS) {
    const x = ((c.x - cam * 0.12 - fr * 0.05) % span + span) % span - 80, y = c.y;
    ctx.beginPath(); ctx.arc(x, y, 12 * c.s, 0, 7); ctx.arc(x + 14 * c.s, y - 6 * c.s, 14 * c.s, 0, 7); ctx.arc(x + 30 * c.s, y, 11 * c.s, 0, 7); ctx.fill();
    ctx.fillRect(x, y, 30 * c.s, 10 * c.s);
  }
  // birds
  if (!dusk) { ctx.strokeStyle = 'rgba(43,37,64,.6)'; ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) { const x = ((fr * (0.4 + i * 0.1) + i * 300 - cam * 0.1) % (VW + 200) + VW + 200) % (VW + 200) - 100, y = 50 + i * 18 + Math.sin(fr * 0.05 + i) * 4, w = Math.sin(fr * 0.25 + i) * 3;
      ctx.beginPath(); ctx.moveTo(x - 5, y - w); ctx.lineTo(x, y); ctx.lineTo(x + 5, y - w); ctx.stroke(); } }
  // hills
  const hill = (par, base, amp, col, f) => {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, VH);
    for (let x = 0; x <= VW + 8; x += 8) { const wx = x + cam * par; ctx.lineTo(x, base - amp * (0.6 * Math.sin(wx * f) + 0.4 * Math.sin(wx * f * 2.3 + 1))); }
    ctx.lineTo(VW, VH); ctx.fill();
  };
  hill(0.2, 178, 34, B.hill1, 0.008);
  // a few far trees on the back hills
  const tpar = 0.3, tw = 26, toff = cam * tpar;
  for (let i = Math.floor(toff / tw) - 1; i < Math.floor((toff + VW) / tw) + 2; i++) {
    if (hash(i + 3) < 0.45) continue;
    const x = i * tw - toff, y = 196 - 26 * (0.6 * Math.sin((x + cam * 0.45) * 0.013) + 0.4 * Math.sin((x + cam * 0.45) * 0.03 + 1)) - 6, r = 7 + hash(i) * 6;
    drawFarTree(B, x, y, r, i);
  }
  hill(0.45, 210, 26, B.hill2, 0.013);
  if (B.weather === 'snow') { // gentle falling snow
    ctx.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = 0; i < 46; i++) { const x = ((hash(i) * 997 + Math.sin(fr * 0.02 + i) * 12 - cam * 0.5) % VW + VW) % VW, y = (hash(i + 7) * VH + fr * (0.3 + hash(i + 3) * 0.5)) % VH;
      ctx.fillRect(x, y, i % 3 ? 2 : 3, i % 3 ? 2 : 3); }
  }
}
function drawFarTree(B, x, y, r, i) {
  ctx.fillStyle = B.farTree;
  switch (B.farShape) {
    case 'cactus': ctx.fillRect(x - 2, y - r * 2, 4, r * 2 + 8); ctx.fillRect(x - 7, y - r, 3, 6); ctx.fillRect(x - 7, y - r + 4, 6, 3); ctx.fillRect(x + 4, y - r * 1.5, 3, 6); ctx.fillRect(x + 1, y - r * 1.5 + 4, 6, 3); break;
    case 'pine': ctx.beginPath(); ctx.moveTo(x - r, y + 6); ctx.lineTo(x, y - r * 2.2); ctx.lineTo(x + r, y + 6); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x - r * 0.35, y - r * 1.4); ctx.lineTo(x, y - r * 2.2); ctx.lineTo(x + r * 0.35, y - r * 1.4); ctx.fill(); break;
    case 'lolly': ctx.fillStyle = '#fff'; ctx.fillRect(x - 1, y - r, 2, r + 8);
      ctx.fillStyle = ['#ff6fa8', '#7ec8ff', '#ffd23f', '#8be06a'][i & 3]; ctx.beginPath(); ctx.arc(x, y - r - 4, r * 0.8, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y - r - 4, r * 0.4, 0, 5); ctx.stroke(); break;
    case 'palm': ctx.fillStyle = '#7a5a32'; ctx.fillRect(x - 1, y - r * 2, 3, r * 2 + 8); ctx.fillStyle = B.farTree;
      for (const a of [-2.6, -2, -1.1, -0.5]) { ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * r * 0.7, y - r * 2 + Math.sin(a) * r * 0.3 + 3, r * 0.8, 3, a + Math.PI / 2 + (a < -1.5 ? 0.9 : -0.9), 0, 7); ctx.fill(); } break;
    default: ctx.fillRect(x - 1, y - 2, 3, 10); ctx.beginPath(); ctx.arc(x, y - r, r, 0, 7); ctx.fill();
  }
}
// boss arena backdrop: a big castle
function drawDuskHills(cam) {
  ctx.fillStyle = '#3d2f5c'; ctx.beginPath(); ctx.moveTo(0, VH);
  for (let x = 0; x <= VW + 8; x += 8) ctx.lineTo(x, 170 - 18 * Math.sin((x + cam * 0.1) * 0.012));
  ctx.lineTo(VW, VH); ctx.fill();
}
// cx = where the castle's centre is on screen; it slides in from the right as you walk up to it
function drawCastle(cam, cx = VW / 2) {
  const fr = G ? G.frame : 0;
  const stone = '#4a3f6b', dark = '#352c52', light = '#5d5285', ground = 13 * T;
  const CW = Math.max(VW, 560) + 60, left = Math.round(cx - CW / 2), off = 0;
  if (left > VW || left + CW < 0) return;
  const at = k => Math.round(left + CW * k);
  // back towers
  const tower = (x, w, top, roof) => {
    ctx.fillStyle = stone; ctx.fillRect(x, top, w, ground - top);
    ctx.fillStyle = dark; for (let y = top + 8; y < ground; y += 10) for (let bx = x + ((y / 10) % 2 ? 0 : 6); bx < x + w; bx += 12) ctx.fillRect(bx, y, 1, 10);
    ctx.fillStyle = dark; for (let y = top + 8; y < ground; y += 10) ctx.fillRect(x, y, w, 1);
    ctx.fillStyle = light; ctx.fillRect(x, top, 2, ground - top);
    if (roof) { ctx.fillStyle = '#8a3a5c'; ctx.beginPath(); ctx.moveTo(x - 6, top); ctx.lineTo(x + w / 2, top - w * 0.9); ctx.lineTo(x + w + 6, top); ctx.fill();
      ctx.fillStyle = '#2b2540'; ctx.fillRect(x + w / 2 - 1, top - w * 0.9 - 14, 2, 14);
      const wave = Math.sin(fr * 0.12 + x) * 2; ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(x + w / 2 + 1, top - w * 0.9 - 14); ctx.lineTo(x + w / 2 + 14, top - w * 0.9 - 10 + wave); ctx.lineTo(x + w / 2 + 1, top - w * 0.9 - 6); ctx.fill(); }
    else { ctx.fillStyle = stone; for (let bx = x; bx < x + w; bx += 10) ctx.fillRect(bx, top - 7, 6, 7); }
    // glowing windows
    for (let y = top + 18; y < ground - 30; y += 34) { const wx = x + w / 2 - 4; const g = 0.75 + 0.25 * Math.sin(fr * 0.07 + x + y);
      ctx.fillStyle = `rgba(255,200,90,${g})`; ctx.fillRect(wx, y, 8, 12); ctx.beginPath(); ctx.arc(wx + 4, y, 4, Math.PI, 0); ctx.fill();
      ctx.fillStyle = dark; ctx.fillRect(wx + 3.5, y - 3, 1, 15); }
  };
  // main wall
  const wallTop = 120;
  ctx.fillStyle = stone; ctx.fillRect(left, wallTop, CW, ground - wallTop);
  ctx.fillStyle = dark;
  for (let y = wallTop + 6; y < ground; y += 12) { ctx.fillRect(left, y, CW, 1); for (let bx = left + ((y / 12) % 2 ? 0 : 12); bx < left + CW; bx += 24) ctx.fillRect(bx, y, 1, 12); }
  for (let bx = left; bx < left + CW; bx += 16) { ctx.fillStyle = stone; ctx.fillRect(bx, wallTop - 8, 10, 8); }
  // towers spread across the view
  const tw = [0.08, 0.36, 0.64, 0.92];
  tw.forEach((k, i) => tower(at(k) - 22, 44, i % 2 ? 60 : 78, true));
  // big gate in the middle
  const gx = Math.round(cx) - 34;
  ctx.fillStyle = dark; ctx.fillRect(gx - 4, ground - 70, 76, 70); ctx.beginPath(); ctx.arc(gx + 34, ground - 70, 38, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#1d1830'; ctx.fillRect(gx, ground - 68, 68, 68); ctx.beginPath(); ctx.arc(gx + 34, ground - 68, 34, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#5d5873'; for (let bx = gx + 6; bx < gx + 66; bx += 10) ctx.fillRect(bx, ground - 96, 2, 96); for (let y = ground - 80; y < ground; y += 14) ctx.fillRect(gx, y, 68, 2);
  // banners
  for (const k of [0.22, 0.78]) { const bx = at(k) - 10, wave = Math.sin(fr * 0.08 + k * 10) * 1.5;
    ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.moveTo(bx, wallTop + 10); ctx.lineTo(bx + 20, wallTop + 10); ctx.lineTo(bx + 20 + wave, wallTop + 56); ctx.lineTo(bx + 10, wallTop + 48); ctx.lineTo(bx + wave, wallTop + 56); ctx.fill();
    ctx.save(); ctx.translate(bx + 10, wallTop + 28); TILES.starPath(ctx, 0, 0, 6, 2.6); ctx.fillStyle = '#ffd23f'; ctx.fill(); ctx.restore(); }
  // torches
  for (const k of [0.15, 0.43, 0.57, 0.85]) { const tx = at(k), ty = ground - 46; const fl = Math.sin(fr * 0.4 + k * 20) * 1.5;
    ctx.fillStyle = 'rgba(255,170,60,.25)'; ctx.beginPath(); ctx.arc(tx, ty - 6, 14 + fl, 0, 7); ctx.fill();
    ctx.fillStyle = '#5c3417'; ctx.fillRect(tx - 1.5, ty - 2, 3, 12);
    ctx.fillStyle = '#ff9a3c'; ctx.beginPath(); ctx.ellipse(tx, ty - 6, 4, 7 + fl, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.ellipse(tx, ty - 4, 2, 4, 0, 0, 7); ctx.fill(); }
}
function drawDecor(d) {
  const x = d.x, y = d.y, B = biome(), [l0, l1, l2] = B.leaf;
  if (drawBiomeDecor(d, x, y, B)) return;
  if (d.type === 'bush') { ctx.fillStyle = l0; ctx.beginPath(); ctx.arc(x + 6, y - 6, 7, 0, 7); ctx.arc(x + 14, y - 9, 9, 0, 7); ctx.arc(x + 22, y - 6, 7, 0, 7); ctx.fill();
    ctx.fillStyle = l1; ctx.beginPath(); ctx.arc(x + 12, y - 12, 4, 0, 7); ctx.fill(); }
  else if (d.type === 'flower') { ctx.fillStyle = l0; ctx.fillRect(x + 7, y - 9, 2, 9); ctx.fillStyle = ['#ff6fa8', '#ffd23f', '#ffffff'][x % 3];
    ctx.fillRect(x + 5, y - 13, 6, 4); ctx.fillRect(x + 6, y - 14, 4, 6); ctx.fillStyle = '#e8483b'; ctx.fillRect(x + 7, y - 12, 2, 2); }
  else if (d.type === 'tree') { ctx.fillStyle = '#7a4a22'; ctx.fillRect(x + 6, y - 22, 5, 22); ctx.fillStyle = '#2f8a3a';
    ctx.beginPath(); ctx.arc(x + 8, y - 30, 12, 0, 7); ctx.arc(x + 1, y - 22, 8, 0, 7); ctx.arc(x + 16, y - 22, 8, 0, 7); ctx.fill();
    ctx.fillStyle = '#e8483b'; ctx.fillRect(x + 3, y - 30, 3, 3); ctx.fillRect(x + 12, y - 25, 3, 3); }
  else if (d.type === 'rock') { ctx.fillStyle = '#7b7596'; ctx.beginPath(); ctx.ellipse(x + 8, y - 3, 7, 5, 0, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#a7a2bf'; ctx.fillRect(x + 5, y - 6, 3, 2); }
  else if (d.type === 'mushroom') { ctx.fillStyle = '#f4ecd8'; ctx.fillRect(x + 6, y - 6, 4, 6); ctx.fillStyle = d.v % 2 ? '#e8483b' : '#8d7fc6';
    ctx.beginPath(); ctx.ellipse(x + 8, y - 6, 7, 5, 0, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(x + 4, y - 9, 2, 2); ctx.fillRect(x + 9, y - 10, 2, 2); }
  else if (d.type === 'fence') { ctx.fillStyle = '#c99a5b'; for (const fx of [1, 8, 15]) ctx.fillRect(x + fx, y - 12, 3, 12); ctx.fillRect(x, y - 10, 18, 2); ctx.fillRect(x, y - 5, 18, 2); }
  else if (d.type === 'tree2') { ctx.fillStyle = '#7a4a22'; ctx.fillRect(x + 7, y - 14, 3, 14); ctx.fillStyle = '#2f7a3a';
    ctx.beginPath(); ctx.moveTo(x - 2, y - 10); ctx.lineTo(x + 8.5, y - 40); ctx.lineTo(x + 19, y - 10); ctx.fill(); ctx.fillStyle = '#3f9a4a'; ctx.beginPath(); ctx.moveTo(x + 1, y - 22); ctx.lineTo(x + 8.5, y - 44); ctx.lineTo(x + 16, y - 22); ctx.fill(); }
  else { ctx.fillStyle = l0; ctx.fillRect(x + 2, y - 4, 1, 4); ctx.fillRect(x + 5, y - 6, 1, 6); ctx.fillRect(x + 8, y - 3, 1, 3); }
}
// decorations that only appear in some worlds; returns true if it drew something
function drawBiomeDecor(d, x, y, B) {
  const c = ctx, [l0, l1, l2] = B.leaf;
  switch (d.type) {
    case 'cactus': c.fillStyle = l2; c.fillRect(x + 5, y - 26, 7, 26); c.fillRect(x - 1, y - 18, 4, 9); c.fillRect(x - 1, y - 11, 7, 4); c.fillRect(x + 14, y - 22, 4, 9); c.fillRect(x + 11, y - 15, 7, 4);
      c.fillStyle = l1; c.fillRect(x + 6, y - 25, 2, 23); c.fillStyle = '#ff6fa8'; c.fillRect(x + 7, y - 29, 3, 3); return true;
    case 'cactus2': c.fillStyle = l0; c.beginPath(); c.ellipse(x + 8, y - 7, 7, 8, 0, 0, 7); c.fill(); c.fillStyle = '#ffd23f'; c.fillRect(x + 7, y - 16, 3, 3);
      c.fillStyle = l1; c.fillRect(x + 5, y - 12, 1, 8); c.fillRect(x + 10, y - 12, 1, 8); return true;
    case 'drygrass': c.fillStyle = '#c99a4b'; c.fillRect(x + 2, y - 6, 1, 6); c.fillRect(x + 5, y - 9, 1, 9); c.fillRect(x + 8, y - 5, 1, 5); c.fillRect(x + 11, y - 7, 1, 7); return true;
    case 'palm': c.fillStyle = '#8a6438'; for (let i = 0; i < 6; i++) c.fillRect(x + 7 + Math.round(Math.sin(i * 0.5) * 2), y - 6 - i * 6, 4, 7);
      c.fillStyle = l0; for (const [dx, dy, w] of [[-10, -2, 12], [8, -2, 12], [-7, -6, 9], [6, -7, 9]]) { c.beginPath(); c.ellipse(x + 9 + dx, y - 38 + dy, w, 4, dx < 0 ? 0.4 : -0.4, 0, 7); c.fill(); }
      c.fillStyle = '#7a4a22'; c.beginPath(); c.arc(x + 7, y - 36, 2.5, 0, 7); c.arc(x + 12, y - 35, 2.5, 0, 7); c.fill(); return true;
    case 'fern': c.fillStyle = l1; for (const a of [-1.2, -0.6, 0, 0.6, 1.2]) { c.beginPath(); c.ellipse(x + 8 + Math.sin(a) * 6, y - 7 - Math.cos(a) * 4, 3, 8, a, 0, 7); c.fill(); } return true;
    case 'pine': c.fillStyle = '#6a4a2a'; c.fillRect(x + 7, y - 10, 3, 10); c.fillStyle = l2;
      for (const [w, ty, by] of [[11, -40, -8], [9, -46, -20]]) { c.beginPath(); c.moveTo(x + 8.5 - w, y + by); c.lineTo(x + 8.5, y + ty); c.lineTo(x + 8.5 + w, y + by); c.fill(); }
      c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x + 4, y - 36); c.lineTo(x + 8.5, y - 46); c.lineTo(x + 13, y - 36); c.fill(); c.fillRect(x - 1, y - 10, 19, 2); return true;
    case 'snowman': c.fillStyle = '#fff'; c.beginPath(); c.arc(x + 8, y - 7, 7, 0, 7); c.arc(x + 8, y - 18, 5, 0, 7); c.fill();
      c.fillStyle = '#2b2540'; c.fillRect(x + 6, y - 20, 1, 1); c.fillRect(x + 9, y - 20, 1, 1); c.fillRect(x + 8, y - 9, 1, 1); c.fillRect(x + 8, y - 6, 1, 1);
      c.fillStyle = '#ff9a3c'; c.fillRect(x + 8, y - 18, 4, 1); c.fillStyle = '#e8483b'; c.fillRect(x + 4, y - 14, 9, 2); c.fillRect(x + 4, y - 14, 2, 5); return true;
    case 'snowbush': c.fillStyle = l0; c.beginPath(); c.arc(x + 6, y - 5, 6, 0, 7); c.arc(x + 13, y - 7, 7, 0, 7); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x + 10, y - 11, 8, 3, 0, 0, 7); c.fill(); return true;
    case 'lolly': { const col = ['#ff6fa8', '#7ec8ff', '#ffd23f', '#8be06a'][d.v & 3];
      c.fillStyle = '#fff'; c.fillRect(x + 7, y - 20, 2, 20); c.fillStyle = col; c.beginPath(); c.arc(x + 8, y - 26, 8, 0, 7); c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(x + 8, y - 26, 4, 0.5, 5.5); c.stroke(); return true; }
    case 'cane': c.lineWidth = 4; c.lineCap = 'butt'; c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(x + 10, y); c.lineTo(x + 10, y - 20); c.arc(x + 6, y - 20, 4, 0, Math.PI, true); c.stroke();
      c.fillStyle = '#e8483b'; for (let i = 0; i < 4; i++) c.fillRect(x + 8, y - 4 - i * 5, 4, 2); c.fillRect(x + 1, y - 21, 3, 2); return true;
    case 'gumdrop': c.fillStyle = ['#ff6fa8', '#8be06a', '#ffd23f', '#b48cff'][d.v & 3]; c.beginPath(); c.ellipse(x + 8, y, 7, 9, 0, Math.PI, 0); c.fill();
      c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(x + 5, y - 6, 2, 2); c.fillRect(x + 9, y - 4, 1, 1); return true;
  }
  return false;
}
function drawStar(x, y, r, spin, alpha = 1, glow = false) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y);
  if (glow) { ctx.fillStyle = 'rgba(255,236,140,.35)'; ctx.beginPath(); ctx.arc(0, 0, r + 4, 0, 7); ctx.fill(); }
  ctx.scale(Math.max(0.15, Math.abs(Math.cos(spin))), 1);
  TILES.starPath(ctx, 0, 0, r, r * 0.45); ctx.fillStyle = '#ffd23f'; ctx.fill(); ctx.lineWidth = 1.4; ctx.strokeStyle = '#8a4b00'; ctx.stroke();
  ctx.fillStyle = '#fff6c2'; ctx.fillRect(-1, -r * 0.5, 2, 2); ctx.restore();
}
function drawHeart(x, y, full) {
  ctx.fillStyle = '#2b2540'; ctx.beginPath(); ctx.arc(x + 3.5, y + 3.5, 4.2, 0, 7); ctx.arc(x + 9.5, y + 3.5, 4.2, 0, 7); ctx.moveTo(x - 0.5, y + 5); ctx.lineTo(x + 6.5, y + 13); ctx.lineTo(x + 13.5, y + 5); ctx.fill();
  ctx.fillStyle = full ? '#e8483b' : '#6d5f8f'; ctx.beginPath(); ctx.arc(x + 3.5, y + 3.5, 3, 0, 7); ctx.arc(x + 9.5, y + 3.5, 3, 0, 7); ctx.moveTo(x + 0.6, y + 5); ctx.lineTo(x + 6.5, y + 11.5); ctx.lineTo(x + 12.4, y + 5); ctx.fill();
}
function text(str, x, y, opt = {}) {
  ctx.font = `bold ${opt.size || 10}px ${opt.font || 'monospace'}`; ctx.textAlign = opt.align || 'left'; ctx.textBaseline = 'top';
  ctx.fillStyle = opt.shadow || '#2b2540';
  for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) ctx.fillText(str, x + a, y + b);
  ctx.fillStyle = opt.color || '#fff'; ctx.fillText(str, x, y);
}
function render() {
  if (G.L.farm) { Farm.render(); return; }
  if (G.L.kart) { Kart.render(); return; }
  ctx.imageSmoothingEnabled = false;
  const L = G.L;
  let cam = Math.round(G.cam);
  const sx = 0, sy = 0;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, VW, VH);
  // shake moves the whole picture (background included) so nothing looks doubled
  ctx.save(); ctx.translate(sx, sy);
  // seamless walk-up to the boss castle: the sky fades to night and the castle slides in from the horizon
  const arenaMid = (L.arenaX + 15) * T, camMid = cam + VW / 2;
  const night = (G.arena || G.bossDone) ? 1 : clamp((camMid - (L.arenaX * T - 520)) / 520, 0, 1);
  drawSky(cam, false);
  if (night > 0) { ctx.save(); ctx.globalAlpha = night; drawSky(cam, true); ctx.restore(); }
  drawCastle(cam, VW / 2 + (arenaMid - camMid) * 0.55);
  ctx.save(); ctx.translate(-cam, 0);
  // decor
  for (const d of L.decor) if (d.x > cam - 40 && d.x < cam + VW + 20) drawDecor(d);
  if (G.machine.x > cam - 120 && G.machine.x < cam + VW) drawMachine();
  // checkpoints
  for (const c of L.cps) {
    if (c.x < cam - 30 || c.x > cam + VW + 30) continue;
    const by = c.g * T; ctx.fillStyle = '#ece6ff'; ctx.fillRect(c.x, by - 44, 3, 44);
    ctx.fillStyle = c.got ? '#8be06a' : '#e8483b'; const wave = Math.sin(G.frame * 0.15) * 2;
    ctx.beginPath(); ctx.moveTo(c.x + 3, by - 44); ctx.lineTo(c.x + 20, by - 39 + wave); ctx.lineTo(c.x + 3, by - 33); ctx.fill();
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(c.x + 1.5, by - 45, 3, 0, 7); ctx.fill();
  }
  // tiles
  const x0 = Math.max(0, Math.floor(cam / T) - 1), x1 = Math.min(L.W - 1, Math.floor((cam + VW) / T) + 1);
  // pits: dark chasm so drops are easy to spot
  const pitGrad = ctx.createLinearGradient(0, VH - 56, 0, VH);
  pitGrad.addColorStop(0, 'rgba(43,37,64,0)'); pitGrad.addColorStop(1, 'rgba(43,37,64,.95)');
  ctx.fillStyle = pitGrad;
  for (let tx = x0; tx <= x1; tx++) if (L.grid[(ROWS - 1) * L.stride + tx] === E) ctx.fillRect(tx * T, VH - 56, T, 56);
  for (let tx = x0; tx <= x1; tx++) for (let ty = 0; ty < ROWS; ty++) {
    const t = L.grid[ty * L.stride + tx]; if (!t || t === RAMP) continue;
    if (t === GROUND && tileAt(tx, ty - 1) === RAMP) { ctx.drawImage(rampTile(L, tx, ty), tx * T, (ty - 1) * T); continue; }
    let img;
    switch (t) {
      case GROUND: img = TILES[(tileAt(tx, ty - 1) === GROUND ? 'dirt_' : tx >= L.arenaX - 10 ? 'path_' : 'grass_') + L.biome]; break;
      case BRICK: img = TILES.brick; break;
      case SBLOCK: img = TILES['sblock' + ((G.frame >> 4) % 2)]; break;
      case USED: img = TILES.used; break;
      case STONE: img = TILES.stone; break;
      case CLOUD: drawCloudTile(tx, ty); continue;
      case STUMP: img = tileAt(tx, ty - 1) === STUMP ? TILES.stump : TILES.stumpTop; break;
      case GATE: img = TILES.gate; break;
    }
    let oy = 0;
    if (t === GATE && G.gateT < 24) oy = -(1 - G.gateT / 24) * 13 * T; for (const b of G.bumps) if (b.tx === tx && b.ty === ty) oy = -Math.sin(b.t / 10 * Math.PI) * 5;
    ctx.drawImage(img, tx * T, ty * T + oy);
  }
  // platforms
  for (const p of L.plats) {
    if (p.x > cam + VW || p.x + p.w < cam) continue;
    const x = Math.round(p.x), y = Math.round(p.y);
    ctx.fillStyle = '#2b2540'; ctx.fillRect(x, y, p.w, p.h); ctx.fillStyle = '#ff9a3c'; ctx.fillRect(x + 1, y + 1, p.w - 2, p.h - 2);
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(x + 1, y + 1, p.w - 2, 2);
    ctx.fillStyle = '#c0392b'; for (let i = 4; i < p.w - 4; i += 8) ctx.fillRect(x + i, y + 4, 4, 2);
  }
  // stars
  for (const s of L.stars) if (!s.got && s.x > cam - 10 && s.x < cam + VW + 10) {
    drawStar(s.x, s.y + Math.sin(G.frame * 0.08 + s.x) * 1.5, 7, G.frame * 0.06 + s.x * 0.02, 1, true);
    if ((G.frame + s.x) % 90 < 8) { ctx.fillStyle = '#fff'; const k = (G.frame + s.x) % 90; ctx.fillRect(s.x + 4, s.y - 7 + k * 0.2, 2, 2); }
  }
  for (const q of G.pops) drawStar(q.x, q.y, 6, G.frame * 0.4);
  // enemies
  for (const e of L.enemies) {
    if (e.x > cam + VW + 30 || e.x < cam - 40) continue;
    const img = IMG[e.kind], m = MINIONS[e.kind];
    let f = e.state === 'dead' ? 3 : e.state === 'taunt' ? 2 : ((e.t >> 3) % 2);
    if (e.knocked) f = 2;
    if (e.spin) { ctx.save(); const cx = e.x + e.w / 2, cy = e.y + e.h / 2; ctx.translate(cx, cy); ctx.rotate(e.t * e.spin); ctx.translate(-cx, -cy); drawFrame(img, f, 24, m.fh || 32, cx, e.y + e.h, false); ctx.restore(); continue; }
    drawFrame(img, f, 24, m.fh || 32, e.x + e.w / 2, e.y + e.h + 1, e.dir < 0 && !(e.kind === 'banana' && f === 2), 1, e.state === 'dead' && e.t > 25 ? 0.5 : 1);
  }
  // boss
  const b = G.boss;
  if (b) {
    let f;
    // (the sheet's own hurt frame is a pale ghost, which looked like a white flash over the gum machine)
    if (b.state === 'hurt' || b.state === 'dying') f = 0;
    else if (b.state === 'attack' && b.t >= 12) f = 6;
    else if (Math.abs(b.vx) > 0.1) f = 2 + ((b.anim / 6 | 0) % 4);
    else f = (G.frame >> 5) % 2;
    const wobble = b.state === 'hurt' && b.t < 30 ? Math.round(Math.sin(b.t * 1.3) * 2) : 0;
    drawFrame(IMG[b.kind], f, 32, BOSSES[b.kind].fh || 48, b.x + b.w / 2 + wobble, b.y + b.h + 3, b.dir < 0 && !(f === 6 && b.kind === 'boss_red_hair'), BOSS_SCALE, b.state === 'dying' ? Math.max(0, 1 - b.t / 110) : 1);
    if (b.state === 'hurt' && b.t < 40) for (let i = 0; i < 3; i++) { const a = G.frame * 0.15 + i * 2.1; drawStar(b.x + b.w / 2 + Math.cos(a) * 11, b.y - 4 + Math.sin(a) * 4, 3.5, 0); }
    if (b.gummed > 0 && b.state !== 'dying') { drawGumBlob(b.x + b.w / 2, b.y + 4, 8); ctx.fillStyle = '#ff8fc0'; ctx.fillRect(b.x + 4, b.y + 8, 3, 6 + (G.frame % 40) / 8); }
  }
  // projectiles
  for (const q of G.projs) {
    if (q.kind === 'gum') { drawGumBlob(q.x + 7, q.y + 7, 8); continue; }
    if (q.kind === 'ha') {
      ctx.fillStyle = '#2b2540'; ctx.fillRect(Math.round(q.x), Math.round(q.y), q.w, q.h); ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(q.x) + 1, Math.round(q.y) + 1, q.w - 2, q.h - 2);
      ctx.fillStyle = '#2b2540'; ctx.font = 'bold 9px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('HA!', q.x + q.w / 2, q.y + q.h / 2 + 1);
    } else {
      const cx = q.x + 5, cy = q.y + 5, r = 5 + Math.sin(G.frame * 0.5) * 1;
      ctx.fillStyle = 'rgba(200,120,255,.45)'; ctx.beginPath(); ctx.arc(cx, cy, r + 2, 0, 7); ctx.fill();
      drawStar(cx, cy, r, G.frame * 0.2);
    }
  }
  // trophy
  if (G.trophy) {
    const tr = G.trophy, cx = tr.x + 12, cy = tr.y + 12;
    ctx.fillStyle = `rgba(255,230,120,${0.3 + 0.15 * Math.sin(G.frame * 0.1)})`; ctx.beginPath(); ctx.arc(cx, cy, 20, 0, 7); ctx.fill();
    drawStar(cx, cy + Math.sin(G.frame * 0.08) * 2, 13, G.frame * 0.05);
    if (tr.landed && !G.littlies) text('GRAB THE STAR!', cx, tr.y - 22, { align: 'center', size: 9, color: '#ffd23f' });
  }
  // player
  const o = G.outro;
  if (!o || o.phase === 'arrive' || o.phase === 'walk' || o.phase === 'hop') drawPlayer();
  if (G.jet && G.jet.phase !== 'on') drawJetPack(G.jet.x, G.jet.y, true); // swooshing in or away
  if (G.ride && G.ride.phase !== 'hop' && G.ride.phase !== 'out') drawSeatTub();
  if (o) {
    for (const c of o.cars) drawPodCar(c.x, c.y - (o.phase === 'drive' ? Math.abs(Math.sin(G.frame * 0.4 + c.x)) * 2 : 0), c.id, 1);
    if (!G.littlies && o.phase === 'arrive' && o.cars[0].x >= o.cars[0].tx) text('Hop in!', o.cars[0].x, o.cars[0].y - 60, { size: 10, align: 'center', color: '#ffd23f' });
  }
  // particles & texts
  for (const q of G.parts) { ctx.fillStyle = q.color; ctx.globalAlpha = Math.min(1, q.life / 20); ctx.fillRect(q.x | 0, q.y | 0, q.size, q.size); }
  ctx.globalAlpha = 1;
  for (const q of G.texts) text(q.text, q.x, q.y, { align: 'center', size: 8, color: q.color });
  ctx.restore();
  ctx.restore();
  drawHUD();
}
// a sloped piece of ground and the tile under it: one-pixel slices of the world's grass tile that follow the ramp
function rampTile(L, tx, ty) {
  const top = (ty - 1) * T, a = Math.round(L.floor[tx] - top), b = Math.round(L.floor[tx + 1] - top), key = `ramp_${L.biome}_${a}_${b}`;
  return TILES[key] || (TILES[key] = mk(T, T * 2, g => {
    for (let i = 0; i < T; i++) { const y = Math.round(a + (b - a) * (i + 0.5) / T);
      g.drawImage(TILES['dirt_' + L.biome], i, 0, 1, T, i, T, 1, T);
      g.drawImage(TILES['grass_' + L.biome], i, 0, 1, T, i, y, 1, T); }
  }));
}
function drawCloudTile(tx, ty) {
  const x = tx * T, y = ty * T + Math.sin(G.frame * 0.05 + tx * 0.3) * 0.8;
  const L = tileAt(tx - 1, ty) !== CLOUD, Rr = tileAt(tx + 1, ty) !== CLOUD;
  const puff = (g, pad) => { g.beginPath();
    g.arc(x + 4, y + 5, 5 + pad, 0, 7); g.arc(x + 12, y + 5, 5 + pad, 0, 7); g.arc(x + 8, y + 3, 5.5 + pad, 0, 7);
    g.rect(x + (L ? 2 : -1) - pad, y + 4, (L ? 14 : 17) - (Rr ? 2 : 0) + 2 * pad - (L ? 0 : 0), 6 + pad); g.fill(); };
  ctx.fillStyle = 'rgba(43,37,64,.25)'; ctx.fillRect(x + 1, y + 11, 14, 3);      // shadow underneath
  ctx.fillStyle = '#2b2540'; puff(ctx, 1);                                     // outline
  ctx.fillStyle = '#ffffff'; puff(ctx, 0);
  ctx.fillStyle = '#bfe0ff'; ctx.fillRect(x + (L ? 2 : 0), y + 8, 16 - (L ? 2 : 0) - (Rr ? 2 : 0), 2);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 6, y + 1, 3, 1);
}
// jet pack centred on x, y: red nose, silver tank, little fins and (when boosting) a flame
function drawJetPack(x, y, fire) {
  x = Math.round(x); y = Math.round(y);
  const box = (c, a, b, w, h) => { ctx.fillStyle = c; ctx.fillRect(x + a, y + b, w, h); };
  if (fire) { const n = 5 + (G.frame >> 1) % 3 * 2; box('#ff7a2c', -3, 7, 6, n); box('#ffd23f', -2, 7, 4, n - 2); box('#fff6c2', -1, 7, 2, n - 4); }
  box('#2b2540', -5, -7, 10, 14); box('#2b2540', -3, -10, 6, 3); box('#2b2540', -7, 2, 14, 5);
  box('#e8483b', -2, -9, 4, 2); box('#e8483b', -4, -7, 8, 3); box('#cfd3e6', -4, -4, 8, 9); box('#ffffff', -3, -4, 2, 8);
  box('#ffd23f', -4, -1, 8, 2); box('#e8483b', -6, 3, 2, 3); box('#e8483b', 4, 3, 2, 3); box('#5d5873', -3, 5, 6, 2);
}
function drawPlayer() {
  const p = G.player, hero = G.hero;
  if (state === 'play' && !G.littlies && p.inv > 0 && p.hurtT === 0 && (G.frame >> 2) % 2) return;
  let f;
  if (p.hurtT > 0) f = 7;
  else if (!p.onGround) f = 6;
  else if (Math.abs(p.vx) > 0.15) f = 2 + ((p.anim / 7 | 0) % 4);
  else f = (G.frame >> 5) % 2;
  if (G.jet && G.jet.phase === 'on') { const s = jetSpot(p); drawJetPack(s.x, s.y, G.jet.fire); } // behind the hero
  drawFrame(IMG[hero.id], f, 24, 32, p.x + p.w / 2, p.y + p.h + (hero.h < 28 ? 0 : 1) + (32 - 32), (p.whackT ? p.whackDir : p.facing) < 0);
  if (G.littlies && !G.L.farm && state !== 'ride' && state !== 'outro') drawHockeyStick(p);
}
// a small pink field hockey stick: carried with its hooked end near the ground, swung over and down when it whacks
function drawHockeyStick(p) {
  const dir = p.whackT ? p.whackDir : p.facing, t = p.whackT, REST = 2.25; // angle of the shaft: 0 = straight up, 1.57 = straight ahead
  const a = !t ? REST : t <= WHACK_HIT ? -0.7 + 2.5 * t / WHACK_HIT : Math.min(REST, 1.8 + Math.max(0, t - 12) * 0.05);
  ctx.save(); ctx.translate(Math.round(p.x + p.w / 2) + dir * 5, Math.round(p.y + p.h) - 11); ctx.scale(dir, 1);
  if (t >= WHACK_HIT - 3 && t <= WHACK_HIT + 5) { // whoosh
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 20, -1.6, 0.1); ctx.stroke(); }
  ctx.rotate(a); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const line = (color, w, path) => { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath(); path(); ctx.stroke(); };
  const stick = () => { ctx.moveTo(0, 4); ctx.lineTo(0, -13); ctx.arc(-3.5, -13, 3.5, 0, Math.PI, true); }; // shaft, then the J-shaped hook
  line('#2b2540', 5, stick); line('#ff5fa8', 3, stick);
  line('#ffd0e6', 1, () => { ctx.moveTo(0.5, -3); ctx.lineTo(0.5, -12); }); // shine
  line('#ffffff', 3, () => { ctx.moveTo(0, 4); ctx.lineTo(0, 0); });         // grip
  ctx.restore();
}
function fmtTime(fr) { const s = Math.floor(fr / 60); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
function drawStarCount() {
  // star counter: big and bouncy
  const pulse = G.starPulse > 0 ? 1 + Math.sin(G.starPulse / 14 * Math.PI) * 0.35 : 1;
  ctx.fillStyle = 'rgba(43,37,64,.7)'; ctx.beginPath(); const pw = 38 + String(totalStars()).length * 9; ctx.roundRect ? ctx.roundRect(4, 4, pw, 24, 12) : ctx.rect(4, 4, pw, 24); ctx.fill();
  ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.save(); ctx.translate(17, 16); ctx.scale(pulse, pulse); drawStar(0, 0, 9, Math.sin(G.frame * 0.05) * 0.3, 1, true); ctx.restore();
  text(String(totalStars()), 31, 8, { size: 15, color: G.starPulse > 0 ? '#fff6c2' : '#ffd23f' });
}
function drawHUD() {
  const p = G.player;
  drawStarCount();
  if (!G.littlies) { // littlies can't get hurt, so no hearts or lives to count
    for (let i = 0; i < MAX_HEARTS; i++) drawHeart(8 + i * 16, 33, i < p.hearts);
    ctx.drawImage(IMG[G.hero.id], 0, 0, 24, 32, 6, 49, 12, 16);
    text('x ' + G.lives, 21, 53, { size: 10 });
  }
  if (!G.jetDone && !G.arena && !G.bossDone && p.x < bossCheckpointX()) { // how close the jet pack is
    drawJetPack(12, 80, false); text(Math.min(G.stars, JET_STARS) + '/' + JET_STARS, 22, 75, { size: 9, color: '#ffd23f' });
  }
  const rx = VW - (isTouch ? 60 : 8);
  text('LEVEL ' + G.run.level, rx, 7, { size: 11, align: 'right', color: '#8be06a' });
  if (!G.littlies) text(fmtTime(G.time), rx, 21, { size: 10, align: 'right' });
  if (!G.arena && !G.bossDone) {
    const w = 90, x = VW / 2 - w / 2, k = clamp(p.x / (G.L.arenaX * T), 0, 1);
    ctx.fillStyle = 'rgba(43,37,64,.6)'; ctx.fillRect(x, 10, w, 5); ctx.fillStyle = '#8be06a'; ctx.fillRect(x, 10, w * k, 5);
    ctx.fillStyle = '#fff'; ctx.fillRect(x + w * k - 1, 8, 3, 9);
    ctx.fillStyle = '#e8483b'; ctx.fillRect(x + w - 2, 7, 4, 11);
  }
  const b = G.boss;
  if (b) {
    const w = 140, x = VW / 2 - w / 2;
    text(BOSSES[b.kind].name, VW / 2, 6, { size: 10, align: 'center', color: '#ffd0f0' });
    ctx.fillStyle = '#2b2540'; ctx.fillRect(x - 1, 19, w + 2, 8); ctx.fillStyle = '#6d5f8f'; ctx.fillRect(x, 20, w, 6);
    ctx.fillStyle = '#e8483b'; ctx.fillRect(x, 20, w * Math.max(0, b.hp) / b.max, 6);
  }
  if (G.banner > 0 && b && !G.littlies) {
    const a = Math.min(1, G.banner / 30);
    ctx.globalAlpha = a; ctx.fillStyle = 'rgba(43,37,64,.75)'; ctx.fillRect(0, 84, VW, 62);
    text('BOSS BATTLE!', VW / 2, 90, { size: 18, align: 'center', color: '#ffd23f' });
    text('Jump on ' + BOSSES[b.kind].name + "'s head,", VW / 2, 114, { size: 9, align: 'center' });
    text('or jump on the gum shooter lever to fire gum!', VW / 2, 128, { size: 9, align: 'center', color: '#ff8fc0' });
    ctx.globalAlpha = 1;
  }
  const o = G.outro;
  if (o && !G.littlies && (o.phase === 'board' || o.phase === 'drive' || o.phase === 'done')) {
    text('LEVEL ' + G.run.level + ' COMPLETE!', VW / 2, 70, { size: 18, align: 'center', color: '#ffd23f' });
    if (o.phase !== 'board') text('gogogo!', VW / 2, 96, { size: 14, align: 'center', color: '#fff', font: '"Comic Sans MS", cursive' });
  }
  if (G.msg) text(G.msg.text, VW / 2, 60, { size: 13, align: 'center', color: '#8be06a' });
  if (G.time < 240 && !G.arena && !G.littlies) {
    text('Welcome to ' + biome().name + '!', VW / 2, 70, { size: 15, align: 'center', color: '#ffd23f' });
    text(G.run.level > 1 ? 'Level ' + G.run.level + ' - here we go!' : 'Collect the stars and reach the end!', VW / 2, 90, { size: 10, align: 'center' });
  }
}

// ---------------------------------------------------------------- shared story props (pod cars, gum shooter)
// x, y: middle of the wheels. The hero sits down inside: legs hidden by the car, head under the glass dome.
function drawPodCar(x, y, id, size = 1) {
  const s = size, seat = id === 'blueberry' ? 8 : FRUIT_IDS.includes(id) ? 5 : 3, // fruits are shorter, so they sit a bit higher
    dome = () => { ctx.beginPath(); ctx.ellipse(x, y - 11 * s, 20 * s, 28 * s, 0, Math.PI, 0); };
  ctx.fillStyle = 'rgba(170,220,255,.35)'; dome(); ctx.fill();
  if (id) drawFrame(IMG[id], 0, 24, 32, x, y - seat * s, false, s, ctx.globalAlpha);
  ctx.fillStyle = 'rgba(200,235,255,.18)'; dome(); ctx.fill();
  ctx.strokeStyle = '#2b2540'; ctx.lineWidth = 1.5; dome(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(x - 15 * s, y - 27 * s, 2 * s, 9 * s);
  ctx.fillStyle = '#2b2540'; ctx.fillRect(x - 21 * s, y - 13 * s, 42 * s, 13 * s);
  ctx.fillStyle = '#e8483b'; ctx.fillRect(x - 20 * s, y - 12 * s, 40 * s, 11 * s);
  ctx.fillStyle = '#ffd23f'; ctx.fillRect(x - 20 * s, y - 12 * s, 40 * s, 2 * s);
  for (const [r, c] of [[5, '#2b2540'], [2, '#9d97b8']]) { ctx.fillStyle = c; for (const wx of [-14, 0, 14]) { ctx.beginPath(); ctx.arc(x + wx * s, y, r * s, 0, 7); ctx.fill(); } }
}
function drawShooter(x, y, ang) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  for (let i = 0; i < 5; i++) { ctx.fillStyle = i % 2 ? '#fff' : '#e8483b'; ctx.beginPath(); ctx.moveTo(i * 8, -3 - i * 1.6); ctx.lineTo(i * 8 + 8, -3 - (i + 1) * 1.6); ctx.lineTo(i * 8 + 8, 3 + (i + 1) * 1.6); ctx.lineTo(i * 8, 3 + i * 1.6); ctx.fill(); }
  ctx.strokeStyle = '#2b2540'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, -3); ctx.lineTo(40, -11); ctx.lineTo(40, 11); ctx.lineTo(0, 3); ctx.closePath(); ctx.stroke();
  ctx.restore();
}
function drawGumBlob(x, y, r) { ctx.fillStyle = '#ff8fc0'; ctx.strokeStyle = '#c2457f'; ctx.lineWidth = 1.5; ctx.beginPath();
  for (let a = 0; a < Math.PI * 2; a += 0.4) ctx.lineTo(x + Math.cos(a) * r * (1 + 0.15 * Math.sin(a * 3)), y + Math.sin(a) * r * 0.8 * (1 + 0.15 * Math.cos(a * 4))); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(x - r * 0.4, y - r * 0.4, 3, 2); }
// the gum fatory machine in the boss arena
function drawSeatTub() { // front of the roof seat, drawn over the hero so they sit inside
  const x = G.machine.x, y = 13 * T - 52;
  ctx.fillStyle = '#e8483b'; ctx.fillRect(x + 6, y - SEAT_H, 30, SEAT_H);
  ctx.strokeStyle = '#2b2540'; ctx.lineWidth = 2; ctx.strokeRect(x + 6, y - SEAT_H, 30, SEAT_H);
  ctx.fillStyle = '#ffd23f'; ctx.fillRect(x + 9, y - SEAT_H + 4, 24, 2);
}
function drawMachine() {
  const m = G.machine, x = m.x, y = 13 * T - 6, ready = G.arena && G.boss && m.cd === 0;
  // seat hatch on the roof
  if (!G.ride) { ctx.fillStyle = '#e8483b'; ctx.fillRect(x + 6, y - 46 - SEAT_H, 30, SEAT_H); ctx.strokeStyle = '#2b2540'; ctx.lineWidth = 2; ctx.strokeRect(x + 6, y - 46 - SEAT_H, 30, SEAT_H); ctx.fillStyle = '#ffd23f'; ctx.fillRect(x + 9, y - 46 - SEAT_H + 4, 24, 2); }
  ctx.strokeStyle = '#2b2540'; ctx.lineWidth = 2;
  ctx.fillStyle = '#e6dd6a'; ctx.fillRect(x, y - 46, 70, 46); ctx.strokeRect(x, y - 46, 70, 46);
  ctx.fillStyle = '#cfc552'; ctx.fillRect(x + 1, y - 10, 68, 9);
  ctx.fillStyle = '#fff'; ctx.fillRect(x + 6, y - 40, 44, 22); ctx.strokeRect(x + 6, y - 40, 44, 22);
  ctx.fillStyle = '#2b2540'; ctx.font = 'bold 8px "Comic Sans MS", cursive'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('gum', x + 28, y - 34); ctx.fillText('fatory', x + 28, y - 24);
  ctx.fillStyle = '#8d5a2b'; ctx.fillRect(x + 54, y - 34, 10, 34); ctx.strokeRect(x + 54, y - 34, 10, 34);
  // cooldown gauge
  const k = G.arena && G.boss ? 1 - m.cd / MACHINE_CD : 1;
  ctx.fillStyle = '#2b2540'; ctx.fillRect(x + 6, y - 14, 44, 5); ctx.fillStyle = ready ? '#ff8fc0' : '#c2457f'; ctx.fillRect(x + 7, y - 13, 42 * k, 3);
  // wheels
  for (const wx of [x + 12, x + 35, x + 58]) {
    ctx.fillStyle = '#2b2540'; ctx.beginPath(); ctx.arc(wx, y, 7, 0, 7); ctx.fill();
    ctx.fillStyle = '#c9c3dd'; ctx.beginPath(); ctx.arc(wx, y, 4, 0, 7); ctx.fill();
    ctx.strokeStyle = '#2b2540'; ctx.lineWidth = 1.5; ctx.beginPath();
    for (let i = 0; i < 2; i++) { const a = m.spin + i * Math.PI / 2; ctx.moveTo(wx - Math.cos(a) * 4, y - Math.sin(a) * 4); ctx.lineTo(wx + Math.cos(a) * 4, y + Math.sin(a) * 4); }
    ctx.stroke();
  }
  drawShooter(x + 44, y - 46, -0.75);
  // lever (handle)
  const lv = leverRect(), down = m.press > 0;
  ctx.strokeStyle = '#2b2540'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + 70, y - 14); ctx.lineTo(lv.x + lv.w / 2, down ? lv.y + 8 : lv.y + 4); ctx.stroke();
  const glow = ready ? 0.5 + 0.5 * Math.sin(G.frame * 0.15) : 0;
  if (glow) { ctx.fillStyle = `rgba(255,143,192,${0.35 * glow})`; ctx.beginPath(); ctx.arc(lv.x + lv.w / 2, lv.y + 3, 16, 0, 7); ctx.fill(); }
  ctx.fillStyle = ready ? '#e8483b' : '#9a7b8a'; ctx.fillRect(lv.x, (down ? lv.y + 4 : lv.y), lv.w, 6); ctx.strokeStyle = '#2b2540'; ctx.lineWidth = 1.5; ctx.strokeRect(lv.x, (down ? lv.y + 4 : lv.y), lv.w, 6);
  if (!G.arena && !G.bossDone && state === 'play' && m.x === G.L.parkX && G.player.x > m.x - 160)
    text('HOP IN!', x + 21, y - 66 + Math.sin(G.frame * 0.2) * 2, { size: 9, align: 'center', color: '#ffd23f' });
  if (ready && !G.littlies && G.boss && G.boss.state !== 'intro') text('JUMP!', lv.x + lv.w / 2, lv.y - 16 + Math.sin(G.frame * 0.2) * 2, { size: 8, align: 'center', color: '#ff8fc0' });
}

// ================================================================ STORY CUTSCENE (by Elena)
const Story = (() => {
  // Elena's words, kept as she wrote them.
  const FRUITS = ['strawberry', 'watermelon', 'orange', 'pear', 'blueberry'];
  const scenes = [
    { dur: 330, lines: [[0, 'We are the crazy Friuts.'], [150, 'Ha Ha hehe']], draw: sceneHello },
    { dur: 520, lines: [[0, 'Hello we Love crazy and we are gowing to do somthing veeeeery crazy'], [200, 'now we well tell you the story lets go come on in the friutsegos heoo.'], [400, 'gogogo!']], draw: sceneCars },
    { dur: 640, lines: [[0, 'We Are here! hehe'], [110, 'We are in are Lab! we got a new gew shooter ready.'], [260, '"Lonch the gum." Said Pear'], [370, 'strabery let gow of the handel. up... up... up it went'], [520, 'and owno! it landid on limes head.']], draw: sceneLab },
    { dur: 420, lines: [[0, '"Emmmm... Sorry" said strabery.'], [120, 'Lime: "Uhh this is very sticky. eh hey guys did you do this?"'], [300, '"err yes we did! sorry"']], draw: sceneSticky },
    { dur: 200, lines: [[0, '']], draw: sceneTitle },
  ];
  let si = 0, t = 0, onDone = null;

  function start(done) {
    onDone = done; si = 0; t = 0; state = 'story';
    $('#story-ui').classList.remove('hidden');
    if (Sound.ac) Music.start('story');
  }
  function finish() {
    $('#story-ui').classList.add('hidden'); Music.stop();
    const d = onDone; onDone = null; if (d) d();
  }
  function next() { // jump to next caption or scene
    const s = scenes[si];
    const nextLine = s.lines.find(l => l[0] > t);
    if (nextLine) t = nextLine[0];
    else { si++; t = 0; if (si >= scenes.length) finish(); }
  }
  function skip() { finish(); }
  function update() { t++; if (t >= scenes[si].dur) { si++; t = 0; if (si >= scenes.length) finish(); } }
  function render() {
    if (si >= scenes.length) return;
    ctx.imageSmoothingEnabled = false;
    const s = scenes[si];
    s.draw(t);
    // caption
    let cur = null; for (const l of s.lines) if (l[0] <= t) cur = l;
    if (cur && cur[1]) {
      const chars = Math.floor((t - cur[0]) * 0.9);
      caption(cur[1].slice(0, chars));
    }
    text('Story by Elena', 8, VH - 14, { size: 8, color: '#ffe7a3' });
  }
  function caption(str) {
    ctx.font = 'bold 13px "Comic Sans MS", "Chalkboard SE", "Comic Neue", cursive';
    const maxW = VW - 40, words = str.split(' '), lines = [''];
    for (const w of words) { const tryL = lines[lines.length - 1] ? lines[lines.length - 1] + ' ' + w : w;
      if (ctx.measureText(tryL).width > maxW) lines.push(w); else lines[lines.length - 1] = tryL; }
    const h = lines.length * 17 + 12;
    ctx.fillStyle = 'rgba(255,253,245,.94)'; roundRect(12, 8, VW - 24, h, 10); ctx.fill();
    ctx.strokeStyle = '#2b2540'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#2b2540'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    lines.forEach((l, i) => ctx.fillText(l, 22, 15 + i * 17));
  }
  function roundRect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function bubble(x, y, str, alpha = 1) {
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.font = 'bold 11px "Comic Sans MS", "Chalkboard SE", cursive'; const w = ctx.measureText(str).width + 12;
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#2b2540'; ctx.lineWidth = 1.5;
    roundRect(x - w / 2, y - 18, w, 16, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 3, y - 3); ctx.lineTo(x, y + 3); ctx.lineTo(x + 3, y - 3); ctx.fill();
    ctx.fillStyle = '#2b2540'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(str, x, y - 10);
    ctx.restore();
  }
  function paper() { // crayon-paper backdrop
    ctx.fillStyle = '#fbf6ea'; ctx.fillRect(0, 0, VW, VH);
    ctx.strokeStyle = 'rgba(120,110,160,.5)'; ctx.lineWidth = 1.5; ctx.beginPath();
    const cx = VW / 2, cy = 170;
    for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.05) { const r = 150 + Math.sin(a * 22) * 5; ctx.lineTo(cx + Math.cos(a) * r * 1.35, cy + Math.sin(a) * r * 0.62); }
    ctx.stroke();
  }
  function ground(y) { ctx.fillStyle = '#8be06a'; ctx.fillRect(0, y, VW, VH - y); ctx.fillStyle = '#5cc43f'; ctx.fillRect(0, y, VW, 3); }

  function sceneHello(t) {
    paper();
    const n = FRUITS.length, gap = Math.min(70, (VW - 80) / (n - 1)), x0 = VW / 2 - gap * (n - 1) / 2;
    FRUITS.forEach((id, i) => {
      const x = x0 + i * gap, bounce = Math.abs(Math.sin((t + i * 9) * 0.12)) * (t > 150 ? 8 : 0);
      const f = t > 150 ? 6 : ((t >> 5) + i) % 2;
      drawFrame(IMG[id], f, 24, 32, x, 220 - bounce, false, 2);
      if (t > 40 + i * 18) bubble(x + 10, 220 - 66 - bounce, 'Hi');
    });
  }
  function sceneCars(t) {
    // sky + road
    const g = ctx.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, '#7ec8ff'); g.addColorStop(1, '#d6f0ff'); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
    ground(215); ctx.fillStyle = '#6d6a7a'; ctx.fillRect(0, 232, VW, 22); ctx.fillStyle = '#fff';
    for (let x = -((t * 3) % 40); x < VW; x += 40) ctx.fillRect(x, 242, 20, 2);
    const drive = t > 380 ? (t - 380) * 4 : 0;
    FRUITS.forEach((id, i) => {
      const x = 80 + i * ((VW - 140) / 4) + drive + Math.sin(t * 0.3 + i) * 1.5;
      const y = 238 + Math.abs(Math.sin(t * 0.25 + i)) * -2;
      drawPodCar(x, y, id, 1);
    });
    if (t > 400) text('gogogo!', VW / 2, 120, { size: 22, align: 'center', font: '"Comic Sans MS", cursive', color: '#ffd23f' });
  }
  function lab(x, y) {
    // main lab dome
    ctx.fillStyle = '#e6dd6a'; ctx.strokeStyle = '#2b2540'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 70); ctx.arc(x + 40, y - 70, 40, Math.PI, 0); ctx.lineTo(x + 80, y); ctx.closePath(); ctx.fill(); ctx.stroke();
    drawStar(x + 25, y - 55, 9, 0); drawStar(x + 55, y - 35, 8, 0); drawStar(x + 28, y - 22, 7, 0);
    text('Lab', x + 40, y - 98, { size: 11, align: 'center', font: '"Comic Sans MS", cursive' });
    // food building
    ctx.fillStyle = '#e6dd6a'; ctx.beginPath(); ctx.moveTo(x + 84, y); ctx.lineTo(x + 84, y - 34); ctx.arc(x + 99, y - 34, 15, Math.PI, 0); ctx.lineTo(x + 114, y); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.fillRect(x + 89, y - 36, 20, 12); ctx.fillStyle = '#2b2540'; ctx.font = 'bold 8px "Comic Sans MS", cursive'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('Food', x + 99, y - 30);
    // gum factory
    ctx.fillStyle = '#e6dd6a'; ctx.fillRect(x + 118, y - 48, 70, 48); ctx.strokeRect(x + 118, y - 48, 70, 48);
    ctx.fillStyle = '#fff'; ctx.fillRect(x + 124, y - 42, 58, 22); ctx.strokeRect(x + 124, y - 42, 58, 22);
    ctx.fillStyle = '#2b2540'; ctx.font = 'bold 8px "Comic Sans MS", cursive'; ctx.fillText('gum', x + 153, y - 36); ctx.fillText('fatory', x + 153, y - 26);
    ctx.fillStyle = '#5d5873'; ctx.fillRect(x - 4, y, 196, 8);
  }
  function sceneLab(t) {
    const g = ctx.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, '#7ec8ff'); g.addColorStop(1, '#d6f0ff'); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
    ground(226);
    const lx = Math.max(10, VW / 2 - 200);
    lab(lx, 226);
    const shX = lx + 175, shY = 166, ang = -0.6;
    drawShooter(shX, shY, ang);
    // handle + strawberry on the platform
    ctx.fillStyle = '#5d5873'; ctx.fillRect(shX - 30, 176, 30, 4);
    const pulled = t >= 370;
    ctx.strokeStyle = '#2b2540'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(shX - 12, 176); ctx.lineTo(shX - 12 + (pulled ? 8 : -6), 162); ctx.stroke();
    drawFrame(IMG.strawberry, pulled ? 6 : (t >> 5) % 2, 24, 32, shX - 22, 176, false, 1);
    // pear + others on the ground
    drawFrame(IMG.pear, t >= 260 && t < 370 ? 6 : (t >> 5) % 2, 24, 32, lx - 2 + 30, 226, false, 1);
    drawFrame(IMG.watermelon, (t >> 5) % 2, 24, 32, lx + 60 - 6, 236 + 8, false, 1);
    drawFrame(IMG.orange, (t >> 5) % 2, 24, 32, lx + 100, 244, true, 1);
    drawFrame(IMG.blueberry, (t >> 5) % 2, 24, 32, lx + 130, 244, true, 1);
    if (t >= 260 && t < 370) bubble(lx + 28, 188, 'Lonch the gum!');
    // Lime on the right
    const limeX = Math.min(VW - 40, shX + 230), limeY = 226;
    const landT = 520;
    drawFrame(IMG.green_blob, t >= landT ? 2 : (t >> 4) % 2, 24, 32, limeX, limeY, true, 1.5);
    // gum flight: up... up... up ... then lands
    if (t >= 380) {
      const k = Math.min(1, (t - 380) / (landT - 380));
      const sx0 = shX + Math.cos(ang) * 40, sy0 = shY + Math.sin(ang) * 40;
      // quadratic arc going way up and then down on Lime
      const cx = (sx0 + limeX) / 2, cy = -60;
      const ex = limeX, ey = limeY - 40;
      // pink trail
      ctx.strokeStyle = 'rgba(255,143,192,.75)'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath();
      for (let s = 0; s <= k; s += 0.02) { const a = (1 - s) * (1 - s), b = 2 * (1 - s) * s, c = s * s; ctx.lineTo(a * sx0 + b * cx + c * ex, a * sy0 + b * cy + c * ey); }
      ctx.stroke();
      const a = (1 - k) * (1 - k), b = 2 * (1 - k) * k, c = k * k;
      if (k < 1) drawGumBlob(a * sx0 + b * cx + c * ex, a * sy0 + b * cy + c * ey, 8);
      if (t < 470) text(t < 410 ? 'up...' : t < 440 ? 'up... up...' : 'up... up... up!', VW / 2, 95, { size: 14, align: 'center', font: '"Comic Sans MS", cursive' });
    }
    if (t >= landT) { drawGumBlob(limeX, limeY - 40, 16); text('SPLAT!', limeX - 10, limeY - 90, { size: 16, align: 'center', color: '#ff8fc0', font: '"Comic Sans MS", cursive' }); }
  }
  function sceneSticky(t) {
    const g = ctx.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, '#7ec8ff'); g.addColorStop(1, '#d6f0ff'); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
    ground(226);
    const limeX = VW - 110;
    drawFrame(IMG.green_blob, t >= 120 && t < 300 ? 2 : (t >> 4) % 2, 24, 32, limeX, 226, true, 3);
    drawGumBlob(limeX, 226 - 78 + Math.sin(t * 0.1) * 1.5, 26);
    // drips
    ctx.fillStyle = '#ff8fc0'; ctx.fillRect(limeX - 14, 226 - 64, 4, 10 + (t % 60) / 6); ctx.fillRect(limeX + 12, 226 - 64, 4, 6 + (t % 80) / 8);
    FRUITS.forEach((id, i) => {
      const x = 50 + i * 32, sheep = t >= 300;
      drawFrame(IMG[id], id === 'strawberry' && t < 120 ? 7 : sheep ? 7 : (t >> 5) % 2, 24, 32, x, 226, false, 1.5);
    });
    if (t < 120) bubble(50, 170, 'Sorry...');
  }
  function sceneTitle(t) {
    const g = ctx.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, '#5fb4f5'); g.addColorStop(1, '#c9ecff'); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
    ground(226);
    const s = Math.min(1, t / 30);
    ctx.save(); ctx.translate(VW / 2, 100); ctx.scale(s, s); ctx.rotate(-0.04);
    text('THE CRAZY FRUITS', 0, -16, { size: 30, align: 'center', color: '#ffd23f', shadow: '#e8483b', font: '"Trebuchet MS", sans-serif' });
    ctx.restore();
    FRUITS.forEach((id, i) => drawFrame(IMG[id], 6, 24, 32, VW / 2 - 100 + i * 50, 226 - Math.abs(Math.sin(t * 0.12 + i)) * 16, false, 1.5));
  }
  return { start, next, skip, update, render, get active() { return state === 'story'; } };
})();

// ---------------------------------------------------------------- loop
let last = 0, acc = 0;
// ---------------------------------------------------------------- driving game: drive the fruit car to the world you want
const Drive = (() => {
  const W = 1800, H = 1100, HX = 900, HY = 560, ROAD = 34, SHORE = 26;
  const GATES = [ // where each world is on the map; bx, by bends its road
    { id: 'meadow', short: 'Meadow', x: 270, y: 280, bx: 570, by: 240 },
    { id: 'snow',   short: 'Snow',   x: 900, y: 190, bx: 1030, by: 370 },
    { id: 'candy',  short: 'Candy',  x: 1530, y: 280, bx: 1230, by: 240 },
    { id: 'desert', short: 'Desert', x: 270, y: 900, bx: 540, by: 960 },
    { id: 'jungle', short: 'Jungle', x: 1530, y: 900, bx: 1260, by: 960 },
    { id: 'farm',   short: 'Zoo',    x: 900, y: 905, bx: 820, by: 730 }, // after the worlds: the fruit traffic only uses the first 5 roads
    { id: 'kart',   short: 'Karts',  x: 285, y: 590, bx: 590, by: 640 },
  ];
  const STEPS = 48, dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
  for (const g of GATES) { g.road = [];
    for (let i = 0; i <= STEPS; i++) { const t = i / STEPS, u = 1 - t; g.road.push({ x: u * u * HX + 2 * u * t * g.bx + t * t * g.x, y: u * u * HY + 2 * u * t * g.by + t * t * g.y }); } }
  const roadPts = GATES.flatMap(g => g.road);
  const roadGap = (x, y) => { let m = dist(x, y, HX, HY) - 60; for (const p of roadPts) m = Math.min(m, dist(x, y, p.x, p.y)); return m; };
  const KEYS = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd' };
  const held = {}; let ptr = null, D = null, map = null, trees = null;

  function buildMap() { // the ground, painted once
    trees = [];
    map = mk(W, H, g => {
      g.fillStyle = '#4fa8f0'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#f4d98f'; g.beginPath(); g.roundRect ? g.roundRect(10, 10, W - 20, H - 20, 90) : g.rect(10, 10, W - 20, H - 20); g.fill();
      g.fillStyle = '#7fd05c'; g.beginPath(); g.roundRect ? g.roundRect(24, 24, W - 48, H - 48, 80) : g.rect(24, 24, W - 48, H - 48); g.fill();
      for (let i = 0; i < 900; i++) { g.fillStyle = i % 2 ? '#6fc04e' : '#92dd6e'; g.fillRect(40 + hash(i) * (W - 80), 40 + hash(i + 2000) * (H - 80), 4, 2); }
      for (const q of GATES) { const B = BIOMES[q.id];
        for (const [k, c] of [[1, B.top[1]], [0.95, B.top[0]]]) { g.fillStyle = c; g.beginPath(); g.ellipse(q.x, q.y, 205 * k, 150 * k, 0, 0, 7); g.fill(); }
        for (let i = 0; i < 70; i++) { const a = hash(i + q.x) * 7, r = Math.sqrt(hash(i + q.y + 99)); g.fillStyle = i % 2 ? B.top[2] : B.top[1]; g.fillRect(q.x + Math.cos(a) * r * 185, q.y + Math.sin(a) * r * 132, 4, 2); }
      }
      const path = q => { g.beginPath(); q.road.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); };
      g.lineCap = 'round'; g.lineJoin = 'round';
      for (const [w, c, r] of [[74, '#5d5873', 92], [66, '#8c86a8', 88]]) {
        g.strokeStyle = g.fillStyle = c; g.lineWidth = w; for (const q of GATES) { path(q); g.stroke(); }
        g.beginPath(); g.arc(HX, HY, r, 0, 7); g.fill();
      }
      g.setLineDash([16, 14]); g.lineCap = 'butt'; g.strokeStyle = '#fff6c2'; g.lineWidth = 3; for (const q of GATES) { path(q); g.stroke(); }
      g.setLineDash([]); g.fillStyle = '#8c86a8'; g.beginPath(); g.arc(HX, HY, 84, 0, 7); g.fill();
      g.fillStyle = '#5d5873'; g.beginPath(); g.arc(HX, HY, 36, 0, 7); g.fill(); g.fillStyle = '#5cc43f'; g.beginPath(); g.arc(HX, HY, 32, 0, 7); g.fill();
    });
    for (const q of GATES) for (let i = 0; i < 34; i++) { // each world's own trees
      const a = hash(i * 3 + q.x) * 7, r = 0.35 + hash(i * 7 + q.y) * 0.6, x = q.x + Math.cos(a) * r * 190, y = q.y + Math.sin(a) * r * 135;
      if (dist(x, y, q.x, q.y) > 62 && roadGap(x, y) > 56 && y > 50) trees.push({ x, y, B: BIOMES[q.id], r: 11 + hash(i + 5) * 6, i });
    }
    for (let i = 0; i < 90; i++) { const x = 70 + hash(i + 300) * (W - 140), y = 80 + hash(i + 700) * (H - 140);
      if (roadGap(x, y) > 62 && GATES.every(q => dist(x, y * 1.35, q.x, q.y * 1.35) > 225)) trees.push({ x, y, B: BIOMES.meadow, r: 9 + hash(i) * 6, i }); }
  }

  function start(run) {
    if (!map) buildMap();
    run = Object.assign({ level: 1, stars: 0, lives: START_LIVES, squashed: 0 }, run);
    const from = GATES.find(g => g.id === (run.from || run.prevBiome));
    // the zoo and the kart tracks stay open, so start far enough back that its gate doesn't pull the car straight in again
    const p = !from ? { x: HX, y: HY + 62 } : from.id === 'farm' || from.id === 'kart' ? from.road[STEPS - 22] : from.road[STEPS - 10];
    delete run.from;
    D = { run, t: 0, phase: 'drive', pt: 0, to: null, msg: null, parts: [], boost: 0, wet: 0, honk: 0, onRoad: true,
      car: { x: p.x, y: p.y, vx: 0, vy: 0, dir: from && from.x < HX ? 1 : from ? -1 : 1 }, stars: [], pads: [], puddles: [], cones: [], cars: [] };
    for (const g of GATES) {
      [7, 11, 15, 20, 25, 29, 34, 38].forEach((k, i) => { const q = g.road[k]; D.stars.push({ x: q.x + (i % 2 ? 14 : -14), y: q.y + (i % 2 ? 10 : -10) }); });
      const a = g.road[17], b = g.road[18]; D.pads.push({ x: a.x, y: a.y, a: Math.atan2(b.y - a.y, b.x - a.x) });
      const c = g.road[29]; D.cones.push({ x: c.x + 24, y: c.y + 16 }, { x: c.x - 24, y: c.y - 16 });
      const w = g.road[23]; D.puddles.push({ x: w.x + 10, y: w.y + 12 });
    }
    FRUIT_IDS.filter(id => id !== settings.hero).slice(0, 4).forEach((id, i) => D.cars.push({ id, g: GATES[(i * 2 + 1) % 5], k: 10 + i * 8, d: 1, turn: 0, lane: 13, x: 0, y: 0, flip: false, bump: 0 }));
    for (const k in held) held[k] = false; ptr = null; moveCars(); camera(true);
  }
  function camera(snap) {
    const c = D.car, tx = clamp(c.x + c.vx * 22 - VW / 2, 0, W - VW), ty = clamp(c.y - 14 + c.vy * 16 - VH / 2, 0, H - VH);
    if (snap) { D.cx = tx; D.cy = ty; } else { D.cx += (tx - D.cx) * 0.1; D.cy += (ty - D.cy) * 0.1; }
    D.cx = clamp(D.cx, 0, W - VW);
  }
  // friendly fruit traffic: out along a road, turn round, back to the middle, round the roundabout and off down another road
  const RING = 68; for (const g of GATES) { g.k0 = g.road.findIndex(p => dist(p.x, p.y, HX, HY) >= RING); g.angle = Math.atan2(g.road[g.k0].y - HY, g.road[g.k0].x - HX); g.ring = dist(g.road[g.k0].x, g.road[g.k0].y, HX, HY); }
  function moveCars() {
    for (const o of D.cars) {
      const go = o.bump < 60, wasX = o.x; if (o.bump > 0) o.bump--;
      let x, y, side = 0;
      if (o.turn > 0) { // on the roundabout, always the same way round
        if (go) o.turn = Math.max(0, o.turn - 0.019);
        const a = o.g.angle - o.turn, r = o.g.ring + (o.ringFrom - o.g.ring) * (o.turn / o.turnAll); x = HX + Math.cos(a) * r; y = HY + Math.sin(a) * r;
        if (!o.turn) { o.k = o.g.k0; o.d = 1; }
      } else {
        if (go) o.k += o.d * 0.085;
        if (o.k > STEPS - 8) { o.k = STEPS - 8; o.d = -1; }
        if (o.k < o.g.k0) { const next = GATES[(GATES.indexOf(o.g) + 2) % 5]; o.k = o.g.k0; o.turn = ((next.angle - o.g.angle) % 6.2832 + 6.2832) % 6.2832; o.turnAll = o.turn; o.ringFrom = o.g.ring; o.g = next; x = o.px; y = o.py; }
        else { const i = Math.floor(o.k), f = o.k - i, a = o.g.road[i], b = o.g.road[Math.min(STEPS, i + 1)]; x = a.x + (b.x - a.x) * f; y = a.y + (b.y - a.y) * f; side = o.d * 13; }
      }
      o.px = x; o.py = y; o.lane += clamp(side - o.lane, -0.5, 0.5); // change lanes smoothly
      o.x = x; o.y = y + o.lane; if (wasX && Math.abs(o.x - wasX) > 0.1) o.flip = o.x < wasX;
    }
  }
  const puff = (x, y, color, n, spd) => { for (let i = 0; i < n; i++) { const a = Math.random() * 7, s = Math.random() * spd; D.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 0.6, life: 26, color }); } };
  function steer() { // unit direction from the keys, or towards the finger / mouse
    let x = (held.r ? 1 : 0) - (held.l ? 1 : 0), y = (held.d ? 1 : 0) - (held.u ? 1 : 0);
    if (!x && !y && ptr) { x = ptr.x + D.cx - D.car.x; y = ptr.y + D.cy - (D.car.y - 12); if (Math.hypot(x, y) < 14) return [0, 0]; }
    const l = Math.hypot(x, y); return l ? [x / l, y / l] : [0, 0];
  }
  function update() {
    const c = D.car; D.t++;
    for (const q of D.parts) { q.x += q.vx; q.y += q.vy; q.vy += 0.06; q.life--; } D.parts = D.parts.filter(q => q.life > 0);
    if (D.msg && --D.msg.t <= 0) D.msg = null;
    moveCars();
    if (D.phase === 'enter') { // roll through the gate, then the level starts
      D.pt++; c.x += (D.to.x - c.x) * 0.12; c.y += (D.to.y - c.y) * 0.12; camera();
      if (D.pt % 6 === 0) puff(D.to.x + (Math.random() * 60 - 30), D.to.y - 40, ['#ffd23f', '#ff6fa8', '#7ec8ff'][D.pt % 3], 5, 2);
      if (D.pt > 70) startGame(null, D.run, D.to.id);
      return;
    }
    const [dx, dy] = steer(); D.onRoad = roadGap(c.x, c.y) < ROAD + 4;
    const pull = D.boost > 0 ? 0.26 : D.onRoad ? 0.15 : 0.1; if (D.boost > 0) D.boost--; if (D.wet > 0) D.wet--;
    c.vx = (c.vx + dx * pull) * 0.95; c.vy = (c.vy + dy * pull) * 0.95;
    if (Math.abs(dx) > 0.25) c.dir = Math.sign(dx);
    c.x = clamp(c.x + c.vx, SHORE + 24, W - SHORE - 24); c.y = clamp(c.y + c.vy, SHORE + 44, H - SHORE - 10);
    const speed = Math.hypot(c.vx, c.vy);
    if (speed > 1 && D.t % 5 === 0) D.parts.push({ x: c.x - c.dir * 20, y: c.y, vx: -c.vx * 0.2, vy: -0.4, life: 18, color: D.boost > 0 ? '#ff9a3c' : D.onRoad ? '#d9d4e8' : '#a8e08a' });
    if (speed > 0.6 && D.t % 9 === 0) Sound.note(60 + speed * 16, 0.12, 'sawtooth', 0.025);
    const push = (x, y, r) => { const d = dist(c.x, c.y, x, y) || 1; if (d >= r) return false; const nx = (c.x - x) / d, ny = (c.y - y) / d; c.x = x + nx * r; c.y = y + ny * r; c.vx = nx * 1.4; c.vy = ny * 1.4; return true; };
    if (push(HX, HY, 46)) { // the star statue in the middle: slide around it, never get stuck
      const nx = (c.x - HX) / 46, ny = (c.y - HY) / 46, along = -ny * dx + nx * dy, s = (Math.abs(along) > 0.1 ? Math.sign(along) : 1) * 2;
      c.vx = -ny * s; c.vy = nx * s;
    }
    for (const s of D.stars) if (!s.got && dist(s.x, s.y, c.x, c.y - 10) < 24) {
      s.got = true; Sound.star(); puff(s.x, s.y, '#ffd23f', 6, 2);
      if (++D.run.stars % 50 === 0 && !settings.littlies) { D.run.lives++; Sound.oneUp(); D.msg = { text: '1 UP!', t: 90 }; }
    }
    for (const p of D.pads) if (D.boost < 20 && dist(p.x, p.y, c.x, c.y) < 26) { D.boost = 45; Sound.boost(); }
    for (const p of D.puddles) if (!D.wet && speed > 0.8 && dist(p.x, p.y, c.x, c.y) < 24) { D.wet = 40; Sound.splash(); puff(c.x, c.y, '#7ec8ff', 16, 3); }
    for (const k of D.cones) { if (k.hit) { if (k.life > 0) { k.life--; k.x += k.vx; k.y += k.vy; k.vy += 0.2; k.a += 0.3; } }
      else if (dist(k.x, k.y, c.x, c.y) < 22) { k.hit = true; k.life = 50; k.vx = c.vx * 1.3; k.vy = -4; k.a = 0; Sound.bump(); } }
    if (D.honk > 0) D.honk--;
    // bumped cars beep, then let you through so they never block the road
    for (const o of D.cars) if (o.bump <= 0 && push(o.x, o.y, 32)) { o.bump = 110; if (!D.honk) { D.honk = 40; Sound.honk(); } }
    for (const g of GATES) {
      if (g.id === D.run.prevBiome) { if (push(g.x, g.y, 44)) D.msg = { text: 'You just played there! Pick another world.', t: 120 }; }
      else if (dist(g.x, g.y, c.x, c.y) < 130 && dist(g.x, g.y, c.x, c.y) >= 48) { const d = dist(g.x, g.y, c.x, c.y); c.vx += (g.x - c.x) / d * 0.07; c.vy += (g.y - c.y) / d * 0.07; } // near misses get a gentle pull in
      else if (dist(g.x, g.y, c.x, c.y) < 48) { D.phase = 'enter'; D.pt = 0; D.to = g; D.msg = { text: BIOMES[g.id].name + '!', t: 200 }; Sound.win(); Music.stop(); return; }
    }
    camera();
  }

  function drawGate(g) {
    const B = BIOMES[g.id], shut = g.id === D.run.prevBiome, x = g.x, y = g.y + 6;
    for (const s of [-1, 1]) { ctx.fillStyle = '#2b2540'; ctx.fillRect(x + s * 36 - 7, y - 62, 14, 64); ctx.fillStyle = B.leaf[1]; ctx.fillRect(x + s * 36 - 5, y - 60, 10, 60); ctx.fillStyle = B.top[2]; ctx.fillRect(x + s * 36 - 5, y - 60, 3, 60); }
    ctx.fillStyle = '#2b2540'; ctx.fillRect(x - 58, y - 86, 116, 26); ctx.fillStyle = shut ? '#8c86a8' : '#e8483b'; ctx.fillRect(x - 56, y - 84, 112, 22);
    text(B.name, x, y - 79, { size: 11, align: 'center', color: '#fff' });
    if (shut) { ctx.fillStyle = '#2b2540'; ctx.fillRect(x - 32, y - 30, 64, 12); for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#fff' : '#e8483b'; ctx.fillRect(x - 30 + i * 10, y - 28, 10, 8); } text('DONE!', x, y - 50, { size: 11, align: 'center', color: '#8be06a' }); }
    else { const b = Math.sin(D.t * 0.12) * 4; ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#2b2540'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 11, y - 108 + b); ctx.lineTo(x + 11, y - 108 + b); ctx.lineTo(x, y - 93 + b); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  }
  function drawCar(x, y, id, dir) { ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.fillStyle = 'rgba(43,37,64,.25)'; ctx.beginPath(); ctx.ellipse(0, 5, 24, 5, 0, 0, 7); ctx.fill(); if (dir < 0) ctx.scale(-1, 1); drawPodCar(0, 0, id); ctx.restore(); }
  function render() {
    const cx = Math.round(D.cx), cy = Math.round(D.cy), c = D.car, seen = o => o.x > cx - 70 && o.x < cx + VW + 70 && o.y > cy - 30 && o.y < cy + VH + 120;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.drawImage(map, cx, cy, VW, VH, 0, 0, VW, VH);
    ctx.save(); ctx.translate(-cx, -cy);
    for (const p of D.puddles) { ctx.fillStyle = '#5fb4f0'; ctx.beginPath(); ctx.ellipse(p.x, p.y, 22, 11, 0, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(p.x - 10, p.y - 4, 8, 2); }
    for (const p of D.pads) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = '#e8483b'; ctx.fillRect(-22, -20, 44, 40); ctx.fillStyle = (D.t >> 3) % 2 ? '#ffd23f' : '#fff6c2';
      for (const o of [-14, 0, 14]) for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * (o - 6), -12); ctx.lineTo(s * (o + 2), 0); ctx.lineTo(s * (o - 6), 12); ctx.lineTo(s * (o - 2), 12); ctx.lineTo(s * (o + 6), 0); ctx.lineTo(s * (o - 2), -12); if (s > 0) ctx.fill(); } ctx.restore(); }
    for (const s of D.stars) if (!s.got && seen(s)) drawStar(s.x, s.y + Math.sin(D.t * 0.08 + s.x) * 2, 8, D.t * 0.05 + s.x, 1, true);
    // everything that stands up, drawn from back to front
    const things = trees.filter(seen).map(t => ({ y: t.y, f: () => drawFarTree(t.B, t.x, t.y - 6, t.r, t.i) }));
    for (const g of GATES) if (seen(g)) { things.push({ y: g.y - 4, f: () => drawGate(g) }); if (g.id === 'farm') things.push({ y: g.y - 20, f: () => Farm.drawBarn(g.x + 112, g.y - 20, 0.6) }); if (g.id === 'kart') things.push({ y: g.y - 10, f: () => Kart.drawStand(g.x - 100, g.y - 10) }); }
    for (const k of D.cones) if (!k.hit || k.life > 0) things.push({ y: k.y, f: () => { ctx.save(); ctx.translate(k.x, k.y); ctx.rotate(k.a || 0); ctx.fillStyle = '#ff7a2c'; ctx.beginPath(); ctx.moveTo(-7, 4); ctx.lineTo(0, -14); ctx.lineTo(7, 4); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(-4, -5, 8, 3); ctx.restore(); } });
    for (const o of D.cars) things.push({ y: o.y, f: () => { drawCar(o.x, o.y - (o.bump > 80 ? Math.sin((110 - o.bump) / 30 * Math.PI) * 14 : 0), o.id, o.flip ? -1 : 1); if (o.bump > 60) text('BEEP!', o.x, o.y - 52, { size: 8, align: 'center', color: '#ffd23f' }); } });
    things.push({ y: HY + 10, f: () => { ctx.fillStyle = '#9d97b8'; ctx.fillRect(HX - 10, HY - 12, 20, 20); drawStar(HX, HY - 30, 20, 0, 1, true); } });
    const bob = Math.hypot(c.vx, c.vy) > 0.5 ? Math.abs(Math.sin(D.t * 0.4)) * 1.5 : 0, sink = D.phase === 'enter' ? clamp((D.pt - 35) / 30, 0, 1) : 0;
    things.push({ y: c.y, f: () => { ctx.globalAlpha = 1 - sink; drawCar(c.x, c.y - bob, settings.hero, c.dir); ctx.globalAlpha = 1; } });
    things.sort((a, b) => a.y - b.y).forEach(o => o.f());
    for (const q of D.parts) { ctx.globalAlpha = Math.min(1, q.life / 14); ctx.fillStyle = q.color; ctx.fillRect(q.x | 0, q.y | 0, 3, 3); } ctx.globalAlpha = 1;
    ctx.restore();
    // signs at the edge of the screen point to every world you can't see yet
    if (D.phase === 'drive') for (const g of GATES) {
      if (g.id === D.run.prevBiome) continue;
      const sx = g.x - cx, sy = g.y - 40 - cy; if (sx > 10 && sx < VW - 10 && sy > 10 && sy < VH) continue;
      const mx = VW / 2, my = VH / 2, k = Math.min((VW / 2 - 40) / Math.abs(sx - mx || 1), (VH / 2 - 44) / Math.abs(sy - my || 1)), x = mx + (sx - mx) * k, y = my + (sy - my) * k, a = Math.atan2(sy - my, sx - mx);
      ctx.fillStyle = 'rgba(43,37,64,.8)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x - 27, y - 9, 54, 18, 9) : ctx.rect(x - 27, y - 9, 54, 18); ctx.fill();
      ctx.save(); ctx.translate(x + Math.cos(a) * 33, y + Math.sin(a) * 17); ctx.rotate(a); ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.moveTo(-4, -6); ctx.lineTo(6, 0); ctx.lineTo(-4, 6); ctx.fill(); ctx.restore();
      text(g.short, x, y - 5, { size: 10, align: 'center', color: BIOMES[g.id].top[2] });
    }
    ctx.fillStyle = 'rgba(43,37,64,.7)'; ctx.beginPath(); const n = String(D.run.stars); ctx.roundRect ? ctx.roundRect(4, 4, 38 + n.length * 9, 24, 12) : ctx.rect(4, 4, 38 + n.length * 9, 24); ctx.fill();
    drawStar(17, 16, 9, 0); text(n, 31, 8, { size: 15, color: '#ffd23f' });
    text('LEVEL ' + D.run.level, VW - (isTouch ? 60 : 8), 7, { size: 11, align: 'right', color: '#8be06a' });
    if (D.msg) text(D.msg.text, VW / 2, D.phase === 'enter' ? 62 : VH - 30, { size: D.phase === 'enter' ? 20 : 12, align: 'center', color: '#ffd23f' });
    else if (D.t < 420 && !(settings.littlies && D.run.level > 1)) { text('Drive to the world you want!', VW / 2, VH - 34, { size: 13, align: 'center', color: '#ffd23f' });
      text(isTouch ? 'Hold your finger where you want to go' : 'Arrow keys, or hold the mouse where you want to go', VW / 2, VH - 16, { size: 9, align: 'center' }); }
    if (sink > 0) { ctx.fillStyle = `rgba(43,37,64,${sink})`; ctx.fillRect(0, 0, VW, VH); }
  }
  return { start, update, render,
    key(code, down) { const k = KEYS[code]; if (!k) return false; held[k] = down; return true; },
    point(e, move) { if (move && (!ptr || ptr.id !== e.pointerId)) return; const r = canvas.getBoundingClientRect(); ptr = { id: e.pointerId, x: (e.clientX - r.left) * VW / r.width, y: (e.clientY - r.top) * VH / r.height }; },
    unpoint(e) { if (ptr && ptr.id === e.pointerId) ptr = null; },
    release() { for (const k in held) held[k] = false; ptr = null; },
    get data() { return D; }, GATES };
})();

// ---------------------------------------------------------------- farmyard petting zoo: a calm little level with nothing to fight
// Spin the wheel for some food, carry it to the animal that likes it, pet everyone, ride the horses, and leave at the right-hand end.
const Farm = (() => {
  const W = 115, GY = 13 * T, WHEEL = 620, WHEEL_R = 50, EXIT = 1746, CAR = 1796; // W in tiles, the rest in px
  const SPIN = 140, EAT = 45, SPIT = 60, HAPPY = 70, PET = 55;                   // how long things take, in frames
  // what each kind of animal eats, and how it is built: r = how near counts as next to it, top = height, mouth = [ahead, up]
  const KINDS = {
    chicken: { food: 'corn',   says: 'Cluck!', r: 26, top: 25, mouth: [11, 17], colors: ['#ffffff', '#c9783c'] },
    duck:    { food: 'peas',   says: 'Quack!', r: 28, top: 24, mouth: [14, 14], colors: ['#fff3b8', '#a8845c'] },
    horse:   { food: 'carrot', says: 'Neigh!', r: 40, top: 56, mouth: [31, 38], colors: ['#b5693a', '#ece2d4'] },
    sheep:   { food: 'turnip', says: 'Baa!',   r: 34, top: 34, mouth: [21, 17], colors: ['#fffaf0', '#8f8494'] },
    pig:     { food: 'apple',  says: 'Oink!',  r: 34, top: 30, mouth: [21, 14], colors: ['#ffaec4', '#f08fae'] },
    cow:     { food: 'hay',    says: 'Moo!',   r: 40, top: 46, mouth: [29, 26], colors: ['#ffffff', '#b8743f'] },
  };
  const FOODS = Object.values(KINDS).map(k => k.food);
  const BITS = { corn: '#ffd23f', peas: '#6cc456', carrot: '#ff8a2c', turnip: '#b06fc8', apple: '#e8483b', hay: '#e8b84a' }; // crumbs and splats
  const SLICES = ['#fff1a8', '#7ec8ff', '#ffc7e4', '#8be06a', '#fff6e0', '#b48cff'];
  const PENS = [['chicken', 170, 290], ['duck', 375, 505], ['horse', 765, 935], ['sheep', 1060, 1190], ['pig', 1290, 1420], ['cow', 1515, 1655]]; // where they wander
  const PAD = 34, IN = 8; // the rails are PAD px further out; animals in a pen stand IN px further back than the path
  const BACK = 33;    // height of a horse's back
  const RIDE_SPD = 3.2;
  let F = null;

  function level() {
    const grid = new Uint8Array(W * ROWS).fill(GROUND, 13 * W);
    return { grid, stride: W, W, farm: true, biome: 'farm', stars: [], enemies: [], plats: [], cps: [], decor: [], camMax: W * T, parkX: 0 };
  }
  function start() {
    F = { food: null, lastFood: null, wheel: { a: -Math.PI / 2, t: 0 }, drop: null, ride: null, animals: [], fed: {}, hearts: [], blobs: [],
      splat: null, pet: null, leave: null, show: null };
    for (const [kind, x0, x1] of PENS) for (const i of [0, 1]) { // two of each, with half the pen each so they don't stand on top of one another
      const w = (x1 - x0) / 2, from = x0 + i * w;
      F.animals.push({ kind, k: KINDS[kind], color: KINDS[kind].colors[i], x: from + w * 0.5, x0: from + i * w * 0.4, x1: from + w * (0.6 + i * 0.4), dir: i ? -1 : 1, state: 'idle', t: 40 + i * 70, walk: 0, jumpedOff: false, back: IN, pen: [x0 - PAD, x1 + PAD] });
    }
  }

  // ---- what the button does right now: { do: 'spin' | 'feed' | 'pet', animal } or null
  const heroX = () => G.player.x + G.player.w / 2;
  const faceY = () => G.player.y + 9;
  function target() {
    if (F.leave || F.pet || F.wheel.t || F.drop) return null;
    const x = heroX(), near = a => Math.abs(a.x - x);
    const animal = F.animals.filter(a => a !== F.ride && near(a) < a.k.r && (a.state === 'idle' || a.state === 'walk')).sort((a, b) => near(a) - near(b))[0]
      || (F.ride && F.ride.state === 'idle' ? F.ride : null);
    const wheel = Math.abs(x - WHEEL) < WHEEL_R ? { do: 'spin' } : null, other = animal && { do: F.food ? 'feed' : 'pet', animal };
    return F.food && animal !== F.ride ? other || wheel : wheel || other;
  }
  function act() {
    const go = target(), p = G.player; if (!go) return;
    if (go.do === 'spin') {
      const w = F.wheel, S = Math.PI * 2 / FOODS.length;
      F.food = null;
      F.lastFood = w.food = FOODS.filter(f => f !== F.lastFood)[Math.floor(Math.random() * (FOODS.length - (F.lastFood ? 1 : 0)))];
      // stop with that slice under the pointer at the top (a little off centre looks more real), after 4 or 5 turns
      const stop = -Math.PI / 2 - FOODS.indexOf(w.food) * S + (Math.random() - 0.5) * S * 0.6;
      w.from = w.a; w.to = stop + Math.ceil((w.a - stop) / (Math.PI * 2) + 4) * Math.PI * 2; w.t = 1;
      Sound.boost();
      return;
    }
    const a = go.animal; a.t = 0;
    if (a !== F.ride) { p.facing = a.x >= heroX() ? 1 : -1; a.dir = -p.facing; }
    if (go.do === 'feed') { a.state = 'eat'; a.food = F.food; F.food = null; }
    else { a.state = 'pet'; F.pet = { a, t: 0 }; voice(a); }
  }

  const n = (...a) => Sound.note(...a), at = s => Sound.ac ? Sound.ac.currentTime + s : 0;
  function voice(a) {
    floatText(a.x, GY - a.k.top - 14, a.k.says, '#fff6c2');
    switch (a.kind) {
      case 'chicken': for (const s of [0, 0.13, 0.26]) n(620, 0.08, 'square', 0.1, at(s), s === 0.26 ? 400 : -150); break;
      case 'duck': for (const s of [0, 0.2]) n(420, 0.15, 'sawtooth', 0.14, at(s), -160); break;
      case 'horse': for (let i = 0; i < 7; i++) n(900 - i * 70, 0.1, 'sawtooth', 0.09, at(i * 0.08), i % 2 ? -120 : 120); break;
      case 'sheep': for (let i = 0; i < 7; i++) n(i % 2 ? 330 : 370, 0.08, 'sawtooth', 0.1, at(i * 0.07)); break;
      case 'pig': for (const s of [0, 0.18]) n(170, 0.14, 'sawtooth', 0.2, at(s), 140); break;
      case 'cow': n(175, 0.9, 'sawtooth', 0.16, 0, -65); n(88, 0.9, 'triangle', 0.25, 0, -25); break;
    }
  }
  const raspberry = () => { for (let i = 0; i < 9; i++) n(i % 2 ? 95 : 130, 0.05, 'sawtooth', 0.22, at(i * 0.045)); };
  const heart = a => F.hearts.push({ x: a.x + (Math.random() - 0.5) * 26, y: GY - a.k.top - 2, t: 0 });
  const mouth = a => ({ x: a.x + a.dir * a.k.mouth[0], y: GY - a.back - a.k.mouth[1] });

  // ---- update
  function update() {
    G.time++;
    if (F.show) { updateShow(); return; }
    if (F.leave) { updateFx(); updateHearts(); updateLeave(); return; } // last: it ends with G gone
    F.ride ? updateRiding() : updateWalking();
    updateWheel(); updateAnimals(); updateBlobs(); updateHearts();
    if (F.pet && ++F.pet.t >= PET) F.pet = null;
    if (F.splat && ++F.splat.t > 170) F.splat = null;
    if (G.starPulse > 0) G.starPulse--;
    updateFx(); updateCamera();
    if (heroX() > EXIT) { F.leave = { t: 0, x: G.player.x, y: G.player.y, car: CAR, v: 0 }; F.ride = null; F.food = null; F.splat = null; F.drop = null; F.blobs = []; Sound.jump(); }
  }
  function updateWalking() {
    const p = G.player;
    updatePlayer();
    if (p.onGround) for (const a of F.animals) a.jumpedOff = false;
    if (p.vy <= 0) return;
    // land on a horse's back to ride it (close enough counts, to make it easy)
    const h = F.animals.find(a => a.kind === 'horse' && !a.jumpedOff && Math.abs(a.x - heroX()) < 30 && p.prevBottom <= GY - BACK + 6 && p.y + p.h >= GY - BACK - 16);
    if (!h) return;
    F.ride = h; h.dir = p.facing; if (h.state === 'walk') h.state = 'idle';
    p.vy = 0; p.vx *= 0.5; voice(h); for (let i = 0; i < 3; i++) heart(h);
  }
  function updateRiding() {
    const p = G.player, h = F.ride, ax = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (input.jumpBuf > 0) input.jumpBuf--;
    if (input.jumpBuf > 0) { // jump off again
      F.ride = null; h.jumpedOff = true; h.t = 0; // it trots home to its pen by itself
      input.jumpBuf = 0; p.vy = JUMPV * 0.75; p.vx = p.facing * 2; p.onGround = false; p.coyote = 0; p.jumping = false; Sound.jump(); return;
    }
    if (ax) { p.vx = clamp(p.vx + ax * 0.16, -RIDE_SPD, RIDE_SPD); p.facing = ax; if (h.state === 'idle') h.dir = ax; }
    else p.vx = Math.abs(p.vx) < 0.15 ? 0 : p.vx - Math.sign(p.vx) * 0.15;
    if (h.state !== 'idle') p.vx = 0; // stand still to eat and be petted
    if (moveX(p, p.vx)) p.vx = 0;
    const was = h.walk; h.walk += Math.abs(p.vx); h.x = heroX();
    if (Math.floor(h.walk / 26) !== Math.floor(was / 26)) n(Math.floor(h.walk / 26) % 2 ? 900 : 700, 0.04, 'triangle', 0.22);
    p.y = GY - h.back - BACK - p.h + 9 - Math.abs(Math.sin(h.walk * 0.1)) * 3; p.vy = 0; p.onGround = true; p.prevBottom = p.y + p.h;
    if (p.hurtT > 0) p.hurtT--;
  }
  function updateWheel() {
    const w = F.wheel, p = G.player;
    if (w.t) {
      const S = Math.PI * 2 / FOODS.length, slice = () => Math.floor(w.a / S + 0.5), was = slice(), k = Math.min(1, w.t++ / SPIN);
      w.a = w.from + (w.to - w.from) * (1 - Math.pow(1 - k, 3));
      if (slice() !== was) n(1250, 0.03, 'square', 0.08);
      if (k >= 1) { w.t = 0; w.a %= Math.PI * 2; F.drop = { food: w.food, t: 0 }; Sound.check(); burst(WHEEL, GY - 16, '#ffd23f', 12, 2); }
    }
    const d = F.drop; if (!d) return;
    const k = clamp((++d.t - 24) / 34, 0, 1); // pops out of the hatch, then hops into the hero's hands
    d.x = WHEEL + (heroX() + p.facing * 10 - WHEEL) * k;
    d.y = GY - 14 + (p.y + p.h - 12 - (GY - 14)) * k - Math.sin(k * Math.PI) * 46 - Math.sin(Math.min(1, d.t / 24) * Math.PI) * 10;
    if (k >= 1) { F.food = d.food; F.drop = null; Sound.star(); }
  }
  function updateAnimals() {
    for (const a of F.animals) {
      a.t++;
      const home = a.x > a.pen[0] + 12 && a.x < a.pen[1] - 12, in_ = a !== F.ride && home ? IN : 0; a.back += clamp(in_ - a.back, -0.5, 0.5); // horses can come out onto the path
      const near = Math.abs(a.x - heroX()) < 46;
      if (a.state === 'idle') {
        if (a === F.ride) continue;
        if (near) { a.dir = heroX() >= a.x ? 1 : -1; a.t = Math.min(a.t, 60); } // look at the hero
        else if (a.t > 130) { a.state = 'walk'; a.t = 0; a.to = a.x0 + Math.random() * (a.x1 - a.x0); a.dir = a.to > a.x ? 1 : -1; }
      } else if (a.state === 'walk') {
        a.x += a.dir * (home ? 0.35 : 1.5); a.walk += home ? 0.6 : 1.2;
        if (near || (a.to - a.x) * a.dir <= 0) { a.state = 'idle'; a.t = Math.random() * 60; }
      } else if (a.state === 'eat') {
        const m = mouth(a);
        if (a.t % 11 === 5) { n(260, 0.05, 'square', 0.12, 0, -120); burst(m.x, m.y, BITS[a.food], 3, 1); }
        if (a.t < EAT) continue;
        a.t = 0;
        if (a.food === a.k.food) {
          a.state = 'happy'; voice(a); Sound.oneUp(); for (let i = 0; i < 6; i++) heart(a);
          if (!F.fed[a.kind]) { F.fed[a.kind] = true; for (let i = 0; i < 3; i++) { addStar(a.x, GY - a.k.top - 20); G.pops.push({ x: a.x + (i - 1) * 16, y: GY - a.k.top - 6, vy: -4.5, life: 34 }); } }
        } else { // yuck!
          a.state = 'spit'; raspberry(); floatText(a.x, GY - a.k.top - 14, 'BLEH!', '#ff8fc0');
          for (let i = 0; i < 9; i++) F.blobs.push({ x0: m.x, y0: m.y, t: -i * 2, big: 2 + i % 3, dx: (i * 5 % 9) - 4, dy: (i * 7 % 9) - 4, color: BITS[a.food] });
        }
      } else {
        if (a.state === 'pet' && a.t % 11 === 1) heart(a);
        if (a.t >= { spit: SPIT, happy: HAPPY, pet: PET }[a.state]) { a.state = 'idle'; a.t = 0; }
      }
    }
  }
  function updateBlobs() { // the spat-out food always finds the hero's face
    for (const b of F.blobs) {
      const k = clamp(++b.t / 16, 0, 1);
      b.x = b.x0 + (heroX() + b.dx - b.x0) * k; b.y = b.y0 + (faceY() + b.dy - b.y0) * k - Math.sin(k * Math.PI) * 12;
      if (k < 1) continue;
      if (!F.splat || F.splat.t > 20) { F.splat = { color: b.color, t: 0 }; G.player.hurtT = 26; Sound.splash(); }
      burst(b.x, b.y, b.color, 2, 1.5); b.done = true;
    }
    F.blobs = F.blobs.filter(b => !b.done);
  }
  function updateHearts() { for (const h of F.hearts) { h.t++; h.y -= 0.7; } F.hearts = F.hearts.filter(h => h.t < 60); }
  function updateLeave() { // hop in the pod car and drive off
    const l = F.leave, p = G.player; l.t++;
    if (l.t <= 34) { const k = l.t / 34; p.x = l.x + (CAR - p.w / 2 - l.x) * k; p.y = l.y + (GY - 8 - p.h - l.y) * k - Math.sin(k * Math.PI) * 40; p.onGround = false; p.facing = 1; updateCamera(); return; }
    if (l.t === 35) { burst(CAR, GY - 24, '#ffd23f', 12, 2); Sound.win(); Music.stop(); }
    if (l.t > 55) { l.v = Math.min(6, l.v + 0.1); l.car += l.v; }
    if (l.t > 125) startDrive(Object.assign({}, G.run, { stars: totalStars(), lives: G.lives, from: 'farm' }));
  }

  // ---- show jumping: get on a horse, press Go riding, and jump the course against the clock. Always the same course, so times can be compared.
  const TOP = 4, HOP = -6.8, FAULT = 4 * 60, START = 260, GAP = 340; // top speed, jump, time added for a knock-down (frames), start line, space between fences
  // h = how high to jump, w = how wide
  const FENCES = { cross: { h: 18, w: 8 }, upright: { h: 28, w: 8 }, brush: { h: 26, w: 12 }, gate: { h: 28, w: 8 }, oxer: { h: 28, w: 28 }, wall: { h: 30, w: 12 },
    water: { h: 3, w: 72 }, planks: { h: 30, w: 8 }, triple: { h: 32, w: 36 }, ditch: { h: 28, w: 24 } };
  // the last two are a double: only 250 px apart, so land, one stride, and jump again
  const COURSE = ['cross', 'upright', 'brush', 'gate', 'oxer', 'water', 'wall', 'planks', 'triple', 'ditch', 'upright', 'oxer'];
  const showBest = () => Number(localStorage.getItem('tcf-show-best')) || 0; // in frames
  const secs = t => (t / 60).toFixed(1);
  const clearFx = () => { G.parts = []; G.texts = []; G.pops = []; F.hearts = []; };

  function goRiding() {
    if (!F.ride || F.show || F.leave) return;
    let x = START; const fences = COURSE.map((type, i) => ({ type, ...FENCES[type], n: i + 1, x: x += i === COURSE.length - 1 ? 250 : i ? GAP : 300, down: 0, cleared: false }));
    F.show = { x: 90, y: 0, v: 0, vy: 0, walk: 0, t: 0, clock: 0, extra: 0, faults: 0, cheer: 0, fences, finish: x + 260, done: 0, cam: 0, fade: 20, held: false };
    F.blobs = []; F.splat = null; F.pet = null; if (F.ride.state !== 'idle') { F.ride.state = 'idle'; F.ride.t = 0; }
    G.player.vx = 0; G.player.hurtT = 0; input.jumpBuf = 0; clearFx(); Sound.check(); Music.start('gallop');
  }
  function endShow() { F.show = null; G.player.vx = 0; input.jumpBuf = 0; clearFx(); Music.start('farm'); }
  function updateShow() {
    const s = F.show, floor = () => GY - s.y; s.t++;
    if (s.fade > 0) s.fade--; if (s.cheer > 0) s.cheer--;
    // hold right to gallop, left to slow down
    const go = s.done ? 0.6 : input.right ? 1 : 0;
    if (input.left && !s.done) s.v = Math.max(0, s.v - 0.14); else s.v = s.v < TOP * go ? Math.min(TOP * go, s.v + 0.08) : Math.max(TOP * go, s.v - 0.04);
    const was = s.walk; s.x += s.v; s.walk += s.v;
    if (!s.y && Math.floor(s.walk / 34) !== Math.floor(was / 34)) { n(Math.floor(s.walk / 34) % 2 ? 900 : 700, 0.04, 'triangle', 0.22); burst(s.x - 14, GY, '#e8cf9a', 2, 1); }
    if (input.jumpBuf > 0) input.jumpBuf--;
    const next = s.fences.find(f => !f.down && !f.cleared), auto = G.littlies && next && s.v > 1 && next.x - s.x <= 19 * s.v && next.x > s.x; // littlies: the horse jumps by itself
    if (!s.y && !s.done && (input.jumpBuf > 0 || auto)) { s.vy = HOP; s.y = 0.01; s.held = !auto; input.jumpBuf = 0; Sound.jump(); }
    if (s.y > 0) {
      if (s.held && !input.jump && s.vy < -3) { s.vy = -3; s.held = false; } // a quick tap is a small hop
      s.vy += GRAV; s.y -= s.vy;
      if (s.y <= 0) { s.y = 0; s.vy = 0; n(90, 0.12, 'triangle', 0.3); burst(s.x + 8, GY, '#e8cf9a', 5, 1.4); }
    }
    for (const f of s.fences) {
      if (f.down) { f.down++; continue; }
      if (f.cleared) continue;
      const over = x => x > f.x - f.w / 2 && x < f.x + f.w / 2;
      if ((over(s.x + 13) || over(s.x - 11)) && s.y < f.h - (f.h > 6 ? 4 : 1)) { // knocked it down, or a hoof in the water
        f.down = 1; s.v *= 0.55;
        if (f.type === 'water') { Sound.splash(); burst(s.x, GY - 4, '#7ec8ff', 22, 3.5); } else { Sound.bump(); n(420, 0.07, 'square', 0.12, at(0.07), -150); n(330, 0.07, 'square', 0.12, at(0.17), -150); burst(f.x, GY - f.h, '#ffffff', 8, 2); }
        if (!G.littlies) { s.faults++; s.extra += FAULT; floatText(f.x, GY - 70, '+4 seconds', '#ff8a7a'); }
      } else if (s.x - 11 > f.x + f.w / 2) { f.cleared = true; s.cheer = 45; Sound.star(); burst(s.x, floor() - 20, '#ffd23f', 6, 1.6); }
    }
    if (!s.done) {
      if (s.x > START) s.clock++;
      if (s.x >= s.finish) {
        s.done = 1; s.total = s.clock + s.extra; s.cheer = 200; Sound.win(); Music.stop();
        const best = showBest(); s.record = !G.littlies && (!best || s.total < best); s.best = s.record ? s.total : best;
        if (s.record) localStorage.setItem('tcf-show-best', s.total);
        for (const c of ['#ffd23f', '#e8483b', '#8be06a', '#7ec8ff', '#ff6fa8']) burst(s.x + 20, GY - 60, c, 12, 3.5);
      }
    } else if (++s.done > (G.littlies ? 110 : 210)) { endShow(); return; } // over the line and back to the farm
    updateFx(); s.cam += (clamp(s.x - VW * 0.36, 0, s.finish + 420 - VW) - s.cam) * 0.2;
  }

  // Fences are drawn at a slant: the far end up and to the right, the near end down and to the left, and the horse goes between the two.
  const FAR = [14, -8], NEAR = [-14, 8];
  function pole(f, y, c1, c2, xo = 0, y2 = y) { // one striped pole, y high at the far end and y2 at the near end
    const k = f.down ? Math.min(1, f.down / 16) : 0, d = 1 - k * k, a = [FAR[0] + xo + k * 9, FAR[1] - y * d], b = [NEAR[0] + xo + k * 3, NEAR[1] - y2 * d - 1];
    ctx.lineCap = 'butt';
    for (const [w, c, from, to] of [[5, DARK, -0.03, 1.03], [3, c1, 0, 1], [3, c2, 0.2, 0.4], [3, c2, 0.6, 0.8]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath();
      ctx.moveTo(a[0] + (b[0] - a[0]) * from, a[1] + (b[1] - a[1]) * from); ctx.lineTo(a[0] + (b[0] - a[0]) * to, a[1] + (b[1] - a[1]) * to); ctx.stroke(); }
  }
  const slab = (y0, y1, c, xo = 0) => ['p', c, FAR[0] + xo, FAR[1] - y1, NEAR[0] + xo, NEAR[1] - y1, NEAR[0] + xo, NEAR[1] - y0, FAR[0] + xo, FAR[1] - y0]; // a flat board between two heights
  function pool(w) { const p = (x, d) => [x + FAR[0] * d, FAR[1] * d]; shapes([['p', '#4fa8f0', ...p(-w / 2, 1), ...p(w / 2, 1), ...p(w / 2, -1), ...p(-w / 2, -1)]]); for (let i = -w / 2 + 6; i < w / 2 - 6; i += 12) dot(i + Math.sin(G.frame * 0.08 + i) * 3, (i * 7 % 5) - 1, 7, 1, '#d4f0ff'); }
  function drawFence(f) {
    const k = f.down ? 1 - 0.75 * Math.min(1, f.down / 14) : 1, h = f.h * k, RED = '#e8483b', W_ = '#ffffff', BLUE = '#3f7fd0', GOLD = '#ffd23f';
    switch (f.type) {
      case 'cross': pole(f, 4, RED, W_, 0, 24); pole(f, 24, RED, W_, 0, 4); break;
      case 'upright': for (const y of [9, 18, 27]) pole(f, y, BLUE, W_); break;
      case 'brush': shapes([slab(0, h, '#3d9a2b', 4), slab(0, h - 3, '#5cc43f', -4), slab(0, 7, '#a8662f', -5)]); for (let i = 0; i < 9; i++) dot(-15 + i * 3.4, 5 - h - i * 2 + (i % 2) * 3, 2, 5, '#8be06a'); break;
      case 'gate': { shapes([slab(2, h, '#fffdf4')]); ctx.strokeStyle = '#8a8fa8'; ctx.lineWidth = 1.5; for (const y of [0.3, 0.55, 0.8]) { ctx.beginPath(); ctx.moveTo(FAR[0], FAR[1] - h * y); ctx.lineTo(NEAR[0], NEAR[1] - h * y); ctx.stroke(); } ctx.beginPath(); ctx.moveTo(FAR[0], FAR[1] - h); ctx.lineTo(NEAR[0], NEAR[1] - 2); ctx.stroke(); break; }
      case 'oxer': for (const y of [14, 27]) pole(f, y, '#8a3fb0', W_, 11); for (const y of [9, 18, 27]) pole(f, y, '#8a3fb0', W_, -11); break;
      case 'wall': { shapes([slab(0, h, '#a8442c', 5), slab(0, h, '#c4532f', -3), slab(h, h + 3, '#fff6e0', 5), slab(h, h + 3, '#fff6e0', -3)]); ctx.strokeStyle = '#7a2c16'; ctx.lineWidth = 1; for (let y = 6; y < h; y += 6) { ctx.beginPath(); ctx.moveTo(FAR[0] - 3, FAR[1] - y); ctx.lineTo(NEAR[0] - 3, NEAR[1] - y); ctx.stroke(); for (let i = 0; i < 3; i++) dot(-12 + i * 9 + (y / 6 % 2) * 4, 4 - y - i * 5 - (y / 6 % 2) * 2, 1, 6, '#7a2c16'); } break; }
      case 'water': pool(f.w); ctx.save(); ctx.translate(-f.w / 2, 0); shapes([slab(0, 7, '#3d9a2b')]); ctx.restore(); break;
      case 'planks': [[2, 10, '#ff6fa8'], [11, 19, GOLD], [20, 29, '#5fb4f0']].forEach(([a, b, c]) => shapes([slab(a * k, b * k, c)])); break;
      case 'triple': pole(f, 32, '#3f9a4a', GOLD, 15); pole(f, 22, '#3f9a4a', GOLD, 0); pole(f, 12, '#3f9a4a', GOLD, -15); break;
      case 'ditch': pool(f.w); for (const y of [16, 27]) pole(f, y, '#ff8a2c', W_); break;
    }
  }
  function drawStand(f, near) { // the upright at each end, with its flag: red on the right, white on the left
    if (f.type === 'water') { for (const x of [-f.w / 2, f.w / 2]) stick(x, 12); return; }
    for (const x of f.type === 'oxer' ? [-11, 11] : f.type === 'triple' ? [-15, 15] : [0]) stick(x, f.h + 9);
    function stick(xo, h) { const [x, y] = near ? NEAR : FAR; shapes([['b', x + xo - 2, y - h, 4, h, '#fff6e0'], ['b', x + xo - 5, y - 2, 10, 3, '#a8662f'], ['p', near ? '#e8483b' : '#ffffff', x + xo + 1, y - h - 9, x + xo + 11, y - h - 5, x + xo + 1, y - h - 1]]); }
  }
  function drawLine(x, label, color, near) { // start and finish: a post at each side with a banner above
    const h = 92; if (near) { shapes([['b', x - 20, GY + 10 - h, 5, h, color]]); return; }
    for (let i = 0; i < 8; i++) for (const j of [0, 1]) dot(x + 12 - i * 4 + j * 4, GY - 8 + i * 2.4, 4, 2.4, (i + j) % 2 ? '#fff' : DARK);
    shapes([['b', x + 15, GY - 8 - h, 5, h, color], ['b', x - 32, GY - h - 14, 64, 18, color]]); text(label, x, GY - h - 10, { size: 11, align: 'center' });
  }
  const CROWD = ['cow', 'sheep', 'pig', 'chicken', 'duck', 'pig', 'sheep', 'chicken'];
  function renderShow() {
    const s = F.show, cam = Math.round(s.cam), seen = x => x > cam - 90 && x < cam + VW + 90;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; drawSky(cam, false);
    ctx.save(); ctx.translate(-cam, 0);
    for (let i = Math.floor(cam / 210); i < (cam + VW) / 210 + 1; i++) { drawDecor({ x: i * 210 + 30, y: GY - 14, type: 'tree', v: 0 }); drawDecor({ x: i * 210 + 150, y: GY - 14, type: 'bush', v: 0 }); }
    // the farm animals have come to watch, and hop when a fence is cleared
    for (let i = Math.max(0, Math.floor(cam / 62) - 1); i < (cam + VW) / 62 + 1; i++) if (i % 5 !== 4) { const kind = CROWD[i % CROWD.length];
      ctx.save(); ctx.translate(i * 62 + 20, GY - 15 - (s.cheer ? Math.abs(Math.sin(s.cheer * 0.2 + i)) * 7 : 0)); ctx.scale(i * 62 > s.x ? -1 : 1, 1); DRAW[kind](KINDS[kind].colors[i % 2], 0, 0, { state: s.cheer ? 'happy' : 'idle' }); ctx.restore(); }
    for (const y of [-29, -21]) dot(cam, GY + y, VW, 3, '#ffffff'); for (let x = Math.floor(cam / 40) * 40; x < cam + VW; x += 40) dot(x, GY - 32, 4, 20, '#ffffff'); // white arena rail
    dot(cam, GY - 14, VW, VH, '#ecd29a'); dot(cam, GY - 14, VW, 2, '#fff0c4'); dot(cam, GY + 16, VW, VH, '#84cc4a'); dot(cam, GY + 16, VW, 2, '#5a9f34');
    for (let i = Math.floor(cam / 23); i < (cam + VW) / 23 + 1; i++) { dot(i * 23, GY - 9 + hash(i) * 22, 4, 1, '#d9b872'); dot(i * 23 + 9, GY + 22 + hash(i + 5) * 38, 4, 2, i % 2 ? '#b4e87a' : '#6cb43c'); }
    if (seen(START)) drawLine(START, 'START', '#3f9a4a'); if (seen(s.finish)) drawLine(s.finish, 'FINISH', '#e8483b');
    const each = fn => { for (const f of s.fences) if (seen(f.x)) { ctx.save(); ctx.translate(f.x, GY); fn(f); ctx.restore(); } };
    each(f => { drawStand(f, false); drawFence(f); });
    // the horse and rider, tipping up for take-off and down to land
    ctx.fillStyle = 'rgba(43,37,64,.2)'; ctx.beginPath(); ctx.ellipse(s.x, GY + 1, Math.max(8, 20 - s.y * 0.12), 3, 0, 0, 7); ctx.fill();
    const bob = s.y ? 0 : Math.abs(Math.sin(s.walk * 0.09)) * 3 * Math.min(1, s.v);
    ctx.save(); ctx.translate(Math.round(s.x), Math.round(GY - s.y - bob)); if (s.y) ctx.rotate(clamp(s.vy * 0.05, -0.32, 0.28)); else ctx.rotate(Math.sin(s.walk * 0.09) * 0.04);
    drawFrame(IMG[G.hero.id], s.done || s.y ? 6 : 0, 24, 32, 0, -BACK + 10, false);
    DRAW.horse(F.ride.color, s.y ? -2 : Math.sin(s.walk * 0.09), s.v > 0.2 && !s.y ? Math.sin(s.walk * 0.09) * 3.2 : 0, { state: s.done ? 'happy' : 'idle', tuck: s.y > 6 });
    ctx.restore();
    each(f => { drawStand(f, true); const [x, y] = NEAR; ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = DARK; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y + 9, 6, 0, 7); ctx.fill(); ctx.stroke(); text(String(f.n), x, y + 5, { size: 8, align: 'center' }); });
    if (seen(START)) drawLine(START, '', '#3f9a4a', true); if (seen(s.finish)) drawLine(s.finish, '', '#e8483b', true);
    drawFx(); ctx.restore();
    if (!G.littlies) showHud(s);
    const dark = Math.max(s.fade / 20, clamp((s.done - (G.littlies ? 85 : 185)) / 24, 0, 1)); if (dark > 0) { ctx.fillStyle = `rgba(43,37,64,${dark})`; ctx.fillRect(0, 0, VW, VH); }
  }
  function showHud(s) {
    if (!s.done) {
      ctx.fillStyle = 'rgba(43,37,64,.7)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(VW / 2 - 44, 4, 88, 26, 12) : ctx.rect(VW / 2 - 44, 4, 88, 26); ctx.fill();
      text(secs(s.clock + s.extra), VW / 2, 8, { size: 18, align: 'center', color: '#ffd23f' });
      text('JUMP ' + s.fences.filter(f => f.down || f.cleared).length + '/' + s.fences.length, 8, 9, { size: 11, color: '#8be06a' });
      const best = showBest(); if (best) text('BEST ' + secs(best), 8, 23, { size: 10 });
      if (s.x < START + 120) { text('Hold right to gallop, and jump the fences!', VW / 2, 42, { size: 13, align: 'center', color: '#ffd23f' }); text('Knock one down and 4 seconds are added to your time', VW / 2, 60, { size: 9, align: 'center' }); }
      return;
    }
    ctx.fillStyle = 'rgba(43,37,64,.8)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(VW / 2 - 130, 34, 260, 84, 14) : ctx.rect(VW / 2 - 130, 34, 260, 84); ctx.fill();
    text(s.faults ? 'You finished the course!' : 'CLEAR ROUND!', VW / 2, 42, { size: s.faults ? 14 : 18, align: 'center', color: '#8be06a' });
    text(secs(s.total) + ' seconds', VW / 2, 64, { size: 20, align: 'center', color: '#ffd23f' });
    text(s.faults ? s.faults + ' knocked down, +' + s.faults * 4 + ' seconds' : 'Every fence still standing', VW / 2, 88, { size: 9, align: 'center' });
    text(s.record ? 'NEW BEST TIME!' : 'Best time: ' + secs(s.best), VW / 2, 102, { size: 10, align: 'center', color: s.record ? '#ff8fc0' : '#fff' });
  }

  // ---- drawing
  const DARK = '#2b2540';
  // shapes with one dark outline round the lot: ['o', x, y, rx, ry, colour, turn] ovals, ['b', x, y, w, h, colour] boxes, ['p', colour, x, y, x, y...] polygons
  function shapes(list) {
    const path = s => { ctx.beginPath();
      if (s[0] === 'o') ctx.ellipse(s[1], s[2], s[3], s[4], s[6] || 0, 0, 7);
      else if (s[0] === 'b') ctx.rect(s[1], s[2], s[3], s[4]);
      else { for (let i = 2; i < s.length; i += 2) ctx.lineTo(s[i], s[i + 1]); ctx.closePath(); } };
    ctx.lineJoin = 'round'; ctx.strokeStyle = DARK; ctx.lineWidth = 2.4;
    for (const s of list) { path(s); ctx.stroke(); }
    for (const s of list) { path(s); ctx.fillStyle = s[0] === 'p' ? s[1] : s[5]; ctx.fill(); }
  }
  const dot = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
  function eye(x, y, a) {
    if (a.state === 'happy' || a.state === 'pet') { ctx.strokeStyle = DARK; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x + 0.5, y + 1.5, 1.8, Math.PI, 0); ctx.stroke(); }
    else if (a.state === 'spit') { dot(x - 1, y, 4, 1, DARK); }
    else dot(x, y, 2, 2.5, DARK);
  }
  // Every animal is drawn facing right with its feet at 0, 0. h = head movement (chewing, nodding), s = leg swing.
  const DRAW = {
    chicken(c, h, s, a) {
      shapes([['b', -3 + s, -5, 1.5, 5, '#ff9a3c'], ['b', 2 - s, -5, 1.5, 5, '#ff9a3c'], ['o', -8, -13, 3, 5, c, -0.5], ['o', 0, -10, 8, 6, c], ['p', '#ff9a3c', 9, -19 + h, 14, -17 + h, 9, -15 + h],
        ['o', 5, -22 + h, 2, 2, '#e8483b'], ['o', 8, -21 + h, 1.6, 1.6, '#e8483b'], ['o', 6, -16 + h, 4, 5, c]]);
      ctx.fillStyle = 'rgba(43,37,64,.15)'; ctx.beginPath(); ctx.ellipse(-1, -9, 4.5, 3, 0.3, 0, 7); ctx.fill(); dot(8, -13 + h, 2, 3, '#e8483b'); eye(6, -19 + h, a);
    },
    duck(c, h, s, a) {
      const mallard = c === KINDS.duck.colors[1], head = mallard ? '#2f8a5a' : c;
      shapes([['p', c, -7, -9, -14, -13, -9, -4], ['o', 0, -7, 9, 5.5, c], ['o', 7, -11 + h / 2, 3, 5, mallard ? '#ffffff' : c], ['p', '#ff9a3c', 11, -17 + h, 17, -15 + h, 11, -13 + h], ['o', 8, -16 + h, 4.5, 4.5, head]]);
      ctx.fillStyle = 'rgba(43,37,64,.18)'; ctx.beginPath(); ctx.ellipse(-2, -8, 5, 3, -0.2, 0, 7); ctx.fill(); if (mallard) dot(9, -19 + h, 3, 3.5, '#fff'); eye(9.5, -18.5 + h, a);
    },
    pig(c, h, s, a) {
      const d = '#e87a9c';
      ctx.strokeStyle = DARK; ctx.lineWidth = 3.4; const tail = () => { ctx.beginPath(); ctx.arc(-16, -17, 2.5, 0.5, 5.6); ctx.stroke(); }; tail(); ctx.strokeStyle = d; ctx.lineWidth = 1.5; tail();
      shapes([['b', -10 + s, -7, 4, 7, d], ['b', -4 - s, -7, 4, 7, c], ['b', 3 + s, -7, 4, 7, d], ['b', 8 - s, -7, 4, 7, c], ['o', -1, -14, 14, 9, c],
        ['p', d, 6, -20 + h, 6, -28 + h, 12, -23 + h], ['p', d, 13, -23 + h, 18, -27 + h, 17, -20 + h], ['o', 12, -16 + h, 7.5, 7.5, c], ['o', 18, -14 + h, 3, 4, d]]);
      dot(17, -15.5 + h, 1, 2.5, DARK); dot(19, -15.5 + h, 1, 2.5, DARK); eye(12, -19 + h, a);
    },
    sheep(c, h, s, a) {
      const f = c === KINDS.sheep.colors[0] ? '#6b5a66' : '#3f3644';
      shapes([['b', -9 + s, -8, 3, 8, f], ['b', -4 - s, -8, 3, 8, f], ['b', 3 + s, -8, 3, 8, f], ['b', 8 - s, -8, 3, 8, f],
        ['o', -11, -17, 6, 6, c], ['o', -6, -23, 6, 6, c], ['o', 2, -24, 7, 6, c], ['o', 9, -20, 6, 6, c], ['o', 7, -13, 6, 5, c], ['o', -5, -12, 8, 5, c], ['o', 0, -18, 10, 7, c],
        ['o', 10, -23 + h, 4, 2, f, 0.5], ['o', 16, -20 + h, 5, 6.5, f, -0.35], ['o', 14, -27 + h, 4.5, 3.5, c]]);
      ctx.strokeStyle = 'rgba(43,37,64,.22)'; ctx.lineWidth = 1; for (const [x, y] of [[-8, -18], [-1, -22], [5, -17], [-2, -14]]) { ctx.beginPath(); ctx.arc(x, y, 2.5, 0.3, 2.8); ctx.stroke(); }
      dot(15, -23 + h, 4, 4, '#fff'); eye(16.5, -22.5 + h, a);
    },
    cow(c, h, s, a) {
      const patch = c === KINDS.cow.colors[0] ? '#3c3850' : '#fff3e0';
      shapes([['b', -19, -31, 2, 15, c], ['o', -18, -15, 2, 3, patch], ['b', -14 + s, -14, 5, 14, c], ['b', -8 - s, -14, 5, 14, c], ['b', 6 + s, -14, 5, 14, c], ['b', 11 - s, -14, 5, 14, c], ['o', -3, -13, 5, 4, '#ff9fb8'],
        ['o', 0, -23, 18, 10, c], ['p', '#f4ecd8', 16, -40 + h, 14, -45 + h, 19, -41 + h], ['p', '#f4ecd8', 24, -41 + h, 28, -45 + h, 27, -39 + h], ['o', 13, -36 + h, 4, 2.3, patch, 0.3], ['o', 21, -34 + h, 7, 8, c], ['o', 25, -28 + h, 6, 4.5, '#ffb8c8']]);
      ctx.fillStyle = patch; for (const [x, y, rx, ry] of [[-8, -26, 6, 4.5], [5, -20, 5, 4], [18, -37 + h, 3, 3.5]]) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0.3, 0, 7); ctx.fill(); }
      dot(24, -29 + h, 1.5, 2, DARK); dot(28, -29 + h, 1.5, 2, DARK); eye(22, -36 + h, a);
    },
    horse(c, h, s, a) {
      const light = c === KINDS.horse.colors[1], mane = light ? '#c79a5a' : '#5c3417';
      s *= 1.6; const leg = a.tuck ? 11 : 19; // legs folded up over a jump
      shapes([['o', -21, -22, 3.5, 11, mane, 0.25], ['b', -15 + s, -19, 4, leg, c], ['b', -9 - s, -19, 4, leg, c], ['b', 7 + s, -19, 4, leg, c], ['b', 12 - s, -19, 4, leg, c],
        ['o', 0, -25, 18, 9, c], ['p', mane, 8, -34, 15, -53 + h, 20, -53 + h, 15, -32], ['p', c, 10, -30, 17, -51 + h, 25, -47 + h, 18, -22], ['p', c, 18, -50 + h, 20, -57 + h, 23, -50 + h], ['o', 24, -44 + h, 9, 5, c, 0.6]]);
      for (const x of [-15 + s, -9 - s, 7 + s, 12 - s]) dot(x, leg - 22, 4, 3, DARK);
      ctx.fillStyle = '#e8483b'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-9, -35, 16, 13, 3) : ctx.rect(-9, -35, 16, 13); ctx.fill(); dot(-9, -24, 16, 2, '#ffd23f'); dot(-7, -35, 12, 2, '#ff8a7a'); // saddle blanket: this one can be ridden
      dot(29, -40 + h, 1.5, 1.5, DARK); eye(22, -48 + h, a);
    },
  };
  function drawAnimal(a) {
    if (a.x < G.cam - 50 || a.x > G.cam + VW + 50) return;
    const walking = a.state === 'walk' || (a === F.ride && Math.abs(G.player.vx) > 0.2), nod = a.state === 'eat' ? Math.sin(a.t * 0.55) * 2 + 1 : a.state === 'spit' && a.t < 16 ? -3 : a.state === 'pet' ? Math.sin(a.t * 0.25) : Math.sin((G.frame + a.x0) * 0.04) * 0.6;
    const swim = a.kind === 'duck' && Math.abs(a.x - 440) < 74, hop = a.state === 'happy' ? Math.abs(Math.sin(a.t * 0.18)) * 9 : a === F.ride ? Math.abs(Math.sin(a.walk * 0.1)) * 3 : 0;
    ctx.save(); ctx.translate(Math.round(a.x), GY - a.back - hop + (swim ? 4 + Math.sin(G.frame * 0.06 + a.x0) : 0)); ctx.scale(a.dir, 1);
    DRAW[a.kind](a.color, nod, walking ? Math.sin(a.walk * (a === F.ride ? 0.12 : 0.35)) * 2.5 : 0, a);
    ctx.restore();
  }
  function drawFood(id, x, y, size = 1) {
    ctx.save(); ctx.translate(x, y); ctx.scale(size, size);
    const leaf = (x, y, r = 0) => ['o', x, y, 1.6, 4, '#4fae3a', r];
    if (id === 'corn') { shapes([['o', 0, -1, 3.6, 7, '#ffd23f'], ['o', -3, 4, 2, 5, '#5cc43f', -0.4], ['o', 3, 4, 2, 5, '#5cc43f', 0.4]]); for (let i = 0; i < 6; i++) dot(i % 2 ? 0.5 : -2, -6 + i * 1.4, 1.2, 1, '#e89a1c'); }
    else if (id === 'peas') { shapes([['o', 0, 0, 8, 3.8, '#4fae3a', -0.3]]); ctx.fillStyle = '#b8f08a'; for (const i of [-1, 0, 1]) { ctx.beginPath(); ctx.arc(i * 4, -i * 1.2, 2, 0, 7); ctx.fill(); } }
    else if (id === 'carrot') { shapes([leaf(-2, -7, -0.4), leaf(2, -7, 0.4), ['p', '#ff8a2c', -4, -4, 4, -4, 0, 8]]); dot(-2, -1, 3, 1, '#d9601a'); dot(0, 2, 2, 1, '#d9601a'); }
    else if (id === 'turnip') { shapes([leaf(-3, -7, -0.5), leaf(0, -8), leaf(3, -7, 0.5), ['p', '#fff', -2, 4, 2, 4, 0, 9], ['o', 0, 0, 6, 5, '#fff']]); ctx.fillStyle = '#b06fc8'; ctx.beginPath(); ctx.ellipse(0, 0, 6, 5, 0, Math.PI, 0); ctx.fill(); }
    else if (id === 'apple') { shapes([['b', -0.7, -8, 1.4, 4, '#7a4a22'], ['o', 3, -7, 3, 1.5, '#5cc43f', -0.4], ['o', -2.3, 0, 4, 5, '#e8483b'], ['o', 2.3, 0, 4, 5, '#e8483b']]); dot(-4, -3, 2, 2, '#ffb3a8'); }
    else { shapes([['b', -8, -5, 16, 11, '#e8b84a']]); for (let i = 0; i < 9; i++) dot(-7 + (i * 5) % 13, -4 + (i * 3) % 9, 3, 1, i % 2 ? '#fbe08a' : '#b98a2c'); dot(-4.5, -5, 1.6, 11, '#e8483b'); dot(3, -5, 1.6, 11, '#e8483b'); }
    ctx.restore();
  }
  function drawWheel() {
    const w = F.wheel, cy = GY - 74, S = Math.PI * 2 / FOODS.length;
    shapes([['p', '#a8662f', WHEEL - 8, cy, WHEEL + 8, cy, WHEEL + 34, GY, WHEEL + 24, GY, WHEEL, cy + 24, WHEEL - 24, GY, WHEEL - 34, GY], ['b', WHEEL - 19, GY - 24, 38, 24, '#e8483b'], ['b', WHEEL - 12, GY - 18, 24, 14, '#5c2016']]); // legs and the hatch the food pops out of
    ctx.save(); ctx.translate(WHEEL, cy);
    ctx.fillStyle = DARK; ctx.beginPath(); ctx.arc(0, 0, WHEEL_R + 5, 0, 7); ctx.fill(); ctx.fillStyle = '#e8483b'; ctx.beginPath(); ctx.arc(0, 0, WHEEL_R + 3.5, 0, 7); ctx.fill();
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; ctx.fillStyle = (i + (G.frame >> (w.t ? 2 : 4))) % 2 ? '#fff6c2' : '#ffd23f'; ctx.beginPath(); ctx.arc(Math.cos(a) * (WHEEL_R + 1), Math.sin(a) * (WHEEL_R + 1), 1.8, 0, 7); ctx.fill(); }
    ctx.rotate(w.a);
    FOODS.forEach((f, i) => { ctx.fillStyle = SLICES[i]; ctx.strokeStyle = DARK; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, WHEEL_R - 2, (i - 0.5) * S, (i + 0.5) * S); ctx.closePath(); ctx.fill(); ctx.stroke(); });
    FOODS.forEach((f, i) => { ctx.save(); ctx.rotate(i * S); ctx.translate(31, 0); ctx.rotate(Math.PI / 2); drawFood(f, 0, 0, 1.25); ctx.restore(); });
    ctx.fillStyle = DARK; ctx.beginPath(); ctx.arc(0, 0, 8, 0, 7); ctx.fill(); ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(0, 0, 6.5, 0, 7); ctx.fill();
    ctx.restore();
    shapes([['p', '#ffffff', WHEEL - 7, cy - WHEEL_R - 11, WHEEL + 7, cy - WHEEL_R - 11, WHEEL, cy - WHEEL_R + 5]]); // pointer
  }
  function drawBarn(x, y, s = 1) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    shapes([['p', '#c4392f', -52, 0, -52, -52, -34, -82, 0, -98, 34, -82, 52, -52, 52, 0]]);
    ctx.strokeStyle = '#a32c24'; ctx.lineWidth = 1; for (let i = -44; i < 50; i += 9) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, -56); ctx.stroke(); }
    ctx.strokeStyle = '#fff6e0'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-55, -50); ctx.lineTo(-35, -83); ctx.lineTo(0, -99); ctx.lineTo(35, -83); ctx.lineTo(55, -50); ctx.stroke();
    ctx.lineWidth = 2.5; ctx.fillStyle = '#8a2a22'; ctx.fillRect(-20, -42, 40, 42); ctx.strokeRect(-20, -42, 40, 42); ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(0, -42); ctx.lineTo(20, 0); ctx.moveTo(-20, -42); ctx.lineTo(0, 0); ctx.lineTo(20, -42); ctx.moveTo(0, -42); ctx.lineTo(0, 0); ctx.stroke();
    ctx.fillStyle = '#5c2016'; ctx.beginPath(); ctx.arc(0, -66, 9, 0, 7); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  function drawArch(x, label, color) {
    for (const s of [-1, 1]) shapes([['b', x + s * 32 - 3, GY - 74, 6, 74, '#a8662f']]);
    shapes([['b', x - 42, GY - 90, 84, 20, color]]); text(label, x, GY - 85, { size: 11, align: 'center' });
  }
  function drawScenery() {
    drawBarn(850, GY - 10); drawArch(60, 'PETTING ZOO', '#3f9a4a'); drawArch(EXIT - 14, 'BYE BYE!', '#e8483b');
    for (const [type, xs] of [['tree', [118, 330, 552, 1010, 1240, 1466, 1700]], ['bush', [20, 316, 690, 995, 1254]], ['flower', [100, 344, 540, 700, 1000, 1236, 1480, 1808]], ['grass', [24, 130, 560, 716, 1016, 1260, 1690, 1770]]])
      for (const x of xs) drawDecor({ x, y: GY, type, v: 0 });
  }
  function rails(x0, x1, y, h) { // a stretch of wooden fence: posts with two rails
    const posts = Math.round((x1 - x0) / 28), list = [];
    for (const k of [0.45, 0.85]) list.push(['b', x0, y - h * k - 1, x1 - x0, 2, '#d9ad6c']);
    for (let i = 0; i <= posts; i++) list.push(['b', x0 + (x1 - x0) * i / posts - 1.5, y - h, 3, h, '#c08d4e']);
    shapes(list);
  }
  const FLOORS = { chicken: '#e8cf8a', duck: '#8bd05a', horse: '#e8cf8a', sheep: '#8bd05a', pig: '#8a5a34', cow: '#a4d068' }; // straw, grass or mud
  function drawPensBack() {
    for (const [kind, x0, x1] of PENS) { const l = x0 - PAD, r = x1 + PAD;
      shapes([['p', FLOORS[kind], l + 8, GY - 13, r - 8, GY - 13, r, GY + 1, l, GY + 1]]);
      for (let i = 0; i < 14; i++) dot(l + 12 + hash(i + x0) * (r - l - 28), GY - 11 + hash(i + x1) * 9, 4, 1, 'rgba(43,37,64,.14)');
      if (kind === 'duck') { shapes([['o', 440, GY - 5, 82, 5.5, '#6cc0f5']]); for (let i = 0; i < 6; i++) dot(372 + i * 23 + Math.sin(G.frame * 0.03 + i) * 5, GY - 7 + i % 2 * 3, 8, 1, '#d4f0ff'); }
      rails(l + 8, r - 8, GY - 12, 20); }
  }
  function drawPensFront() { for (const [, x0, x1] of PENS) rails(x0 - PAD, x1 + PAD, GY + 1, 15); }
  function drawGround() {
    const x0 = Math.max(0, Math.floor(G.cam / T) - 1), x1 = Math.min(W - 1, Math.ceil((G.cam + VW) / T));
    for (let x = x0; x <= x1; x++) for (let y = 13; y < ROWS; y++) ctx.drawImage(TILES[y === 13 ? 'grass_farm' : 'dirt_farm'], x * T, y * T);
  }
  function drawFx() {
    for (const q of G.pops) drawStar(q.x, q.y, 6, G.frame * 0.4);
    for (const h of F.hearts) { ctx.save(); ctx.globalAlpha = Math.min(1, (60 - h.t) / 20); ctx.translate(h.x + Math.sin(h.t * 0.15) * 3, h.y); ctx.scale(0.7, 0.7); drawHeart(-6, -6, true); ctx.restore(); }
    for (const q of G.parts) { ctx.fillStyle = q.color; ctx.globalAlpha = Math.min(1, q.life / 20); ctx.fillRect(q.x | 0, q.y | 0, q.size, q.size); } ctx.globalAlpha = 1;
    for (const q of G.texts) text(q.text, q.x, q.y, { align: 'center', size: 9, color: q.color });
  }
  function drawBubble(a) { // thinking of its favourite food
    const y = GY - a.k.top - 17 + Math.sin(G.frame * 0.06 + a.x0) * 1.5, x = a.x;
    ctx.fillStyle = '#fff'; ctx.strokeStyle = DARK; ctx.lineWidth = 1.3; for (const [dy, r] of [[17, 1.6], [13.5, 2.4], [0, 11.5]]) { ctx.beginPath(); ctx.arc(x, y + dy, r, 0, 7); ctx.fill(); ctx.stroke(); }
    drawFood(a.k.food, x, y, 0.85);
  }
  function drawSplat() { // spat-out food all over the hero's face, sliding off
    const s = F.splat, x = Math.round(heroX()), slide = s.t * 0.03; ctx.globalAlpha = clamp((170 - s.t) / 30, 0, 1);
    for (const c of [DARK, s.color]) { ctx.fillStyle = c; const g = c === DARK ? 1 : 0;
      for (const [dx, dy, r] of [[-4, -3, 3.5], [3, -4, 3], [0, 1, 4], [5, 2, 2.5], [-6, 3, 2]]) { ctx.beginPath(); ctx.arc(x + dx, faceY() + dy + slide, r + g, 0, 7); ctx.fill(); }
      ctx.fillRect(x - 5 - g, faceY() + slide, 2 + g * 2, 6 + slide + g); ctx.fillRect(x + 3 - g, faceY() + slide, 2 + g * 2, 4 + slide * 1.4 + g); }
    if (s.t % 50 > 6) for (const dx of [-4, 2]) { dot(x + dx, faceY() - 2, 4, 4, '#fff'); dot(x + dx + 1, faceY() - 1, 2, 2, DARK); } // two blinking eyes peep out
    ctx.globalAlpha = 1;
  }
  function render() {
    if (F.show) { renderShow(); showButton(null); return; }
    const cam = Math.round(G.cam), p = G.player, l = F.leave, go = state === 'farm' ? target() : null;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
    drawSky(cam, false);
    ctx.save(); ctx.translate(-cam, 0);
    drawScenery(); drawWheel(); drawGround(); drawPensBack();
    const riding = F.ride, outside = a => a.back < IN / 2;
    for (const a of F.animals) if (a !== riding && !outside(a)) drawAnimal(a);
    drawPensFront(); for (const a of F.animals) if (a !== riding && outside(a)) drawAnimal(a);
    if (!l || l.t <= 34) drawPlayer();
    if (riding) drawAnimal(riding); // in front of the hero, so they sit on its back
    if (F.pet) { const a = F.pet.a, on = a === riding, x = on ? a.x + a.dir * 14 : a.x - a.dir * 2, y = GY - (on ? 40 : a.k.top * 0.75), k = Math.sin(F.pet.t * 0.3) * 6; // a hand stroking it
      shapes([['o', x + k, y, 4, 2.6, '#ffe0c8'], ['o', x + k - 3, y + 1.5, 1.4, 2, '#ffe0c8']]); }
    if (F.splat) drawSplat();
    if (F.food) drawFood(F.food, Math.round(heroX()) + p.facing * 11, Math.round(p.y + p.h) - 13 + Math.sin(G.frame * 0.1), 1.15);
    if (F.drop) drawFood(F.drop.food, F.drop.x, F.drop.y, 1.15);
    for (const a of F.animals) if (a.state === 'eat' && a.t < 14) { const m = mouth(a); drawFood(a.food, m.x, m.y, 1 - a.t / 16); }
    drawPodCar(l ? l.car : CAR, GY - 5, l && l.t > 34 ? G.hero.id : null, 1);
    for (const b of F.blobs) if (b.t > 0) { ctx.fillStyle = b.color; ctx.beginPath(); ctx.arc(b.x, b.y, b.big, 0, 7); ctx.fill(); }
    if (F.food) for (const a of F.animals) if ((a.state === 'idle' || a.state === 'walk') && a !== riding) drawBubble(a);
    if (go) { // a bouncing arrow over whatever the button works on
      const x = go.animal ? go.animal.x : WHEEL, top = go.animal ? GY - go.animal.k.top - (F.food && go.animal !== riding ? 34 : go.animal === riding ? 14 : 6) : GY - 140, y = top + Math.sin(G.frame * 0.15) * 2.5;
      shapes([['p', '#ffd23f', x - 7, y - 9, x + 7, y - 9, x, y]]); }
    drawFx();
    ctx.restore();
    drawStarCount();
    if (!G.littlies && G.time < 300 && !riding) { text('Welcome to the ' + biome().name + '!', VW / 2, 34, { size: 15, align: 'center', color: '#ffd23f' }); text('Spin the wheel, feed the animals and jump on a horse!', VW / 2, 54, { size: 9, align: 'center' }); }
    if (l && l.t > 95) { ctx.fillStyle = `rgba(43,37,64,${clamp((l.t - 95) / 28, 0, 1)})`; ctx.fillRect(0, 0, VW, VH); }
    showButton(go);
  }
  const LABELS = { spin: ['🎡', 'SPIN'], feed: ['😋', 'FEED'], pet: ['✋', 'PET'] };
  let shown = null;
  function showButton(go) {
    $('#ride-btn').classList.toggle('hidden', !F.ride || !!F.show || !!F.leave || state !== 'farm');
    $('#act-btn').classList.toggle('hidden', !!F.show);
    const k = go ? go.do : ''; if (k === shown) return; shown = k;
    const b = $('#act-btn'), [icon, word] = LABELS[k] || ['✋', '']; b.classList.toggle('ready', !!go); b.querySelector('b').textContent = icon; b.querySelector('span').textContent = word;
  }
  return { level, start, update, render, act, target, drawBarn, goRiding, endShow, COURSE, get data() { return F; }, KINDS, FOODS, WHEEL, EXIT };
})();

// ---------------------------------------------------------------- kart racing: race five rivals round one of four tracks, seen from behind the kart
// The road is a ring of short flat strips. Each has a bend and a height, and they are drawn from the far end to the near end.
const Kart = (() => {
  const SEG = 200, RW = 1500, VIEW = 190;               // strip length and half the road's width (world units), strips drawn
  const CAM_H = 1100, PZ = 2100, FOCAL = 230, HOR = 105; // camera height, how far the kart is ahead of the camera, zoom, horizon in px
  const UNIT = PZ / FOCAL * 1.12;                              // world units per screen px at the kart, so art is drawn at "kart size"
  const VMAX = 150, BOOST = 222, GR = 2.2, HOP = 26, CLEAR = 60; // speeds per frame, gravity, hop, height that clears a banana skin
  const TURN = 7; // how fast the hills slide past on bends: about as fast as the road itself turns away
  const RIVALS = 5, SPIN = 48, STUCK = 60, GO = 170, DARK = '#2b2540';
  const CLR = { strawberry: '#ffd23f', watermelon: '#5cc43f', orange: '#4fa8f0', pear: '#b06fc8', blueberry: '#ff9a3c', girl_red_hair: '#3fbfae', girl_blonde: '#ff6fa8', girl_blue_dress: '#8fd8ff', boy_ginger: '#3f6fe0' };
  // road: [strips, bend (right is +), climb]. ramps, pads: [how far round 0-1, side -1 to 1]. baddies: [how far round, side, who]
  const TRACKS = [
    { id: 'meadow', name: 'Meadow Loop', level: 1, biome: 'meadow', decor: ['tree', 'tree2', 'bush', 'tree', 'flower', 'fence'],
      road: ['#8c86a8', '#857fa1'], kerb: ['#e8483b', '#ffffff'], grass: ['#7fd05c', '#6fc04e'],
      map: [[110, 0, 0], [120, 2.6, 0], [90, 0, 1300], [130, 2.6, -700], [70, -2, 0], [100, 0, 900], [150, 3, -1500], [90, 0, 0], [130, 2.8, 0], [80, 0, 0]],
      ramps: [[0.3, 0.35], [0.7, -0.35]], pads: [[0.06, 0], [0.42, -0.45], [0.55, 0.4], [0.9, 0.3]],
      foes: [[0.2, 1, 'banana'], [0.49, -1, 'broccoli'], [0.63, 1, 'banana'], [0.84, -1, 'green_blob']] },
    { id: 'desert', name: 'Dune Jump Dash', level: 2, biome: 'desert', decor: ['cactus', 'palm', 'cactus', 'rock', 'cactus2', 'drygrass'],
      road: ['#c98f52', '#c08648'], kerb: ['#7a4a22', '#fff0bf'], grass: ['#f4d98f', '#ebcb7a'],
      map: [[90, 0, 0], [80, 0, 1500], [90, 3, -1300], [90, 0, 1700], [110, -3, -1500], [90, 4, 900], [80, 0, -1300], [150, 4, 1200], [90, -2.5, -600], [80, 0, 900], [130, 4.2, -1500], [90, 0, 0]],
      ramps: [[0.09, -0.3], [0.25, 0.4], [0.46, 0], [0.66, -0.4], [0.93, 0.2]], pads: [[0.05, 0.3], [0.205, 0], [0.42, -0.3], [0.6, 0.4], [0.8, -0.3]],
      foes: [[0.17, -1, 'spikey'], [0.36, 1, 'banana'], [0.55, -1, 'banana'], [0.74, 1, 'spikey'], [0.86, -1, 'broccoli']] },
    { id: 'candy', name: 'Candy Twister', level: 2, biome: 'candy', decor: ['lolly', 'cane', 'gumdrop', 'lolly', 'gumdrop', 'cane'],
      road: ['#a8754f', '#9c6a45'], kerb: ['#ffffff', '#ff6fa8'], grass: ['#ffc7e4', '#ffb3d9'],
      map: [[90, 0, 0], [80, 4, 0], [70, -4, 600], [90, 4.5, 0], [70, 0, -600], [80, -4.5, 0], [110, 5, 900], [70, 0, 0], [70, -4, -900], [70, 4, 0], [90, 4.5, 800], [80, -4, 0], [100, 5, -800], [90, 0, 0]],
      ramps: [[0.31, 0], [0.55, 0.35], [0.94, -0.3]], pads: [[0.05, -0.3], [0.27, 0.3], [0.5, 0], [0.72, 0.3], [0.9, 0]],
      foes: [[0.12, 1, 'green_blob'], [0.22, -1, 'banana'], [0.4, 1, 'broccoli'], [0.63, -1, 'green_blob'], [0.76, 1, 'banana'], [0.85, -1, 'spikey']] },
    { id: 'castle', name: 'Cackle Castle Night', level: 3, biome: 'jungle', night: true, decor: ['torch', 'deadtree', 'tower', 'torch', 'pumpkin', 'deadtree'],
      road: ['#7b7596', '#716b8c'], kerb: ['#ffd23f', '#5a3f8a'], grass: ['#46695a', '#3d5e50'],
      map: [[90, 0, 0], [90, 4.5, 1200], [70, -4, 0], [90, 0, -1200], [100, 5, 600], [70, 0, 900], [80, -5, -1000], [100, 4, 0], [70, -4.5, 900], [110, 5, -1400], [80, 0, 1000], [120, 5.2, -1000], [90, 0, 0]],
      ramps: [[0.27, 0.3], [0.43, -0.3], [0.8, 0], [0.93, 0.35]], pads: [[0.04, 0], [0.23, -0.3], [0.38, 0.3], [0.58, 0], [0.77, 0.3], [0.9, -0.3]],
      foes: [[0.11, 1, 'boss_red_hair'], [0.18, -1, 'banana'], [0.34, 1, 'spikey'], [0.5, -1, 'boss_purple_cape'], [0.62, 1, 'green_blob'], [0.7, -1, 'broccoli'], [0.88, 1, 'boss_red_hair'], [0.885, -1, 'boss_purple_cape']] },
  ];
  // what each baddie throws. rolls = it wanders across the road after it lands
  const THROWS = { banana: { item: 'peel', say: 'SPLAT!' }, broccoli: { item: 'floret', say: 'BONK!' }, green_blob: { item: 'goo', say: 'STUCK!', sticky: true },
    spikey: { item: 'spike', say: 'OUCH!', rolls: 0.011 }, boss_red_hair: { item: 'ha', say: 'HA HA!', rolls: 0.013 }, boss_purple_cape: { item: 'spark', say: 'ZAP!', rolls: 0.015 } };
  const RAMP_N = 8, RAMP_H = 420, RAMP_W = 0.34, PAD_N = 4, PAD_W = 0.27, LAUNCH = 42;
  const ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th'];
  const mod = (a, n) => ((a % n) + n) % n, smooth = t => t * t * (3 - 2 * t);
  const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, k) => { const p = hex(a), q = hex(b); return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * k)).join()})`; };
  const laps = () => G.littlies ? 2 : 3;
  let K = null;

  // ---- building a track
  function build(def) {
    if (def.n) return def;
    const curve = [], y = [0]; let h = 0;
    for (const [n, c, dy] of def.map) { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; curve.push(c * smooth(Math.min(1, t * 4, (1 - t) * 4))); y.push(h + dy * smooth((i + 1) / n)); } h += dy; }
    const n = curve.length, at = f => Math.round(f * n);
    y.length = n; Object.assign(def, { n, len: n * SEG, curve, y, things: Array.from({ length: n }, () => []) });
    def.rampList = def.ramps.map(([f, x]) => ({ s: at(f), x })); def.padList = def.pads.map(([f, x]) => ({ s: at(f), x }));
    def.rampAt = {}; def.padAt = {};
    for (const r of def.rampList) for (let i = 0; i < RAMP_N; i++) def.rampAt[r.s + i] = r;
    for (const p of def.padList) for (let i = 0; i < PAD_N; i++) def.padAt[p.s + i] = p;
    // stars: an arc to fly through over every ramp, and wiggly rows on the road in between
    def.starList = [];
    for (const r of def.rampList) for (let i = 0; i < 5; i++) { const t = 7 + i * 7; def.starList.push({ z: (r.s + RAMP_N) * SEG + t * VMAX, x: r.x, y: RAMP_H + LAUNCH * t - GR * t * t / 2 + 150 }); }
    for (let s = 34, k = 0; s < n - 30; s += 62, k++) {
      if (def.rampList.some(r => s + 20 > r.s - 4 && s < r.s + 50)) continue;
      const x = (hash(k * 3 + n) - 0.5) * 1.1, w = (hash(k + n) - 0.5) * 0.7;
      for (let i = 0; i < 5; i++) def.starList.push({ z: (s + i * 5) * SEG, x: clamp(x + w * i / 4, -0.8, 0.8), y: 160 });
    }
    // trees and so on along both sides, and arrow boards on the outside of the tight bends
    for (let i = 3; i < n; i += 3) for (const side of [-1, 1]) { const r = hash(i * 2 + side + n); if (r < 0.45) continue;
      def.things[i].push({ x: side * (1.75 + hash(i + side * 7) * 3.4), type: def.decor[Math.floor(hash(i * 5 + side) * def.decor.length)], v: i }); }
    for (let i = 0; i < n; i += 9) if (Math.abs(curve[i]) > 2.4) def.things[i].push({ x: -Math.sign(curve[i]) * 1.42, type: 'arrow', v: Math.sign(curve[i]) });
    // the little map: walk round the bends, then pull the two ends together
    const all = curve.reduce((a, b) => a + b, 0), pts = []; let a = -Math.PI / 2, px = 0, py = 0;
    for (const c of curve) { a += c / all * Math.PI * 2; px += Math.cos(a); py += Math.sin(a); pts.push([px, py]); }
    pts.forEach((p, i) => { p[0] -= px * (i + 1) / n; p[1] -= py * (i + 1) / n; });
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, hh = Math.max(...ys) - y0, m = Math.max(w, hh);
    def.mini = pts.map(p => [(p[0] - x0 - w / 2) / m, (p[1] - y0 - hh / 2) / m]);
    // colours fade into the hills with distance
    const fog = def.fog = def.night ? '#3d2f5c' : BIOMES[def.biome].hill2;
    def.paint = Array.from({ length: VIEW + 1 }, (_, i) => { const k = Math.pow(i / VIEW, 1.6); return [0, 1].map(j => ({ road: mix(def.road[j], fog, k), kerb: mix(def.kerb[j], fog, k), grass: mix(def.grass[j], fog, k), line: mix(def.night ? '#ffd23f' : '#fff6c2', fog, k) })); });
    return def;
  }
  const roadY = z => { const t = K.track, f = mod(z, t.len) / SEG, i = Math.floor(f); return t.y[i] + (t.y[(i + 1) % t.n] - t.y[i]) * (f - i); };

  // ---- starting
  function racer(id, z, x) { return { id, z, x, vx: 0, v: 0, y: 0, vy: 0, air: false, ramp: null, boost: 0, spin: 0, stuck: 0, inv: 0, lane: x, lean: 0, rate: 0 }; }
  function begin(id) { // put everyone on the grid, the player at the back
    const track = build(TRACKS.find(t => t.id === id)), hero = G.hero.id, R = rng((Math.random() * 1e9) | 0);
    const others = HEROES.map(h => h.id).filter(h => h !== hero).map(h => [R(), h]).sort((a, b) => a[0] - b[0]).slice(0, RIVALS).map(a => a[1]);
    G.L.biome = track.biome;
    K = { track, phase: 'count', t: 0, clock: 0, sky: 0, focal: FOCAL, camX: 0, parts: [], items: [], msg: null, whack: 0, whackDir: 1, done: 0, place: RIVALS + 1, lap: 1, zoom: 0,
      me: racer(hero, -SEG * 21, 0.35), stars: track.starList.map(s => ({ ...s, got: false })),
      foes: track.foes.filter(f => BOSSES[f[2]] || settings.enabled[f[2]] !== false).map(([f, side, kind]) => ({ z: Math.round(f * track.n) * SEG, x: side * 1.45, kind, wait: 0, wind: 0, cheer: 0 })) };
    K.rivals = others.map((id, i) => Object.assign(racer(id, -SEG * (3 + (RIVALS - 1 - i) * 3.4), i % 2 ? 0.35 : -0.35), { rate: (G.littlies ? 0.8 : 0.87) + i * 0.022 }));
    K.all = [K.me, ...K.rivals];
  }
  function start() { // arriving from the driving map
    begin(TRACKS[0].id); K.phase = 'pick';
    showPick();
  }
  function race(id) { $('#kart-pick').classList.add('hidden'); begin(id); for (const k in keys) keys[k] = false; syncInput(); input.jumpBuf = 0; acc = 0; Music.start('kart'); if (document.activeElement) document.activeElement.blur(); }
  function leave() { $('#kart-pick').classList.add('hidden'); startDrive(Object.assign({}, G.run, { stars: totalStars(), lives: G.lives, from: 'kart' })); }
  const bests = () => JSON.parse(localStorage.getItem('tcf-kart-best') || '{}'); // { track: { t: frames, place } }
  function showPick() {
    K.phase = 'pick'; Music.start('drive'); $('#panel').classList.add('hidden');
    const box = $('#kart-tracks'), best = bests(); box.innerHTML = '';
    for (const t of TRACKS) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'kart-track'; b.dataset.track = t.id; b.setAttribute('aria-label', t.name);
      const c = document.createElement('canvas'); c.width = 300; c.height = 190; b.appendChild(c);
      const n = document.createElement('b'); n.textContent = t.name; b.appendChild(n);
      const s = document.createElement('span'), r = !G.littlies && best[t.id]; s.textContent = r ? `${['🥇', '🥈', '🥉'][r.place - 1] || '🏁'} ${secs(r.t)}` : '🌶️'.repeat(t.level); b.appendChild(s);
      b.addEventListener('click', () => race(t.id)); box.appendChild(b);
      begin(t.id); K.me.z = 14 * SEG; K.rivals.forEach((q, i) => { q.z = (20 + i * 6) * SEG; }); K.preview = true; render(); // a real picture of the track
      const w = VH * 300 / 190, sw = Math.min(w, VW), sh = sw * 190 / 300; c.getContext('2d').drawImage(canvas, (VW - sw) / 2, VH - sh, sw, sh, 0, 0, 300, 190);
    }
    K.phase = 'pick';
    $('#kart-pick').classList.remove('hidden'); box.firstChild.focus();
  }
  function pickKey(code) { // arrow keys move between the tracks
    const list = [...document.querySelectorAll('#kart-pick button')], i = list.indexOf(document.activeElement), d = { ArrowRight: 1, ArrowDown: 1, KeyD: 1, ArrowLeft: -1, ArrowUp: -1, KeyA: -1 }[code];
    if (d) list[mod(i + d, list.length)].focus();
    return !!d;
  }
  const secs = t => { const s = t / 60; return Math.floor(s / 60) + ':' + (s % 60).toFixed(1).padStart(4, '0'); };

  // ---- racing
  const say = (text, color = '#ffd23f') => { if (!G.littlies) K.msg = { text, color, t: 55 }; };
  const spray = (n, colors, x = 0, y = 0, spd = 3) => { for (let i = 0; i < n; i++) { const a = Math.random() * 7, s = Math.random() * spd; K.parts.push({ x: K.sx + x, y: K.sy + y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1.5, life: 26, color: colors[i % colors.length] }); } };
  function update() {
    if (!K || K.phase === 'pick') return;
    K.t++;
    if (G.starPulse > 0) G.starPulse--;
    if (K.msg && --K.msg.t <= 0) K.msg = null;
    for (const q of K.parts) { q.x += q.vx; q.y += q.vy; q.vy += 0.12; q.life--; } K.parts = K.parts.filter(q => q.life > 0);
    if (K.phase === 'count') {
      if ([50, 90, 130].includes(K.t)) Sound.note(440, 0.2, 'square', 0.15);
      if (K.t >= GO) { K.phase = 'race'; K.t = 0; Sound.note(880, 0.5, 'square', 0.15); }
      moveCam(); return;
    }
    G.time++; if (K.phase === 'race') K.clock++;
    const me = K.me, was = me.z;
    drivePlayer(me); K.rivals.forEach(driveRival); bumps();
    for (const r of K.all) { move(r); hits(r); }
    moveFoes(); moveItems(); takeStars();
    K.sky += K.track.curve[Math.floor(mod(me.z, K.track.len) / SEG)] * me.v * 0.0042;
    if (K.phase === 'race') {
      K.place = 1 + K.rivals.filter(r => r.z > me.z).length;
      const lap = Math.floor(me.z / K.track.len) + 1;
      if (lap > K.lap) { K.lap = lap; if (lap > laps()) finish(); else { Sound.check(); say(lap === laps() ? 'LAST LAP!' : 'LAP ' + lap + '!', '#8be06a'); } }
    } else if (++K.done > (G.littlies ? 170 : 190)) { if (G.littlies) leave(); else showResult(); return; }
    if (K.whack && ++K.whack > WHACK_LEN) K.whack = 0;
    if (me.v > 20 && K.t % 7 === 0) Sound.note(52 + me.v * 0.45, 0.13, 'sawtooth', me.boost ? 0.04 : 0.022);
    if (!me.air && me.v > 60 && was !== me.z && K.t % 4 === 0) { const off = Math.abs(me.x) > 1; if (off || me.boost) for (const s of [-1, 1]) K.parts.push({ x: K.sx + s * 24, y: K.sy - 2, vx: s * Math.random(), vy: -1 - Math.random(), life: 14, color: off ? K.track.grass[1] : '#ff9a3c' }); }
    moveCam();
  }
  function moveCam() { K.camX += (K.me.x * 0.86 - K.camX) * 0.25; K.focal += ((K.me.boost ? FOCAL * 0.86 : FOCAL) - K.focal) * 0.08; }
  function drivePlayer(p) {
    const auto = K.phase === 'done', ax = auto ? clamp(-p.x * 3, -1, 1) : (input.right ? 1 : 0) - (input.left ? 1 : 0), k = p.v / VMAX;
    p.vx += ((p.spin ? 0 : ax * 0.036) - p.vx) * 0.2; p.lean += (ax - p.lean) * 0.2;
    const bend = K.track.curve[Math.floor(mod(p.z, K.track.len) / SEG)];
    p.x += p.vx * Math.min(1.15, k) - (G.littlies || auto || p.air ? 0 : bend * k * k * 0.0026); // bends push the kart outwards
    const edge = G.littlies ? 0.82 : 1.3; if (Math.abs(p.x) > edge) { p.x = Math.sign(p.x) * edge; p.vx = 0; }
    const off = Math.abs(p.x) > 1.04 && !p.air;
    const gas = auto || G.littlies || input.gas; // littlies drive by themselves
    speed(p, p.boost && !off ? BOOST : !gas ? 0 : off ? VMAX * 0.5 : VMAX, 0.022, gas ? 0.055 : 0.02);
    if (!gas && p.v < 1.5) p.v = 0;
    if (input.jumpBuf > 0) { input.jumpBuf--; if (!p.air && !p.ramp && !p.spin && !auto) { p.air = true; p.vy = HOP; input.jumpBuf = 0; Sound.jump(); } }
  }
  function speed(r, want, pick, drop = 0.055) {
    if (r.stuck) { r.stuck--; want = Math.min(want, VMAX * 0.35); } if (r.spin) { r.spin--; want = Math.min(want, VMAX * 0.3); }
    if (r.boost) r.boost--; if (r.inv) r.inv--;
    r.v += (want - r.v) * (want > r.v ? (r.boost ? 0.12 : pick) : drop);
  }
  function driveRival(r, i) { // steady drivers: they ease off when far in front and hurry when far behind, so the race stays close
    const gap = r.z - K.me.z, t = K.track, race = K.phase === 'race'; let k = r.rate;
    if (race) k *= gap > 14000 ? 0.8 : gap > 5000 ? 0.92 : gap < -9000 ? 1.08 : 1;
    if ((K.t + i * 37) % 130 === 0) r.lane = (Math.random() - 0.5) * 1.4;
    const ahead = K.items.find(q => q.down && Math.abs(q.x - r.x) < 0.3 && mod(q.z - r.z, t.len) < 2600); // sometimes they spot what is on the road
    if (ahead && i % 2) r.lane = clamp(ahead.x + (r.x > ahead.x ? 0.5 : -0.5), -0.85, 0.85);
    const dx = clamp(r.lane - r.x, -0.014, 0.014); if (!r.spin) r.x += dx; r.lean += (dx * 60 - r.lean) * 0.1;
    speed(r, (r.boost ? BOOST * 0.92 : VMAX * k), 0.024);
  }
  function move(r) { // forwards, over ramps and boost pads, up and down
    const t = K.track, s0 = Math.floor(mod(r.z, t.len) / SEG); r.z += r.v;
    const pos = mod(r.z, t.len), s = Math.floor(pos / SEG), ramp = t.rampAt[s];
    if (r.ramp && ramp !== r.ramp) { r.air = true; r.big = true; r.vy = LAUNCH * clamp(r.v / VMAX, 0.75, 1.2); r.y = RAMP_H; r.ramp = null; if (r === K.me) { Sound.boost(); say('WHEEE!'); } }
    else if (!r.air && ramp && Math.abs(r.x - ramp.x) < RAMP_W + 0.06 && (r.ramp || s - ramp.s < 3)) r.ramp = ramp;
    if (r.ramp) { const k = (pos / SEG - r.ramp.s) / RAMP_N; r.y = RAMP_H * k * k; r.x = clamp(r.x, r.ramp.x - RAMP_W, r.ramp.x + RAMP_W); }
    if (r.air) { r.vy -= GR; r.y += r.vy; if (r.y <= 0) { r.y = 0; r.air = false; r.vy = 0; if (r.big) { r.big = false; r.boost = Math.max(r.boost, 24); if (r === K.me) { Sound.bump(); spray(12, ['#fff', K.track.grass[0]]); } } } }
    if (!r.air) for (let q = s0; ; q = (q + 1) % t.n) { const p = t.padAt[q]; if (p && Math.abs(r.x - p.x) < PAD_W + 0.1) { if (r === K.me && r.boost < 40) Sound.boost(); r.boost = r === K.me ? 70 : 34; } if (q === s) break; }
  }
  const apart = (a, b) => { const l = K.track.len, d = mod(a - b, l); return d > l / 2 ? d - l : d; }; // how far a is in front of b, whichever lap
  function bumps() {
    for (let i = 0; i < K.all.length; i++) for (let j = i + 1; j < K.all.length; j++) { const a = K.all[i], b = K.all[j], dz = apart(a.z, b.z), dx = a.x - b.x;
      if (Math.abs(dz) > 330 || Math.abs(dx) > 0.34 || Math.abs(a.y - b.y) > 250) continue;
      const side = dx > 0 || (!dx && i % 2) ? 1 : -1, me = a === K.me; a.x += side * 0.012; b.x -= side * 0.012;
      if (me) { a.vx += side * 0.007; if (!K.honk) { Sound.honk(); K.honk = 50; } } else a.lane = clamp(a.x + side * 0.4, -0.85, 0.85); b.lane = clamp(b.x - side * 0.4, -0.85, 0.85);
      const back = dz < 0 ? a : b, front = back === a ? b : a; if (back.v > front.v && !back.boost) back.v = Math.max(front.v * 0.96, back.v - 5); }
    if (K.honk) K.honk--;
  }
  function moveFoes() {
    for (const f of K.foes) {
      if (f.wait) f.wait--; if (f.cheer) f.cheer--;
      const d = apart(f.z, K.me.z);
      if (!f.wait && !f.wind && K.phase === 'race' && d > 9000 && d < 15000) f.wind = 1;
      if (f.wind && ++f.wind > 20) { f.wind = 0; f.wait = 500; f.cheer = 80; Sound.attack();
        K.items.push({ kind: f.kind, ...THROWS[f.kind], fx: f.x, z: mod(f.z + (Math.random() * 6 - 3) * SEG, K.track.len), tx: clamp(K.me.x + (Math.random() - 0.5) * 0.6, -0.8, 0.8), x: f.x, y: 250, t: 0, down: false, dir: f.x > 0 ? -1 : 1, life: 700 }); }
    }
  }
  const FLY = 40;
  function moveItems() {
    for (const q of K.items) { q.t++;
      if (q.whacked) { q.x += q.whacked * 0.07; q.y += 60; q.z += 380; q.life = Math.min(q.life, 30); }
      else if (!q.down) { const k = q.t / FLY; q.x = q.fx + (q.tx - q.fx) * k; q.y = 250 * (1 - k) + Math.sin(k * Math.PI) * 900; if (k >= 1) { q.down = true; q.y = 0; if (Math.abs(apart(q.z, K.me.z)) < 9000) Sound.bump(); } }
      else if (q.rolls) { q.x += q.dir * q.rolls; if (Math.abs(q.x) > 0.86) q.dir = -Math.sign(q.x); q.y = Math.abs(Math.sin(q.t * 0.16)) * 45; }
      q.life--; }
    K.items = K.items.filter(q => q.life > 0);
  }
  function hits(r) {
    for (const q of K.items) { if (q.whacked || (!q.down && q.t < FLY * 0.85)) continue;
      const d = apart(q.z, r.z), dx = Math.abs(q.x - r.x);
      if (r === K.me && G.littlies) { // the hockey stick bats everything away
        if (d > -200 && d < 900 && dx < 0.55) { q.whacked = q.x >= r.x ? 1 : -1; K.whack = 1; K.whackDir = q.whacked; Sound.whack(); spray(10, ['#ffd23f', '#ff5fa8', '#fff'], q.whacked * 26, -20); }
        continue; }
      if (Math.abs(d) > 190 || dx > 0.27 || r.y > CLEAR + q.y || r.inv) continue;
      q.life = 0; r.inv = 130; if (q.sticky) r.stuck = STUCK; else r.spin = SPIN; r.boost = 0;
      if (r === K.me) { Sound.hurt(); say(q.say, '#ff8fc0'); spray(16, q.sticky ? ['#5cc43f', '#8be06a'] : ['#ffd23f', '#fff', '#ff6fa8'], 0, -20, 4); }
    }
  }
  function takeStars() {
    const p = K.me, wide = G.littlies ? 0.42 : 0.26;
    for (const s of K.stars) if (!s.got && Math.abs(apart(s.z, p.z)) < 170 && Math.abs(s.x - p.x) < wide && Math.abs(s.y - p.y - 150) < (G.littlies ? 700 : 330)) { s.got = true; const lives = G.lives; addStar(0, 0); G.texts = []; if (G.lives > lives) say('1 UP!', '#8be06a'); spray(5, ['#ffd23f', '#fff6c2'], 0, -30, 2.5); }
  }
  function finish() {
    K.phase = 'done'; K.done = 0; K.me.spin = K.me.stuck = 0; Music.stop(); Sound.win(); say(['YOU WIN!', 'SECOND!', 'THIRD!'][K.place - 1] || 'FINISHED!'); if (K.msg) K.msg.t = 400;
    if (G.littlies) return; // no clock for littlies
    const all = bests(), b = all[K.track.id]; K.record = !b || K.clock < b.t;
    all[K.track.id] = { t: b ? Math.min(b.t, K.clock) : K.clock, place: b ? Math.min(b.place, K.place) : K.place }; localStorage.setItem('tcf-kart-best', JSON.stringify(all));
  }
  function showResult() {
    const got = K.stars.filter(s => s.got).length, id = K.track.id; state = 'over';
    const go = fn => () => { state = 'kart'; $('#panel').classList.add('hidden'); fn(); };
    showPanel(['You won!', '2nd place!', '3rd place!'][K.place - 1] || ORD[K.place - 1] + ' place!', `<div class="rating">${[3, 2, 1].map(n => `<span class="${K.place <= n || n === 3 ? 'on' : ''}">★</span>`).join('')}</div><div class="tiles">
      <div class="tile c-green"><b>🏁 ${ORD[K.place - 1]}</b><span>out of ${RIVALS + 1}</span></div><div class="tile c-blue"><b>⏱️ ${secs(K.clock)}</b><span>${K.record ? 'New best time!' : 'Best: ' + secs(bests()[id].t)}</span></div>
      <div class="tile c-yellow"><b>⭐ ${got} / ${K.stars.length}</b><span>Stars grabbed</span></div><div class="tile c-pink"><b>🌟 ${totalStars()}</b><span>Total stars</span></div></div>`,
      [['🔄 Race again', go(() => race(id))], ['🏎️ Pick a track', go(showPick), 'secondary'], ['🚗 Drive somewhere else', go(leave), 'secondary']], { kind: 'win many', emoji: ['🏆', '🥈', '🥉'][K.place - 1] || '🏁' });
  }

  // ---- drawing. Pictures are made once, bigger than needed, and shrunk with distance
  const cache = {};
  const ART = 3; // cached art is drawn at 3x
  function art(key, w, h, fn) { // the origin is the middle of the bottom edge
    if (cache[key]) return cache[key];
    const c = document.createElement('canvas'), was = ctx; c.width = w * ART; c.height = h * ART; ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false; ctx.scale(ART, ART); ctx.translate(w / 2, h);
    try { fn(); } finally { ctx = was; }
    return cache[key] = c;
  }
  const stamp = (c, x, y, s) => { const k = s / ART; ctx.drawImage(c, x - c.width * k / 2, y - c.height * k, c.width * k, c.height * k); };
  const box = (c, x, y, w, h, r = 0) => { ctx.fillStyle = c; ctx.beginPath(); if (r && ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); ctx.fill(); };
  const disc = (c, x, y, rx, ry = rx) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill(); };
  const poly = (c, ...p) => { ctx.fillStyle = c; ctx.beginPath(); for (let i = 0; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]); ctx.closePath(); ctx.fill(); };
  // the back of each hero: their own sprite with the face painted over. [face x, y, w, h], and for the kids the row of hair to copy
  const FACES = { strawberry: [7, 12, 11, 7], watermelon: [7, 12, 11, 8], orange: [6, 11, 13, 8], pear: [6, 11, 13, 10], blueberry: [5, 13, 14, 9],
    girl_red_hair: [6, 9, 12, 10, 4], girl_blonde: [6, 8, 12, 9, 3], girl_blue_dress: [6, 7, 12, 10, 3], boy_ginger: [6, 6, 12, 10, 3] };
  function backOf(id) {
    const key = 'back_' + id; if (cache[key]) return cache[key];
    return cache[key] = mk(24, 32, g => { g.drawImage(IMG[id], 0, 0, 24, 32, 0, 0, 24, 32); hideFace(g, id); });
  }
  function hideFace(g, id) {
    const [x, y, w, h, hair] = FACES[id], src = g.getImageData(0, 0, 24, 32), out = g.getImageData(0, 0, 24, 32), at = (a, b) => (b * 24 + a) * 4;
    const rgb = i => src.data.slice(i, i + 3), sum = i => src.data[i] + src.data[i + 1] + src.data[i + 2], solid = i => src.data[i + 3] > 128;
    const rosy = i => src.data[i] > src.data[i + (id === 'blueberry' ? 2 : 1)] + 20 && (id === 'blueberry' || id === 'pear');
    const face = i => sum(i) < 160 || Math.min(...rgb(i)) > 200 || rosy(i);
    for (let b = y; b < y + h; b++) for (let a = x; a < x + w; a++) { const to = at(a, b); if (!solid(to)) continue;
      const outline = sum(to) < 160 && [[-1, 0], [1, 0], [0, 1], [0, -1]].some(([p, q]) => !solid(at(a + p, b + q))); if (outline) continue;
      let from = -1;
      if (hair) for (const dy of [0, 1, 2]) { const q = at(a, hair + (b + dy) % 3); if (solid(q) && sum(q) > 200 && sum(q) < 700) { from = q; break; } }
      if (!hair && face(to)) for (const d of [-1, 1, -2, 2, -3, 3, -4, 4, -5, 5, -6, 6]) { const q = at(a + d, b); if (solid(q) && !face(q)) { from = q; break; } } // the plain skin beside it
      if (from >= 0) out.data.set(rgb(from), to); }
    g.putImageData(out, 0, 0);
  }
  // the pod car from the rest of the game (see drawPodCar), seen from behind or from the front. About 60 wide and 62 tall
  function drawKartArt(id, front) {
    const mine = id === G.hero.id, c = mine ? '#e8483b' : CLR[id], stripe = mine ? '#ffd23f' : '#fff6e0', seat = (id === 'blueberry' ? 8 : FRUIT_IDS.includes(id) ? 5 : 3) * 1.5;
    const dome = () => { ctx.beginPath(); ctx.ellipse(0, -17, 27, 42, 0, Math.PI, 0); };
    const wheel = x => { box(DARK, x - 6, -15, 12, 16, 4); for (const y of [-12, -7.5, -3]) box('#5d5873', x - 4, y, 8, 1.8); };
    ctx.fillStyle = 'rgba(170,220,255,.35)'; dome(); ctx.fill();
    ctx.drawImage(front ? IMG[id] : backOf(id), 0, 0, 24, 26, -18, -seat - 48, 36, 39); // the legs are down inside the car
    ctx.fillStyle = 'rgba(200,235,255,.18)'; dome(); ctx.fill(); ctx.strokeStyle = DARK; ctx.lineWidth = 2; dome(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.ellipse(-19, -34, 1.6, 8, 0.25, 0, 7); ctx.fill();
    box(DARK, -30, -21, 60, 18, 4); box(c, -28.5, -19.5, 57, 15, 3); box(stripe, -28.5, -19.5, 57, 3.5, 2); box('rgba(43,37,64,.2)', -28.5, -8, 57, 3.5, 2);
    for (const q of [-1, 1]) if (front) { disc(DARK, q * 16, -11, 4.4); disc('#fff6c2', q * 16, -11, 3.1); } else { box(DARK, q * 16 - 4.5, -14.5, 9, 6, 2); box(mine ? '#ffb38a' : '#ff5a4a', q * 16 - 3.5, -13.5, 7, 4, 1.5); disc(DARK, q * 6, -4.5, 3.6); disc('#9d97b8', q * 6, -4.5, 2.5); disc(DARK, q * 6, -4.5, 1.4); }
    wheel(-22); wheel(22);
  }
  const kartArt = (id, front) => art('kart_' + id + front + (id === G.hero.id), 64, 66, () => drawKartArt(id, front));
  function drawThing(o, x, y, s) {
    if (o.type === 'arrow') { stamp(art('arrow' + o.v, 40, 40, () => { box('#7a4a22', -12, -14, 4, 14); box('#7a4a22', 8, -14, 4, 14); box(DARK, -19, -37, 38, 26, 4); box('#ffd23f', -17, -35, 34, 22, 3);
      for (const q of [-7, 5]) { const d = o.v, a = q * d; poly('#e8483b', a - 5 * d, -32, a, -32, a + 6 * d, -24, a, -16, a - 5 * d, -16, a + 1 * d, -24); } }), x, y, s * 1.3); return; }
    const key = o.type + (o.v % 4) + G.L.biome, big = { tree: 3.4, tree2: 3.4, palm: 3.4, cactus: 3.2, lolly: 3.6, cane: 3.2, gumdrop: 3.4 }[o.type] || 2.4;
    if (o.type === 'torch') stamp(art('torch', 24, 60, () => { disc('rgba(255,170,60,.3)', 0, -44, 12); box('#5c3417', -2, -38, 4, 38); disc('#ff9a3c', 0, -45, 5, 9); disc('#ffe066', 0, -43, 2.6, 5); }), x, y, s * 1.5);
    else if (o.type === 'pumpkin') stamp(art('pumpkin', 40, 34, () => { for (const [q, c] of [[-8, '#e8761f'], [8, '#e8761f'], [0, '#ff9a3c']]) disc(c, q, -12, 9, 12); box('#3d9a2b', -2, -30, 4, 7); poly('#ffe066', -9, -13, -5, -19, -1, -13); poly('#ffe066', 1, -13, 5, -19, 9, -13); poly('#ffe066', -9, -9, 9, -9, 4, -4, -4, -4); }), x, y, s * 1.3);
    else if (o.type === 'tower') stamp(art('tower', 60, 130, () => { box('#4a3f6b', -20, -90, 40, 90); for (let i = 0; i < 9; i++) box('#352c52', -20, -84 + i * 10, 40, 1); box('#5d5285', -20, -90, 3, 90); poly('#8a3a5c', -26, -90, 0, -126, 26, -90); box('#ffc85a', -5, -70, 10, 15, 5); box('#ffc85a', -5, -40, 10, 15, 5); }), x, y, s * 1.7);
    else if (o.type === 'deadtree') stamp(art('deadtree', 60, 80, () => { ctx.strokeStyle = '#231b38'; ctx.lineCap = 'round'; for (const [w, ...p] of [[6, 0, 0, 0, -40], [4, 0, -28, -18, -52], [4, 0, -38, 16, -66], [2.5, -10, -42, -24, -44], [2.5, 8, -52, 22, -50], [2.5, 0, -38, -6, -72]]) { ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[2], p[3]); ctx.stroke(); } }), x, y, s * 1.7);
    else stamp(art(key, 48, 52, () => drawDecor({ type: o.type, x: -8, y: 0, v: o.v })), x, y, s * big);
  }
  function drawItem(q, x, y, s) {
    const spin = K.t * 0.25 + q.z;
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    if (q.item === 'goo' && q.down) { disc('#2f8a3a', 0, 0, 27, 7); disc('#5cc43f', 0, -1, 25, 6); disc('#b8f0a0', -9, -2, 5, 1.6); disc('#8be06a', 10, -4 - Math.abs(Math.sin(K.t * 0.1)) * 4, 4); ctx.restore(); return; }
    ctx.translate(0, -12); if (q.item !== 'ha' && (!q.down || q.rolls)) ctx.rotate(spin % 6.283);
    if (q.item === 'peel') { for (const [w, c] of [[8, DARK], [5.5, '#ffd23f']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; for (const [a, b] of [[-17, 9], [17, 9], [3, 12]]) { ctx.beginPath(); ctx.moveTo(0, -8); ctx.quadraticCurveTo(a * 0.8, -6, a, b); ctx.stroke(); } } box('#7a4a22', -2, -15, 4, 6); disc('#fff6c2', -4, -4, 2); }
    else if (q.item === 'floret') { box(DARK, -5, -2, 10, 15, 3); box('#a8dc6a', -3.5, -1, 7, 12.5, 2); disc(DARK, 0, -6, 15, 11); disc('#3d9a2b', -7, -5, 7); disc('#3d9a2b', 7, -5, 7); disc('#4fae3a', 0, -9, 8); disc('#8be06a', -3, -11, 2); disc('#8be06a', 6, -7, 1.6); }
    else if (q.item === 'spike') { for (let i = 0; i < 10; i++) { ctx.rotate(Math.PI / 5); poly(['#e8483b', '#4fa8f0', '#5cc43f'][i % 3], -3, -9, 0, -19, 3, -9); } disc(DARK, 0, 0, 11.5); disc('#ffe066', 0, 0, 10); disc(DARK, -3.5, -2, 1.5); disc(DARK, 3.5, -2, 1.5); disc('#e8483b', 0, 4, 4, 2); }
    else if (q.item === 'goo') { disc('#2f8a3a', 0, 0, 12, 10); disc('#5cc43f', 0, -1, 10, 8); disc('#b8f0a0', -3, -4, 3, 2); }
    else if (q.item === 'spark') { TILES.starPath(ctx, 0, 0, 19, 7); ctx.fillStyle = '#b48cff'; ctx.fill(); TILES.starPath(ctx, 0, 0, 12, 5); ctx.fillStyle = '#fff6c2'; ctx.fill(); }
    else { box(DARK, -21, -14, 42, 25, 6); box('#fff', -19, -12, 38, 21, 5); ctx.font = 'bold 17px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#e8483b'; ctx.fillText('HA!', 0, -1); }
    ctx.restore();
  }
  function drawFoe(f, x, y, s) {
    const boss = !!BOSSES[f.kind], fw = boss ? 32 : 24, fh = (BOSSES[f.kind] || MINIONS[f.kind]).fh || (boss ? 48 : 32), k = s * (boss ? 2.7 : 2.9);
    const frame = f.wind || f.cheer > 50 ? (boss ? 6 : 2) : (K.t >> 3) % 2, up = (f.wind ? f.wind * 0.5 : f.cheer ? Math.abs(Math.sin(f.cheer * 0.25)) * 9 : 0) * s;
    disc('rgba(43,37,64,.28)', x, y, 24 * s, 5 * s);
    ctx.save(); ctx.translate(x, y - up); if (f.x > 0 && !boss) ctx.scale(-1, 1); ctx.imageSmoothingEnabled = false; ctx.drawImage(IMG[f.kind], frame * fw, 0, fw, fh, -fw * k / 2, -fh * k, fw * k, fh * k); ctx.imageSmoothingEnabled = true; ctx.restore();
    if (f.wind) { ctx.save(); ctx.translate(x, y - (fh + 14) * k * 0.95); ctx.scale(s * 1.6, s * 1.6); poly(DARK, -5, -22, 5, -22, 3, -6, -3, -6); poly('#ff5a4a', -3.5, -20.5, 3.5, -20.5, 2, -7.5, -2, -7.5); disc(DARK, 0, 0, 4); disc('#ff5a4a', 0, 0, 2.8); ctx.restore(); } // ! about to throw
  }
  function drawKart(r, x, y, s, ground) {
    const me = r === K.me, turn = r.spin ? Math.cos((SPIN - r.spin) / SPIN * Math.PI * 4) : K.phase === 'done' && me ? Math.cos(Math.min(1, K.done / 40) * Math.PI) : 1;
    const bob = r.v > 10 && !r.air ? Math.sin(K.t * 0.9 + r.rate * 90) * 0.5 : 0, hop = K.phase === 'done' && me && K.done > 45 ? Math.abs(Math.sin(K.done * 0.15)) * 8 : 0;
    disc('rgba(43,37,64,.32)', x, ground, 31 * s * (1 - clamp(r.y / 2400, 0, 0.5)), 5.5 * s);
    ctx.save(); ctx.translate(x, y + (bob - hop) * s); if (r.air) ctx.rotate(r.lean * 0.12); else ctx.rotate(r.lean * 0.05); ctx.scale(s, s);
    if (r.boost && turn > 0) for (const q of [-6, 6]) { const l = 9 + Math.random() * 9; disc('#ff7a2c', q, 1 + l * 0.35, 5, l * 0.7); disc('#ffe066', q, 0, 3, l * 0.4); }
    ctx.transform(1, 0, -r.lean * 0.1, 1, 0, 0); ctx.scale(Math.max(0.3, Math.abs(turn)), 1);
    stamp(kartArt(r.id, turn < 0), 0, 0, 1);
    if (r.stuck) { disc('#5cc43f', -20, -6, 12, 6); disc('#5cc43f', 18, -4, 14, 6); disc('#8be06a', 4, -20, 7, 5); }
    ctx.restore();
    if (me && G.littlies && K.phase !== 'done') { ctx.save(); ctx.translate(x, y); ctx.scale(s * 1.7, s * 1.7); drawHockeyStick({ x: -7, w: 14, y: -38, h: 28, facing: K.whackDir, whackDir: K.whackDir, whackT: K.whack }); ctx.restore(); }
  }
  function backdrop() {
    const t = K.track, k = 0.6, was = VW, cam = K.sky * TURN;
    ctx.save(); ctx.translate(0, Math.round(HOR - 200 * k)); ctx.scale(k, k); VW = Math.ceil(was / k);
    try { drawSky(cam + 5000, !!t.night, BIOMES[t.biome]); if (t.night) { const w = VW; VW = 500; ctx.save(); ctx.translate(0, -2); drawCastle(0, mod(w / 2 - cam * 0.25 + 900, 1900) - 400); ctx.restore(); VW = w; } } finally { VW = was; ctx.restore(); }
    ctx.fillStyle = t.fog; ctx.fillRect(0, HOR + 2, VW, VH);
  }
  function render() {
    const t = K.track, me = K.me, F = K.focal, camZ = me.z - PZ, base = Math.floor(camZ / SEG), part = camZ / SEG - base, mid = VW / 2;
    const camY = roadY(me.z) + CAM_H + me.y * 0.45, seg = i => mod(base + i, t.n);
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = true; ctx.globalAlpha = 1;
    backdrop();
    // where the middle of the road is at the start of each strip, bending away from the camera
    const mx = K.mx || (K.mx = new Float64Array(VIEW + 2)); let dx = -t.curve[seg(0)] * part, x = 0;
    for (let i = 0; i <= VIEW + 1; i++) { mx[i] = x; x += dx; dx += t.curve[seg(i)]; }
    const across = z => { const f = clamp(z / SEG + part, 0, VIEW), i = Math.floor(f); return mx[i] + (mx[i + 1] - mx[i]) * (f - i); }, bend = across(PZ);
    const camX = K.camX * RW + bend, px = (w, z) => mid + F * (w - camX) / z, py = (h, z) => HOR + F * (camY - h) / z;
    const spot = (z, xn, h) => { const y = roadY(camZ + z); return { x: px(across(z) + xn * RW, z), y: py(y + h, z), g: py(y, z), s: F / z * UNIT }; };
    // sort everything that stands on the road by strip
    const on = Array.from({ length: VIEW + 2 }, () => null), put = (z, fn) => { const r = mod(z - camZ, t.len); if (r < 700 || r > VIEW * SEG) return; const i = Math.min(VIEW, Math.floor(r / SEG + part)); (on[i] || (on[i] = [])).push({ r, fn }); };
    for (const f of K.foes) put(f.z, r => { const q = spot(r, f.x, 0); drawFoe(f, q.x, q.y, q.s); });
    for (const s of K.stars) if (!s.got) put(s.z, r => { if (r > 24000) return; const q = spot(r, s.x, s.y); drawStar(q.x, q.y, Math.max(1.5, 13 * q.s), K.t * 0.07 + s.z, 1, r < 9000); });
    for (const q of K.items) put(q.z, r => { const p = spot(r, q.x, q.y); if (!q.down && !q.whacked) { const g = spot(r, q.tx, 0); disc('rgba(232,72,59,.45)', g.x, g.y, 26 * g.s * (0.5 + q.t / FLY / 2), 7 * g.s * (0.5 + q.t / FLY / 2)); } else if (q.y < 200) disc('rgba(43,37,64,.3)', p.x, p.g, 17 * p.s, 4 * p.s); drawItem(q, p.x, p.y, p.s); });
    for (const r of K.all) if (Math.abs(r.z - me.z) < t.len * 0.9 || K.preview) put(r.z, d => { const q = spot(d, r.x, r.y); if (r === me) { K.sx = q.x; K.sy = q.y; } drawKart(r, q.x, q.y, q.s, q.g); });
    put(0, r => drawArch(spot(r, 0, 0)));
    const quad = (c, x1, w1, y1, x2, w2, y2) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x1 - w1, y1); ctx.lineTo(x2 - w2, y2); ctx.lineTo(x2 + w2, y2); ctx.lineTo(x1 + w1, y1); ctx.fill(); };
    for (let i = VIEW; i >= 0; i--) {
      const z1 = (i - part) * SEG, z2 = z1 + SEG;
      if (z1 > 420) {
        const s = seg(i), y1 = Math.ceil(py(t.y[s], z1)), y2 = Math.floor(py(t.y[(s + 1) % t.n], z2)), x1 = px(mx[i], z1), x2 = px(mx[i + 1], z2), w1 = F * RW / z1, w2 = F * RW / z2;
        if (y1 > y2 && y2 < VH) { // facing us
          const c = t.paint[i][(s >> 2) & 1];
          ctx.fillStyle = c.grass; ctx.fillRect(0, y2, VW, y1 - y2 + 1);
          quad(c.kerb, x1, w1 * 1.13, y1 + 1, x2, w2 * 1.13, y2); quad(c.road, x1, w1, y1 + 1, x2, w2, y2);
          if (s < 2) { for (let j = 0; j < 12; j++) { const f = (j - 5.5) / 6; quad((j + s) % 2 ? '#fff' : DARK, x1 + f * w1, w1 / 12, y1, x2 + f * w2, w2 / 12, y2); } }
          else if ((s >> 2) & 1 && i < 110) for (const f of [-0.33, 0.33]) quad(c.line, x1 + f * w1, w1 * 0.016, y1, x2 + f * w2, w2 * 0.016, y2);
          const p = t.padAt[s]; if (p) { const hot = ((K.t >> 2) + s) % 2; quad('#e8483b', x1 + p.x * w1, w1 * PAD_W, y1 + 1, x2 + p.x * w2, w2 * PAD_W, y2);
            for (const d of [-1, 1]) { ctx.fillStyle = hot ? '#fff6c2' : '#ffd23f'; const a = x1 + p.x * w1, b = x2 + p.x * w2; ctx.beginPath(); ctx.moveTo(a + d * w1 * 0.24, y1); ctx.lineTo(b, y2); ctx.lineTo(b, y2 + (y1 - y2) * 0.45); ctx.lineTo(a + d * w1 * 0.12, y1); ctx.fill(); } }
        }
      }
      const j = i + 1; // things stand on the strip behind this one, so the road never covers their feet
      if (j > VIEW || z2 < 700) continue;
      const sj = seg(j), za = (j - part) * SEG, zb = za + SEG, ramp = t.rampAt[sj];
      if (ramp) { const k1 = (sj - ramp.s) / RAMP_N, k2 = k1 + 1 / RAMP_N, h1 = RAMP_H * k1 * k1, h2 = RAMP_H * k2 * k2, ya = t.y[sj], yb = t.y[(sj + 1) % t.n], a = px(mx[j] + ramp.x * RW, za), b = px(mx[j + 1] + ramp.x * RW, zb), wa = F * RW * RAMP_W / za, wb = F * RW * RAMP_W / zb;
        for (const d of [-1, 1]) poly('#7a4a22', a + d * wa, py(ya, za), a + d * wa, py(ya + h1, za), b + d * wb, py(yb + h2, zb), b + d * wb, py(yb, zb));
        quad(sj % 2 ? '#ffd23f' : '#4fa8f0', a, wa, py(ya + h1, za) + 1, b, wb, py(yb + h2, zb)); quad('#fff', a, wa * 0.12, py(ya + h1, za) + 1, b, wb * 0.12, py(yb + h2, zb)); }
      for (const o of t.things[sj]) if (za > 700) { const q = { x: px(mx[j] + o.x * RW, za), y: py(t.y[sj], za), s: F / za * UNIT }; if (q.x > -160 * q.s && q.x < VW + 160 * q.s) { ctx.globalAlpha = clamp((VIEW - j) / 25, 0, 1); drawThing(o, q.x, q.y, q.s); ctx.globalAlpha = 1; } }
      if (on[j]) for (const o of on[j].sort((a, b) => b.r - a.r)) o.fn(o.r);
    }
    if (me.boost && !K.preview) { ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1.5; for (let i = 0; i < 14; i++) { const a = Math.random() * 6.283, r = 150 + Math.random() * 60; ctx.beginPath(); ctx.moveTo(mid + Math.cos(a) * r * 1.5, 130 + Math.sin(a) * r); ctx.lineTo(mid + Math.cos(a) * (r + 45) * 1.5, 130 + Math.sin(a) * (r + 45)); ctx.stroke(); } }
    for (const q of K.parts) { ctx.globalAlpha = Math.min(1, q.life / 12); ctx.fillStyle = q.color; ctx.fillRect(q.x - 1.5, q.y - 1.5, 3.5, 3.5); } ctx.globalAlpha = 1;
    if (!K.preview && K.phase !== 'pick') drawHud();
  }
  function drawArch(q) { // the start and finish banner
    const w = 1.22 * RW / UNIT; ctx.save(); ctx.translate(q.x, q.y); ctx.scale(q.s, q.s);
    for (const s of [-1, 1]) { box(DARK, s * w - 7, -172, 14, 172); box('#e8483b', s * w - 5, -170, 10, 170); for (let i = 0; i < 6; i++) box('#fff', s * w - 5, -160 + i * 28, 10, 12); }
    box(DARK, -w - 9, -200, w * 2 + 18, 40); const n = 22, c = (w * 2 + 14) / n; for (let i = 0; i < n; i++) for (const r of [0, 1]) box((i + r) % 2 ? '#fff' : '#3a3352', -w - 7 + i * c, -198 + r * 18, c + 0.5, 18);
    disc(DARK, 0, -180, 27); disc('#4fa8f0', 0, -180, 24); TILES.starPath(ctx, 0, -180, 18, 8); ctx.fillStyle = '#ffd23f'; ctx.fill();
    ctx.restore();
  }
  function drawHud() {
    const rx = VW - (isTouch ? 60 : 8), t = K.track; ctx.imageSmoothingEnabled = false;
    drawStarCount();
    if (!G.littlies) {
      text('LAP ' + clamp(K.lap, 1, laps()) + '/' + laps(), rx, 7, { size: 12, align: 'right', color: '#8be06a' }); text(secs(K.clock), rx, 22, { size: 10, align: 'right' });
      if (K.phase !== 'done') text(ORD[K.place - 1], 8, 34, { size: 24, color: ['#ffd23f', '#e8e4f4', '#ffb070'][K.place - 1] || '#fff', font: '"Comic Sans MS", cursive, sans-serif' });
    }
    // little map with everyone on it
    const cx = VW - 40, cy = 84, R = 56, at = r => t.mini[Math.floor(mod(r.z, t.len) / SEG)]; ctx.lineJoin = 'round';
    for (const [w, c] of [[6, 'rgba(43,37,64,.75)'], [3, '#fff']]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); t.mini.forEach((p, i) => { if (i % 8 === 0) ctx.lineTo(cx + p[0] * R, cy + p[1] * R); }); ctx.closePath(); ctx.stroke(); }
    for (const r of [...K.rivals, K.me]) { const p = at(r), me = r === K.me; disc(DARK, cx + p[0] * R, cy + p[1] * R, me ? 5 : 3.4); disc(me ? '#ff3b2c' : CLR[r.id], cx + p[0] * R, cy + p[1] * R, me ? 3.8 : 2.4); }
    if (K.phase === 'count' || (K.phase === 'race' && K.t < 45)) { // start lights: three red, then green
      const go = K.phase === 'race', y = 44; box(DARK, mid() - 48, y - 17, 96, 34, 14);
      [50, 90, 130].forEach((n, i) => { const lit = go || K.t >= n; disc(go ? '#5cf05c' : lit ? '#ff4a3c' : '#5d5873', mid() + (i - 1) * 30, y, 11); if (lit) disc('rgba(255,255,255,.55)', mid() + (i - 1) * 30 - 3, y - 4, 3); });
      if (!go && !G.littlies) box('rgba(43,37,64,.72)', mid() - 118, 64, 236, 40, 12);
      if (go && !G.littlies) text('GO!', mid(), 68, { size: 26, align: 'center', color: '#8be06a' });
      if (!go && !G.littlies) { text(t.name, mid(), 68, { size: 15, align: 'center', color: '#ffd23f' }); text(isTouch ? 'Hold GAS to go    ◀ ▶ steer    JUMP hops' : 'Hold Up to go    Left, Right steer    Space hops', mid(), 88, { size: 9, align: 'center' }); }
    }
    if (K.phase === 'race' && !G.littlies && K.t > 70 && K.me.v < 6 && !K.msg && (K.t >> 4) % 3) text(isTouch ? 'Hold GAS to go!' : 'Hold the Up arrow to go!', mid(), 66, { size: 16, align: 'center', color: '#8be06a' });
    if (K.msg) text(K.msg.text, mid(), K.phase === 'done' ? 56 : 66, { size: K.phase === 'done' ? 28 : 18, align: 'center', color: K.msg.color });
    if (K.phase === 'done') for (let i = 0; i < 50; i++) { ctx.fillStyle = ['#ffd23f', '#ff6fa8', '#8be06a', '#7ec8ff', '#b48cff'][i % 5]; ctx.fillRect((hash(i) * VW + Math.sin(K.done * 0.05 + i) * 12), (hash(i + 60) * VH + K.done * (1 + hash(i + 9))) % VH, 4, 5); }
    if (G.littlies && K.done > 140) { ctx.fillStyle = `rgba(43,37,64,${clamp((K.done - 140) / 28, 0, 1)})`; ctx.fillRect(0, 0, VW, VH); }
  }
  const mid = () => VW / 2;
  function drawStand(x, y) { // on the driving map: a chequered flag and a parked kart
    ctx.save(); ctx.translate(x, y); box('#7a4a22', -2, -62, 4, 62); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) box((i + j) % 2 ? '#fff' : DARK, 2 + i * 7, -62 + j * 7 + Math.sin(i * 0.8) * 2, 7, 7); ctx.imageSmoothingEnabled = true; ctx.restore(); drawPodCar(x - 34, y, FRUIT_IDS.find(id => id !== settings.hero));
  }
  return { start, race, leave, kartArt, showPick, pickKey, update, render, drawStand, build, TRACKS, SEG, get data() { return K; }, get racing() { return !!K && (K.phase === 'count' || K.phase === 'race'); } };
})();

function frame(ts) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (ts - last) / 1000 || 0); last = ts;
  if (state === 'story') {
    acc += dt; let n = 0;
    while (acc >= 1 / 60 && n < 5) { Story.update(); acc -= 1 / 60; n++; }
    if (state === 'story') Story.render();
    return;
  }
  if (state === 'drive' || (state === 'paused' && pausedFrom === 'drive')) {
    if (state === 'drive') { acc += dt; let n = 0; while (acc >= 1 / 60 && n < 5 && state === 'drive') { Drive.update(); acc -= 1 / 60; n++; } } else acc = 0;
    if (state === 'drive' || state === 'paused') { Drive.render(); return; }
  }
  if (!G) { drawIdle(ts); return; }
  const running = () => ['play', 'dying', 'outro', 'ride', 'farm', 'kart'].includes(state);
  if (running()) {
    acc += dt; let n = 0;
    while (acc >= 1 / 60 && n < 5) { update(); acc -= 1 / 60; n++; if (!running()) break; }
  } else acc = 0;
  if (!G) return; // littlies mode goes straight from the ending to the driving game
  render(); showJetButton();
}
function drawIdle(ts) { // attract backdrop behind the menu
  drawSky(ts * 0.03, false, BIOMES.meadow);
  ctx.fillStyle = '#5cc43f'; ctx.fillRect(0, 13 * T, VW, VH);
}
// exposed for automated testing
window.__tcf = { get G() { return G; }, get state() { return state; }, step: n => { for (let i = 0; i < n; i++) state === 'drive' ? Drive.update() : update(); }, Story, Drive, Farm, Kart, generateLevel };

// ---------------------------------------------------------------- UI
function getBest() { const b = JSON.parse(localStorage.getItem('tcf-best') || 'null') || {}; return { levels: b.levels || 0, stars: b.stars || 0 }; }
function saveBest(levels, stars) { const b = getBest(); localStorage.setItem('tcf-best', JSON.stringify({ levels: Math.max(b.levels, levels), stars: Math.max(b.stars, stars) })); }
// shrink the menu to fit the screen so it never needs scrolling (short landscape phones)
function fitMenu() {
  const menu = $('#menu'), inner = menu.querySelector('.menu-inner');
  if (menu.classList.contains('hidden')) return;
  inner.style.transform = ''; inner.style.marginBottom = '';
  const h = Math.max(inner.offsetHeight, inner.scrollHeight), w = Math.max(inner.offsetWidth, inner.scrollWidth);
  const s = Math.min(1, (menu.clientHeight - 6) / h, (menu.clientWidth - 6) / w);
  if (s < 1) {
    inner.style.transformOrigin = 'top center';
    inner.style.transform = `scale(${s})`;
    inner.style.marginBottom = -(h * (1 - s)) + 'px';
  }
}
function showMenu() {
  state = 'menu'; Music.stop(); G = null;
  $('#menu').classList.remove('hidden'); $('#panel').classList.add('hidden'); $('#touch').classList.add('hidden'); $('#kart-pick').classList.add('hidden'); document.body.classList.remove('farm', 'kart');
  const best = getBest();
  $('#best').textContent = best.levels || best.stars ? `Best: ${best.levels} level${best.levels === 1 ? '' : 's'} completed, ${best.stars} stars` : '';
  $('#version').textContent = 'Game version ' + GAME_VERSION;
  resize(); fitMenu();
}
let pausedFrom = 'play';
function openGame(driving) { // hide the menus and show the right touch controls
  Sound.init();
  saveSettings();
  $('#menu').classList.add('hidden'); $('#panel').classList.add('hidden');
  if (isTouch) $('#touch').classList.remove('hidden');
  document.body.classList.toggle('driving', driving); document.body.classList.remove('farm', 'kart');
  if (document.activeElement) document.activeElement.blur();
}
// the driving game: choose the next world by driving there
function startDrive(run) {
  openGame(true);
  G = null; state = 'drive'; acc = 0; resize(); Drive.start(run); Music.start('drive');
}
function startGame(seed, run, world) {
  openGame(false);
  newGame(seed, run && Object.assign({}, run), world);
  if (G.L.kart) { state = 'kart'; document.body.classList.toggle('kart', !G.littlies); acc = 0; resize(); Kart.start(); return; }
  const farm = G.L.farm;
  if (farm) Farm.start();
  document.body.classList.toggle('farm', !!farm);
  state = farm ? 'farm' : 'play'; acc = 0; Music.start(farm ? 'farm' : 'level');
  resize();
}
function pauseGame() {
  if (state !== 'paused') pausedFrom = state;
  state = 'paused';
  if (pausedFrom === 'drive') {
    Drive.release();
    showPanel('Paused', '<div class="say">Which world will you drive to?</div>', [['▶ Keep driving', resumeGame],
      [Sound.muted ? '🔇 Sound: off' : '🔊 Sound: on', toggleMute, 'secondary'], ['🏠 Back to menu', showMenu, 'secondary']], { kind: 'pause', emoji: '😴' });
    return;
  }
  if (pausedFrom === 'farm') {
    showPanel('Paused', '<div class="say">The animals are having a little rest.</div>', [['▶ Keep playing', resumeGame],
      ...(Farm.data.show ? [['🐮 Back to the farm', () => { Farm.endShow(); resumeGame(); }, 'secondary']] : []),
      [Sound.muted ? '🔇 Sound: off' : '🔊 Sound: on', toggleMute, 'secondary'], ['🏠 Back to menu', showMenu, 'secondary']], { kind: 'pause', emoji: '🐷' });
    return;
  }
  if (pausedFrom === 'kart') {
    const id = Kart.data.track.id, go = fn => () => { resumeGame(); fn(); };
    showPanel('Paused', '<div class="say">The karts are waiting for you.</div>', [['▶ Keep racing', resumeGame], ['🔄 Start again', go(() => Kart.race(id)), 'secondary'],
      ['🏎️ Pick a track', go(Kart.showPick), 'secondary'], ['🚗 Leave the races', go(Kart.leave), 'secondary'],
      [Sound.muted ? '🔇 Sound: off' : '🔊 Sound: on', toggleMute, 'secondary'], ['🏠 Back to menu', showMenu, 'secondary']], { kind: 'pause many', emoji: '🏎️' });
    return;
  }
  showPanel('Paused', `<div class="chips"><span class="chip c-blue">🏁 Level ${G.run.level}</span><span class="chip c-yellow">⭐ ${totalStars()}</span>${G.littlies ? '' : `<span class="chip c-pink">❤️ ${G.lives} ${G.lives === 1 ? 'life' : 'lives'}</span>`}</div>`, [
    ['▶ Keep playing', resumeGame], ['🔄 Start this level again', () => startGame(G.seed, G.run, G.L.biome), 'secondary'],
    [Sound.muted ? '🔇 Sound: off' : '🔊 Sound: on', toggleMute, 'secondary'], ['🏠 Back to menu', showMenu, 'secondary']], { kind: 'pause', emoji: '😴' });
}
function resumeGame() { $('#panel').classList.add('hidden'); state = pausedFrom; for (const k in keys) keys[k] = false; syncInput(); }
function toggleMute() { Sound.muted = !Sound.muted; settings.muted = Sound.muted; saveSettings(); updateMuteLabels(); if (state === 'paused') pauseGame(); }
function updateMuteLabels() { $('#mute-menu').textContent = Sound.muted ? '🔇 Sound: off' : '🔊 Sound: on'; }
function heroPic(id, scale = 3) {
  const c = document.createElement('canvas'), fw = 24, fh = 32; c.width = fw * scale; c.height = fh * scale; c.className = 'panel-hero';
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false; if (IMG[id]) g.drawImage(IMG[id], 0, 0, fw, fh, 0, 0, fw * scale, fh * scale); return c;
}
function showPanel(title, body, buttons, opt = {}) {
  const inner = $('#panel .panel-inner');
  inner.className = 'panel-inner ' + (opt.kind || '');
  inner.style.animation = 'none'; void inner.offsetWidth; inner.style.animation = '';
  $('#panel-title').textContent = title; $('#panel-body').innerHTML = body;
  const top = $('#panel-top'); top.innerHTML = '';
  if (opt.emoji) { const e = document.createElement('span'); e.className = 'panel-emoji'; e.textContent = opt.emoji; top.appendChild(e); }
  if (G && G.hero) top.appendChild(heroPic(G.hero.id));
  const fx = $('#confetti'); fx.innerHTML = '';
  if (/win/.test(opt.kind)) for (let i = 0; i < 40; i++) { const d = document.createElement('i');
    d.style.left = Math.random() * 100 + '%'; d.style.background = ['#ffd23f', '#ff6fa8', '#8be06a', '#7ec8ff', '#b48cff'][i % 5];
    d.style.animationDelay = (Math.random() * 1.2).toFixed(2) + 's'; d.style.animationDuration = (2 + Math.random() * 1.5).toFixed(2) + 's'; fx.appendChild(d); }
  const box = $('#panel-buttons'); box.innerHTML = '';
  for (const [label, fn, cls] of buttons) { const b = document.createElement('button'); b.textContent = label; if (cls) b.className = cls; b.addEventListener('click', fn); box.appendChild(b); }
  $('#panel').classList.remove('hidden');
  box.firstChild && box.firstChild.focus();
}
function stats(done) {
  const got = G.stars, all = G.L.totalStars, k = all ? got / all : 0;
  const rating = done ? `<div class="rating">${[0.25, 0.5, 0.8].map(t => `<span class="${k >= t ? 'on' : ''}">★</span>`).join('')}</div>` : '';
  return rating + `<div class="tiles">
    <div class="tile c-yellow"><b>⭐ ${got} / ${all}</b><span>Stars grabbed</span></div>
    <div class="tile c-pink"><b>💥 ${G.run.squashed + G.squashed}</b><span>Baddies bopped</span></div>
    <div class="tile c-green"><b>🏆 ${G.run.level - (done ? 0 : 1)}</b><span>Levels done</span></div>
    <div class="tile c-blue"><b>⏱️ ${fmtTime(G.time)}</b><span>Time</span></div>
  </div><div class="total">Total stars so far: <b>${totalStars()}</b></div>`;
}
function showGameOver() {
  Music.stop(); saveBest(G.run.level - 1, totalStars());
  const retry = Object.assign({}, G.run, { lives: START_LIVES });
  showPanel('Oh no! Game over', `<div class="say">Don't give up, you can do it!</div>` + stats(false),
    [['🔄 Try level ' + G.run.level + ' again', () => startGame(G.seed, retry, G.L.biome)], ['✨ New game', () => startDrive(), 'secondary'], ['🏠 Back to menu', showMenu, 'secondary']], { kind: 'over', emoji: '😵' });
}
function showWin() {
  if (!G.littlies) saveBest(G.run.level, totalStars());
  const next = { level: G.run.level + 1, stars: totalStars(), lives: G.lives, squashed: G.run.squashed + G.squashed, prevBiome: G.L.biome };
  if (G.littlies) { startDrive(next); return; } // no pop-up to read, just keep going
  showPanel('Level ' + G.run.level + ' complete!', `<div class="say">Hooray! You beat ${BOSSES[G.L.bossKind].name}!</div>` + stats(true),
    [['🚗 Drive to the next world!', () => startDrive(next)], ['🏠 Back to menu', showMenu, 'secondary']], { kind: 'win', emoji: '🎉' });
}
// Full screen: Android and computers use the fullscreen API. iPhone Safari has none, so we show
// how to Add to Home Screen instead (the manifest then opens the game with no browser bar).
function setupFullscreen() {
  const el = document.documentElement, d = document;
  const canFS = !!(el.requestFullscreen || el.webkitRequestFullscreen);
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const installed = matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone === true;
  const isFull = () => !!(d.fullscreenElement || d.webkitFullscreenElement);
  const btns = [...document.querySelectorAll('.fs-btn')];
  const refresh = () => {
    const show = !installed && canFS;
    for (const b of btns) { b.classList.toggle('hidden', !show); b.textContent = isFull() ? '⛶ Leave full screen' : '⛶ Full screen'; }
  };
  const toggle = () => {
    if (!canFS) { $('#ios-tip').classList.remove('hidden'); return; }
    if (isFull()) { (d.exitFullscreen || d.webkitExitFullscreen).call(d); return; }
    Promise.resolve((el.requestFullscreen || el.webkitRequestFullscreen).call(el, { navigationUI: 'hide' }))
      .then(() => { try { screen.orientation.lock('landscape').catch(() => {}); } catch (e) {} }).catch(() => {});
  };
  for (const b of btns) b.addEventListener('click', e => { e.stopPropagation(); toggle(); });
  $('#ios-tip-close').addEventListener('click', () => $('#ios-tip').classList.add('hidden'));
  setupInstall(isIOS, installed);
  d.addEventListener('fullscreenchange', () => { refresh(); resize(); fitMenu(); });
  d.addEventListener('webkitfullscreenchange', () => { refresh(); resize(); fitMenu(); });
  refresh();
}
// Install as an app: Android/Chrome gives us a real install prompt (beforeinstallprompt);
// iPhone/iPad Safari has none, so the button shows the Add to Home Screen steps instead.
function setupInstall(isIOS, installed) {
  const btns = [...document.querySelectorAll('.install-btn')];
  let prompt = null;
  const show = on => btns.forEach(b => b.classList.toggle('hidden', !on));
  show(!installed && isIOS);
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; if (!installed) show(true); fitMenu(); });
  addEventListener('appinstalled', () => { prompt = null; show(false); fitMenu(); });
  for (const b of btns) b.addEventListener('click', async e => {
    e.stopPropagation();
    if (prompt) { const p = prompt; prompt = null; p.prompt(); try { const r = await p.userChoice; if (r.outcome !== 'accepted') prompt = p; else show(false); } catch (err) {} }
    else $('#ios-tip').classList.remove('hidden');
  });
  // the service worker makes the game installable and lets it open without internet
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost'))
    navigator.serviceWorker.register('sw.js').catch(() => {});
}
function buildMenu() {
  const mkThumb = (id, fw, fh, frame, scale) => { const c = document.createElement('canvas'); c.width = fw * scale; c.height = fh * scale;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(IMG[id], frame * fw, 0, fw, fh, 0, 0, fw * scale, fh * scale); return c; };
  const rows = { fruits: $('#heroes-fruits'), kids: $('#heroes-kids') };
  const heroBtns = [];
  for (const h of HEROES) {
    const b = document.createElement('button'); b.className = 'hero'; b.type = 'button';
    b.appendChild(mkThumb(h.id, 24, 32, 0, 2)); const s = document.createElement('span'); s.textContent = h.name; b.appendChild(s);
    b.addEventListener('click', () => { settings.hero = h.id; saveSettings(); heroBtns.forEach(x => x.classList.toggle('selected', x === b)); });
    if (settings.hero === h.id) b.classList.add('selected');
    heroBtns.push(b); rows[h.team].appendChild(b);
  }
  const bad = $('#baddies');
  for (const [id, m] of Object.entries(MINIONS)) {
    const b = document.createElement('button'); b.className = 'baddie'; b.type = 'button';
    b.appendChild(mkThumb(id, 24, m.fh || 32, 0, 2));
    const info = document.createElement('span'); info.className = 'info'; b.appendChild(info);
    const n = document.createElement('span'); n.textContent = m.name; info.appendChild(n);
    const st = document.createElement('span'); st.className = 'state'; info.appendChild(st);
    if (!m.stomp) { const no = document.createElement('span'); no.className = 'note'; no.textContent = "can't be squashed!"; info.appendChild(no); }
    const refresh = () => { const on = settings.enabled[id] !== false; b.classList.toggle('off', !on); st.textContent = on ? 'ON' : 'OFF'; };
    b.addEventListener('click', () => { settings.enabled[id] = settings.enabled[id] === false; saveSettings(); refresh(); });
    refresh(); bad.appendChild(b);
  }
  $('#play').addEventListener('click', () => startDrive());
  $('#kart-back').addEventListener('click', () => Kart.leave());
  const lit = $('#littlies'), showLit = () => { lit.textContent = '🏒 Littlies mode: ' + (settings.littlies ? 'ON' : 'off'); lit.classList.toggle('on', settings.littlies); lit.setAttribute('aria-pressed', settings.littlies); };
  lit.addEventListener('click', () => { settings.littlies = !settings.littlies; saveSettings(); showLit(); fitMenu(); });
  showLit();
  $('#story-btn').addEventListener('click', () => { Sound.init(); $('#menu').classList.add('hidden'); Story.start(showMenu); });
  $('#mute-menu').addEventListener('click', () => { Sound.init(); toggleMute(); });
  updateMuteLabels();
  setupFullscreen();
  // story controls
  $('#skip-btn').addEventListener('click', e => { e.stopPropagation(); Story.skip(); });
  $('#story-ui').addEventListener('click', () => { Sound.init(); if (!Music.timer) Music.start('story'); Story.next(); });
  $('#start-story').addEventListener('click', () => { Sound.init(); $('#tap-start').classList.add('hidden'); Story.start(showMenu); });
  $('#skip-intro').addEventListener('click', () => { $('#tap-start').classList.add('hidden'); showMenu(); });
}

// ---------------------------------------------------------------- boot
addEventListener('resize', () => { resize(); fitMenu(); });
addEventListener('orientationchange', () => setTimeout(() => { resize(); fitMenu(); }, 250));
setupTouch();
resize();
buildTiles();
loadImages().then(() => {
  buildMenu();
  state = 'intro';
  $('#loading').classList.add('hidden');
  $('#tap-start').classList.remove('hidden');
  requestAnimationFrame(frame);
});
})();
