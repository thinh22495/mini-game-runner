'use strict';

class Particle {
  constructor(x, y, vx, vy, color, size, life) {
    this.x = x; this.y = y; this.vx = vx; this.vy = vy;
    this.color = color; this.size = size; this.life = life; this.ml = life;
  }
  update() { this.x += this.vx; this.y += this.vy; this.vy += 0.18; this.life--; }
  draw(ctx) {
    const a = this.life / this.ml;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = this.color;
    ctx.shadowBlur = 6; ctx.shadowColor = this.color;
    ctx.beginPath(); ctx.arc(this.x, this.y, this.size * a, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

class FloatText {
  constructor(x, y, text, color) {
    this.x = x; this.y = y; this.text = text; this.color = color;
    this.life = 55; this.ml = 55; this.vy = -1.4;
  }
  update() { this.y += this.vy; this.vy *= 0.96; this.life--; }
  draw(ctx) {
    ctx.save();
    ctx.globalAlpha = this.life / this.ml;
    ctx.fillStyle = this.color;
    ctx.shadowBlur = 10; ctx.shadowColor = this.color;
    ctx.font = 'bold 15px Courier New'; ctx.textAlign = 'center';
    ctx.fillText(this.text, this.x, this.y);
    ctx.restore();
  }
}

// ── HELPERS ──────────────────────────────────────────────────
function explode(arr, x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.PI * 2 * i / n + Math.random() * 0.5;
    const s = 2 + Math.random() * 4;
    arr.push(new Particle(x, y, Math.cos(a) * s, Math.sin(a) * s, color,
      Math.random() * 4 + 2, 25 + Math.floor(Math.random() * 20)));
  }
}

function confetti(arr, x, y) {
  const cols = ['#ffd700', '#ff9a3c', '#00ff88', '#58a6ff', '#ff4444', '#dd00ff'];
  for (let i = 0; i < 35; i++) {
    const c = cols[Math.floor(Math.random() * cols.length)];
    arr.push(new Particle(
      x + (Math.random() - 0.5) * 80,
      y + (Math.random() - 0.5) * 20,
      (Math.random() - 0.5) * 7,
      Math.random() * -4 - 2,
      c, Math.random() * 5 + 2, 50 + Math.floor(Math.random() * 40)
    ));
  }
}
