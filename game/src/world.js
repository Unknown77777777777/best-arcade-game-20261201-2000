// PRISM PULSE — world.js
// State permainan: player, musuh, peluru, partikel, pickup, wave, skor/combo.
// Semua update logika di sini; render.js hanya menggambar state ini.

import { ARENA, COLORS, ENEMY_COLORS, PLAYER, ENEMY, SCORE, WAVES, FX } from './config.js';
import { makeRng } from './random.js';

const TAU = Math.PI * 2;

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function distSq(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

export function createWorld(seed, audio) {
  const rng = makeRng(seed);

  const world = {
    seed,
    rng,
    audio,
    time: 0,
    state: 'title', // title | playing | waveclear | gameover | paused
    prevState: 'playing',
    score: 0,
    combo: 0,
    bestCombo: 0,
    comboTimer: 0,
    lastAbsorbAt: -10,
    wave: 1,
    waveClearTimer: 0,
    bannerText: '',
    bannerTimer: 0,
    bannerSub: '',
    waveLostLife: false,
    enemiesLeft: 0,
    spawnQueue: [],
    spawnTimer: 0,
    shake: 0,
    message: '',
    messageTimer: 0,
    muted: false,
    player: null,
    enemies: [],
    bullets: [],
    particles: [],
    pickups: [],
    decor: [],
    flash: 0,
    flashColor: '#FFFFFF',
  };

  function resetPlayer() {
    world.player = {
      x: ARENA.width / 2,
      y: ARENA.height / 2,
      vx: 0,
      vy: 0,
      radius: PLAYER.radius,
      colorIndex: 0,
      lives: PLAYER.lives,
      invuln: 0,
      dashTimer: 0,
      dashCooldown: 0,
      dashDirX: 1,
      dashDirY: 0,
      absorbCooldown: 0,
      fireTimer: 0,
      alive: true,
    };
  }

  function reset(newState) {
    world.score = 0;
    world.combo = 0;
    world.bestCombo = 0;
    world.comboTimer = 0;
    world.lastAbsorbAt = -10;
    world.wave = 1;
    world.enemies = [];
    world.bullets = [];
    world.particles = [];
    world.pickups = [];
    world.spawnQueue = [];
    world.spawnTimer = 0;
    world.waveClearTimer = 0;
    world.bannerTimer = 0;
    world.messageTimer = 0;
    world.shake = 0;
    world.waveLostLife = false;
    resetPlayer();
    if (newState) world.state = newState;
  }

  // --- musuh ---------------------------------------------------------------

  function activeColorCount(wave) {
    return Math.min(2 + Math.floor((wave - 1) / 3), WAVES.maxActiveColors);
  }

  function pickColorIndex(wave) {
    return rng.int(activeColorCount(wave));
  }

  function enemyTypesForWave(wave) {
    const types = ['drifter'];
    if (wave >= 3) types.push('orbiter');
    if (wave >= 5) types.push('splitter');
    if (wave >= 7) types.push('charger');
    if (wave >= 9) types.push('weaver');
    return types;
  }

  function spawnPosition() {
    const edge = rng.int(4);
    const m = 30;
    if (edge === 0) return { x: rng.range(m, ARENA.width - m), y: m };
    if (edge === 1) return { x: rng.range(m, ARENA.width - m), y: ARENA.height - m };
    if (edge === 2) return { x: m, y: rng.range(m, ARENA.height - m) };
    return { x: ARENA.width - m, y: rng.range(m, ARENA.height - m) };
  }

  function makeEnemy(type, wave, x, y) {
    const colorIndex = pickColorIndex(wave);
    const e = {
      type,
      x,
      y,
      colorIndex,
      radius: type === 'splitter' ? ENEMY.splitterRadius : ENEMY.radius,
      hp: type === 'splitter' ? 2 : 1,
      speed: ENEMY.drifterSpeed,
      angle: 0,
      orbitAngle: rng.range(0, TAU),
      orbitDir: rng.chance(0.5) ? 1 : -1,
      recolorTimer: ENEMY.orbiterRecolor,
      stateTimer: ENEMY.telegraph,
      telegraphing: true,
      chargeX: 0,
      chargeY: 0,
      phase: rng.range(0, TAU),
      flash: ENEMY.spawnFlash,
      vx: 0,
      vy: 0,
      dead: false,
    };
    if (type === 'orbiter') e.speed = ENEMY.orbiterSpeed;
    if (type === 'weaver') e.speed = ENEMY.weaverSpeed;
    return e;
  }

  function startWave(n) {
    world.wave = n;
    world.waveLostLife = false;
    const count = WAVES.baseCount + n * WAVES.perWaveExtra;
    const types = enemyTypesForWave(n);
    world.spawnQueue = [];
    for (let i = 0; i < count; i++) {
      world.spawnQueue.push(rng.pick(types));
    }
    world.enemiesLeft = count;
    world.spawnTimer = 0.2;
    showBanner(`WAVE ${n}`, '', WAVES.bannerTime);
  }

  function showBanner(text, sub, duration) {
    world.bannerText = text;
    world.bannerSub = sub;
    world.bannerTimer = duration;
  }

  function showMessage(text, duration) {
    world.message = text;
    world.messageTimer = duration;
  }

  // --- partikel (object pool sederhana) ------------------------------------

  function spawnParticles(x, y, colorHex, count, speed) {
    for (let i = 0; i < count; i++) {
      if (world.particles.length >= FX.maxParticles) return;
      const a = rng.range(0, TAU);
      const s = rng.range(speed * 0.3, speed);
      world.particles.push({
        x, y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: rng.range(0.3, 0.7),
        maxLife: 0.7,
        size: rng.range(2, 5),
        color: colorHex,
      });
    }
  }

  function burst(x, y, colorHex, count) {
    spawnParticles(x, y, colorHex, count, 260);
  }

  // --- skor ----------------------------------------------------------------

  function multiplier() {
    return Math.min(1 + world.combo * SCORE.comboStep, SCORE.multiplierCap);
  }

  function addKillScore(enemy) {
    const chain = world.time - world.lastAbsorbAt < SCORE.chainWindow;
    let points = Math.floor(SCORE.kill * multiplier());
    if (chain) {
      points *= 2;
      showMessage('CHAIN ×2!', 0.9);
      world.shake = Math.max(world.shake, FX.shakeOnChain);
    }
    world.score += points;
    world.combo += 1;
    world.comboTimer = SCORE.comboWindow;
    if (world.combo > world.bestCombo) world.bestCombo = world.combo;
    return points;
  }

  function killEnemy(e, awardScore) {
    e.dead = true;
    const colorHex = ENEMY_COLORS[e.colorIndex].hex;
    burst(e.x, e.y, colorHex, e.type === 'splitter' ? 26 : 16);
    world.audio.kill();
    if (awardScore) addKillScore(e);
    if (e.type === 'splitter') {
      // Terbelah jadi 2 Drifter kecil dengan warna sama.
      for (let i = 0; i < 2; i++) {
        const mini = makeEnemy('drifter', world.wave, e.x + (i === 0 ? -14 : 14), e.y);
        mini.colorIndex = e.colorIndex;
        mini.radius = ENEMY.miniRadius;
        mini.telegraphing = false;
        mini.stateTimer = 0;
        world.enemies.push(mini);
        world.enemiesLeft += 1;
      }
    }
    if (rng.chance(WAVES.pickupChance)) {
      world.pickups.push({
        x: e.x, y: e.y, vx: rng.range(-30, 30), vy: rng.range(20, 60),
        radius: 12, life: 8, phase: rng.range(0, TAU),
      });
    }
  }

  // --- absorb & dash -------------------------------------------------------

  function tryAbsorb() {
    const p = world.player;
    if (p.absorbCooldown > 0) return;
    let best = null;
    let bestD2 = PLAYER.absorbRadius * PLAYER.absorbRadius;
    for (const e of world.enemies) {
      if (e.dead || e.flash > 0) continue;
      const d2 = distSq(p.x, p.y, e.x, e.y);
      if (d2 <= bestD2) {
        bestD2 = d2;
        best = e;
      }
    }
    if (!best) {
      p.absorbCooldown = PLAYER.absorbFailCooldown;
      world.audio.absorbFail();
      spawnParticles(p.x, p.y, '#888899', 8, 120);
      return;
    }
    const d = Math.sqrt(bestD2);
    p.colorIndex = best.colorIndex;
    best.dead = true;
    world.enemiesLeft -= 1;
    world.lastAbsorbAt = world.time;
    p.absorbCooldown = PLAYER.absorbCooldown;
    world.audio.absorb();
    burst(best.x, best.y, ENEMY_COLORS[best.colorIndex].hex, 10);
    if (d <= PLAYER.absorbCloseRadius) {
      world.score += SCORE.absorbClose;
      showMessage(`ABSORB +${SCORE.absorbClose}`, 0.9);
    }
  }

  function tryDash(moveX, moveY, aimX, aimY) {
    const p = world.player;
    if (p.dashCooldown > 0 || p.dashTimer > 0) return;
    let dx = moveX;
    let dy = moveY;
    if (dx === 0 && dy === 0) {
      dx = aimX - p.x;
      dy = aimY - p.y;
    }
    const len = Math.hypot(dx, dy) || 1;
    p.dashDirX = dx / len;
    p.dashDirY = dy / len;
    p.dashTimer = PLAYER.dashTime;
    p.dashCooldown = PLAYER.dashCooldown;
    p.invuln = Math.max(p.invuln, PLAYER.dashInvuln);
    world.audio.dash();
    spawnParticles(p.x, p.y, '#FFFFFF', 6, 140);
  }

  // --- peluru --------------------------------------------------------------

  function fire(aimX, aimY) {
    const p = world.player;
    if (p.fireTimer > 0) return;
    p.fireTimer = PLAYER.fireInterval;
    const dx = aimX - p.x;
    const dy = aimY - p.y;
    const len = Math.hypot(dx, dy) || 1;
    // Cari peluru bebas dari pool, kalau tidak ada buat baru (pool tumbuh
    // sampai batas wajar, lalu dipakai ulang).
    let b = world.bullets.find((bb) => !bb.active);
    if (!b) {
      if (world.bullets.length >= 64) return;
      b = { active: false, x: 0, y: 0, vx: 0, vy: 0, colorIndex: 0, radius: PLAYER.bulletRadius, life: 0 };
      world.bullets.push(b);
    }
    b.active = true;
    b.x = p.x + (dx / len) * (p.radius + 8);
    b.y = p.y + (dy / len) * (p.radius + 8);
    b.vx = (dx / len) * PLAYER.bulletSpeed;
    b.vy = (dy / len) * PLAYER.bulletSpeed;
    b.colorIndex = p.colorIndex;
    b.life = 1.2;
    world.audio.shoot();
  }

  // --- benturan ------------------------------------------------------------

  function playerHit(enemy) {
    const p = world.player;
    if (p.invuln > 0 || p.dashTimer > 0) return;
    enemy.dead = true;
    world.enemiesLeft -= 1;
    p.lives -= 1;
    p.invuln = PLAYER.invulnAfterHit;
    world.combo = 0;
    world.comboTimer = 0;
    world.waveLostLife = true;
    world.shake = Math.max(world.shake, 8);
    world.audio.hit();
    burst(p.x, p.y, '#FF3B30', 22);
    if (p.lives <= 0) {
      p.alive = false;
      world.state = 'gameover';
      world.audio.gameOver();
    }
  }

  // --- update --------------------------------------------------------------

  function updatePlaying(dt, input) {
    const p = world.player;
    world.time += dt;

    // Combo membusuk.
    if (world.comboTimer > 0) {
      world.comboTimer -= dt;
      if (world.comboTimer <= 0) world.combo = 0;
    }
    if (world.bannerTimer > 0) world.bannerTimer -= dt;
    if (world.messageTimer > 0) world.messageTimer -= dt;
    if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 24);
    if (world.flash > 0) world.flash -= dt;

    // Gerak player dari state input di awal frame.
    let mx = 0;
    let my = 0;
    if (input.down('a', 'ArrowLeft')) mx -= 1;
    if (input.down('d', 'ArrowRight')) mx += 1;
    if (input.down('w', 'ArrowUp')) my -= 1;
    if (input.down('s', 'ArrowDown')) my += 1;
    if (mx !== 0 && my !== 0) {
      const inv = 1 / Math.hypot(mx, my);
      mx *= inv;
      my *= inv;
    }

    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      const step = (PLAYER.dashDistance / PLAYER.dashTime) * dt;
      p.x += p.dashDirX * step;
      p.y += p.dashDirY * step;
    } else {
      p.x += mx * PLAYER.speed * dt;
      p.y += my * PLAYER.speed * dt;
    }
    p.x = clamp(p.x, p.radius + 4, ARENA.width - p.radius - 4);
    p.y = clamp(p.y, p.radius + 4, ARENA.height - p.radius - 4);

    if (p.invuln > 0) p.invuln -= dt;
    if (p.dashCooldown > 0) p.dashCooldown -= dt;
    if (p.absorbCooldown > 0) p.absorbCooldown -= dt;
    if (p.fireTimer > 0) p.fireTimer -= dt;

    if (input.wasPressed('Shift')) tryDash(mx, my, input.mouse.x, input.mouse.y);
    if (input.wasPressed(' ', 'MouseRight')) tryAbsorb();
    if (input.mouse.left) fire(input.mouse.x, input.mouse.y);

    // Spawn wave.
    if (world.spawnQueue.length > 0) {
      world.spawnTimer -= dt;
      if (world.spawnTimer <= 0) {
        world.spawnTimer = ENEMY.spawnInterval;
        const type = world.spawnQueue.shift();
        const pos = spawnPosition();
        world.enemies.push(makeEnemy(type, world.wave, pos.x, pos.y));
      }
    }

    updateEnemies(dt);
    updateBullets(dt);
    updateParticles(dt);
    updatePickups(dt);

    // Bersihkan musuh mati.
    world.enemies = world.enemies.filter((e) => !e.dead);

    // Wave selesai?
    if (world.spawnQueue.length === 0 && world.enemies.length === 0 && world.state === 'playing') {
      const bonus = SCORE.waveClearPerWave * world.wave;
      world.score += bonus;
      let sub = `+${bonus}`;
      if (!world.waveLostLife) {
        world.score += SCORE.flawless;
        sub += `  FLAWLESS +${SCORE.flawless}`;
        world.shake = Math.max(world.shake, FX.shakeOnFlawless);
      }
      world.state = 'waveclear';
      world.waveClearTimer = WAVES.clearPause;
      showBanner(`WAVE ${world.wave} CLEAR!`, sub, WAVES.clearPause);
      world.audio.waveClear();
    }
  }

  function updateEnemies(dt) {
    const p = world.player;
    for (const e of world.enemies) {
      if (e.dead) continue;
      if (e.flash > 0) e.flash -= dt;
      // Telegraph 0.6 dtk di awal hidup: musuh berkedip, belum bergerak.
      if (e.telegraphing) {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) e.telegraphing = false;
        continue;
      }
      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const d = Math.hypot(dx, dy) || 1;
      const nx = dx / d;
      const ny = dy / d;
      e.angle = Math.atan2(dy, dx);

      if (e.type === 'drifter') {
        e.x += nx * e.speed * dt;
        e.y += ny * e.speed * dt;
      } else if (e.type === 'orbiter') {
        e.orbitAngle += e.speed * e.orbitDir * dt;
        const tx = p.x + Math.cos(e.orbitAngle) * ENEMY.orbiterRadius;
        const ty = p.y + Math.sin(e.orbitAngle) * ENEMY.orbiterRadius;
        e.x += (tx - e.x) * Math.min(1, dt * 3);
        e.y += (ty - e.y) * Math.min(1, dt * 3);
        e.recolorTimer -= dt;
        if (e.recolorTimer <= 0) {
          e.recolorTimer = ENEMY.orbiterRecolor;
          e.colorIndex = pickColorIndex(world.wave);
        }
      } else if (e.type === 'splitter') {
        e.x += nx * e.speed * 0.6 * dt;
        e.y += ny * e.speed * 0.6 * dt;
      } else if (e.type === 'charger') {
        e.stateTimer -= dt;
        if (e.stateTimer > 0 && e.stateTimer <= ENEMY.telegraph + 0.4) {
          // Fase diam + telegraph: simpan posisi target.
          e.chargeX = p.x;
          e.chargeY = p.y;
        }
        if (e.stateTimer <= 0) {
          // Fase dash: bergerak cepat ke posisi terakhir yang disimpan.
          const cdx = e.chargeX - e.x;
          const cdy = e.chargeY - e.y;
          const cd = Math.hypot(cdx, cdy);
          if (cd > 8) {
            e.x += (cdx / cd) * ENEMY.chargerSpeed * dt;
            e.y += (cdy / cd) * ENEMY.chargerSpeed * dt;
          } else {
            e.stateTimer = ENEMY.chargerWait + ENEMY.telegraph;
          }
        }
      } else if (e.type === 'weaver') {
        e.phase += dt * ENEMY.weaverFrequency;
        const perpX = -ny;
        const perpY = nx;
        const sway = Math.sin(e.phase) * ENEMY.weaverAmplitude;
        e.x += (nx * e.speed + perpX * sway) * dt;
        e.y += (ny * e.speed + perpY * sway) * dt;
      }

      e.x = clamp(e.x, 10, ARENA.width - 10);
      e.y = clamp(e.y, 10, ARENA.height - 10);

      // Benturan dengan player (jarak kuadrat, tanpa sqrt).
      const rr = (e.radius + p.radius) * (e.radius + p.radius);
      if (p.alive && distSq(e.x, e.y, p.x, p.y) < rr) {
        playerHit(e);
      }
    }
  }

  function updateBullets(dt) {
    for (const b of world.bullets) {
      if (!b.active) continue;
      b.life -= dt;
      if (b.life <= 0) {
        b.active = false;
        continue;
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.x < 0 || b.x > ARENA.width || b.y < 0 || b.y > ARENA.height) {
        b.active = false;
        continue;
      }
      for (const e of world.enemies) {
        if (e.dead || e.flash > 0) continue;
        const rr = (e.radius + b.radius) * (e.radius + b.radius);
        if (distSq(b.x, b.y, e.x, e.y) >= rr) continue;
        const colorMatch = b.colorIndex === e.colorIndex;
        if (e.type === 'weaver') {
          // Weaver kebal dari depan: peluru harus datang dari arah
          // berlawanan dengan arah geraknya.
          const dot = b.vx * Math.cos(e.angle) + b.vy * Math.sin(e.angle);
          if (dot > 0) {
            bounceBullet(b, e);
            break;
          }
        }
        if (!colorMatch) {
          bounceBullet(b, e);
          break;
        }
        b.active = false;
        e.hp -= 1;
        if (e.hp <= 0) {
          killEnemy(e, true);
          world.enemiesLeft -= 1;
        } else {
          burst(b.x, b.y, ENEMY_COLORS[e.colorIndex].hex, 6);
        }
        break;
      }
    }
  }

  function bounceBullet(b, e) {
    // Pantul: balik arah menjauhi musuh + bunyi ting.
    const dx = b.x - e.x;
    const dy = b.y - e.y;
    const len = Math.hypot(dx, dy) || 1;
    b.vx = (dx / len) * PLAYER.bulletSpeed;
    b.vy = (dy / len) * PLAYER.bulletSpeed;
    b.x = e.x + (dx / len) * (e.radius + b.radius + 2);
    b.y = e.y + (dy / len) * (e.radius + b.radius + 2);
    b.life = Math.min(b.life, 0.5);
    world.audio.bounce();
    spawnParticles(b.x, b.y, '#FFFFFF', 4, 120);
  }

  function updateParticles(dt) {
    for (const pt of world.particles) {
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.98;
      pt.vy *= 0.98;
    }
    world.particles = world.particles.filter((pt) => pt.life > 0);
  }

  function updatePickups(dt) {
    const p = world.player;
    for (const pk of world.pickups) {
      pk.life -= dt;
      pk.phase += dt * 2;
      pk.x += pk.vx * dt;
      pk.y += pk.vy * dt;
      pk.vx *= 0.98;
      pk.vy *= 0.98;
      const rr = (pk.radius + p.radius) * (pk.radius + p.radius);
      if (p.alive && distSq(pk.x, pk.y, p.x, p.y) < rr) {
        pk.life = 0;
        p.colorIndex = rng.int(ENEMY_COLORS.length);
        world.score += SCORE.pickup;
        world.audio.pickup();
        showMessage(`PICKUP +${SCORE.pickup}`, 0.9);
        burst(pk.x, pk.y, COLORS.pickup, 12);
      }
    }
    world.pickups = world.pickups.filter((pk) => pk.life > 0);
  }

  function updateTitle(dt) {
    world.time += dt;
    // Musuh hiasan melayang pelan di latar title, dipantulkan di dalam
    // zona amannya sendiri supaya tidak pernah menutupi teks tengah.
    for (const d of world.decor) {
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.angle += dt * 0.4;
      if (d.x < d.minX) { d.x = d.minX; d.vx = Math.abs(d.vx); }
      if (d.x > d.maxX) { d.x = d.maxX; d.vx = -Math.abs(d.vx); }
      if (d.y < d.minY) { d.y = d.minY; d.vy = Math.abs(d.vy); }
      if (d.y > d.maxY) { d.y = d.maxY; d.vy = -Math.abs(d.vy); }
    }
    updateParticles(dt);
    if (world.bannerTimer > 0) world.bannerTimer -= dt;
  }

  // Zona aman decor title: strip kiri/kanan (di luar lebar teks tengah,
  // x logis ~215-745) serta strip atas (di atas judul) dan bawah
  // (di bawah "CLICK TO START"). Teks tengah menempati y ~130-600.
  const DECOR_ZONES = [
    { minX: 40, maxX: 175, minY: 40, maxY: 680 },   // kiri
    { minX: 785, maxX: 920, minY: 40, maxY: 680 },  // kanan
    { minX: 220, maxX: 740, minY: 30, maxY: 95 },   // atas
    { minX: 220, maxX: 740, minY: 620, maxY: 690 }, // bawah
  ];

  function makeDecor() {
    world.decor = [];
    for (let i = 0; i < 9; i++) {
      const zone = DECOR_ZONES[i % DECOR_ZONES.length];
      world.decor.push({
        x: rng.range(zone.minX, zone.maxX),
        y: rng.range(zone.minY, zone.maxY),
        minX: zone.minX, maxX: zone.maxX,
        minY: zone.minY, maxY: zone.maxY,
        vx: rng.range(-24, 24),
        vy: rng.range(-18, 18),
        angle: rng.range(0, TAU),
        colorIndex: rng.int(ENEMY_COLORS.length),
        radius: rng.range(14, 24),
      });
    }
  }

  function update(dt, input) {
    if (world.state === 'playing') {
      updatePlaying(dt, input);
    } else if (world.state === 'waveclear') {
      world.time += dt;
      if (world.bannerTimer > 0) world.bannerTimer -= dt;
      if (world.messageTimer > 0) world.messageTimer -= dt;
      updateParticles(dt);
      updateEnemiesIdle(dt);
      world.waveClearTimer -= dt;
      if (world.waveClearTimer <= 0) {
        world.state = 'playing';
        startWave(world.wave + 1);
      }
    } else if (world.state === 'title') {
      updateTitle(dt);
    } else if (world.state === 'gameover') {
      world.time += dt;
      updateParticles(dt);
      if (world.bannerTimer > 0) world.bannerTimer -= dt;
    } else if (world.state === 'paused') {
      // Diam: tidak ada update gameplay.
    }
  }

  function updateEnemiesIdle(dt) {
    // Selama wave-clear, musuh sisa (tidak ada) diam; partikel tetap jalan.
    for (const e of world.enemies) {
      if (e.flash > 0) e.flash -= dt;
    }
  }

  function startGame() {
    reset('playing');
    startWave(1);
  }

  function togglePause() {
    if (world.state === 'playing') {
      world.prevState = 'playing';
      world.state = 'paused';
    } else if (world.state === 'paused') {
      world.state = world.prevState;
    }
  }

  return {
    world,
    reset,
    startGame,
    startWave,
    togglePause,
    update,
    multiplier,
    makeDecor,
    showBanner,
    showMessage,
    killEnemy,
    burst,
    // Akses cepat untuk render/shots.
    get player() { return world.player; },
    get state() { return world.state; },
  };
}
