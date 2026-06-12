/* ============================================================
   DREAM ARCHITECT — game.js
   Core simulation: state, production math, dreamers,
   nightmares, shooting thoughts, lucid surge, Dawn prestige,
   saving/loading, offline progress.
   ============================================================ */

const Game = {
  state: null,
  TICK: 0.1,            // seconds per logic tick
  SAVE_KEY: 'dreamArchitectSave_v1',
  _accum: 0,
  _lastFrame: 0,
  _dreamerSeq: 1,
  onEvent: null,        // UI hook: (type, payload) => {}

  /* ---------------- state ---------------- */

  newState() {
    const now = Date.now();
    return {
      v: 1,
      emotions: { wonder: 0, joy: 0, curiosity: 0, fear: 0 },
      lucidity: 0,
      totalLucidity: 0,
      totalWonder: 0,        // wonder shaped this dream (drives Dawn)
      lifetimeWonder: 0,
      structures: {},
      insights: [],
      laws: [],
      lucidUpgrades: {},
      realmsUnlocked: [0],
      activeRealm: 0,
      dreamers: [],          // {id, name, mood, wakesAt}
      nightmares: [],        // {defId, dreamerId, expiresAt, born}
      buffs: [],             // {mult, until, label}
      memories: [],
      stats: { weaves: 0, nightmaresSoothed: 0, dawns: 0, thoughtsCaught: 0,
               dreamersHosted: 0, lawsEnacted: 0 },
      surge: { charge: 0, activeUntil: 0 },
      nextDreamerAt: now + 6000,
      nextNightmareAt: now + 90000,
      lastSeen: now,
      settings: { particles: true },
    };
  },

  init() {
    this.load();
    this._lastFrame = performance.now();
  },

  /* ---------------- helpers ---------------- */

  has(insightId) { return this.state.insights.includes(insightId); },
  luc(id) { return this.state.lucidUpgrades[id] || 0; },
  law(id) { return this.state.laws.includes(id); },
  count(structId) { return this.state.structures[structId] || 0; },
  realmHas(tier) { return this.state.realmsUnlocked.includes(tier); },

  lawSlots() {
    let n = 2;
    if (this.luc('slot3')) n++;
    if (this.luc('slot4')) n++;
    if (this.luc('slot5')) n++;
    return n;
  },

  dreamerCap() {
    let cap = 3;
    if (this.has('shared')) cap += 4;
    if (this.luc('beacon')) cap += 3;
    if (this.law('fly')) cap += 2;
    return cap;
  },

  /* ---------------- multipliers ---------------- */

  getMults() {
    const s = this.state;
    const m = {
      all: 1, wonder: 1, joy: 1, curiosity: 1,
      click: 1, arrival: 1, nmInterval: 1, nmReward: 1,
      offline: 0.5, thought: 1, fearLeak: 1,
    };

    // structures with auras
    m.all *= 1 + 0.04 * this.count('clock');
    m.click *= 1 + 0.01 * this.count('orchard');

    // dreamers present amplify the dream
    m.all *= 1 + 0.10 * s.dreamers.length;

    // memories
    m.all *= 1 + 0.02 * s.memories.length;

    // insights
    if (this.has('fingers')) m.click *= 3;
    if (this.has('recurring')) m.all *= 1.25;
    if (this.has('falling')) m.thought *= 3;
    if (this.has('deeper')) m.all *= 1.5;
    if (this.has('symbol')) m.nmReward *= 2;
    if (this.has('honeycomb')) m.offline *= 2;
    if (this.has('fractal')) m.wonder *= 2;
    if (this.has('chorus')) { m.joy *= 2; m.curiosity *= 2; }
    if (this.has('axis')) m.all *= 2;

    // dream laws
    if (this.law('gravity')) { m.wonder *= 1.5; m.joy *= 0.8; }
    if (this.law('honey'))   { m.all *= 1.25; m.arrival *= 0.75; }
    if (this.law('doors'))   { m.curiosity *= 1.75; }
    if (this.law('colors'))  { m.joy *= 1.5; m.curiosity *= 0.85; }
    if (this.law('moon'))    { m.nmInterval *= 1.67; m.fearLeak *= 0.5; }
    if (this.law('edges'))   { m.click *= 3; m.all *= 0.9; }
    if (this.law('fly'))     { m.arrival *= 1.5; }
    if (this.law('sleep'))   { m.offline *= 1.5; }

    // lucidity upgrades
    if (this.luc('weaver')) m.click *= 5;
    if (this.luc('beacon')) m.arrival *= 1.5;
    m.all *= Math.pow(2, this.luc('deep'));
    if (this.luc('sigil')) m.all *= 1 + 0.02 * s.lucidity;

    // unlocked realm bonuses (permanent)
    for (const realm of DATA.realms) {
      if (!this.realmHas(realm.id)) continue;
      if (realm.bonus.all) m.all *= realm.bonus.all;
      if (realm.bonus.wonder) m.wonder *= realm.bonus.wonder;
    }

    // temporary buffs + lucid surge
    const now = Date.now();
    for (const b of s.buffs) if (b.until > now) m.all *= b.mult;
    if (s.surge.activeUntil > now) m.all *= 8;

    // fear chills arrivals
    m.arrival /= 1 + s.emotions.fear / 500;

    return m;
  },

  /* base passive production from structures, before multipliers */
  baseProduction() {
    const out = { wonder: 0, joy: 0, curiosity: 0 };
    for (const def of DATA.structures) {
      const n = this.count(def.id);
      if (!n) continue;
      for (const k in def.produces) out[k] += def.produces[k] * n;
    }
    return out;
  },

  /* net displayed rates per second (excluding lighthouse transmutation) */
  ratesPerSec() {
    const m = this.getMults();
    const base = this.baseProduction();
    const r = {
      wonder: base.wonder * m.all * m.wonder,
      joy: base.joy * m.all * m.joy,
      curiosity: base.curiosity * m.all * m.curiosity,
      fear: 0,
    };
    // dreamer trickle: each dreamer leaks a little of their mood
    for (const d of this.state.dreamers) {
      const emo = DATA.moods[d.mood].emotion;
      if (emo === 'fear') r.fear += 0.25 * m.fearLeak;
      else r[emo] += 0.4 * m.all;
    }
    if (this.law('doors')) r.fear += 0.5;
    r.fear -= Math.min(this.count('lighthouse'), 999999); // potential transmutation drain
    if (r.fear < 0 && this.state.emotions.fear <= 0) r.fear = 0;
    return r;
  },

  weavePower() {
    const m = this.getMults();
    const wps = this.baseProduction().wonder * m.all * m.wonder;
    return Math.max(1, wps * 0.02) * m.click;
  },

  /* ---------------- structures ---------------- */

  structCost(def, buyN = 1) {
    const owned = this.count(def.id);
    const cost = {};
    for (const k in def.base) {
      let total = 0;
      for (let i = 0; i < buyN; i++) total += def.base[k] * Math.pow(def.scale, owned + i);
      cost[k] = total;
    }
    return cost;
  },

  canAfford(cost) {
    for (const k in cost) if (this.state.emotions[k] < cost[k]) return false;
    return true;
  },

  pay(cost) {
    for (const k in cost) this.state.emotions[k] -= cost[k];
  },

  buyStructure(id, buyN = 1) {
    const def = DATA.structures.find(d => d.id === id);
    if (!def || !this.realmHas(def.realm)) return false;
    const cost = this.structCost(def, buyN);
    if (!this.canAfford(cost)) return false;
    this.pay(cost);
    this.state.structures[id] = this.count(id) + buyN;
    this.emit('built', { def, n: buyN });
    return true;
  },

  /* ---------------- insights / laws / lucidity ---------------- */

  buyInsight(id) {
    const def = DATA.insights.find(d => d.id === id);
    if (!def || this.has(id)) return false;
    if (this.state.emotions.curiosity < def.cost) return false;
    this.state.emotions.curiosity -= def.cost;
    this.state.insights.push(id);
    this.emit('insight', { def });
    return true;
  },

  toggleLaw(id) {
    const s = this.state;
    const i = s.laws.indexOf(id);
    if (i >= 0) { s.laws.splice(i, 1); return true; }
    if (s.laws.length >= this.lawSlots()) return false;
    s.laws.push(id);
    s.stats.lawsEnacted++;
    this.emit('law', { id });
    return true;
  },

  buyLucidUpgrade(id) {
    const def = DATA.lucidUpgrades.find(d => d.id === id);
    const owned = this.luc(id);
    if (!def || owned >= def.max) return false;
    const cost = Math.round(def.cost * Math.pow(def.costScale || 1, owned));
    if (this.state.lucidity < cost) return false;
    this.state.lucidity -= cost;
    this.state.lucidUpgrades[id] = owned + 1;
    this.emit('lucid', { def });
    return true;
  },

  lucidUpgradeCost(def) {
    return Math.round(def.cost * Math.pow(def.costScale || 1, this.luc(def.id)));
  },

  unlockRealm(id) {
    const realm = DATA.realms[id];
    if (!realm || this.realmHas(id) || this.state.lucidity < realm.cost) return false;
    this.state.lucidity -= realm.cost;
    this.state.realmsUnlocked.push(id);
    this.state.activeRealm = id;
    this.emit('realm', { realm });
    return true;
  },

  attuneRealm(id) {
    if (this.realmHas(id)) this.state.activeRealm = id;
  },

  /* ---------------- weaving (manual clicks) ---------------- */

  weave() {
    const gain = this.weavePower();
    this.state.emotions.wonder += gain;
    this.state.totalWonder += gain;
    this.state.lifetimeWonder += gain;
    this.state.stats.weaves++;
    return gain;
  },

  /* ---------------- dreamers ---------------- */

  spawnDreamer() {
    const s = this.state;
    const who = DATA.dreamerWho[Math.floor(Math.random() * DATA.dreamerWho.length)];
    const detail = DATA.dreamerDetail[Math.floor(Math.random() * DATA.dreamerDetail.length)];
    const moods = ['wondering', 'joyful', 'curious'];
    const d = {
      id: this._dreamerSeq++,
      name: `${who} ${detail}`,
      mood: moods[Math.floor(Math.random() * moods.length)],
      wakesAt: Date.now() + (300 + Math.random() * 360) * 1000,
      seed: Math.random() * 1000,
    };
    s.dreamers.push(d);
    s.stats.dreamersHosted++;
    this.emit('dreamerArrived', { d });
  },

  wakeDreamer(d, gift = true) {
    const s = this.state;
    const i = s.dreamers.findIndex(x => x.id === d.id);
    if (i < 0) return;
    s.dreamers.splice(i, 1);
    // remove any nightmare attached to them
    s.nightmares = s.nightmares.filter(n => n.dreamerId !== d.id);
    if (gift) {
      const emo = DATA.moods[d.mood].emotion;
      if (emo !== 'fear') {
        const r = this.ratesPerSec();
        const amount = Math.max(10, r[emo] * 60);
        s.emotions[emo] += amount;
        if (emo === 'wonder') { s.totalWonder += amount; s.lifetimeWonder += amount; }
        this.emit('parting', { d, emo, amount });
      }
    } else {
      this.emit('fled', { d });
    }
  },

  /* ---------------- nightmares ---------------- */

  spawnNightmare() {
    const s = this.state;
    const calm = s.dreamers.filter(d => d.mood !== 'afraid');
    if (!calm.length || s.nightmares.length >= 2) return;
    const d = calm[Math.floor(Math.random() * calm.length)];
    const def = DATA.nightmares[Math.floor(Math.random() * DATA.nightmares.length)];
    d.prevMood = d.mood;
    d.mood = 'afraid';
    s.nightmares.push({ defId: def.id, dreamerId: d.id, born: Date.now(), expiresAt: Date.now() + 110000 });
    this.emit('nightmare', { def, d });
  },

  nightmareDef(nm) { return DATA.nightmares.find(x => x.id === nm.defId); },

  approachCost(approach) {
    const r = this.ratesPerSec();
    if (approach === 'embrace')    return { joy: Math.max(15, r.joy * 45) };
    if (approach === 'illuminate') return { curiosity: Math.max(15, r.curiosity * 45) };
    return { wonder: Math.max(25, r.wonder * 30) };
  },

  confrontNightmare(nm, approach) {
    const s = this.state;
    if (!s.nightmares.includes(nm)) return { ok: false }; // already gone
    const def = this.nightmareDef(nm);
    const cost = this.approachCost(approach);
    if (!this.canAfford(cost)) return { ok: false };
    this.pay(cost);

    const correct = approach === def.weakness;
    const m = this.getMults();
    const r = this.ratesPerSec();
    const seconds = (correct ? 300 : 60) * m.nmReward;
    const reward = {};
    for (const emo of ['wonder', 'joy', 'curiosity']) {
      reward[emo] = Math.max(10, r[emo] * seconds);
      s.emotions[emo] += reward[emo];
    }
    s.totalWonder += reward.wonder;
    s.lifetimeWonder += reward.wonder;

    // free the dreamer
    const d = s.dreamers.find(x => x.id === nm.dreamerId);
    if (d) { d.mood = 'joyful'; d.wakesAt += 120000; }
    s.nightmares = s.nightmares.filter(x => x !== nm);
    s.stats.nightmaresSoothed++;

    if (correct) {
      s.buffs.push({ mult: 2, until: Date.now() + 60000, label: "Dreamer's Gratitude" });
    } else {
      s.emotions.fear += 15;
    }
    this.emit('soothed', { def, correct, reward });
    return { ok: true, correct, reward };
  },

  expireNightmare(nm) {
    const s = this.state;
    const def = this.nightmareDef(nm);
    const d = s.dreamers.find(x => x.id === nm.dreamerId);
    s.nightmares = s.nightmares.filter(x => x !== nm);
    if (this.luc('whisper') && Math.random() < 0.5) {
      if (d) d.mood = d.prevMood || 'wondering';
      s.stats.nightmaresSoothed++;
      this.emit('whispered', { def });
      return;
    }
    if (d) this.wakeDreamer(d, false);
    s.emotions.fear += 25;
    this.emit('escaped', { def });
  },

  /* ---------------- shooting thoughts (handled visually by Canvas) ---------------- */

  catchThought() {
    const s = this.state;
    const m = this.getMults();
    const r = this.ratesPerSec();
    const gain = Math.max(15, r.wonder * 60) * m.thought;
    s.emotions.wonder += gain;
    s.totalWonder += gain;
    s.lifetimeWonder += gain;
    s.stats.thoughtsCaught++;
    return gain;
  },

  thoughtInterval() {
    const doors = this.count('door');
    return (25 + Math.random() * 30) * 1000 / (1 + 0.06 * doors);
  },

  /* ---------------- lucid surge ---------------- */

  SURGE_CHARGE_TIME: 90,
  SURGE_DURATION: 12,

  activateSurge() {
    const s = this.state;
    if (s.surge.charge < 1 || s.surge.activeUntil > Date.now()) return false;
    s.surge.charge = 0;
    s.surge.activeUntil = Date.now() + this.SURGE_DURATION * 1000;
    this.emit('surge', {});
    return true;
  },

  /* ---------------- Dawn (prestige) ---------------- */

  dawnGain() {
    return Math.floor(Math.sqrt(this.state.totalWonder / 1e5));
  },

  dawn() {
    const s = this.state;
    const gain = this.dawnGain();
    if (gain < 1) return false;
    s.lucidity += gain;
    s.totalLucidity += gain;
    s.stats.dawns++;

    const keep = this.luc('gentle') ? 0.1 : 0;
    for (const k in s.emotions) s.emotions[k] *= keep;
    s.emotions.fear = 0;
    s.structures = {};
    if (this.luc('remember')) s.structures.loom = 5;
    s.insights = [];
    s.laws = [];
    s.dreamers = [];
    s.nightmares = [];
    s.buffs = [];
    s.totalWonder = 0;
    s.surge = { charge: 0, activeUntil: 0 };
    s.nextDreamerAt = Date.now() + 6000;
    s.nextNightmareAt = Date.now() + 90000;
    this.emit('dawn', { gain });
    return true;
  },

  /* ---------------- memories ---------------- */

  checkMemories() {
    const s = this.state;
    for (const mem of DATA.memories) {
      if (s.memories.includes(mem.id)) continue;
      if (mem.test(s)) {
        s.memories.push(mem.id);
        this.emit('memory', { mem });
      }
    }
  },

  /* ---------------- main tick ---------------- */

  frame(nowMs) {
    let dt = (nowMs - this._lastFrame) / 1000;
    this._lastFrame = nowMs;
    if (dt > 5) dt = 5; // tab was hidden; offline handles long gaps
    this._accum += dt;
    while (this._accum >= this.TICK) {
      this.tick(this.TICK);
      this._accum -= this.TICK;
    }
  },

  tick(dt) {
    const s = this.state;
    const now = Date.now();
    const m = this.getMults();
    const base = this.baseProduction();

    // passive production
    const wGain = base.wonder * m.all * m.wonder * dt;
    s.emotions.wonder += wGain;
    s.emotions.joy += base.joy * m.all * m.joy * dt;
    s.emotions.curiosity += base.curiosity * m.all * m.curiosity * dt;
    s.totalWonder += wGain;
    s.lifetimeWonder += wGain;

    // dreamer trickle
    for (const d of s.dreamers) {
      const emo = DATA.moods[d.mood].emotion;
      if (emo === 'fear') s.emotions.fear += 0.25 * m.fearLeak * dt;
      else {
        const g = 0.4 * m.all * dt;
        s.emotions[emo] += g;
        if (emo === 'wonder') { s.totalWonder += g; s.lifetimeWonder += g; }
      }
    }

    // law of doors leaks fear
    if (this.law('doors')) s.emotions.fear += 0.5 * dt;

    // lighthouses transmute fear into wonder
    const lh = this.count('lighthouse');
    if (lh && s.emotions.fear > 0) {
      const drained = Math.min(s.emotions.fear, lh * 1 * dt);
      s.emotions.fear -= drained;
      const made = drained * 25 * m.all * m.wonder;
      s.emotions.wonder += made;
      s.totalWonder += made;
      s.lifetimeWonder += made;
    }

    // fear decays very slowly on its own
    s.emotions.fear = Math.max(0, s.emotions.fear - 0.02 * dt);

    // dreamer arrivals
    if (now >= s.nextDreamerAt) {
      if (s.dreamers.length < this.dreamerCap()) this.spawnDreamer();
      s.nextDreamerAt = now + (25000 / Math.max(0.05, m.arrival)) * (0.7 + Math.random() * 0.6);
    }

    // dreamers wake naturally
    for (const d of [...s.dreamers]) {
      if (now >= d.wakesAt) this.wakeDreamer(d, d.mood !== 'afraid');
    }

    // nightmares
    if (now >= s.nextNightmareAt) {
      this.spawnNightmare();
      s.nextNightmareAt = now + (70000 + Math.random() * 80000) * m.nmInterval;
    }
    for (const nm of [...s.nightmares]) {
      if (now >= nm.expiresAt) this.expireNightmare(nm);
    }

    // buffs expire
    s.buffs = s.buffs.filter(b => b.until > now);

    // surge recharges
    if (s.surge.activeUntil <= now && s.surge.charge < 1) {
      s.surge.charge = Math.min(1, s.surge.charge + dt / this.SURGE_CHARGE_TIME);
    }

    this.checkMemories();
    s.lastSeen = now;
  },

  /* ---------------- offline progress ---------------- */

  applyOffline() {
    const s = this.state;
    const elapsed = (Date.now() - s.lastSeen) / 1000;
    if (elapsed < 90) return null;
    const capped = Math.min(elapsed, 8 * 3600);
    const m = this.getMults();
    const base = this.baseProduction();
    const gains = {
      wonder: base.wonder * m.all * m.wonder * capped * m.offline,
      joy: base.joy * m.all * m.joy * capped * m.offline,
      curiosity: base.curiosity * m.all * m.curiosity * capped * m.offline,
    };
    s.emotions.wonder += gains.wonder;
    s.emotions.joy += gains.joy;
    s.emotions.curiosity += gains.curiosity;
    s.totalWonder += gains.wonder;
    s.lifetimeWonder += gains.wonder;
    s.lastSeen = Date.now();
    s.nextDreamerAt = Date.now() + 5000;
    s.nextNightmareAt = Date.now() + 60000;
    return { seconds: capped, gains };
  },

  /* ---------------- persistence ---------------- */

  save() {
    try {
      this.state.lastSeen = Date.now();
      localStorage.setItem(this.SAVE_KEY, JSON.stringify(this.state));
    } catch (e) { /* storage unavailable; play on */ }
  },

  load() {
    let s = null;
    try {
      const raw = localStorage.getItem(this.SAVE_KEY);
      if (raw) s = JSON.parse(raw);
    } catch (e) { s = null; }
    this.state = Object.assign(this.newState(), s);
    if (s) {
      this.state.emotions = Object.assign({ wonder: 0, joy: 0, curiosity: 0, fear: 0 }, s.emotions);
      this.state.stats = Object.assign(this.newState().stats, s.stats);
      this.state.settings = Object.assign({ particles: true }, s.settings);
      const maxId = this.state.dreamers.reduce((a, d) => Math.max(a, d.id), 0);
      this._dreamerSeq = maxId + 1;
    }
  },

  exportSave() {
    return btoa(unescape(encodeURIComponent(JSON.stringify(this.state))));
  },

  importSave(text) {
    try {
      const s = JSON.parse(decodeURIComponent(escape(atob(text.trim()))));
      if (!s || typeof s !== 'object' || !s.emotions) return false;
      localStorage.setItem(this.SAVE_KEY, JSON.stringify(s));
      this.load();
      return true;
    } catch (e) { return false; }
  },

  wipe() {
    localStorage.removeItem(this.SAVE_KEY);
    this.state = this.newState();
  },

  emit(type, payload) {
    if (this.onEvent) this.onEvent(type, payload);
  },
};

/* ---------------- number formatting ---------------- */

const NUM_SUFFIXES = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];

function fmt(n) {
  if (!isFinite(n)) return '∞';
  if (n < 0) return '-' + fmt(-n);
  if (n < 1000) {
    if (n === Math.floor(n)) return String(n);
    return n < 10 ? n.toFixed(1) : String(Math.floor(n));
  }
  let tier = Math.floor(Math.log10(n) / 3);
  if (tier >= NUM_SUFFIXES.length) return n.toExponential(2).replace('+', '');
  const scaled = n / Math.pow(10, tier * 3);
  return (scaled >= 100 ? scaled.toFixed(0) : scaled.toFixed(1)) + NUM_SUFFIXES[tier];
}

function fmtTime(seconds) {
  seconds = Math.floor(seconds);
  const h = Math.floor(seconds / 3600), m = Math.floor((seconds % 3600) / 60), sec = seconds % 60;
  if (h) return `${h}h ${m}m`;
  if (m) return `${m}m ${sec}s`;
  return `${sec}s`;
}
