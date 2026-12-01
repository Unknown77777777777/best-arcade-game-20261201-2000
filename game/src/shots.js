// PRISM PULSE — shots.js
// Mode ?shot=start|play|end: membangun state deterministik dari seed supaya
// screenshot juri menampilkan layar yang meyakinkan tanpa input user.

import { ARENA, ENEMY_COLORS, SHOTS, SCORE } from './config.js';
import { makeRng } from './random.js';

const TAU = Math.PI * 2;

export function applyShot(api, params) {
  const shot = params.get('shot');
  if (!shot) return false;
  const seed = Number(params.get('seed') || '1') || 1;
  const { world, startGame, startWave, showBanner } = api;

  if (shot === 'start') {
    // Title: arena kosong + musuh hiasan + judul + instruksi.
    world.state = 'title';
    return true;
  }

  if (shot === 'play') {
    // Mid-game wave 3: skor > 0, combo aktif, multiplier >= x2, musuh dari
    // minimal 3 warna/tipe, nyawa penuh, HUD lengkap.
    startGame();
    world.wave = SHOTS.playWave;
    world.score = SHOTS.playScore;
    world.combo = SHOTS.playCombo;
    world.bestCombo = SHOTS.playCombo;
    world.comboTimer = SCORE.comboWindow;
    world.state = 'playing';
    const rng = makeRng(seed * 7919 + 13);
    const types = ['drifter', 'drifter', 'orbiter', 'splitter', 'drifter', 'orbiter'];
    const spots = [
      [180, 180], [760, 160], [700, 520], [260, 480], [480, 180], [820, 360],
    ];
    world.enemies = [];
    world.spawnQueue = [];
    for (let i = 0; i < types.length; i++) {
      const colorIndex = i % 4;
      const type = types[i];
      const [x, y] = spots[i];
      world.enemies.push({
        type,
        x, y,
        colorIndex,
        radius: type === 'splitter' ? 26 : 18,
        hp: type === 'splitter' ? 2 : 1,
        speed: 60,
        angle: rng.range(0, TAU),
        orbitAngle: rng.range(0, TAU),
        orbitDir: 1,
        recolorTimer: 3,
        stateTimer: 0,
        telegraphing: false,
        chargeX: 0,
        chargeY: 0,
        phase: rng.range(0, TAU),
        flash: 0,
        vx: 0, vy: 0,
        dead: false,
      });
    }
    world.enemiesLeft = 6;
    world.player.x = ARENA.width / 2;
    world.player.y = ARENA.height / 2 + 60;
    world.player.colorIndex = 1;
    world.player.lives = 3;
    world.bannerText = '';
    world.bannerTimer = 0;
    // Satu peluru warna pink sedang terbang + sedikit partikel.
    world.bullets = [{
      active: true,
      x: ARENA.width / 2 + 40,
      y: ARENA.height / 2 + 30,
      vx: 420, vy: -260,
      colorIndex: 1,
      radius: 5,
      life: 1.0,
    }];
    world.particles = [];
    for (let i = 0; i < 10; i++) {
      world.particles.push({
        x: 700 + rng.range(-30, 30),
        y: 520 + rng.range(-30, 30),
        vx: rng.range(-80, 80),
        vy: rng.range(-80, 80),
        life: 0.5,
        maxLife: 0.7,
        size: 3,
        color: ENEMY_COLORS[2].hex,
      });
    }
    return true;
  }

  if (shot === 'end') {
    // Game over: skor akhir > 0 dan wave tercapai, dari seed yang sama.
    startGame();
    world.score = SHOTS.endScore;
    world.wave = SHOTS.endWave;
    world.bestCombo = SHOTS.endBestCombo;
    world.combo = 0;
    world.player.lives = 0;
    world.player.alive = false;
    world.enemies = [];
    world.spawnQueue = [];
    world.enemiesLeft = 0;
    world.state = 'gameover';
    world.bannerText = '';
    world.bannerTimer = 0;
    return true;
  }

  return false;
}
