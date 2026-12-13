// Saltmarsh Banner — floating combat text, particles and screen shake.
// One job: feedback. Everything here is cosmetic and seeded for screenshots.

export class Effects {
  constructor(rng) {
    this.rng = rng;
    this.floaters = [];
    this.particles = [];
    this.shake = 0;
    this.frozen = false; // screenshot scenes hold effects still
  }

  floatText(px, py, text, color, big) {
    this.floaters.push({ px, py, text, color: color || '#ffffff', life: 1.4, big: !!big });
  }

  burst(px, py, color, count) {
    const n = count || 16;
    for (let i = 0; i < n; i++) {
      const angle = this.rng() * Math.PI * 2;
      const speed = 30 + this.rng() * 120;
      this.particles.push({
        px, py, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 40,
        life: 0.5 + this.rng() * 0.6, color, size: 2 + this.rng() * 4,
      });
    }
  }

  ring(px, py, color) {
    for (let i = 0; i < 22; i++) {
      const angle = (i / 22) * Math.PI * 2;
      this.particles.push({
        px: px + Math.cos(angle) * 26, py: py + Math.sin(angle) * 14,
        vx: Math.cos(angle) * 26, vy: -46 - this.rng() * 30,
        life: 0.8, color, size: 3.5,
      });
    }
  }

  addShake(amount) { this.shake = Math.min(9, this.shake + amount); }

  update(dt) {
    if (this.frozen) return;
    this.shake = Math.max(0, this.shake - dt * 26);
    for (const f of this.floaters) { f.life -= dt; f.py -= dt * 34; }
    this.floaters = this.floaters.filter((f) => f.life > 0);
    for (const p of this.particles) {
      p.life -= dt; p.px += p.vx * dt; p.py += p.vy * dt; p.vy += 190 * dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }

  shakeOffset() {
    if (this.shake <= 0 || this.frozen) return { dx: 0, dy: 0 };
    return { dx: (this.rng() - 0.5) * this.shake, dy: (this.rng() - 0.5) * this.shake };
  }

  draw(ctx) {
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.px, p.py, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    for (const f of this.floaters) {
      const size = f.big ? 34 : 24;
      ctx.font = '900 ' + size + 'px system-ui, sans-serif';
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(8,18,26,0.9)';
      ctx.strokeText(f.text, f.px, f.py);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.px, f.py);
    }
    ctx.globalAlpha = 1;
  }
}
