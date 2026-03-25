'use strict';

const ITEM_SIZE = 44; // all items same size

// ── PLAYER ───────────────────────────────────────────────────
class Player {
  constructor() {
    this.x = CONFIG.PX; this.y = CONFIG.GY;
    this.w = 38; this.h = 52;
    this.vy = 0; this.grounded = true; this.ducking = false;
    this.jumps = 0; this.maxJumps = 2;
    this.animF = 0; this.animT = 0;
    this.inv = false; this.invT = 0;
    this.trail = [];
  }

  jump(parts) {
    if (this.jumps >= this.maxJumps) return;
    this.vy = -14; this.grounded = false; this.jumps++;
    SoundEngine.play('jump');
    for (let i = 0; i < 10; i++) {
      parts.push(new Particle(
        this.x + this.w / 2 + (Math.random() - 0.5) * 12,
        this.y + this.h,
        (Math.random() - 0.5) * 3.5, Math.random() * 2 + 1,
        '#FFD700', 4, 28
      ));
    }
  }

  duck(on) {
    if (on && !this.ducking) {
      this.ducking = true; this.h = 30; this.y = CONFIG.GY + 22;
    } else if (!on && this.ducking) {
      this.ducking = false; this.h = 52;
      if (this.grounded) this.y = CONFIG.GY;
    }
  }

  update(coffeeOn) {
    if (!this.grounded) {
      this.vy += 0.7; this.y += this.vy;
      const gl = this.ducking ? CONFIG.GY + 22 : CONFIG.GY;
      if (this.y >= gl) {
        this.y = gl; this.vy = 0; this.grounded = true; this.jumps = 0;
        SoundEngine.play('land');
      }
    }
    this.animT++;
    if (this.animT > (this.grounded ? 7 : 14)) { this.animF = (this.animF + 1) % 4; this.animT = 0; }
    if (this.inv) { this.invT--; if (this.invT <= 0) this.inv = false; }
    if (coffeeOn) {
      this.trail.push({ x: this.x, y: this.y, h: this.h, a: 0.8 });
      if (this.trail.length > 7) this.trail.shift();
      this.trail.forEach(t => t.a *= 0.82);
    } else { this.trail = []; }
  }

  draw(ctx, frame, shieldOn, coffeeOn) {
    Sprites.drawPlayer(ctx, this.x, this.y, this.w, this.h,
      { duck: this.ducking, shield: shieldOn, coffee: coffeeOn, inv: this.inv, frame, trail: this.trail });
  }

  hitbox() {
    if (this.ducking) return { x: this.x + 4, y: this.y + this.h / 2, w: this.w - 8, h: this.h / 2 - 4 };
    return { x: this.x + 6, y: this.y + 5, w: this.w - 12, h: this.h - 10 };
  }
}

// ── OBSTACLE ─────────────────────────────────────────────────
class Obstacle {
  constructor(type) {
    this.type = type; this.x = CONFIG.W + 20; this.alive = true;
    this.anim = Math.random() * Math.PI * 2;
    switch (type) {
      case 'bug':        this.y = CONFIG.GY + 4;  this.w = 38; this.h = 36; break;
      case 'fly_bug':    this.y = CONFIG.GY - 82; this.w = 36; this.h = 32; break;
      case 'deadline':   this.y = CONFIG.GY - 36; this.w = 46; this.h = 54; break;
      case 'prod_error': this.y = CONFIG.GY - 26; this.w = 54; this.h = 60; break;
    }
    this.oy = this.y;
  }
  update(speed) {
    this.x -= speed; this.anim += 0.05;
    if (this.type === 'fly_bug') this.y = this.oy + Math.sin(this.anim) * 16;
    if (this.x + this.w < 0) this.alive = false;
  }
  draw(ctx, frame) { Sprites.drawObstacle(ctx, this.type, this.x, this.y, this.w, this.h, frame); }
  hitbox() { return { x: this.x + 5, y: this.y + 5, w: this.w - 10, h: this.h - 10 }; }
}

// ── ITEM (all same size: ITEM_SIZE × ITEM_SIZE) ───────────────
class Item {
  constructor(type) {
    this.type = type; this.x = CONFIG.W + 20; this.alive = true;
    this.fi = Math.random() * Math.PI * 2;
    this.w = ITEM_SIZE; this.h = ITEM_SIZE;
    switch (type) {
      case 'deploy': this.y = CONFIG.GY - 38; this.col = '#00CC66'; this.pts = 50; break;
      case 'coffee': this.y = CONFIG.GY - 10; this.col = '#FF9500'; this.pts = 20; break;
      case 'so':     this.y = CONFIG.GY - 48; this.col = '#F48024'; this.pts = 30; break;
    }
    this.oy = this.y;
  }
  update(speed) {
    this.x -= speed; this.fi += 0.05;
    this.y = this.oy + Math.sin(this.fi) * 5;
    if (this.x + this.w < 0) this.alive = false;
  }
  draw(ctx, frame) { Sprites.drawItem(ctx, this.type, this.x, this.y, this.w, this.h, frame); }
  hitbox() { return { x: this.x + 5, y: this.y + 5, w: this.w - 10, h: this.h - 10 }; }
}
