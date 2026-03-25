'use strict';

const Sprites = (() => {
  const _imgs  = {};
  const _ready = {};

  // ── SVG PRELOAD ──────────────────────────────────────────────
  function preload() {
    const names = [
      'player', 'player-duck',
      'bug', 'bug-fly',
      'deadline', 'prod-error',
      'deploy', 'coffee', 'stackoverflow',
    ];
    return Promise.all(names.map(name => new Promise(resolve => {
      const img = new Image();
      img.onload  = () => { _imgs[name] = img; _ready[name] = true; resolve(); };
      img.onerror = () => resolve();
      img.src = `assets/sprites/${name}.svg`;
    })));
  }

  // ── SHARED HELPERS ───────────────────────────────────────────
  function _rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r); ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }

  function _glow(ctx, color, blur) { ctx.shadowBlur = blur; ctx.shadowColor = color; }

  function _tryImg(ctx, name, x, y, w, h) {
    if (!_ready[name]) return false;
    ctx.drawImage(_imgs[name], x, y, w, h);
    return true;
  }

  // ── PLAYER ───────────────────────────────────────────────────
  function drawPlayer(ctx, x, y, w, h, opts) {
    const { duck = false, shield = false, coffee = false, inv = false, frame = 0, trail = [] } = opts || {};

    // Motion trail (coffee boost)
    trail.forEach(t => {
      ctx.save();
      ctx.globalAlpha = t.a * 0.45;
      _drawPlayerBody(ctx, t.x, t.y, w, t.h, '#FF9500', duck, frame - 4);
      ctx.restore();
    });

    if (inv && Math.floor(Date.now() / 80) % 2 === 0) return;

    const tint = shield ? '#5BBDFF' : coffee ? '#FF9500' : null;
    _drawPlayerBody(ctx, x, y, w, h, tint, duck, frame);

    // Shield bubble
    if (shield) {
      ctx.save();
      _glow(ctx, '#5BBDFF', 20);
      ctx.strokeStyle = '#5BBDFF'; ctx.lineWidth = 2;
      ctx.globalAlpha = 0.35 + Math.sin(frame * 0.18) * 0.3;
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h / 2, w / 2 + 13, h / 2 + 11, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function _drawPlayerBody(ctx, x, y, w, h, tint, duck, frame) {
    ctx.save();
    if (duck) _drawPlayerDuck(ctx, x, y, w, h, tint);
    else      _drawPlayerRun(ctx, x, y, w, h, tint, frame);
    ctx.restore();
  }

  function _drawPlayerRun(ctx, x, y, w, h, tint, frame) {
    const mx  = x + w / 2;
    const t   = frame * 0.28;
    const bob = Math.abs(Math.sin(t)) * 2;       // 0–2 px body bob
    const leg = Math.sin(t) * 9;                  // leg stride ±9 px
    const arm = Math.sin(t + Math.PI) * 7;        // arm swing (opposite phase)

    // ── Shoes ──────────────────────────────────────────────────
    const shoeY = y + h - 8;
    ctx.fillStyle = '#F0F0F0';
    _rr(ctx, mx - 17 - leg * 0.25, shoeY, 15, 8, 3); ctx.fill();
    _rr(ctx, mx + 2  + leg * 0.25, shoeY, 15, 8, 3); ctx.fill();
    ctx.fillStyle = '#5599FF';
    ctx.fillRect(mx - 15 - leg * 0.25, shoeY + 3, 10, 2);
    ctx.fillRect(mx + 4  + leg * 0.25, shoeY + 3, 10, 2);

    // ── Pants / Legs ───────────────────────────────────────────
    const legTop = y + h - 22 + bob;
    ctx.fillStyle = '#2C3E5A';
    // Back leg
    ctx.save();
    ctx.translate(mx - 8, legTop);
    ctx.rotate(Math.sin(t + Math.PI) * 0.22);
    ctx.fillRect(-5, 0, 9, 16);
    ctx.restore();
    // Front leg
    ctx.save();
    ctx.translate(mx + 8, legTop);
    ctx.rotate(Math.sin(t) * 0.22);
    ctx.fillRect(-4, 0, 9, 16);
    ctx.restore();

    // ── Shirt / Body ───────────────────────────────────────────
    const bodyY = y + 20 + bob;
    const bodyH = h - 37;
    ctx.fillStyle = tint || '#2E6EC5';
    _rr(ctx, mx - 13, bodyY, 26, bodyH, 5); ctx.fill();
    // VHEC badge on shirt
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = 'bold 6px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('VHEC', mx, bodyY + 10);
    ctx.fillStyle = 'rgba(255,215,0,0.6)';
    ctx.font = '5px sans-serif';
    ctx.fillText('10Y', mx, bodyY + 17);

    // ── Left arm ───────────────────────────────────────────────
    ctx.save();
    ctx.translate(mx - 13, bodyY + 4);
    ctx.rotate(arm * 0.055);
    ctx.fillStyle = '#F5A98B';
    _rr(ctx, -5, 0, 7, 13, 3); ctx.fill();
    ctx.restore();

    // ── Right arm + laptop ─────────────────────────────────────
    ctx.save();
    ctx.translate(mx + 13, bodyY + 4);
    ctx.rotate(-arm * 0.055);
    ctx.fillStyle = '#F5A98B';
    _rr(ctx, -2, 0, 7, 13, 3); ctx.fill();
    // Laptop
    ctx.fillStyle = '#1A2030'; ctx.fillRect(-5, 7, 13, 8);
    ctx.fillStyle = '#3377BB'; ctx.fillRect(-4, 8, 11, 6);
    ctx.fillStyle = '#00DD77'; ctx.fillRect(-4, 8, 5, 2);
    ctx.fillStyle = '#FFAA00'; ctx.fillRect(-4, 11, 3, 1);
    ctx.restore();

    // ── Head ───────────────────────────────────────────────────
    const headCY = y + 4 + bob * 0.5 + 10;   // circle center Y
    ctx.fillStyle = '#F5A98B';
    ctx.beginPath(); ctx.arc(mx, headCY, 11, 0, Math.PI * 2); ctx.fill();

    // ── Hair ───────────────────────────────────────────────────
    ctx.fillStyle = '#3D2B1F';
    ctx.beginPath();
    ctx.arc(mx, headCY, 11, Math.PI + 0.25, Math.PI * 2 - 0.25);
    ctx.fill();
    // Tuft
    ctx.beginPath(); ctx.arc(mx + 4, headCY - 8, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(mx - 1, headCY - 9, 4, 0, Math.PI * 2); ctx.fill();

    // ── Eyes ───────────────────────────────────────────────────
    ctx.fillStyle = '#FFF';
    ctx.beginPath(); ctx.arc(mx - 4, headCY + 1, 2.8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(mx + 4, headCY + 1, 2.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2A1800';
    ctx.beginPath(); ctx.arc(mx - 3.5, headCY + 1, 1.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(mx + 4.5, headCY + 1, 1.4, 0, Math.PI * 2); ctx.fill();

    // ── Gold glasses ───────────────────────────────────────────
    ctx.strokeStyle = '#D4A017'; ctx.lineWidth = 1.8;
    ctx.strokeRect(mx - 10, headCY - 2, 7, 5);
    ctx.strokeRect(mx + 3,  headCY - 2, 7, 5);
    // Bridge
    ctx.beginPath(); ctx.moveTo(mx - 3, headCY + 0.5); ctx.lineTo(mx + 3, headCY + 0.5); ctx.stroke();
    // Temple arms
    ctx.beginPath(); ctx.moveTo(mx - 10, headCY + 0.5); ctx.lineTo(mx - 12, headCY + 0.5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(mx + 10, headCY + 0.5); ctx.lineTo(mx + 12, headCY + 0.5); ctx.stroke();

    // ── Smile ──────────────────────────────────────────────────
    ctx.strokeStyle = '#C07B6A'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(mx, headCY + 4, 3, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
  }

  function _drawPlayerDuck(ctx, x, y, w, h, tint) {
    const mx = x + w / 2;
    // h=30, feet at y+h

    // Shoes (flat, spread)
    const shoeY = y + h - 7;
    ctx.fillStyle = '#F0F0F0';
    _rr(ctx, mx - 16, shoeY, 15, 7, 3); ctx.fill();
    _rr(ctx, mx + 1,  shoeY, 15, 7, 3); ctx.fill();
    ctx.fillStyle = '#5599FF';
    ctx.fillRect(mx - 14, shoeY + 2, 10, 2);
    ctx.fillRect(mx + 3,  shoeY + 2, 10, 2);

    // Crouched pants
    ctx.fillStyle = '#2C3E5A';
    ctx.fillRect(mx - 14, y + h - 19, 11, 12);
    ctx.fillRect(mx + 3,  y + h - 19, 11, 12);

    // Body (crouched shirt)
    ctx.fillStyle = tint || '#2E6EC5';
    _rr(ctx, mx - 14, y + h - 27, 28, 13, 4); ctx.fill();

    // Head (peeking right and forward)
    const hcx = mx + 8, hcy = y + h - 21;
    ctx.fillStyle = '#F5A98B';
    ctx.beginPath(); ctx.arc(hcx, hcy, 9, 0, Math.PI * 2); ctx.fill();

    // Hair
    ctx.fillStyle = '#3D2B1F';
    ctx.beginPath(); ctx.arc(hcx, hcy, 9, Math.PI + 0.3, Math.PI * 2 - 0.1); ctx.fill();
    ctx.beginPath(); ctx.arc(hcx + 4, hcy - 7, 4, 0, Math.PI * 2); ctx.fill();

    // Eyes
    ctx.fillStyle = '#FFF';
    ctx.beginPath(); ctx.arc(hcx - 3, hcy, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(hcx + 3, hcy, 2.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2A1800';
    ctx.beginPath(); ctx.arc(hcx - 2.5, hcy, 1.1, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(hcx + 3.5, hcy, 1.1, 0, Math.PI * 2); ctx.fill();

    // Glasses
    ctx.strokeStyle = '#D4A017'; ctx.lineWidth = 1.5;
    ctx.strokeRect(hcx - 8, hcy - 3, 6, 4);
    ctx.strokeRect(hcx - 1, hcy - 3, 6, 4);
    ctx.beginPath(); ctx.moveTo(hcx - 2, hcy - 1); ctx.lineTo(hcx - 1, hcy - 1); ctx.stroke();

    // Sweat drop
    ctx.fillStyle = 'rgba(80,170,255,0.8)';
    ctx.beginPath();
    ctx.moveTo(mx + 20, y + h - 26);
    ctx.quadraticCurveTo(mx + 22, y + h - 31, mx + 24, y + h - 26);
    ctx.arc(mx + 22, y + h - 26, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // ── OBSTACLES ────────────────────────────────────────────────
  function drawObstacle(ctx, type, x, y, w, h, frame) {
    ctx.save();
    const glowCol = type === 'prod_error' ? '#FF2020' : type === 'deadline' ? '#FF9500' : '#FF4444';
    _glow(ctx, glowCol, 14);

    const imgKey = type === 'fly_bug' ? 'bug-fly' : type === 'prod_error' ? 'prod-error' : type;
    if (_tryImg(ctx, imgKey, x, y, w, h)) {
      _obstacleAnimOverlay(ctx, type, x, y, w, h, frame);
    } else {
      switch (type) {
        case 'bug':        _bugCanvas(ctx, x, y, frame);      break;
        case 'fly_bug':    _flyBugCanvas(ctx, x, y, frame);   break;
        case 'deadline':   _deadlineCanvas(ctx, x, y, frame); break;
        case 'prod_error': _prodErrCanvas(ctx, x, y, frame);  break;
      }
    }
    ctx.restore();
  }

  function _obstacleAnimOverlay(ctx, type, x, y, w, h, frame) {
    if (type === 'prod_error') {
      ctx.globalAlpha = 0.25 + Math.sin(frame * 0.22) * 0.2;
      ctx.fillStyle = 'rgba(255,30,30,0.18)'; ctx.fillRect(x, y, w, h);
      ctx.globalAlpha = 1;
    } else if (type === 'deadline') {
      ctx.globalAlpha = 0.5 + Math.sin(frame * 0.15) * 0.3;
      ctx.fillStyle = 'rgba(255,149,0,0.1)'; ctx.fillRect(x, y, w, h);
      ctx.globalAlpha = 1;
    }
  }

  function _bugCanvas(ctx, x, y, frame) {
    const bx = x + 22, by = y + 20;
    const b  = Math.abs(Math.sin(frame * 0.22)) * 3;

    // Body
    ctx.fillStyle = '#CC2200';
    ctx.beginPath(); ctx.ellipse(bx, by - b, 13, 9, 0, 0, Math.PI * 2); ctx.fill();
    // Head
    ctx.fillStyle = '#991100';
    ctx.beginPath(); ctx.ellipse(bx, by - 14 - b, 8, 7, 0, 0, Math.PI * 2); ctx.fill();
    // Eye glow spots
    ctx.fillStyle = '#FF6644';
    ctx.beginPath(); ctx.arc(bx - 3, by - 16 - b, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(bx + 3, by - 16 - b, 2.5, 0, Math.PI * 2); ctx.fill();
    // Shell spots
    ctx.fillStyle = '#881100';
    ctx.beginPath(); ctx.arc(bx - 5, by - 4 - b, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(bx + 5, by - 4 - b, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(bx,     by - 9 - b, 3,   0, Math.PI * 2); ctx.fill();
    // Legs
    ctx.strokeStyle = '#881100'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 3; i++) {
      const ly = by - 8 + i * 5 - b;
      ctx.beginPath(); ctx.moveTo(bx - 13, ly); ctx.lineTo(bx - 4, ly + 3); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(bx + 13, ly); ctx.lineTo(bx + 4,  ly + 3); ctx.stroke();
    }
    ctx.fillStyle = '#FF5555'; ctx.font = 'bold 8px Courier New'; ctx.textAlign = 'center';
    ctx.fillText('BUG', bx, y + 41);
  }

  function _flyBugCanvas(ctx, x, y, frame) {
    const bx = x + 22, by = y + 22;
    const wf = Math.sin(frame * 0.4) * 6;
    ctx.fillStyle = 'rgba(200,80,80,0.3)';
    ctx.beginPath(); ctx.ellipse(bx - 9, by + wf, 13, 8, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(bx + 9, by + wf, 13, 8,  0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#CC2200';
    ctx.beginPath(); ctx.ellipse(bx, by + 4, 12, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#991100';
    ctx.beginPath(); ctx.arc(bx, by - 8, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFDD44';
    ctx.beginPath(); ctx.arc(bx - 4, by - 10, 2.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(bx + 4, by - 10, 2.5, 0, Math.PI * 2); ctx.fill();
  }

  function _deadlineCanvas(ctx, x, y, frame) {
    const p = 0.65 + Math.sin(frame * 0.15) * 0.3;
    _rr(ctx, x + 1, y, 42, 43, 4); ctx.fillStyle = '#180800'; ctx.fill();
    ctx.strokeStyle = '#FF9500'; ctx.lineWidth = 2; ctx.stroke();
    _rr(ctx, x + 1, y, 42, 14, 4); ctx.fillStyle = '#FF9500'; ctx.fill();
    ctx.fillStyle = '#180800'; ctx.font = 'bold 7.5px Courier New'; ctx.textAlign = 'center';
    ctx.fillText('DEADLINE', x + 22, y + 10);
    ctx.fillStyle = `rgba(255,149,0,${p})`;
    ctx.font = 'bold 24px Courier New'; ctx.fillText('!', x + 22, y + 37);
    ctx.fillStyle = '#FF9500'; ctx.font = '6.5px Courier New';
    ctx.fillText('TODAY', x + 22, y + 43);
  }

  function _prodErrCanvas(ctx, x, y, frame) {
    const p = 0.45 + Math.abs(Math.sin(frame * 0.22)) * 0.55;
    ctx.fillStyle = `rgba(255,25,25,${p})`;
    ctx.beginPath();
    ctx.moveTo(x + 22, y + 2); ctx.lineTo(x + 42, y + 40); ctx.lineTo(x + 2, y + 40);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#FF6666'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#FFFFFF'; ctx.font = 'bold 22px Courier New'; ctx.textAlign = 'center';
    ctx.fillText('!', x + 22, y + 35);
    ctx.fillStyle = '#FF4444'; ctx.font = '6px Courier New';
    ctx.fillText('PROD ERR', x + 22, y + 43);
  }

  // ── ITEMS (all 44 × 44) ───────────────────────────────────────
  function drawItem(ctx, type, x, y, w, h, frame) {
    ctx.save();
    const col = type === 'deploy' ? '#00CC66' : type === 'coffee' ? '#FF9500' : '#F48024';
    _glow(ctx, col, 22);

    const imgKey = type === 'so' ? 'stackoverflow' : type;
    if (_tryImg(ctx, imgKey, x, y, w, h)) {
      ctx.globalAlpha = 0.1 + Math.abs(Math.sin(frame * 0.12)) * 0.1;
      ctx.fillStyle = col; ctx.fillRect(x, y, w, h);
      ctx.globalAlpha = 1;
    } else {
      switch (type) {
        case 'deploy': _deployCanvas(ctx, x, y, frame); break;
        case 'coffee': _coffeeCanvas(ctx, x, y, frame); break;
        case 'so':     _soCanvas(ctx, x, y, frame);     break;
      }
    }
    ctx.restore();
  }

  // Rocket deploy — centered in 44 × 44
  function _deployCanvas(ctx, x, y, frame) {
    const cx = x + 22, cy = y + 20;
    const fl = Math.abs(Math.sin(frame * 0.32)) * 4;

    // Flame
    ctx.fillStyle = '#FFAA00';
    ctx.beginPath();
    ctx.moveTo(cx - 7, cy + 8);
    ctx.quadraticCurveTo(cx, cy + 22 + fl, cx + 7, cy + 8);
    ctx.fill();
    ctx.fillStyle = '#FFF066';
    ctx.beginPath();
    ctx.moveTo(cx - 3, cy + 8);
    ctx.quadraticCurveTo(cx, cy + 14 + fl * 0.6, cx + 3, cy + 8);
    ctx.fill();

    // Rocket body
    ctx.fillStyle = '#00CC66';
    ctx.beginPath();
    ctx.moveTo(cx, y + 4);
    ctx.quadraticCurveTo(cx + 11, cy - 4, cx + 11, cy + 8);
    ctx.lineTo(cx - 11, cy + 8);
    ctx.quadraticCurveTo(cx - 11, cy - 4, cx, y + 4);
    ctx.fill();

    // Fins
    ctx.fillStyle = '#009944';
    ctx.beginPath(); ctx.moveTo(cx - 11, cy + 4); ctx.lineTo(cx - 17, cy + 14); ctx.lineTo(cx - 11, cy + 10); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx + 11, cy + 4); ctx.lineTo(cx + 17, cy + 14); ctx.lineTo(cx + 11, cy + 10); ctx.fill();

    // Window
    ctx.fillStyle = '#CCEFFF';
    ctx.beginPath(); ctx.arc(cx, cy - 1, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0099BB';
    ctx.beginPath(); ctx.arc(cx, cy - 1, 2.5, 0, Math.PI * 2); ctx.fill();

    // Label
    ctx.fillStyle = '#00EE77'; ctx.font = 'bold 8px Courier New'; ctx.textAlign = 'center';
    ctx.fillText('+50', cx, y + 42);
  }

  // Coffee cup — centered in 44 × 44
  function _coffeeCanvas(ctx, x, y, frame) {
    const cx = x + 22;

    // Steam
    const sa = (frame * 0.04) % 1;
    [cx - 5, cx + 4].forEach(sx => {
      const a = 0.55 - sa * 0.55;
      if (a > 0) {
        ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(sx, y + 12 - sa * 9);
        ctx.quadraticCurveTo(sx - 3, y + 6 - sa * 9, sx, y - sa * 9);
        ctx.stroke();
      }
    });

    // Cup body
    ctx.fillStyle = '#6B3A1F';
    _rr(ctx, cx - 12, y + 15, 24, 20, 4); ctx.fill();
    ctx.strokeStyle = '#9B6030'; ctx.lineWidth = 1.5; ctx.stroke();

    // Handle
    ctx.strokeStyle = '#6B3A1F'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx + 14, y + 24, 6, -0.5, Math.PI * 0.5 + 0.5); ctx.stroke();

    // Saucer
    ctx.fillStyle = '#8B5A2B';
    _rr(ctx, cx - 14, y + 33, 28, 5, 2); ctx.fill();

    // Coffee surface
    ctx.fillStyle = '#2A1000';
    ctx.beginPath(); ctx.ellipse(cx, y + 17, 9, 3.5, 0, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#FFAA33'; ctx.font = 'bold 7px Courier New'; ctx.textAlign = 'center';
    ctx.fillText('BOOST!', cx, y + 42);
  }

  // StackOverflow shield — centered in 44 × 44
  function _soCanvas(ctx, x, y, frame) {
    const cx = x + 22;
    const p  = 0.65 + Math.sin(frame * 0.18) * 0.35;

    // Stacked bars (tilted — SO logo style)
    const bars = [
      { w: 26, rot: 0.28, col: '#F48024' },
      { w: 22, rot: 0.12, col: '#FF9A3C' },
      { w: 28, rot: 0.00, col: '#FFD700' },
    ];
    bars.forEach((bar, i) => {
      ctx.save();
      ctx.translate(cx, y + 10 + i * 7);
      ctx.rotate(bar.rot);
      ctx.fillStyle = bar.col;
      ctx.globalAlpha = p;
      _rr(ctx, -bar.w / 2, -3, bar.w, 6, 2); ctx.fill();
      ctx.restore();
    });
    ctx.globalAlpha = 1;

    // Base plate
    ctx.fillStyle = '#E8E8E8'; _rr(ctx, cx - 13, y + 27, 26, 10, 2); ctx.fill();
    ctx.fillStyle = '#BFBEBE'; ctx.fillRect(cx - 13, y + 32, 26, 5);

    // "SO" text
    ctx.fillStyle = '#1A1A1A'; ctx.font = 'bold 9px Courier New'; ctx.textAlign = 'center';
    ctx.fillText('SO', cx, y + 35);

    ctx.fillStyle = '#F48024'; ctx.font = 'bold 7px Courier New';
    ctx.fillText('SHIELD', cx, y + 42);
  }

  return { preload, drawPlayer, drawObstacle, drawItem };
})();
