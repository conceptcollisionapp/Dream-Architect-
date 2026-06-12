/* ============================================================
   DREAM ARCHITECT — ui.js
   Panels, tabs, modals, toasts, floating numbers.
   ============================================================ */

const UI = {
  activeTab: 'build',
  dirty: true,
  updaters: [],
  els: {},

  init() {
    this.els.emotionRows = document.getElementById('emotionRows');
    this.els.buffList = document.getElementById('buffList');
    this.els.tabContent = document.getElementById('tabContent');
    this.els.dreamersBar = document.getElementById('dreamersBar');
    this.els.toasts = document.getElementById('toasts');
    this.els.modalRoot = document.getElementById('modalRoot');
    this.els.realmChip = document.getElementById('realmChip');
    this.els.surgeBtn = document.getElementById('surgeBtn');
    this.els.dawnBtn = document.getElementById('dawnBtn');
    this.els.weaveHint = document.getElementById('weaveHint');

    this.buildEmotionRows();

    document.querySelectorAll('#tabs button').forEach(btn => {
      btn.addEventListener('click', () => {
        this.activeTab = btn.dataset.tab;
        document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('active', b === btn));
        this.dirty = true;
      });
    });

    this.els.surgeBtn.addEventListener('click', () => {
      if (Game.activateSurge()) this.toast('⚡ LUCID SURGE — the dream bends to you. ×8 everything!', 'gold');
    });
    this.els.dawnBtn.addEventListener('click', () => this.dawnModal());

    Game.onEvent = (type, p) => this.onGameEvent(type, p);

    Dreamscape.onWeave = (gain, x, y) => this.floatText(`+${fmt(gain)} ✦`, x, y, '#c77dff');
    Dreamscape.onThought = (gain, x, y) => {
      this.floatText(`✨ +${fmt(gain)} ✦`, x, y, '#ffd166');
      this.toast(`You caught a shooting thought! +${fmt(gain)} Wonder`, 'gold');
    };
    Dreamscape.onNightmareClick = nm => this.nightmareModal(nm);
  },

  /* ---------------- game events → feedback ---------------- */

  onGameEvent(type, p) {
    switch (type) {
      case 'dreamerArrived':
        this.toast(`💤 ${cap(p.d.name)} drifts into your dream.`); break;
      case 'parting':
        this.toast(`${cap(p.d.name)} wakes gently, leaving +${fmt(p.amount)} ${DATA.emotions[p.emo].name} behind.`); break;
      case 'fled':
        this.toast(`${cap(p.d.name)} jolts awake and flees the dream.`, 'fear'); break;
      case 'nightmare':
        this.toast(`🌑 ${p.def.name} has gripped ${p.d.name}! Click the dark mass to face it.`, 'fear');
        this.dirty = true; break;
      case 'whispered':
        this.toast(`Your whisper soothes ${p.def.name} before it fully wakes. It lies down. It dissolves.`); break;
      case 'escaped':
        this.toast(`${p.def.name} swells unchecked — the dreamer flees, and Fear seeps in.`, 'fear'); break;
      case 'memory':
        this.toast(`🌟 Memory formed: ${p.mem.name} (+2% all production)`, 'gold'); break;
      case 'insight': case 'lucid': case 'realm':
        this.dirty = true; break;
    }
  },

  /* ---------------- emotion panel ---------------- */

  buildEmotionRows() {
    this.els.emotionRows.innerHTML = '';
    this.emotionEls = {};
    for (const key in DATA.emotions) {
      const e = DATA.emotions[key];
      const row = div('emotion-row');
      row.style.setProperty('--c', e.color);
      row.title = e.desc;
      row.innerHTML = `<span class="e-glyph">${e.glyph}</span>
        <span class="e-name">${e.name}</span>
        <span class="e-amt"></span><span class="e-rate"></span>`;
      this.els.emotionRows.appendChild(row);
      this.emotionEls[key] = { amt: row.querySelector('.e-amt'), rate: row.querySelector('.e-rate'), row };
    }
  },

  /* ---------------- per-frame-ish update ---------------- */

  update() {
    const s = Game.state;
    const r = Game.ratesPerSec();

    for (const key in this.emotionEls) {
      const el = this.emotionEls[key];
      el.amt.textContent = fmt(s.emotions[key]);
      const rate = r[key];
      el.rate.textContent = rate ? `${rate > 0 ? '+' : ''}${fmt(rate)}/s` : '';
      if (key === 'fear') el.row.style.display = (s.emotions.fear > 0.5 || rate > 0) ? '' : 'none';
    }

    this.els.weaveHint.textContent = `click the dream to weave  ·  +${fmt(Game.weavePower())} ✦`;

    // buffs
    const now = Date.now();
    const bits = [];
    for (const b of s.buffs) bits.push(`<span class="buff">💖 ${b.label} ×${b.mult} (${fmtTime((b.until - now) / 1000)})</span>`);
    if (s.surge.activeUntil > now) bits.push(`<span class="buff surge-buff">⚡ Lucid Surge ×8 (${Math.ceil((s.surge.activeUntil - now) / 1000)}s)</span>`);
    this.els.buffList.innerHTML = bits.join('');

    // realm chip
    this.els.realmChip.textContent = DATA.realms[s.activeRealm].name;

    // surge button
    if (s.surge.activeUntil > now) {
      this.els.surgeBtn.textContent = `⚡ SURGING ${Math.ceil((s.surge.activeUntil - now) / 1000)}s`;
      this.els.surgeBtn.className = 'surging';
    } else if (s.surge.charge >= 1) {
      this.els.surgeBtn.textContent = '⚡ Lucid Surge — READY';
      this.els.surgeBtn.className = 'ready';
    } else {
      this.els.surgeBtn.textContent = `⚡ Lucid Surge ${Math.floor(s.surge.charge * 100)}%`;
      this.els.surgeBtn.className = '';
    }

    // dawn button
    const gain = Game.dawnGain();
    this.els.dawnBtn.disabled = gain < 1;
    this.els.dawnBtn.textContent = gain >= 1 ? `☀ Greet the Dawn (+${fmt(gain)} 👁)` : '☀ Dawn (shape more Wonder)';

    this.updateDreamersBar();

    if (this.dirty) { this.renderTab(); this.dirty = false; }
    for (const fn of this.updaters) fn();
  },

  updateDreamersBar() {
    const s = Game.state;
    // only touch the DOM when the bar's content actually changes,
    // otherwise clicks land on freshly-detached elements
    const sig = s.dreamers.map(d => `${d.id}:${d.mood}:${s.nightmares.some(n => n.dreamerId === d.id) ? 1 : 0}`).join('|')
      + '#' + Game.dreamerCap();
    if (sig === this._dreamersSig) return;
    this._dreamersSig = sig;

    const parts = [`<span class="d-cap">dreamers ${s.dreamers.length}/${Game.dreamerCap()}</span>`];
    for (const d of s.dreamers) {
      const mood = DATA.moods[d.mood];
      const nm = s.nightmares.find(n => n.dreamerId === d.id);
      parts.push(`<span class="d-chip ${nm ? 'd-nightmare' : ''}" style="--c:${mood.color}" data-id="${d.id}" title="${esc(d.name)}">${mood.glyph} ${esc(shorten(d.name, 26))}</span>`);
    }
    this.els.dreamersBar.innerHTML = parts.join('');
    this.els.dreamersBar.querySelectorAll('.d-nightmare').forEach(chip => {
      chip.addEventListener('click', () => {
        const nm = Game.state.nightmares.find(n => n.dreamerId === Number(chip.dataset.id));
        if (nm) this.nightmareModal(nm);
      });
    });
  },

  /* ---------------- tabs ---------------- */

  renderTab() {
    this.updaters = [];
    const c = this.els.tabContent;
    c.innerHTML = '';
    ({
      build: () => this.tabBuild(c),
      insights: () => this.tabInsights(c),
      laws: () => this.tabLaws(c),
      lucidity: () => this.tabLucidity(c),
      memories: () => this.tabMemories(c),
      settings: () => this.tabSettings(c),
    }[this.activeTab] || (() => {}))();
  },

  tabBuild(c) {
    const head = div('tab-head');
    head.innerHTML = `<span>Impossible architecture. It produces emotion while dreamers sleep.</span>`;
    const amtBtn = document.createElement('button');
    amtBtn.className = 'amt-toggle';
    this.buyAmt = this.buyAmt || 1;
    amtBtn.textContent = '×' + this.buyAmt;
    amtBtn.addEventListener('click', () => {
      this.buyAmt = this.buyAmt === 1 ? 10 : 1;
      amtBtn.textContent = '×' + this.buyAmt;
    });
    head.appendChild(amtBtn);
    c.appendChild(head);

    for (const def of DATA.structures) {
      if (!Game.realmHas(def.realm)) continue;
      const item = div('item');
      const prodTxt = Object.entries(def.produces)
        .map(([k, v]) => `+${fmt(v)} ${DATA.emotions[k].glyph}/s`)
        .join(' ');
      item.innerHTML = `
        <div class="item-glyph">${def.glyph}</div>
        <div class="item-body">
          <div class="item-title">${def.name} <span class="owned"></span></div>
          <div class="item-sub">${prodTxt ? prodTxt + ' each · ' : ''}<span class="cost"></span></div>
          <div class="item-desc">${def.desc}</div>
        </div>`;
      const owned = item.querySelector('.owned');
      const costEl = item.querySelector('.cost');
      item.addEventListener('click', () => {
        if (Game.buyStructure(def.id, this.buyAmt)) this.flash(item);
      });
      c.appendChild(item);
      this.updaters.push(() => {
        const n = Game.count(def.id);
        owned.textContent = n ? `×${fmt(n)}` : '';
        const cost = Game.structCost(def, this.buyAmt);
        costEl.innerHTML = costHtml(cost);
        item.classList.toggle('afford', Game.canAfford(cost));
      });
    }
  },

  tabInsights(c) {
    c.appendChild(note('Truths gleaned from Curiosity. Insights fade at Dawn — that is the deal.'));
    for (const def of DATA.insights) {
      const item = div('item');
      item.innerHTML = `
        <div class="item-glyph">💡</div>
        <div class="item-body">
          <div class="item-title">${def.name}</div>
          <div class="item-sub"><span class="cost"></span></div>
          <div class="item-desc">${def.desc}</div>
        </div>`;
      const costEl = item.querySelector('.cost');
      item.addEventListener('click', () => {
        if (Game.buyInsight(def.id)) this.flash(item);
      });
      c.appendChild(item);
      this.updaters.push(() => {
        const owned = Game.has(def.id);
        item.classList.toggle('owned-item', owned);
        item.classList.toggle('afford', !owned && Game.state.emotions.curiosity >= def.cost);
        costEl.innerHTML = owned ? '<span class="known">✓ understood</span>' : costHtml({ curiosity: def.cost });
      });
    }
  },

  tabLaws(c) {
    const slotsNote = note('');
    c.appendChild(slotsNote);
    this.updaters.push(() => {
      slotsNote.textContent = `The physics of your dream. ${Game.state.laws.length}/${Game.lawSlots()} laws enacted. Click to enact or repeal.`;
    });
    for (const def of DATA.laws) {
      const item = div('item law-item');
      item.innerHTML = `
        <div class="item-glyph">${def.glyph}</div>
        <div class="item-body">
          <div class="item-title">${def.name}</div>
          <div class="item-desc">${def.desc}</div>
        </div>`;
      item.addEventListener('click', () => {
        if (!Game.toggleLaw(def.id)) this.toast('No free law slots. Repeal a law, or deepen your Lucidity.', 'fear');
      });
      c.appendChild(item);
      this.updaters.push(() => {
        item.classList.toggle('law-active', Game.law(def.id));
      });
    }
  },

  tabLucidity(c) {
    const head = note('');
    c.appendChild(head);
    this.updaters.push(() => {
      head.innerHTML = `👁 Lucidity: <b>${fmt(Game.state.lucidity)}</b> &nbsp;·&nbsp; Greeting the Dawn ends this dream and grants Lucidity for the Wonder you shaped (next: +${fmt(Game.dawnGain())}). Lucidity, realms, upgrades and memories persist forever.`;
    });

    c.appendChild(subhead('Permanent Arts'));
    for (const def of DATA.lucidUpgrades) {
      const item = div('item');
      item.innerHTML = `
        <div class="item-glyph">👁</div>
        <div class="item-body">
          <div class="item-title">${def.name} <span class="owned"></span></div>
          <div class="item-sub"><span class="cost"></span></div>
          <div class="item-desc">${def.desc}</div>
        </div>`;
      const ownedEl = item.querySelector('.owned');
      const costEl = item.querySelector('.cost');
      item.addEventListener('click', () => {
        if (Game.buyLucidUpgrade(def.id)) this.flash(item);
      });
      c.appendChild(item);
      this.updaters.push(() => {
        const owned = Game.luc(def.id);
        const maxed = owned >= def.max;
        ownedEl.textContent = def.max > 1 && owned ? `${owned}/${def.max}` : '';
        item.classList.toggle('owned-item', maxed);
        const cost = Game.lucidUpgradeCost(def);
        item.classList.toggle('afford', !maxed && Game.state.lucidity >= cost);
        costEl.innerHTML = maxed ? '<span class="known">✓ mastered</span>' : `<span style="color:#b9a7ff">${fmt(cost)} 👁 Lucidity</span>`;
      });
    }

    c.appendChild(subhead('Realms of Sleep'));
    for (const realm of DATA.realms) {
      const item = div('item realm-item');
      item.innerHTML = `
        <div class="item-glyph">◬</div>
        <div class="item-body">
          <div class="item-title">${realm.name} <span class="owned"></span></div>
          <div class="item-sub">${realm.bonusText}</div>
          <div class="item-desc">${realm.desc}</div>
        </div>`;
      const ownedEl = item.querySelector('.owned');
      item.addEventListener('click', () => {
        if (Game.realmHas(realm.id)) {
          Game.attuneRealm(realm.id);
          this.toast(`You attune the dream to ${realm.name}.`);
        } else if (Game.unlockRealm(realm.id)) {
          this.toast(`🌌 A new realm unfolds: ${realm.name}`, 'gold');
          this.flash(item);
        }
      });
      c.appendChild(item);
      this.updaters.push(() => {
        const has = Game.realmHas(realm.id);
        const active = Game.state.activeRealm === realm.id;
        item.classList.toggle('law-active', active);
        item.classList.toggle('afford', !has && Game.state.lucidity >= realm.cost);
        ownedEl.innerHTML = active ? '· attuned' : has ? '· click to attune'
          : `<span style="color:#b9a7ff">${fmt(realm.cost)} 👁</span>`;
      });
    }
  },

  tabMemories(c) {
    const head = note('');
    c.appendChild(head);
    this.updaters.push(() => {
      head.textContent = `Moments that refuse to fade. ${Game.state.memories.length}/${DATA.memories.length} formed — each grants +2% all production, forever.`;
    });
    for (const mem of DATA.memories) {
      const item = div('item memory-item');
      item.innerHTML = `
        <div class="item-glyph">🌟</div>
        <div class="item-body">
          <div class="item-title">${mem.name}</div>
          <div class="item-desc">${mem.desc}</div>
        </div>`;
      c.appendChild(item);
      this.updaters.push(() => {
        item.classList.toggle('memory-formed', Game.state.memories.includes(mem.id));
      });
    }
  },

  tabSettings(c) {
    c.appendChild(note('The architect’s drafting table.'));

    const pBtn = bigButton('', () => {
      Game.state.settings.particles = !Game.state.settings.particles;
      this.dirty = true;
    });
    pBtn.textContent = `Particles: ${Game.state.settings.particles ? 'dreamlike ✓' : 'sparse'}`;
    c.appendChild(pBtn);

    c.appendChild(bigButton('Export dream (copy save)', () => {
      const data = Game.exportSave();
      const ta = c.querySelector('#saveBox');
      ta.value = data;
      ta.select();
      try { document.execCommand('copy'); this.toast('Dream copied to clipboard.'); } catch (e) {}
      if (navigator.clipboard) navigator.clipboard.writeText(data).catch(() => {});
    }));

    const ta = document.createElement('textarea');
    ta.id = 'saveBox';
    ta.placeholder = 'paste a dream here to import it…';
    c.appendChild(ta);

    c.appendChild(bigButton('Import dream', () => {
      if (Game.importSave(ta.value)) {
        this.toast('The dream remembers you.', 'gold');
        this.dirty = true;
        this.buildEmotionRows();
      } else this.toast('That is not a dream this dream recognizes.', 'fear');
    }));

    c.appendChild(bigButton('⚠ Forget everything (hard reset)', () => {
      this.confirmModal(
        'Forget Everything?',
        'Every realm, every memory, every hard-won mote of Lucidity will dissolve. This cannot be undone.',
        'Forget', () => {
          Game.wipe();
          Game.save();
          this.dirty = true;
          this.buildEmotionRows();
          this.toast('A perfectly blank, perfectly quiet sleep.');
        });
    }));

    const stats = Game.state.stats;
    const sBox = div('stats-box');
    c.appendChild(sBox);
    this.updaters.push(() => {
      sBox.innerHTML = `
        <b>This sleeper's record</b><br>
        threads woven by hand: ${fmt(stats.weaves)}<br>
        dreamers hosted: ${fmt(stats.dreamersHosted)}<br>
        nightmares soothed: ${fmt(stats.nightmaresSoothed)}<br>
        shooting thoughts caught: ${fmt(stats.thoughtsCaught)}<br>
        dawns greeted: ${fmt(stats.dawns)}<br>
        lifetime wonder shaped: ${fmt(Game.state.lifetimeWonder)}<br>
        lucidity earned, ever: ${fmt(Game.state.totalLucidity)}`;
    });
  },

  /* ---------------- modals ---------------- */

  modal(html, opts = {}) {
    const wrap = div('modal-wrap');
    const box = div('modal' + (opts.cls ? ' ' + opts.cls : ''));
    box.innerHTML = html;
    wrap.appendChild(box);
    this.els.modalRoot.appendChild(wrap);
    const close = () => wrap.remove();
    if (!opts.sticky) wrap.addEventListener('click', e => { if (e.target === wrap) close(); });
    return { wrap, box, close };
  },

  confirmModal(title, body, yesLabel, onYes) {
    const m = this.modal(`
      <h2>${title}</h2><p>${body}</p>
      <div class="modal-btns">
        <button class="mb-no">Stay dreaming</button>
        <button class="mb-yes danger">${yesLabel}</button>
      </div>`);
    m.box.querySelector('.mb-no').addEventListener('click', m.close);
    m.box.querySelector('.mb-yes').addEventListener('click', () => { m.close(); onYes(); });
  },

  nightmareModal(nm) {
    const def = Game.nightmareDef(nm);
    if (!def) return;
    const dreamer = Game.state.dreamers.find(d => d.id === nm.dreamerId);
    const rows = ['embrace', 'illuminate', 'transform'].map(key => {
      const ap = DATA.approaches[key];
      const cost = Game.approachCost(key);
      return `<button class="approach" data-ap="${key}">
        <span class="ap-glyph">${ap.glyph}</span>
        <span class="ap-name">${ap.name}</span>
        <span class="ap-verb">${ap.verb}</span>
        <span class="ap-cost">${costHtml(cost)}</span>
      </button>`;
    }).join('');

    const m = this.modal(`
      <h2 class="nm-title">${def.name}</h2>
      <p class="nm-dreamer">It has wrapped itself around ${dreamer ? esc(dreamer.name) : 'a dreamer'}.</p>
      <p class="nm-desc">${def.desc}</p>
      <p class="nm-hint">Listen to the nightmare. Its description tells you what it truly needs.</p>
      <div class="nm-approaches">${rows}</div>
      <div class="nm-result"></div>`, { cls: 'nm-modal' });

    m.box.querySelectorAll('.approach').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = Game.confrontNightmare(nm, btn.dataset.ap);
        const out = m.box.querySelector('.nm-result');
        if (!res.ok) {
          out.innerHTML = `<p class="nm-fail">You reach for the feeling, but you haven't enough of it. Gather more first.</p>`;
          return;
        }
        m.box.querySelector('.nm-approaches').remove();
        m.box.querySelector('.nm-hint').remove();
        const rewardTxt = Object.entries(res.reward).map(([k, v]) => `+${fmt(v)} ${DATA.emotions[k].glyph}`).join(' · ');
        out.innerHTML = res.correct
          ? `<p class="nm-win">It comes apart like mist at sunrise — that was exactly what it needed.
             The dreamer laughs in their sleep.</p>
             <p class="nm-reward">${rewardTxt}<br>💖 Dreamer's Gratitude: ×2 all production for 60s</p>
             <div class="modal-btns"><button class="mb-yes">Return to the dream</button></div>`
          : `<p class="nm-meh">It dissolves… reluctantly, leaving a cold residue. There was a truer way to meet it.</p>
             <p class="nm-reward">${rewardTxt} · <span style="color:#ff5d73">+15 ▲ Fear</span></p>
             <div class="modal-btns"><button class="mb-yes">Return to the dream</button></div>`;
        out.querySelector('.mb-yes').addEventListener('click', m.close);
      });
    });
  },

  dawnModal() {
    const gain = Game.dawnGain();
    if (gain < 1) return;
    const m = this.modal(`
      <h2>☀ The Dawn Is Waiting</h2>
      <p>Every tower will become morning light. Every garden, a feeling someone wakes up with
      and can't explain. The dreamers will carry pieces of your architecture into their day —
      a stranger will smile at them and they won't know why.</p>
      <p>You will keep what cannot fade: <b>Lucidity, realms, permanent arts, and memories.</b></p>
      <p class="dawn-gain">Greeting the dawn now grants <b>+${fmt(gain)} 👁 Lucidity</b>.</p>
      <div class="modal-btns">
        <button class="mb-no">Keep dreaming</button>
        <button class="mb-yes dawn-yes">Greet the Dawn</button>
      </div>`);
    m.box.querySelector('.mb-no').addEventListener('click', m.close);
    m.box.querySelector('.mb-yes').addEventListener('click', () => {
      Game.dawn();
      Game.save();
      m.close();
      this.dirty = true;
      this.toast(`☀ Dawn. The dream dissolves into light. +${fmt(gain)} Lucidity`, 'gold');
      document.body.classList.add('dawn-flash');
      setTimeout(() => document.body.classList.remove('dawn-flash'), 2400);
    });
  },

  offlineModal(off) {
    const lines = Object.entries(off.gains)
      .filter(([, v]) => v >= 1)
      .map(([k, v]) => `<div class="off-line" style="color:${DATA.emotions[k].color}">+${fmt(v)} ${DATA.emotions[k].glyph} ${DATA.emotions[k].name}</div>`)
      .join('');
    const m = this.modal(`
      <h2>While You Were Awake…</h2>
      <p>…the dream kept dreaming for <b>${fmtTime(off.seconds)}</b>. It missed you, in its way.</p>
      ${lines || '<p>It produced only silence. Build something that hums.</p>'}
      <div class="modal-btns"><button class="mb-yes">Slip back under</button></div>`);
    m.box.querySelector('.mb-yes').addEventListener('click', m.close);
  },

  /* ---------------- toasts & floating text ---------------- */

  toast(msg, kind = '') {
    const t = div('toast ' + kind);
    t.textContent = msg;
    this.els.toasts.appendChild(t);
    while (this.els.toasts.children.length > 5) this.els.toasts.firstChild.remove();
    setTimeout(() => { t.classList.add('toast-out'); setTimeout(() => t.remove(), 600); }, 5200);
  },

  floatText(text, x, y, color) {
    const el = div('float-text');
    el.textContent = text;
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    el.style.color = color;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1300);
  },

  flash(el) {
    el.classList.remove('bought');
    void el.offsetWidth;
    el.classList.add('bought');
  },
};

/* ---------------- tiny DOM helpers ---------------- */

function div(cls) { const d = document.createElement('div'); d.className = cls; return d; }
function note(text) { const d = div('note'); d.textContent = text; return d; }
function subhead(text) { const d = div('subhead'); d.textContent = text; return d; }
function bigButton(label, onClick) {
  const b = document.createElement('button');
  b.className = 'big-btn';
  b.textContent = label;
  b.addEventListener('click', onClick);
  return b;
}
function costHtml(cost) {
  return Object.entries(cost)
    .map(([k, v]) => `<span style="color:${DATA.emotions[k].color}">${fmt(v)} ${DATA.emotions[k].glyph}</span>`)
    .join(' + ');
}
function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
function shorten(s, n) { return s.length > n ? s.slice(0, n - 1) + '…' : s; }
function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
