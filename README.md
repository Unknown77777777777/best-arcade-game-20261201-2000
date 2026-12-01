[![PRISM PULSE](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/Unknown77777777777/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/Unknown77777777777/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

# PRISM PULSE

Owner: **Unknown77777777777** — repo: **best-arcade-game-20261201-2000**

Game arcade 2D canvas original: kamu adalah inti cahaya putih di arena
gelap. Musuh datang sebagai gelombang bentuk neon. Satu aturan inti: peluru
hanya membunuh musuh yang warnanya **sama** dengan warna peluru. Warna
peluru = warna inti saat ini — dan warna inti hanya bisa berubah dengan
**menyerap** warna musuh (klik kanan / Spasi) atau mengambil pickup ungu.

## Cara main

- **WASD / Arrow keys** — gerak
- **Mouse** — aim (garis bidik tipis selalu terlihat)
- **Klik kiri / tahan** — tembak (peluru warna = warna inti)
- **Klik kanan / Spasi** — serap warna musuh terdekat (radius 120px)
- **Shift** — dash (cooldown 1.5 detik, kebal 0.15 detik)
- **P / Esc** — pause, **M** — mute, **R** — restart instan

Peluru salah warna **memantul**, bukan membunuh. Kill beruntun menaikkan
combo dan multiplier (sampai ×8). Serap dari jarak dekat (+250) dan kill
< 0.5 detik setelah serap (×2) membayar risiko. Lima tipe musuh — Drifter,
Orbiter, Splitter, Charger, Weaver — semuanya memberi telegraph 0.6 detik
sebelum menyerang. Selesaikan wave tanpa kehilangan nyawa untuk bonus
Flawless +1000.

## Cara serve (dev)

```sh
node serve.ts
```

Lalu buka http://localhost:8080/ di browser. Tanpa build step, tanpa
request jaringan — semua visual digambar via canvas, semua suara via
WebAudio synth.

## Struktur

- `game/index.html` — halaman game
- `game/src/config.js` — konstanta (palet, arena, skor, cooldown)
- `game/src/random.js` — RNG berseed mulberry32
- `game/src/input.js` — state keyboard/mouse
- `game/src/audio.js` — WebAudio synth
- `game/src/world.js` — state + logika game
- `game/src/render.js` — semua gambar canvas
- `game/src/shots.js` — mode `?shot=start|play|end` untuk screenshot
- `game/src/main.js` — bootstrap + loop rAF
- `main.ts` — pengemasan entri (menulis `dossier.json`)
- `serve.ts` — server statis dev (port 8080)
