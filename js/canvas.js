/* ============================================================
   DREAM ARCHITECT — canvas.js
   The living dreamscape: nebula blobs, auroras, stars,
   floating impossible architecture, dreamer orbs, nightmares,
   shooting thoughts, weave ripples, lucid-surge kaleidoscope.
   ============================================================ */

const Dreamscape = {
  cv: null, ctx: null, W: 0, H: 0,
  t: 0,
  blobs: [],
  stars: [],
  ripples: [],
  particles: [],
  thoughts: [],
  floaters: [],     // ambient drifting motes
  nextThoughtAt: 0,
  onWeave: null,    // (gain, x, y) => {}
  onThought: null,  // (gain, x, y) => {}
  onNightmareClick: null, // (nm) => {}

  /* structure slot positions as fractions of the screen */
  SLOTS: [
    [0.18, 0.62], [0.34, 0.74], [0.52, 0.66], [0.70, 0.74], [0.85, 0.60],
    [0.12, 0.40], [0.28, 0.30], [0.50, 0.36], [0.72, 0.28], [0.88, 0.38],
    [0.40, 0.52], [0.62, 0.50], [0.22, 0.86], [0.78, 0.88],
  ],

  init() {
    this.cv = document.getElementById('dream');
    this.ctx = this.cv.getContext('2d');
    this.resize();
    window.addEventListener('resize', () => this.resize());

    for (let i = 0; i < 6; i++) {
      this.blobs.push({
        seed: Math.random() * 100,
        speed: 0.05 + Math.random() * 0.08,
        rad: 0.25 + Math.random() * 0.3,
        hueOff: Math.random() * 60 - 30,
      });
    }
    for (let i = 0; i < 140; i++) {
      this.stars.push({ x: Math.random(), y: Math.random(), s: Math.random() * 1.6 + 0.4, p: Math.random() * 6.28 });
    }
    for (let i = 0; i < 26; i++) {
      this.floaters.push({ x: Math.random(), y: Math.random(), s: Math.random() * 2.5 + 1, vy: 0.004 + Math.random() * 0.01, p: Math.random() * 6.28 });
    }
    this.nextThoughtAt = performance.now() + 15000;

    this.cv.addEventListener('pointerdown', e => this.pointer(e));
  },

  resize() {
    this.W = this.cv.width = window.innerWidth;
    this.H = this.cv.height = window.innerHeight;
  },

  hues() {
    const realm = DATA.realms[Game.state.activeRealm];
    if (realm.hues) return realm.hues;
    // Static Cathedral: the whole spectrum, slowly
    const base = (this.t * 18) % 360;
    return [base, (base + 120) % 360, (base + 240) % 360];
  },

  /* ---------------- input ---------------- */

  pointer(e) {
    const x = e.clientX, y = e.clientY;

    // nightmares first
    for (const nm of Game.state.nightmares) {
      if (nm._x === undefined) continue;
      if (Math.hypot(x - nm._x, y - nm._y) < 46) {
        if (this.onNightmareClick) this.onNightmareClick(nm);
        return;
      }
    }
    // shooting thoughts
    for (let i = this.thoughts.length - 1; i >= 0; i--) {
      const th = this.thoughts[i];
      if (Math.hypot(x - th.x, y - th.y) < 40) {
        this.thoughts.splice(i, 1);
        const gain = Game.catchThought();
        this.burst(th.x, th.y, 26, 50);
        if (this.onThought) this.onThought(gain, th.x, th.y);
        return;
      }
    }
    // otherwise: weave
    const gain = Game.weave();
    this.ripples.push({ x, y, r: 4, max: 110, a: 0.9 });
    this.burst(x, y, 10, this.hues()[0]);
    if (this.onWeave) this.onWeave(gain, x, y);
  },

  burst(x, y, n, hue) {
    if (!Game.state.settings.particles) n = Math.min(n, 4);
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2, sp = 30 + Math.random() * 120;
      this.particles.push({
        x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp,
        life: 0.7 + Math.random() * 0.7, age: 0, hue: hue + Math.random() * 40 - 20,
        s: 1.5 + Math.random() * 2.5,
      });
    }
  },

  /* ---------------- frame ---------------- */

  frame(nowMs, dt) {
    this.t += dt;
    const ctx = this.ctx, W = this.W, H = this.H;
    const hues = this.hues();
    const surging = Game.state.surge.activeUntil > Date.now();

    // night base
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, `hsl(${hues[0]}, 45%, ${surging ? 12 : 6}%)`);
    bg.addColorStop(1, `hsl(${hues[2]}, 50%, ${surging ? 16 : 10}%)`);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    this.drawBlobs(hues, surging);
    this.drawStars(hues);
    this.drawAurora(hues, surging);
    this.drawFloaters(hues);
    this.drawStructures(hues);
    this.drawDreamers(dt);
    this.drawNightmares(dt);
    this.updateThoughts(nowMs, dt, hues);
    this.updateRipples(dt, hues);
    this.updateParticles(dt);
    if (surging) this.drawKaleidoscope(hues);

    // vignette
    const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,5,0.55)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
  },

  drawBlobs(hues, surging) {
    const ctx = this.ctx, W = this.W, H = this.H;
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < this.blobs.length; i++) {
      const b = this.blobs[i];
      const x = W * (0.5 + 0.42 * Math.sin(this.t * b.speed + b.seed));
      const y = H * (0.5 + 0.42 * Math.cos(this.t * b.speed * 0.8 + b.seed * 1.7));
      const r = Math.min(W, H) * b.rad * (1 + 0.12 * Math.sin(this.t * 0.3 + b.seed));
      const hue = (hues[i % hues.length] + b.hueOff + this.t * 2) % 360;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      const alpha = surging ? 0.16 : 0.09;
      g.addColorStop(0, `hsla(${hue}, 85%, 55%, ${alpha})`);
      g.addColorStop(1, 'hsla(0, 0%, 0%, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    ctx.globalCompositeOperation = 'source-over';
  },

  drawStars(hues) {
    const ctx = this.ctx;
    for (const st of this.stars) {
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(this.t * 0.8 + st.p));
      ctx.fillStyle = `hsla(${hues[1]}, 60%, 85%, ${0.5 * tw})`;
      ctx.fillRect(st.x * this.W, st.y * this.H * 0.85, st.s, st.s);
    }
  },

  drawAurora(hues, surging) {
    const ctx = this.ctx, W = this.W, H = this.H;
    ctx.globalCompositeOperation = 'lighter';
    for (let band = 0; band < 3; band++) {
      ctx.beginPath();
      const baseY = H * (0.18 + band * 0.09);
      for (let x = 0; x <= W; x += 14) {
        const y = baseY
          + Math.sin(x * 0.004 + this.t * (0.5 + band * 0.2) + band * 2) * 34
          + Math.sin(x * 0.011 - this.t * 0.7) * 16;
        x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      const hue = (hues[band % hues.length] + this.t * 4) % 360;
      ctx.strokeStyle = `hsla(${hue}, 90%, 65%, ${surging ? 0.22 : 0.10})`;
      ctx.lineWidth = 26 - band * 6;
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
  },

  drawFloaters(hues) {
    const ctx = this.ctx;
    for (const f of this.floaters) {
      f.y -= f.vy * 0.016;
      if (f.y < -0.02) { f.y = 1.02; f.x = Math.random(); }
      const x = f.x * this.W + Math.sin(this.t + f.p) * 18;
      ctx.fillStyle = `hsla(${(hues[2] + 20) % 360}, 80%, 75%, ${0.25 + 0.2 * Math.sin(this.t * 2 + f.p)})`;
      ctx.beginPath();
      ctx.arc(x, f.y * this.H, f.s, 0, 6.29);
      ctx.fill();
    }
  },

  /* ---------------- structures: floating glyph architecture ---------------- */

  drawStructures(hues) {
    const ctx = this.ctx;
    let slot = 0;
    for (const def of DATA.structures) {
      const n = Game.count(def.id);
      const pos = this.SLOTS[slot % this.SLOTS.length];
      slot++;
      if (!n) continue;
      const x = pos[0] * this.W;
      const y = pos[1] * this.H + Math.sin(this.t * 0.7 + slot * 1.3) * 9;
      const size = 22 * (1 + Math.log10(1 + n) * 0.45);
      const hue = (hues[slot % hues.length] + 30) % 360;

      ctx.save();
      ctx.translate(x, y);
      ctx.shadowColor = `hsla(${hue}, 90%, 65%, 0.9)`;
      ctx.shadowBlur = 18;
      ctx.strokeStyle = `hsla(${hue}, 85%, 72%, 0.9)`;
      ctx.fillStyle = `hsla(${hue}, 85%, 65%, 0.18)`;
      ctx.lineWidth = 2;
      this.drawStructureArt(def.id, size);
      ctx.restore();

      // count tag
      ctx.fillStyle = 'rgba(235,225,255,0.75)';
      ctx.font = '11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('×' + fmt(n), x, y + size + 16);
    }
  },

  drawStructureArt(id, s) {
    const ctx = this.ctx, t = this.t;
    switch (id) {
      case 'loom': { // spinning star-weave
        ctx.rotate(t * 0.4);
        for (let i = 0; i < 3; i++) {
          ctx.rotate(Math.PI / 3);
          ctx.strokeRect(-s / 2, -s / 6, s, s / 3);
        }
        break;
      }
      case 'stairway': { // zigzag steps going wrong directions
        ctx.beginPath();
        let px = -s, py = s * 0.6;
        ctx.moveTo(px, py);
        for (let i = 0; i < 5; i++) {
          px += s * 0.4; ctx.lineTo(px, py);
          py -= s * 0.3 * (i === 3 ? -1 : 1); ctx.lineTo(px, py); // one step goes down: Escher
        }
        ctx.stroke();
        break;
      }
      case 'garden': { // upward raindrops
        for (let i = 0; i < 5; i++) {
          const ry = ((t * 30 + i * 23) % (s * 2)) - s;
          ctx.beginPath();
          ctx.ellipse(-s / 2 + i * s / 4, -ry, 2.5, 5, 0, 0, 6.29);
          ctx.fill(); ctx.stroke();
        }
        ctx.beginPath(); ctx.arc(0, s * 0.8, s * 0.7, Math.PI, 0); ctx.stroke();
        break;
      }
      case 'pool': { // concentric not-quite-circles
        for (let i = 1; i <= 3; i++) {
          ctx.beginPath();
          ctx.ellipse(0, 0, s * i / 3, s * i / 3 * 0.5, Math.sin(t + i) * 0.2, 0, 6.29);
          ctx.stroke();
        }
        break;
      }
      case 'library': { // fanned books
        for (let i = -2; i <= 2; i++) {
          ctx.save();
          ctx.rotate(i * 0.18 + Math.sin(t + i) * 0.05);
          ctx.strokeRect(-s * 0.12, -s, s * 0.24, s);
          ctx.restore();
        }
        break;
      }
      case 'lighthouse': { // tower with sweeping beam
        ctx.strokeRect(-s * 0.18, -s, s * 0.36, s * 1.6);
        const ang = t * 0.9;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(Math.cos(ang) * s * 2.4, -s + Math.sin(ang) * s * 0.7);
        ctx.globalAlpha = 0.5;
        ctx.stroke();
        ctx.globalAlpha = 1;
        break;
      }
      case 'clock': { // melting circle
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.8, Math.PI * 1.15, Math.PI * 0.85);
        ctx.quadraticCurveTo(-s * 0.6, s * 1.5, -s * 0.85, s * 0.4);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, 0); ctx.lineTo(0, -s * 0.5);
        ctx.moveTo(0, 0); ctx.lineTo(Math.cos(t) * s * 0.35, Math.sin(t) * s * 0.35);
        ctx.stroke();
        break;
      }
      case 'whale': { // slow whale silhouette
        const drift = Math.sin(t * 0.2) * s;
        ctx.translate(drift, 0);
        ctx.beginPath();
        ctx.ellipse(0, 0, s * 1.5, s * 0.55, 0, 0, 6.29);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(s * 1.4, 0);
        ctx.lineTo(s * 1.9, -s * 0.5); ctx.lineTo(s * 1.9, s * 0.5); ctx.closePath();
        ctx.stroke();
        break;
      }
      case 'orchard': { // diamond mirrors
        for (let i = 0; i < 3; i++) {
          ctx.save();
          ctx.translate((i - 1) * s * 0.9, Math.sin(t + i * 2) * 5);
          ctx.rotate(Math.PI / 4);
          ctx.strokeRect(-s * 0.3, -s * 0.3, s * 0.6, s * 0.6);
          ctx.restore();
        }
        break;
      }
      case 'door': { // glowing doorframe, ajar into itself
        ctx.strokeRect(-s * 0.5, -s * 0.8, s, s * 1.6);
        ctx.strokeRect(-s * 0.3, -s * 0.55, s * 0.6, s * 1.1);
        ctx.beginPath(); ctx.arc(s * 0.15, 0, 2.5, 0, 6.29); ctx.fill();
        break;
      }
      case 'bells': { // three hollow bells
        for (let i = 0; i < 3; i++) {
          ctx.save();
          ctx.translate((i - 1) * s * 0.8, 0);
          ctx.rotate(Math.sin(t * 2 + i * 2.1) * 0.15);
          ctx.beginPath();
          ctx.arc(0, 0, s * 0.4, Math.PI, 0);
          ctx.lineTo(s * 0.5, s * 0.5); ctx.lineTo(-s * 0.5, s * 0.5); ctx.closePath();
          ctx.stroke();
          ctx.restore();
        }
        break;
      }
      case 'amber': { // radiant trapped sun
        ctx.beginPath(); ctx.arc(0, 0, s * 0.5, 0, 6.29); ctx.stroke();
        for (let i = 0; i < 8; i++) {
          const a = i * Math.PI / 4 + t * 0.3;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * s * 0.6, Math.sin(a) * s * 0.6);
          ctx.lineTo(Math.cos(a) * s * 0.95, Math.sin(a) * s * 0.95);
          ctx.stroke();
        }
        ctx.strokeRect(-s, -s, s * 2, s * 2);
        break;
      }
      case 'heart': { // pulsing organic heart
        const beat = 1 + 0.12 * Math.max(0, Math.sin(t * 2.2));
        ctx.scale(beat, beat);
        ctx.beginPath();
        ctx.moveTo(0, s * 0.7);
        ctx.bezierCurveTo(-s * 1.1, 0, -s * 0.55, -s * 0.85, 0, -s * 0.25);
        ctx.bezierCurveTo(s * 0.55, -s * 0.85, s * 1.1, 0, 0, s * 0.7);
        ctx.stroke();
        // roots
        ctx.beginPath();
        ctx.moveTo(0, s * 0.7); ctx.lineTo(-s * 0.4, s * 1.2);
        ctx.moveTo(0, s * 0.7); ctx.lineTo(s * 0.35, s * 1.25);
        ctx.stroke();
        break;
      }
      case 'organ': { // pipes of static
        for (let i = 0; i < 5; i++) {
          const h = s * (0.8 + 0.5 * Math.abs(Math.sin(i * 1.7 + t * 3)));
          ctx.strokeRect(-s + i * s * 0.45, -h, s * 0.3, h * 2);
        }
        break;
      }
      default: {
        ctx.beginPath(); ctx.arc(0, 0, s * 0.6, 0, 6.29); ctx.stroke();
      }
    }
  },

  /* ---------------- dreamers ---------------- */

  dreamerPos(d) {
    const t = this.t * 0.25 + d.seed;
    return {
      x: this.W * (0.5 + 0.36 * Math.sin(t * 0.9 + d.seed)),
      y: this.H * (0.45 + 0.3 * Math.sin(t * 0.6 + d.seed * 2.3)),
    };
  },

  drawDreamers(dt) {
    const ctx = this.ctx;
    for (const d of Game.state.dreamers) {
      const p = this.dreamerPos(d);
      d._x = p.x; d._y = p.y;
      const mood = DATA.moods[d.mood];
      const pulse = 1 + 0.18 * Math.sin(this.t * 3 + d.seed);

      ctx.save();
      ctx.shadowColor = mood.color;
      ctx.shadowBlur = 22;
      ctx.fillStyle = mood.color;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 6 * pulse, 0, 6.29);
      ctx.fill();
      // halo
      ctx.globalAlpha = 0.25;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 14 * pulse, 0, 6.29);
      ctx.fill();
      ctx.restore();

      // trail mote
      if (Game.state.settings.particles && Math.random() < dt * 8) {
        this.particles.push({
          x: p.x, y: p.y, vx: (Math.random() - 0.5) * 12, vy: -8 - Math.random() * 10,
          life: 1.4, age: 0, hue: this.colorToHue(mood.color), s: 1.6,
        });
      }
    }
  },

  colorToHue(hex) {
    // rough hue lookup for the four mood colors
    return { '#c77dff': 275, '#ffd166': 42, '#64dfdf': 180, '#ff5d73': 352 }[hex] || 275;
  },

  /* ---------------- nightmares ---------------- */

  drawNightmares(dt) {
    const ctx = this.ctx;
    for (const nm of Game.state.nightmares) {
      const d = Game.state.dreamers.find(x => x.id === nm.dreamerId);
      const bx = d && d._x !== undefined ? d._x : this.W * 0.5;
      const by = (d && d._y !== undefined ? d._y : this.H * 0.5) - 60;
      nm._x = bx; nm._y = by;

      const age = (Date.now() - nm.born) / 1000;
      const grow = Math.min(1, age / 4);
      const r = 30 * grow * (1 + 0.1 * Math.sin(this.t * 5));

      ctx.save();
      // dark mass
      const g = ctx.createRadialGradient(bx, by, 0, bx, by, r * 2.2);
      g.addColorStop(0, 'rgba(10,0,12,0.95)');
      g.addColorStop(0.6, 'rgba(60,0,30,0.5)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(bx, by, r * 2.2, 0, 6.29);
      ctx.fill();

      // writhing tendrils
      ctx.strokeStyle = `rgba(255,60,90,${0.5 + 0.3 * Math.sin(this.t * 6)})`;
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3 + this.t * 0.8;
        const len = r * (1.2 + 0.5 * Math.sin(this.t * 3 + i * 2));
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.quadraticCurveTo(
          bx + Math.cos(a) * len * 0.6, by + Math.sin(a) * len * 0.6 + Math.sin(this.t * 4 + i) * 8,
          bx + Math.cos(a) * len, by + Math.sin(a) * len,
        );
        ctx.stroke();
      }

      // urgency ring as it nears expiry
      const left = (nm.expiresAt - Date.now()) / 1000;
      if (left < 30) {
        ctx.strokeStyle = `rgba(255,80,80,${0.3 + 0.4 * Math.abs(Math.sin(this.t * 8))})`;
        ctx.beginPath();
        ctx.arc(bx, by, r + 14, 0, 6.29);
        ctx.stroke();
      }

      // label
      ctx.fillStyle = 'rgba(255,150,170,0.85)';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('a nightmare — click to face it', bx, by - r - 16);
      ctx.restore();
    }
  },

  /* ---------------- shooting thoughts ---------------- */

  updateThoughts(nowMs, dt, hues) {
    if (nowMs >= this.nextThoughtAt) {
      const fromLeft = Math.random() < 0.5;
      this.thoughts.push({
        x: fromLeft ? -30 : this.W + 30,
        y: this.H * (0.1 + Math.random() * 0.5),
        vx: (fromLeft ? 1 : -1) * (60 + Math.random() * 70),
        vy: 14 + Math.random() * 22,
        born: nowMs,
      });
      this.nextThoughtAt = nowMs + Game.thoughtInterval();
    }
    const ctx = this.ctx;
    for (let i = this.thoughts.length - 1; i >= 0; i--) {
      const th = this.thoughts[i];
      th.x += th.vx * dt;
      th.y += th.vy * dt + Math.sin(this.t * 4 + th.born) * 0.6;
      if (th.x < -60 || th.x > this.W + 60 || th.y > this.H + 60) {
        this.thoughts.splice(i, 1);
        continue;
      }
      // comet
      ctx.save();
      ctx.shadowColor = `hsl(${hues[1]}, 95%, 70%)`;
      ctx.shadowBlur = 24;
      const grad = ctx.createLinearGradient(th.x - th.vx * 0.35, th.y - th.vy * 0.35, th.x, th.y);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(1, `hsla(${hues[1]}, 95%, 80%, 0.9)`);
      ctx.strokeStyle = grad;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(th.x - th.vx * 0.35, th.y - th.vy * 0.35);
      ctx.lineTo(th.x, th.y);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.beginPath();
      ctx.arc(th.x, th.y, 5 + Math.sin(this.t * 10) * 1.5, 0, 6.29);
      ctx.fill();
      ctx.restore();
    }
  },

  /* ---------------- ripples & particles ---------------- */

  updateRipples(dt, hues) {
    const ctx = this.ctx;
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const rp = this.ripples[i];
      rp.r += 160 * dt;
      rp.a -= 1.4 * dt;
      if (rp.a <= 0 || rp.r > rp.max) { this.ripples.splice(i, 1); continue; }
      ctx.strokeStyle = `hsla(${hues[0]}, 90%, 75%, ${rp.a})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, 6.29);
      ctx.stroke();
      ctx.strokeStyle = `hsla(${(hues[0] + 60) % 360}, 90%, 75%, ${rp.a * 0.5})`;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r * 0.6, 0, 6.29);
      ctx.stroke();
    }
  },

  updateParticles(dt) {
    const ctx = this.ctx;
    if (this.particles.length > 400) this.particles.splice(0, this.particles.length - 400);
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt;
      if (p.age >= p.life) { this.particles.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy -= 20 * dt; // dream gravity points up, gently
      const a = 1 - p.age / p.life;
      ctx.fillStyle = `hsla(${p.hue}, 90%, 70%, ${a * 0.9})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.s * a, 0, 6.29);
      ctx.fill();
    }
  },

  /* ---------------- lucid surge kaleidoscope ---------------- */

  drawKaleidoscope(hues) {
    const ctx = this.ctx, W = this.W, H = this.H;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.translate(W / 2, H / 2);
    const arms = 8;
    for (let i = 0; i < arms; i++) {
      ctx.rotate((Math.PI * 2) / arms);
      const hue = (hues[i % hues.length] + this.t * 40) % 360;
      ctx.strokeStyle = `hsla(${hue}, 95%, 65%, 0.18)`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let rr = 20; rr < Math.max(W, H) * 0.6; rr += 18) {
        const a = Math.sin(rr * 0.02 + this.t * 3) * 0.5;
        ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.4);
      }
      ctx.stroke();
    }
    ctx.restore();
    ctx.globalCompositeOperation = 'source-over';
  },
};
