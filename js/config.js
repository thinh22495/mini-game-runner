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

const MILESTONES = [
  { yr: 1,  msg: 'Qua thử việc! 🎉' },
  { yr: 2,  msg: 'Lên Junior rồi!' },
  { yr: 3,  msg: 'Bắt đầu mentor!' },
  { yr: 5,  msg: 'Nửa thập kỷ! 🎊' },
  { yr: 7,  msg: 'Senior Developer!' },
  { yr: 10, msg: '10 NĂM HUYỀN THOẠI! 👑' },
];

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

// Apply at boot
Settings.load();
