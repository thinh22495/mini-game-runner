'use strict';

class Background {
  constructor() {
    this._confetti = [];
    this._dots     = [];
  }

  // ── FESTIVE CONFETTI (start / tutorial screens) ──────────────
  initMatrix() {
    this._confetti = [];
    const colors = ['#FFD700','#FF6B9D','#00CCFF','#FF9500','#88FF66','#DD88FF','#FF4488','#44FFCC'];
    for (let i = 0; i < 65; i++) {
      this._confetti.push({
        x:     Math.random() * CONFIG.W,
        y:     Math.random() * CONFIG.H - CONFIG.H * 0.4,
        vx:    (Math.random() - 0.5) * 0.9,
        vy:    Math.random() * 1.3 + 0.4,
        sz:    Math.random() * 7 + 3,
        rot:   Math.random() * Math.PI * 2,
        vr:    (Math.random() - 0.5) * 0.06,
        col:   colors[Math.floor(Math.random() * colors.length)],
        round: Math.random() > 0.5,
      });
    }
  }

  drawMatrix(ctx) {
    // Deep purple-navy festive sky
    const sg = ctx.createLinearGradient(0, 0, 0, CONFIG.H);
    sg.addColorStop(0,   '#100825');
    sg.addColorStop(0.5, '#1C1040');
    sg.addColorStop(1,   '#120830');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, CONFIG.W, CONFIG.H);

    // Soft overlay to fade previous frame slightly (gentle trails)
    ctx.fillStyle = 'rgba(14,7,32,.12)';
    ctx.fillRect(0, 0, CONFIG.W, CONFIG.H);

    this._confetti.forEach(c => {
      c.x   += c.vx;
      c.y   += c.vy;
      c.rot += c.vr;
      if (c.y > CONFIG.H + 20) { c.y = -12; c.x = Math.random() * CONFIG.W; }
      if (c.x < -20)            c.x = CONFIG.W + 10;
      if (c.x > CONFIG.W + 20)  c.x = -10;

      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = c.col;
      ctx.globalAlpha = 0.75;
      if (c.round) {
        ctx.beginPath(); ctx.arc(0, 0, c.sz * 0.5, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillRect(-c.sz * 0.5, -c.sz * 0.22, c.sz, c.sz * 0.44);
      }
      ctx.restore();
    });
  }

  // ── GAME BACKGROUND ─────────────────────────────────────────
  initBG() {
    this._dots = [];
    const starCols = ['#FFFFFF','#FFF8CC','#CCE8FF','#FFCCDD'];

    // Stars
    for (let i = 0; i < 55; i++) {
      this._dots.push({
        x:       Math.random() * CONFIG.W,
        y:       Math.random() * (CONFIG.H - 100),
        spd:     Math.random() * 0.35 + 0.05,
        sz:      Math.random() * 2.2 + 0.5,
        a:       Math.random() * 0.55 + 0.2,
        col:     starCols[Math.floor(Math.random() * starCols.length)],
        twinkle: Math.random() * Math.PI * 2,
        type:    'star',
      });
    }
    // Floating sparkles
    const sparkCols = ['#FFD700','#FF9500','#00DDFF','#FF69B4','#88FFCC'];
    for (let i = 0; i < 28; i++) {
      this._dots.push({
        x:    Math.random() * CONFIG.W,
        y:    Math.random() * (CONFIG.H - 80),
        spd:  Math.random() * 0.07 + 0.02,
        sz:   Math.random() * 3.5 + 3,
        a:    Math.random() * 0.1 + 0.03,
        col:  sparkCols[Math.floor(Math.random() * sparkCols.length)],
        t:    Math.random() * 100,
        type: 'sparkle',
      });
    }
  }

  drawGame(ctx, gSpeed, gTime, frame) {
    const W = CONFIG.W, H = CONFIG.H, GY = CONFIG.GY;

    // Deep purple-blue festive sky
    const sg = ctx.createLinearGradient(0, 0, 0, H);
    sg.addColorStop(0,    '#0C0920');
    sg.addColorStop(0.45, '#180E48');
    sg.addColorStop(0.82, '#1E1255');
    sg.addColorStop(1,    '#130940');
    ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);

    // City layers — 3 parallax with colorful lit windows
    const layers = [
      { spd: 0.00020, hBase: 20, body: '#0E0B1F', wins: ['rgba(255,210,90,.16)','rgba(80,210,255,.11)'] },
      { spd: 0.00050, hBase: 34, body: '#130E28', wins: ['rgba(255,190,55,.26)','rgba(100,220,255,.18)','rgba(255,130,200,.14)'] },
      { spd: 0.00090, hBase: 52, body: '#18103A', wins: ['rgba(255,210,80,.38)','rgba(80,220,255,.28)','rgba(255,160,100,.22)','rgba(180,130,255,.18)'] },
    ];

