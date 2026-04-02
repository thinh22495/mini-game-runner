'use strict';

// ── GLOBALS ──────────────────────────────────────────────────
function hit(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

// ── ANTI-CHEAT: score signing ────────────────────────────────
async function signScore(score, gTimeMs, name) {
  const msg = `${score}|${Math.floor(gTimeMs)}|${name.toLowerCase().trim()}`;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw', enc.encode(ANTI_CHEAT.SALT),
    { name: 'HMAC', hash: 'SHA-256' },
    false, ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(msg));
  return Array.from(new Uint8Array(sig))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 32);
}

// ── GAME CLASS ───────────────────────────────────────────────
class Game {
  constructor() {
    this.canvas = document.getElementById('c');
    this.ctx    = this.canvas.getContext('2d');

    // State: START | TUTORIAL | PLAYING | PAUSED | DYING | OVER
    this.state = 'START';

    this.pName = ''; this.pRole = '';

    // Protected score — rejects console assignments above MAX_SCORE
    let _score = 0;
    Object.defineProperty(this, 'score', {
      get:          () => _score,
      set:          v  => { _score = v < 0 ? 0 : v > ANTI_CHEAT.MAX_SCORE ? _score : Math.floor(v); },
      enumerable:   false,
      configurable: false,
    });

    this.gTime  = 0; this.frame  = 0; this.lastTs = 0;
    this.curYear  = 1; this.yearProg = 0; this.lastMsYr = 0;
    this.gSpeed   = CONFIG.BASE_SPD;

    this.shield = { on: false, t: 0 };
    this.coffee = { on: false, t: 0 };
    this.slow   = { on: false, t: 0 };

    this.combo = 0; this.comboT = 0;
    this.shake = { amt: 0, x: 0, y: 0 };
    this.statDep = 0; this.statBug = 0;

    this.player    = null;
    this.obstacles = [];
    this.items     = [];
    this.parts     = [];
    this.fTexts    = [];
    this.spawnT    = 0;

    this.bg   = new Background();
    this.keys = {};

    this._bindUI();
    this._bindKeys();
    this._initSettings();

    window.addEventListener('resize', () => {
      if (Settings.get('screenSize') === SCREEN_SIZES.length - 1) this._applySavedSize();
    });

    Sprites.preload();
    this._setupDevToolsDetection();
  }

  // ── SETTINGS ─────────────────────────────────────────────────
  _initSettings() {
    BGMusic.setEnabled(Settings.get('bgMusic'));
    SoundEngine.setEnabled(Settings.get('sfx'));
    this._applySavedSize();
    this._syncSettingsUI();
  }

  _applySavedSize() {
    const idx   = Settings.get('screenSize');
    const entry = SCREEN_SIZES[idx] || SCREEN_SIZES[1];
    let scale   = entry.scale;

    if (scale === 0) {
      const ww = window.innerWidth, wh = window.innerHeight - 60;
      scale = Math.min(ww / CONFIG.W, wh / CONFIG.H) * 0.95;
    }

    const pw = Math.round(CONFIG.W * scale);
    const ph = Math.round(CONFIG.H * scale);
    const wrap = document.getElementById('wrap');
    wrap.style.width    = pw + 'px';
    wrap.style.height   = ph + 'px';
    this.canvas.style.width  = pw + 'px';
    this.canvas.style.height = ph + 'px';
  }

  _syncSettingsUI() {
    const bgmOn = Settings.get('bgMusic');
    const sfxOn = Settings.get('sfx');
    const szIdx = Settings.get('screenSize');

    const bgmBtn = document.getElementById('sBGM');
    if (bgmBtn) { bgmBtn.textContent = bgmOn ? 'BẬT' : 'TẮT'; bgmBtn.className = 'toggle-btn' + (bgmOn ? ' on' : ' off'); }

    const sfxBtn = document.getElementById('sSFX');
    if (sfxBtn) { sfxBtn.textContent = sfxOn ? 'BẬT' : 'TẮT'; sfxBtn.className = 'toggle-btn' + (sfxOn ? ' on' : ' off'); }

    document.querySelectorAll('#sSizeBtns .size-btn').forEach(btn => {
      btn.classList.toggle('active', parseInt(btn.dataset.idx) === szIdx);
    });
  }

