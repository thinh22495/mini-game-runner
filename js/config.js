'use strict';

const CONFIG = {
  W: 800, H: 450,
  GY: 368,
  PX: 90,
  BASE_SPD: 4,
  MAX_SPD: 12,
  YEAR_DUR: 30000,
  TOTAL_YRS: 10,
};

const SCREEN_SIZES = [
  { label: '75%',  scale: 0.75 },
  { label: '100%', scale: 1.00 },
  { label: '125%', scale: 1.25 },
  { label: '150%', scale: 1.50 },
  { label: 'Full', scale: 0    }, // 0 = auto-fit window
];

// ── SETTINGS (persisted to localStorage) ─────────────────────
const Settings = (() => {
  const KEY = 'vhec_settings';
  const DEFAULTS = { bgMusic: true, sfx: true, screenSize: 1 };
  let data = { ...DEFAULTS };
  function load() {
    try { data = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; }
    catch { data = { ...DEFAULTS }; }
  }
  function save() { localStorage.setItem(KEY, JSON.stringify(data)); }
  function get(k)    { return data[k]; }
  function set(k, v) { data[k] = v; save(); }
  return { load, save, get, set };
})();

// ── RANKS ────────────────────────────────────────────────────
const RANKS = [
  { min: 0,     label: '🐛 Bug Reporter',       color: '#8b949e' },
  { min: 300,   label: '💻 Junior Developer',   color: '#58a6ff' },
  { min: 900,   label: '⚡ Mid Developer',       color: '#3fb950' },
  { min: 2000,  label: '🚀 Senior Developer',   color: '#00cc66' },
  { min: 4000,  label: '🏗️ Tech Lead',           color: '#FFD700' },
  { min: 7000,  label: '🌐 Principal Engineer', color: '#FF9500' },
  { min: 10000, label: '👑 CTO',                 color: '#FF4F4F' },
];

const MILESTONES_BY_GROUP = {
  tech: [
    { yr: 1,  msg: 'Commit đầu tiên không có lỗi! 🎉' },
    { yr: 2,  msg: 'Stack Overflow mở sẵn 24/7 💻' },
    { yr: 3,  msg: 'Bắt đầu review code người khác 🧐' },
    { yr: 5,  msg: 'Nửa thập kỷ — bug vẫn còn đó! 🐛' },
    { yr: 7,  msg: 'Senior rồi vẫn Google mỗi ngày 😅' },
    { yr: 10, msg: '10 NĂM HUYỀN THOẠI! 👑' },
  ],
  design: [
    { yr: 1,  msg: 'Figma mở 30 tab vẫn ổn! 🎨' },
    { yr: 2,  msg: 'Nói "user research" như thở 💬' },
    { yr: 3,  msg: 'Roadmap dày hơn từ điển 📋' },
    { yr: 5,  msg: 'Nửa thập kỷ — vẫn pivot tiếp! 🔄' },
    { yr: 7,  msg: 'Deadline luôn là "hôm qua" 📅' },
    { yr: 10, msg: '10 NĂM HUYỀN THOẠI! 👑' },
  ],
  ops: [
    { yr: 1,  msg: 'Sống sót tuần đầu làm việc! 🎉' },
    { yr: 2,  msg: 'Email nhanh nhất công ty ⚡' },
    { yr: 3,  msg: 'Xương sống vô hình của team 💪' },
    { yr: 5,  msg: 'Nửa thập kỷ giữ công ty vững! 🏢' },
    { yr: 7,  msg: 'Biết hết bí mật nội bộ 🤫' },
    { yr: 10, msg: '10 NĂM HUYỀN THOẠI! 👑' },
  ],
};

const _TECH_ROLES   = ['Frontend Developer','Backend Developer','Fullstack Developer',
                       'Mobile Developer','DevOps Engineer','Data Engineer','QA Engineer'];
const _DESIGN_ROLES = ['UI/UX Designer','Product Manager','Project Manager',
                       'Business Analyst','Scrum Master'];

function getMilestones(role) {
  if (_TECH_ROLES.includes(role))   return MILESTONES_BY_GROUP.tech;
  if (_DESIGN_ROLES.includes(role)) return MILESTONES_BY_GROUP.design;
  return MILESTONES_BY_GROUP.ops;
}

const INSTRUCTIONS = {
  controls: [
    { key: 'SPACE / ↑', desc: 'Nhảy (bấm 2 lần = double jump)' },
    { key: '↓',         desc: 'Cúi người (tránh vật bay cao)' },
    { key: 'P',         desc: 'Tạm dừng / Tiếp tục' },
  ],
  obstacles: [
    { icon: '🐛', name: 'Bug',              color: '#FF4F4F', effect: 'Trừ 50 điểm' },
    { icon: '🦟', name: 'Flying Bug',       color: '#FF4F4F', effect: 'Trừ 50 điểm (bay cao)' },
    { icon: '📅', name: 'Deadline',         color: '#FF9500', effect: 'Chậm lại 3.5 giây' },
    { icon: '💀', name: 'Production Error', color: '#FF2020', effect: 'GAME OVER ngay lập tức!' },
  ],
  items: [
    { icon: '🚀', name: 'Deploy Success', color: '#00CC66', effect: '+50 điểm (combo × nhân đôi)' },
    { icon: '☕', name: 'Coffee',         color: '#FF9500', effect: 'Tăng tốc 5 giây' },
    { icon: '🛡️', name: 'StackOverflow',  color: '#F48024', effect: 'Khiên bảo vệ 8 giây (1 đòn)' },
  ],
  tips: [
    'Double jump để qua chướng ngại cao',
    'Nhặt liên tiếp = combo × điểm nhân đôi',
    'Khiên SO hấp thụ 1 đòn, kể cả Production Error',
    'Tốc độ tăng dần theo từng năm',
  ],
};

function getRank(s) {
  let r = RANKS[0];
  for (const k of RANKS) { if (s >= k.min) r = k; else break; }
  return r;
}

const ANTI_CHEAT = {
  SALT:        'vhec10y-2026',
  MAX_SCORE:   25000,
  MIN_GAME_MS: 10000,
  MAX_GAME_MS: 400000,
};

// Apply at boot
Settings.load();