    layers.forEach(({ spd, hBase, body, wins }, li) => {
      const n = 6 + li * 3;
      for (let b = 0; b < n; b++) {
        const bw = 26 + b * 14 + li * 7;
        const bh = hBase + b * 9 + li * 9;
        const bx = ((b * (68 + li * 34) + gTime * spd * 50) % (W + bw)) - bw;

        ctx.fillStyle = body;
        ctx.fillRect(bx, GY - bh, bw, bh);

        // Colorful windows
        for (let wy = 0; wy < 4; wy++) {
          for (let wx = 0; wx < 3; wx++) {
            if (Math.sin(b * 7 + wy * 13 + wx * 5 + li * 3) > 0.08) {
              ctx.fillStyle = wins[(wx + wy + b) % wins.length];
              ctx.fillRect(bx + 4 + wx * 9, GY - bh + 8 + wy * 11, 7, 7);
            }
          }
        }
      }
    });

    // Stars & sparkles
    this._dots.forEach(d => {
      d.x -= d.spd * gSpeed * 0.13;
      if (d.x < -20) { d.x = W + 10; d.y = Math.random() * (d.type === 'star' ? H - 100 : H - 80); }

      if (d.type === 'star') {
        d.twinkle += 0.04;
        const a = d.a * (0.55 + Math.sin(d.twinkle) * 0.45);
        ctx.globalAlpha = a;
        ctx.fillStyle   = d.col;
        ctx.beginPath(); ctx.arc(d.x, d.y, d.sz, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      } else {
        d.t++;
        const a = d.a * (0.3 + Math.abs(Math.sin(d.t * 0.055)) * 0.7);
        ctx.globalAlpha = a;
        ctx.fillStyle   = d.col;
        // Soft glow dot
        ctx.beginPath(); ctx.arc(d.x, d.y, d.sz * 0.55, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = a * 0.35;
        ctx.beginPath(); ctx.arc(d.x, d.y, d.sz, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      }
    });

    // Perspective ground grid — warm gold tone
    ctx.strokeStyle = 'rgba(210,165,0,.22)'; ctx.lineWidth = 1;
    for (let i = 1; i < 6; i++) {
      const gy2 = GY + 10 + i * 8;
      if (gy2 > H) break;
      ctx.beginPath(); ctx.moveTo(0, gy2); ctx.lineTo(W, gy2); ctx.stroke();
    }
    const lspc = 55, loff = (gTime * gSpeed * 0.06) % lspc;
    ctx.strokeStyle = 'rgba(210,165,0,.10)';
    for (let lx = -lspc + loff; lx < W + lspc; lx += lspc) {
      ctx.beginPath(); ctx.moveTo(lx, GY); ctx.lineTo(lx + 18, H); ctx.stroke();
    }

    // Ground glow line — warm gold
    ctx.shadowBlur = 10; ctx.shadowColor = '#FFD700';
    ctx.strokeStyle = '#FFD700'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, GY + 48); ctx.lineTo(W, GY + 48); ctx.stroke();
    ctx.shadowBlur = 0;

    // Scrolling ticker
    ctx.textAlign  = 'left';
    ctx.fillStyle  = 'rgba(255,200,50,.17)';
    ctx.font       = '9px Courier New';
    const ticker   = 'VHEC  10 YEARS  2016-2026  CODE  TEAM  GROW  ';
    const tw       = 18; // approx char width
    const toff     = Math.floor(gTime * 0.022) % ticker.length;
    for (let i = 0; i < Math.ceil(W / tw) + 2; i++) {
      const bx2 = i * tw - ((gTime * gSpeed * 0.03) % tw);
      ctx.fillText(ticker[(toff + i) % ticker.length], bx2, GY + 63);
    }
  }

  // ── PROGRESS BAR ────────────────────────────────────────────
  drawProgress(ctx, curYear, yearProg, totalYrs) {
    const bx = 14, by = 16, bw = CONFIG.W - 28, bh = 6;
    const totalProg = ((curYear - 1) + yearProg) / totalYrs;

    // Track
    ctx.beginPath(); this._rr(ctx, bx, by, bw, bh, 3);
    ctx.fillStyle   = 'rgba(255,255,255,.08)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 1; ctx.stroke();

    // Fill — festive gradient
    if (totalProg > 0) {
      const fw = bw * totalProg;
      const pg = ctx.createLinearGradient(bx, 0, bx + fw, 0);
      pg.addColorStop(0,   '#FF69B4');
      pg.addColorStop(0.35,'#FF9500');
      pg.addColorStop(0.7, '#FFD700');
      pg.addColorStop(1,   '#00DDAA');
      ctx.shadowBlur = 7; ctx.shadowColor = '#FFD700';
      ctx.beginPath(); this._rr(ctx, bx, by, fw, bh, 3);
      ctx.fillStyle = pg; ctx.fill();
      ctx.shadowBlur = 0;
    }

    // Year ticks
    for (let y = 1; y <= totalYrs; y++) {
      const mx = bx + bw * y / totalYrs;
      ctx.fillStyle = y <= curYear ? '#FFD700' : 'rgba(255,255,255,.12)';
      ctx.fillRect(mx - 1, by - 2, 2, bh + 4);
    }

    // Year labels
    ctx.font = '8px Courier New'; ctx.textAlign = 'center';
    [1, 2, 3, 5, 7, 10].forEach(y => {
      ctx.fillStyle = y <= curYear ? '#FFD700' : 'rgba(255,255,255,.22)';
      ctx.fillText(y + 'y', bx + bw * y / totalYrs, by + bh + 12);
    });
  }

  _rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r); ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }
}