  _toggleBGM() {
    const on = !Settings.get('bgMusic');
    Settings.set('bgMusic', on);
    BGMusic.setEnabled(on);
    const btn = document.getElementById('sBGM');
    btn.textContent = on ? 'BẬT' : 'TẮT';
    btn.className   = 'toggle-btn' + (on ? ' on' : ' off');
  }

  _toggleSFX() {
    const on = !Settings.get('sfx');
    Settings.set('sfx', on);
    SoundEngine.setEnabled(on);
    const btn = document.getElementById('sSFX');
    btn.textContent = on ? 'BẬT' : 'TẮT';
    btn.className   = 'toggle-btn' + (on ? ' on' : ' off');
  }

  // ── UI BINDINGS ──────────────────────────────────────────────
  _bindUI() {
    // Start flow
    document.getElementById('bStart').addEventListener('click',   () => this._onStart());
    document.getElementById('iName').addEventListener('keydown',  e => { if (e.key === 'Enter') document.getElementById('bStart').click(); });
    document.getElementById('bReady').addEventListener('click',   () => this._onReady());

    // Game controls
    document.getElementById('bPause').addEventListener('click',   () => this.togglePause());
    document.getElementById('bStop').addEventListener('click',    () => this._onStop());
    document.getElementById('bResume').addEventListener('click',  () => this.togglePause());
    document.getElementById('bQuit').addEventListener('click',    () => this._goToStart());

    // Game over
    document.getElementById('bRestart').addEventListener('click', () => this._onRestart());
    document.getElementById('bCopy').addEventListener('click',    () => this._onCopy());
    document.getElementById('bShare').addEventListener('click',   () => this._onShare());
    document.getElementById('bMenuOver').addEventListener('click',() => this._goToStart());

    // Settings panel
    document.getElementById('bSettings').addEventListener('click',     () => this._openPanel('sPanSettings'));
    document.getElementById('bBackSettings').addEventListener('click', () => this._closePanel('sPanSettings'));
    document.getElementById('sBGM').addEventListener('click',          () => this._toggleBGM());
    document.getElementById('sSFX').addEventListener('click',          () => this._toggleSFX());
    document.querySelectorAll('#sSizeBtns .size-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.idx);
        Settings.set('screenSize', idx);
        this._applySavedSize();
        document.querySelectorAll('#sSizeBtns .size-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
      });
    });

    // Leaderboard panel
    document.getElementById('bLeaderboard').addEventListener('click',     () => this._openLeaderboard());
    document.getElementById('bBackLeaderboard').addEventListener('click', () => this._closePanel('sPanLeaderboard'));
  }

  _bindKeys() {
    document.addEventListener('keydown', e => {
      if (this.state === 'PLAYING') {
        if (!this.keys[e.code]) {
          this.keys[e.code] = true;
          if (e.code === 'Space' || e.code === 'ArrowUp') {
            e.preventDefault(); this.player.jump(this.parts);
          }
          if (e.code === 'KeyP') this.togglePause();
        }
        if (e.code === 'ArrowDown') { e.preventDefault(); this.keys[e.code] = true; this.player.duck(true); }
      } else if (this.state === 'PAUSED') {
        if (e.code === 'KeyP' || e.code === 'Escape') this.togglePause();
      }
    });
    document.addEventListener('keyup', e => {
      this.keys[e.code] = false;
      if (e.code === 'ArrowDown' && this.player) this.player.duck(false);
    });

    // Touch controls
    let touchY = 0;
    this.canvas.addEventListener('touchstart', e => {
      e.preventDefault(); touchY = e.touches[0].clientY;
      if (this.state === 'PLAYING') this.player.jump(this.parts);
    }, { passive: false });
    this.canvas.addEventListener('touchmove', e => {
      e.preventDefault();
      if (this.state === 'PLAYING' && e.touches[0].clientY - touchY > 30) this.player.duck(true);
    }, { passive: false });
    this.canvas.addEventListener('touchend', e => {
      e.preventDefault(); if (this.player) this.player.duck(false);
    }, { passive: false });
  }

  // ── PANEL MANAGEMENT ─────────────────────────────────────────
  _openPanel(id) {
    // Đảm bảo chỉ 1 sub-panel mở — đóng tất cả trước
    ['sPanSettings', 'sPanLeaderboard'].forEach(p =>
      document.getElementById(p).classList.add('hide')
    );
    document.getElementById('startMain').classList.add('hide');
    document.getElementById(id).classList.remove('hide');
  }

  _closePanel(id) {
    document.getElementById(id).classList.add('hide');
    document.getElementById('startMain').classList.remove('hide');
  }

  _openLeaderboard() {
    this._openPanel('sPanLeaderboard');
    const list = document.getElementById('lbList');
    list.innerHTML = '<div class="lb-loading">Đang tải...</div>';
    Leaderboard.getTop20().then(data => {
      if (!data || data.length === 0) {
        list.innerHTML = '<div class="lb-empty">Chưa có kết quả nào. Hãy là người đầu tiên!</div>';
        return;
      }
      const medals = ['🥇','🥈','🥉'];
      list.innerHTML =
        `<div class="lb-header">
          <span class="lb-pos">#</span>
          <div class="lb-info"><span class="lb-hdr-cell">Người chơi</span></div>
          <span class="lb-rank lb-hdr-cell">Cấp bậc</span>
          <span class="lb-year lb-hdr-cell">Năm</span>
          <span class="lb-score lb-hdr-cell">Điểm</span>
        </div>` +
        data.map((e, i) => `
        <div class="lb-row${i < 3 ? ' top' : ''}">
          <span class="lb-pos">${medals[i] || (i + 1)}</span>
          <div class="lb-info">
            <span class="lb-name">${e.name || '—'}</span>
            <span class="lb-role">${e.role || ''}</span>
          </div>
          <span class="lb-rank">${e.rank_label || '—'}</span>
          <span class="lb-year">${e.year_reached ? 'Năm ' + e.year_reached : '—'}</span>
          <span class="lb-score">${(e.score || 0).toLocaleString()}</span>
        </div>
      `).join('');
      if (Leaderboard.isCloudEnabled()) {
        list.insertAdjacentHTML('beforeend', '<div class="lb-cloud">☁ Cloud leaderboard</div>');
      }
    });
  }

  // ── SCREEN TRANSITIONS ──────────────────────────────────────
  _show(id) { const el = document.getElementById(id); if (el) el.classList.remove('hide'); }
  _hide(id) { const el = document.getElementById(id); if (el) el.classList.add('hide'); }

  _onStart() {
    const name = document.getElementById('iName').value.trim();
    if (!name) {
      document.getElementById('iName').style.borderColor = '#ff4444';
      document.getElementById('iName').focus();
      return;
    }
    document.getElementById('iName').style.borderColor = '';
    this.pName = name;
    this.pRole = document.getElementById('iRole').value;

    SoundEngine.init();
    BGMusic.start();   // start music on first user interaction

    this._renderTutorial();
    this._hide('sStart');
    this._show('sTut');
    this.state = 'TUTORIAL';
  }

  _onReady() {
    this._hide('sTut');
    this._initGame();
    this._show('hud');
    this._show('gameBtns');
    this.state = 'PLAYING';
  }

  togglePause() {
    if (this.state === 'PLAYING') {
      this.state = 'PAUSED';
      this._show('sPause');
      document.getElementById('pauseScore').textContent = this.score.toLocaleString();
      document.getElementById('pauseYear').textContent  = 'Năm ' + this.curYear + ' / 10';
      document.getElementById('bPause').innerHTML = '&#9654;';
      document.getElementById('bPause').title = 'Tiếp tục (P)';
    } else if (this.state === 'PAUSED') {
      this.state = 'PLAYING';
      this._hide('sPause');
      document.getElementById('bPause').innerHTML = '&#9646;&#9646;';
      document.getElementById('bPause').title = 'Tạm dừng (P)';
    }
  }

  _onStop() {
    if (confirm('Bạn muốn dừng game?\nĐiểm hiện tại sẽ không được lưu vào bảng xếp hạng.')) {
      this._goToStart();
    }
  }

  _goToStart() {
    this.state = 'START';
    this._hide('sPause'); this._hide('sOver'); this._hide('sTut');
    this._hide('hud');    this._hide('gameBtns');
    // Reset sub-panels
    this._hide('sPanSettings'); this._hide('sPanLeaderboard');
    this._show('startMain');
    this._show('sStart');
    document.getElementById('bPause').innerHTML = '&#9646;&#9646;';
    this.bg.initMatrix();
  }

  _onRestart() {
    this._hide('sOver');
    this._initGame();
    this._show('hud'); this._show('gameBtns');
    this.state = 'PLAYING';
  }

  _onCopy() {
    const rank = getRank(this.score);
    const txt  = `🎮 VHEC Runner – 10 Năm Hành Trình\n👤 ${this.pName} | ${this.pRole}\n⭐ Score: ${this.score.toLocaleString()}\n🏆 Rank: ${rank.label}\n📅 Đạt đến: Năm ${this.curYear}/10\n\n#VHEC10Years #VHEC`;
    const b    = document.getElementById('bCopy');
    if (navigator.clipboard) {
      navigator.clipboard.writeText(txt).then(() => {
        b.textContent = '✓ ĐÃ COPY!';
        setTimeout(() => (b.textContent = '⚡ SAO CHÉP'), 2000);
      });
    } else {
      alert(txt);
    }
  }

  _showToast(msg, durationMs = 4000) {
    const el = document.getElementById('shareToast');
    if (!el) return;
    if (this._toastTimer) clearTimeout(this._toastTimer);
    el.classList.remove('hide', 'toast-exit');
    el.textContent = msg;
    void el.offsetWidth; // force reflow để restart animation
    el.classList.add('toast-enter');
    this._toastTimer = setTimeout(() => {
      el.classList.remove('toast-enter');
      el.classList.add('toast-exit');
      setTimeout(() => {
        el.classList.add('hide');
        el.classList.remove('toast-exit');
      }, 400);
    }, durationMs);
  }

  _openFacebookPost(txt) {
    const fbShare = 'https://www.facebook.com/sharer/sharer.php'
      + '?u=' + encodeURIComponent(window.location.href)
      + '&quote=' + encodeURIComponent(txt);
    window.open(fbShare, '_blank', 'noopener,width=580,height=500');
  }

  async _onShare() {
    const btn  = document.getElementById('bShare');
    const rank = getRank(this.score);
    const txt  = `🎮 VHEC Runner – 10 Năm Hành Trình\n👤 ${this.pName} | ${this.pRole}\n⭐ Score: ${this.score.toLocaleString()}\n🏆 Rank: ${rank.label}\n📅 Đạt đến: Năm ${this.curYear}/10\n\n#VHEC10Years #VHEC`;

    // Guard: html2canvas chưa load
    if (typeof html2canvas === 'undefined') {
      if (navigator.clipboard) await navigator.clipboard.writeText(txt).catch(() => {});
      this._openFacebookPost(txt);
      this._showToast('📋 Text đã copy!\nDán vào bài đăng Facebook.');
      return;
    }

    btn.disabled = true;
    btn.textContent = '⏳ Đang xử lý...';

    let imageBlob = null;
    try {
      const card   = document.querySelector('.r-card');
      const canvas = await html2canvas(card, {
        backgroundColor: '#0e0923',
        scale: 2,
        useCORS: true,
        allowTaint: false,
        logging: false,
        removeContainer: true,
      });
      imageBlob = await new Promise(r => canvas.toBlob(b => r(b), 'image/png'));
    } catch (err) {
      console.warn('[Share] html2canvas failed:', err);
    }

    btn.disabled = false;
    btn.textContent = '📤 CHIA SẺ';

    // Không capture được ảnh: text-only fallback
    if (!imageBlob) {
      if (navigator.clipboard) await navigator.clipboard.writeText(txt).catch(() => {});
      this._openFacebookPost(txt);
      this._showToast('📋 Text đã copy!\nDán vào bài đăng Facebook.');
      return;
    }

    const imageFile = new File([imageBlob], 'vhec-runner-result.png', { type: 'image/png' });

    // TIER 1: Web Share API (mobile) — native share sheet có Facebook
    if (navigator.canShare && navigator.canShare({ files: [imageFile] })) {
      try {
        await navigator.share({ files: [imageFile], title: 'VHEC Runner – Kết quả của tôi', text: txt });
        return;
      } catch (err) {
        if (err.name === 'AbortError') return; // user huỷ
        console.warn('[Share] Web Share failed:', err);
      }
    }

    // TIER 2: Copy ảnh vào clipboard + mở Facebook dialog
    if (window.ClipboardItem && navigator.clipboard?.write) {
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': imageBlob })]);
        this._openFacebookPost(txt);
        this._showToast('🖼 Ảnh đã copy!\nPaste ảnh (Ctrl+V) vào bài đăng Facebook.');
        return;
      } catch (err) {
        console.warn('[Share] Clipboard image write failed:', err);
      }
    }

    // TIER 3: Tải ảnh về + mở Facebook dialog
    const url = URL.createObjectURL(imageBlob);
    const a   = document.createElement('a');
    a.href = url; a.download = 'vhec-runner-result.png'; a.click();
    URL.revokeObjectURL(url);
    this._openFacebookPost(txt);
    this._showToast('💾 Ảnh đã tải về!\nĐính kèm ảnh vào bài đăng Facebook.');
  }

  // ── TUTORIAL CONTENT ─────────────────────────────────────────
  _renderTutorial() {
    let ctrlHtml = '';
    INSTRUCTIONS.controls.forEach(c => {
      ctrlHtml += `<div class="tut-row"><span class="tut-key">${c.key}</span><span class="tut-val">${c.desc}</span></div>`;
    });
    document.getElementById('tutControls').innerHTML = ctrlHtml;

    let obsHtml = '';
    INSTRUCTIONS.obstacles.forEach(o => {
      obsHtml += `<div class="tut-row"><span class="tut-icon" style="color:${o.color}">${o.icon} ${o.name}</span><span class="tut-val" style="color:${o.color}">${o.effect}</span></div>`;
    });
    document.getElementById('tutObstacles').innerHTML = obsHtml;

    let itmHtml = '';
    INSTRUCTIONS.items.forEach(i => {
      itmHtml += `<div class="tut-row"><span class="tut-icon" style="color:${i.color}">${i.icon} ${i.name}</span><span class="tut-val" style="color:${i.color}">${i.effect}</span></div>`;
    });
    document.getElementById('tutItems').innerHTML = itmHtml;

    document.getElementById('tutTips').innerHTML = INSTRUCTIONS.tips.map(t => `<li>${t}</li>`).join('');
  }

  // ── INIT ────────────────────────────────────────────────────
  _initGame() {
    this.score    = 0; this.gTime = 0; this.frame = 0;
    this.curYear  = 1; this.yearProg = 0; this.lastMsYr = 0;
    this.gSpeed   = CONFIG.BASE_SPD;
    this.statDep  = 0; this.statBug = 0;
    this.shield   = { on: false, t: 0 };
    this.coffee   = { on: false, t: 0 };
    this.slow     = { on: false, t: 0 };
    this.combo    = 0; this.comboT = 0;
    this.shake    = { amt: 0, x: 0, y: 0 };
    this.obstacles= []; this.items = []; this.parts = []; this.fTexts = [];
    this.spawnT   = 0;
    this.player   = new Player();
    this.bg.initBG();
    document.getElementById('pn').textContent = this.pName;
    document.getElementById('ms').style.opacity = '0';
    document.getElementById('bPause').innerHTML = '&#9646;&#9646;';
  }

  // ── UPDATE ──────────────────────────────────────────────────
  update(dt) {
    this.frame++; this.gTime += dt;

    const ny = Math.min(Math.floor(this.gTime / CONFIG.YEAR_DUR) + 1, CONFIG.TOTAL_YRS);
    this.yearProg = (this.gTime % CONFIG.YEAR_DUR) / CONFIG.YEAR_DUR;
    if (ny > this.curYear) { this.curYear = ny; this._checkMilestone(); }

    this.score += Math.floor(dt * 0.01 * (this.coffee.on ? 1.5 : 1));

    const target = CONFIG.BASE_SPD + (this.gTime / 1000) * 0.085;
    this.gSpeed  = Math.min(
      target * (this.coffee.on ? 1.4 : 1) * (this.slow.on ? 0.5 : 1),
      CONFIG.MAX_SPD
    );

    if (this.shield.on) { this.shield.t -= dt; if (this.shield.t <= 0) this.shield.on = false; }
    if (this.coffee.on) { this.coffee.t -= dt; if (this.coffee.t <= 0) this.coffee.on = false; }
    if (this.slow.on)   { this.slow.t   -= dt; if (this.slow.t   <= 0) this.slow.on   = false; }
    if (this.combo > 0) { this.comboT   -= dt; if (this.comboT   <= 0) this.combo     = 0; }

    if (this.shake.amt > 0) {
      this.shake.x   = (Math.random() - 0.5) * this.shake.amt;
      this.shake.y   = (Math.random() - 0.5) * this.shake.amt;
      this.shake.amt *= 0.82;
      if (this.shake.amt < 0.5) { this.shake.amt = 0; this.shake.x = 0; this.shake.y = 0; }
    }

    this.player.update(this.coffee.on);

    this.spawnT++;
    const si = Math.max(48, 110 - (this.gTime / 1000) * 0.75);
    if (this.spawnT >= si) { this.spawnT = 0; this._spawn(); }

    this.obstacles.forEach(o => o.update(this.gSpeed));
    this.obstacles = this.obstacles.filter(o => o.alive);
    this.items.forEach(i => i.update(this.gSpeed));
    this.items = this.items.filter(i => i.alive);
    this.parts.forEach(p => p.update()); this.parts = this.parts.filter(p => p.life > 0);
    this.fTexts.forEach(t => t.update()); this.fTexts = this.fTexts.filter(t => t.life > 0);

    const ph = this.player.hitbox();

    this.obstacles.forEach(o => {
      if (!o.alive || !hit(ph, o.hitbox())) return;
      o.alive = false;
      if (this.shield.on) {
        this.shield.on = false;
        explode(this.parts, o.x + o.w / 2, o.y + o.h / 2, '#58a6ff', 16);
        this.fTexts.push(new FloatText(o.x + o.w / 2, o.y, 'BLOCKED! 🛡️', '#58a6ff'));
        SoundEngine.play('shield'); this.shake.amt = 3;
      } else {
        this._hitObstacle(o);
      }
    });

    this.items.forEach(it => {
      if (!it.alive || !hit(ph, it.hitbox())) return;
      it.alive = false; this._collectItem(it);
    });

    this._updateHUD();
  }

  _hitObstacle(o) {
    switch (o.type) {
      case 'bug': case 'fly_bug':
        this.score = Math.max(0, this.score - 50); this.statBug++; this.combo = 0;
        explode(this.parts, o.x + o.w / 2, o.y + o.h / 2, '#ff4444', 12);
        this.fTexts.push(new FloatText(o.x + o.w / 2, o.y, '-50 BUG!', '#ff4444'));
        this.player.inv = true; this.player.invT = 90;
        SoundEngine.play('bug'); this.shake.amt = 5;
        break;
      case 'deadline':
        this.slow.on = true; this.slow.t = 3500; this.combo = 0;
        explode(this.parts, o.x + o.w / 2, o.y + o.h / 2, '#ff9a3c', 10);
        this.fTexts.push(new FloatText(o.x + o.w / 2, o.y, 'DEADLINE!', '#ff9a3c'));
        SoundEngine.play('slow'); this.shake.amt = 3;
        break;
      case 'prod_error':
        this.state = 'DYING';
        this._hide('gameBtns');
        explode(this.parts, this.player.x + this.player.w / 2, this.player.y + this.player.h / 2, '#ff1a1a', 28);
        confetti(this.parts, this.player.x, this.player.y);
        this.shake.amt = 14; SoundEngine.play('over');
        setTimeout(() => this._endGame(false), 700);
        break;
    }
  }

  _collectItem(it) {
    this.combo++; this.comboT = 3000;
    const mult = 1 + (this.combo - 1) * 0.5;
    const pts  = Math.floor(it.pts * mult);
    this.score += pts;
    explode(this.parts, it.x + it.w / 2, it.y + it.h / 2, it.col, 12);
    switch (it.type) {
      case 'deploy':
        this.statDep++;
        this.fTexts.push(new FloatText(it.x + it.w / 2, it.y,
          this.combo >= 2 ? `+${pts} ×${this.combo}!` : `+${pts} DEPLOY!`, '#00CC66'));
        SoundEngine.play('deploy');
        break;
      case 'coffee':
        this.coffee.on = true; this.coffee.t = 5000;
        this.fTexts.push(new FloatText(it.x + it.w / 2, it.y, '☕ CAFFEINATED!', '#ff9a3c'));
        SoundEngine.play('collect');
        break;
      case 'so':
        this.shield.on = true; this.shield.t = 8000;
        this.fTexts.push(new FloatText(it.x + it.w / 2, it.y, '🛡️ SHIELDED!', '#f48024'));
        SoundEngine.play('shield');
        break;
    }
  }

  // ── SPAWN ────────────────────────────────────────────────────
  _spawn() {
    const yf = (this.curYear - 1) / 10;
    if (Math.random() < 0.38) {
      const t = ['deploy', 'coffee', 'so'];
      this.items.push(new Item(t[Math.floor(Math.random() * t.length)]));
    } else {
      if (this.curYear >= 3 && Math.random() < 0.28) {
        this.obstacles.push(new Obstacle('fly_bug')); return;
      }
      const r = Math.random();
      if (r < 0.45 + yf * 0.05)  this.obstacles.push(new Obstacle('bug'));
      else if (r < 0.75)          this.obstacles.push(new Obstacle('deadline'));
      else                        this.obstacles.push(new Obstacle('prod_error'));
    }
  }

  // ── MILESTONE ────────────────────────────────────────────────
  _checkMilestone() {
    const m = getMilestones(this.pRole).find(m => m.yr === this.curYear && this.lastMsYr < this.curYear);
    if (!m) return;
    this.lastMsYr = this.curYear;
    document.getElementById('myr').textContent = 'YEAR ' + this.curYear;
    document.getElementById('mtx').textContent = m.msg;
    const el = document.getElementById('ms');
    el.style.opacity = '1';
    confetti(this.parts, CONFIG.W / 2, CONFIG.H / 2);
    SoundEngine.play('ms');
    setTimeout(() => { el.style.opacity = '0'; }, 2600);
    if (this.curYear === 10) {
      this.score += 1000;
      setTimeout(() => this._endGame(true), 3000);
    }
  }

  // ── END GAME ────────────────────────────────────────────────
  _endGame(win) {
    this.state = 'OVER';
    const hs    = parseInt(localStorage.getItem('vhec_hs') || '0');
    const newHs = this.score > hs;
    if (newHs) localStorage.setItem('vhec_hs', this.score);
    const rank = getRank(this.score);

    document.getElementById('rTitle').textContent  = win ? '// 10 NĂM THÀNH CÔNG! 🎊' : '// GAME OVER';
    document.getElementById('rName').textContent   = this.pName;
    document.getElementById('rRole').textContent   = this.pRole;
    document.getElementById('rScore').textContent  = this.score.toLocaleString();
    document.getElementById('rRank').textContent   = rank.label;
    document.getElementById('rRank').style.color   = rank.color;
    document.getElementById('rTime').textContent   = Math.floor(this.gTime / 1000) + 's';
    document.getElementById('rYear').textContent   = 'Năm ' + this.curYear;
    document.getElementById('rDep').textContent    = this.statDep;
    document.getElementById('rBug').textContent    = this.statBug;
    document.getElementById('rNewHs').textContent  = newHs ? '🏅 KỶ LỤC MỚI!' : 'Best: ' + Math.max(this.score, hs).toLocaleString();

    this._hide('hud'); this._hide('gameBtns');
    this._show('sOver');
    if (win) SoundEngine.play('ms'); else SoundEngine.play('over');

    // Submit to leaderboard with signed token
    signScore(this.score, this.gTime, this.pName).then(token => {
      Leaderboard.submit({
        name:             this.pName,
        role:             this.pRole,
        score:            this.score,
        rank_label:       rank.label,
        year_reached:     this.curYear,
        game_duration_ms: Math.floor(this.gTime),
        token,
      });
    });
  }

  // ── HUD ──────────────────────────────────────────────────────
  _updateHUD() {
    document.getElementById('sc').textContent  = this.score.toLocaleString();
    document.getElementById('yr').textContent  = `YEAR ${this.curYear} / 10`;
    document.getElementById('spd').textContent = `SPD ${(this.gSpeed / CONFIG.BASE_SPD).toFixed(1)}×`;

    const fxEl = document.getElementById('fx');
    fxEl.innerHTML = '';
    if (this.shield.on) { const b = document.createElement('div'); b.className = 'badge bshield'; b.textContent = '🛡️ ' + Math.ceil(this.shield.t / 1000) + 's'; fxEl.appendChild(b); }
    if (this.coffee.on) { const b = document.createElement('div'); b.className = 'badge bcoffee'; b.textContent = '☕ ' + Math.ceil(this.coffee.t / 1000) + 's'; fxEl.appendChild(b); }
    if (this.slow.on)   { const b = document.createElement('div'); b.className = 'badge bslow';   b.textContent = '🐌 ' + Math.ceil(this.slow.t   / 1000) + 's'; fxEl.appendChild(b); }

    const ce = document.getElementById('combo');
    if (this.combo >= 2) { ce.textContent = '×' + this.combo + ' COMBO!'; ce.style.opacity = '1'; }
    else ce.style.opacity = '0';
  }

  // ── DRAW ────────────────────────────────────────────────────
  draw() {
    const ctx = this.ctx;
    ctx.save();
    if (this.shake.amt > 0) ctx.translate(this.shake.x, this.shake.y);

    if (this.state === 'START' || this.state === 'TUTORIAL') {
      this.bg.drawMatrix(ctx);
    } else {
      this.bg.drawGame(ctx, this.gSpeed, this.gTime, this.frame);
      this.obstacles.forEach(o => o.draw(ctx, this.frame));
      this.items.forEach(i => i.draw(ctx, this.frame));
      this.parts.forEach(p => p.draw(ctx));
      if (this.player) this.player.draw(ctx, this.frame, this.shield.on, this.coffee.on);
      this.fTexts.forEach(t => t.draw(ctx));
      this.bg.drawProgress(ctx, this.curYear, this.yearProg, CONFIG.TOTAL_YRS);
    }

    ctx.restore();
  }

  // ── LOOP ────────────────────────────────────────────────────
  loop(ts) {
    requestAnimationFrame(ts2 => this.loop(ts2));
    const rawDt = ts - this.lastTs;

    // Kỹ thuật 3: Debugger pause detection (undocked DevTools — breakpoint/step)
    // Khi debugger bị dừng, requestAnimationFrame bị treo → rawDt > 3s khi tiếp tục
    if (rawDt > 3000 && (this.state === 'PLAYING' || this.state === 'PAUSED')) {
      this.lastTs = ts;
      this._goToStart();
      this._showToast('⚠️ Công cụ phát triển đã bị phát hiện. Game đã được đặt lại.', 5000);
      return;
    }

    const dt = Math.min(rawDt, 50);
    this.lastTs = ts;
    if (this.state === 'PLAYING' || this.state === 'DYING') this.update(dt);
    this.draw();
  }

  // ── ANTI-CHEAT: DevTools detection ──────────────────────────
  _setupDevToolsDetection() {
    // Baseline viewport captured while not playing — detects relative shrinkage
    let _baseW = window.innerWidth;
    let _baseH = window.innerHeight;

    const _devOpen = () =>
      // Relative: viewport shrank since game started (DevTools opened during play)
      _baseH - window.innerHeight > 150 ||
      _baseW - window.innerWidth  > 150;

    const _tryKick = () => {
      if (this.state === 'PLAYING' || this.state === 'TUTORIAL' ||
          this.state === 'PAUSED'  || this.state === 'DYING') {
        this._goToStart();
        this._showToast('⚠️ Công cụ phát triển đã bị phát hiện. Game đã được đặt lại.', 5000);
      }
    };

    const _check = () => {
      if (this.state === 'START' || this.state === 'OVER') {
        // Keep baseline current while player is not in-game
        _baseW = window.innerWidth;
        _baseH = window.innerHeight;
      } else if (_devOpen()) {
        _tryKick();
      }
    };

    // Immediate detection when window resizes (DevTools dock/undock fires resize)
    window.addEventListener('resize', _check);
    // Polling fallback every 500ms (kỹ thuật 1: window size)
    setInterval(_check, 500);

    // Kỹ thuật 4: console.log timing (undocked DevTools — Console tab open)
    // Khi Console tab đang render, console.log tốn thêm ~1–5ms; khi đóng gần như 0ms
    // Đo baseline rồi so sánh — nếu vượt ngưỡng nhiều lần liên tiếp thì kick
    let _consoleBaseline = null;
    let _consoleSuspect  = 0;
    setInterval(() => {
      const t0 = performance.now();
      console.log(' ');
      const elapsed = performance.now() - t0;

      if (_consoleBaseline === null) {
        _consoleBaseline = elapsed; // first run: establish baseline
        return;
      }
      // Smooth baseline khi console đóng (exponential moving average)
      if (elapsed < _consoleBaseline * 3) {
        _consoleBaseline = _consoleBaseline * 0.9 + elapsed * 0.1;
      }

      // Console đang mở nếu elapsed > 5× baseline và > 1ms tuyệt đối
      const consoleOpen = elapsed > Math.max(_consoleBaseline * 5, 1);
      if (consoleOpen &&
          (this.state === 'PLAYING' || this.state === 'TUTORIAL' ||
           this.state === 'PAUSED'  || this.state === 'DYING')) {
        _consoleSuspect++;
        if (_consoleSuspect >= 3) { _consoleSuspect = 0; _tryKick(); }
      } else {
        _consoleSuspect = 0;
      }
    }, 1500);
  }

  start() {
    this.bg.initMatrix();
    requestAnimationFrame(ts => { this.lastTs = ts; this.loop(ts); });
  }
}

// ── BOOT ────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  const game = new Game();
  game.start();
});
