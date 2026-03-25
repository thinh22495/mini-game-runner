# VHEC Runner – 10 Năm Hành Trình

Mini-game endless runner kỷ niệm 10 năm thành lập công ty **VHEC IT** (2016–2026).
Chạy hoàn toàn trên trình duyệt — không cần server, không cần build tool.

---

## Chơi thử

Deploy trực tiếp trên [Vercel](https://vercel.com) hoặc mở `index.html` cục bộ.

---

## Cách chơi

| Phím | Hành động |
|---|---|
| `Space` / `↑` | Nhảy (nhảy 2 lần liên tiếp) |
| `↓` | Cúi người |
| `P` / `Esc` | Tạm dừng / Tiếp tục |

### Chướng ngại vật

| Icon | Tên | Hiệu ứng |
|---|---|---|
| 🐛 | Bug | −50 điểm |
| 🐛✈ | Fly Bug | −50 điểm (bay trên không) |
| 📅 | Deadline | Chậm tốc độ 3.5 giây |
| 💀 | Prod Error | **GAME OVER** |

### Vật phẩm

| Icon | Tên | Hiệu ứng |
|---|---|---|
| 🚀 | Deploy | +50 điểm × combo |
| ☕ | Coffee | Tăng tốc 5 giây |
| 🛡️ | StackOverflow | Shield 8 giây |

---

## Cấu trúc thư mục

```
mini-game/
├── index.html              # HTML shell duy nhất
├── css/
│   └── style.css           # Toàn bộ style
├── js/
│   ├── config.js           # Hằng số, Settings singleton, SCREEN_SIZES, RANKS
│   ├── audio.js            # BGMusicPlayer + AudioEngine (Web Audio API)
│   ├── leaderboard.js      # localStorage + Supabase cloud leaderboard
│   ├── sprites.js          # Vẽ canvas: player, obstacles, items
│   ├── background.js       # Nền festive: confetti, city parallax, sparkles
│   ├── particles.js        # Particle + FloatText effects
│   ├── entities.js         # Player, Obstacle, Item classes
│   └── game.js             # Game loop, state machine, UI binding
└── assets/
    ├── audio/
    │   └── hanh-trinh-10-nam-cung-nhau-v1.mp3   # Nhạc nền
    └── sprites/            # SVG sprites (9 files)
        ├── player.svg
        ├── player-duck.svg
        ├── bug.svg
        ├── bug-fly.svg
        ├── deadline.svg
        ├── prod-error.svg
        ├── deploy.svg
        ├── coffee.svg
        └── stackoverflow.svg
```

---

## Cài đặt & chạy

### Cục bộ

```bash
# Chỉ cần mở file — không cần server
open index.html
# hoặc dùng live-server
npx live-server .
```

### Deploy lên Vercel

1. Push code lên GitHub
2. Import repo vào [Vercel](https://vercel.com)
3. Deploy — không cần config thêm

---

## Cấu hình bảng xếp hạng (Supabase)

Bảng xếp hạng mặc định lưu vào `localStorage`. Để dùng **cloud leaderboard** chia sẻ giữa nhiều thiết bị:

### 1. Tạo Supabase project

- Vào [supabase.com](https://supabase.com) → tạo project mới (chọn region Singapore)

### 2. Chạy SQL trong SQL Editor

```sql
create table leaderboard (
  id           bigserial primary key,
  name         text    not null,
  role         text,
  score        integer not null default 0,
  rank_label   text,
  year_reached integer default 1,
  created_at   timestamptz default now()
);
alter table leaderboard enable row level security;
create policy "public_read"   on leaderboard for select using (true);
create policy "public_insert" on leaderboard for insert with check (true);
```

### 3. Điền credentials vào `js/leaderboard.js`

```javascript
const SUPABASE_URL = 'https://xxxx.supabase.co';   // Settings > API > Project URL
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1...';        // Settings > API > anon public
```

---

## Tính năng

- Endless runner với 10 mốc năm (2016–2026)
- Nhân vật VHEC: kính vàng, áo VHEC 10Y, chạy mượt với animation
- Hệ thống combo nhân điểm
- 3 power-up: Deploy (+50), Coffee (tăng tốc), StackOverflow (shield)
- Nền festive: bầu trời tím-xanh, thành phố neon, confetti
- Bảng xếp hạng Top 20 (localStorage + Supabase cloud)
- Cài đặt: bật/tắt nhạc, bật/tắt SFX, chọn kích thước màn hình (75%–Full)
- Touch support (mobile/tablet)
- Hiệu ứng screen shake, floating text, particle explosion

---

## Tech stack

- **HTML5 Canvas 2D** — rendering toàn bộ game
- **Vanilla JavaScript** — không framework, không bundler
- **Web Audio API** — sound effects
- **HTML5 Audio** — nhạc nền MP3
- **Supabase REST API** — cloud leaderboard (tuỳ chọn)
- **CSS3** — overlay UI, festive theme

---

## License

Trần Hữu Thịnh @Copyright
