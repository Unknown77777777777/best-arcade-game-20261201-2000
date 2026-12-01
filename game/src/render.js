// PRISM PULSE — render.js
// Semua gambar canvas: arena, HUD, musuh, player, partikel, teks.
// Glow palsu memakai lingkaran alpha ganda — tanpa shadowBlur.

import { ARENA, COLORS, ENEMY_COLORS, PLAYER, ENEMY, SCORE } from './config.js';

const TAU = Math.PI * 2;

function drawShape(ctx, shape, x, y, r, rotation) {
  ctx.beginPath();
  if (shape === 'circle') {
    ctx.arc(x, y, r, 0, TAU);
  } else if (shape === 'square') {
    ctx.rect(x - r * 0.85, y - r * 0.85, r * 1.7, r * 1.7);
  } else if (shape === 'triangle') {
    for (let i = 0; i < 3; i++) {
      const a = rotation - Math.PI / 2 + (i * TAU) / 3;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  } else if (shape === 'diamond') {
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r, y);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - r, y);
    ctx.closePath();
  } else if (shape === 'star') {
    for (let i = 0; i < 10; i++) {
      const a = rotation - Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 === 0 ? r : r * 0.45;
      const px = x + Math.cos(a) * rr;
      const py = y + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }
  ctx.fill();
}

function drawEnemy(ctx, e, time) {
  const color = ENEMY_COLORS[e.colorIndex];
  const telegraph = e.telegraphing || (e.type === 'charger' && e.stateTimer > 0 && e.stateTimer <= ENEMY.telegraph + 0.4);
  // Garis telegraph merah: arah gerak yang akan datang.
  if (telegraph) {
    ctx.save();
    ctx.strokeStyle = COLORS.telegraph;
    ctx.globalAlpha = 0.8;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(e.x, e.y);
    ctx.lineTo(e.x + Math.cos(e.angle) * 70, e.y + Math.sin(e.angle) * 70);
    ctx.stroke();
    ctx.restore();
  }
  const blink = e.telegraphing && Math.floor(time * 12) % 2 === 0;
  const fill = blink ? '#FFFFFF' : color.hex;
  // Glow palsu: lingkaran alpha di belakang bentuk.
  ctx.save();
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = color.hex;
  ctx.beginPath();
  ctx.arc(e.x, e.y, e.radius * 1.8, 0, TAU);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.fillStyle = fill;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  const rotation = e.type === 'weaver' ? e.angle : e.angle + Math.PI / 2;
  drawShape(ctx, color.shape, e.x, e.y, e.radius, rotation);
  ctx.stroke();
  ctx.restore();
  // Splitter HP 2: cincin dalam menandai sisa HP.
  if (e.type === 'splitter' && e.hp === 2) {
    ctx.save();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.radius * 0.55, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
  // Kilatan spawn.
  if (e.flash > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, e.flash / ENEMY.spawnFlash);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.radius + 10, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
}

function drawPlayer(ctx, p, aimX, aimY, time) {
  const color = ENEMY_COLORS[p.colorIndex];
  // Garis bidik tipis ke kursor.
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1;
  ctx.setLineDash([4, 8]);
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(aimX, aimY);
  ctx.stroke();
  ctx.restore();
  // Kedip saat kebal.
  if (p.invuln > 0 && Math.floor(time * 14) % 2 === 0) return;
  // Glow palsu warna inti.
  ctx.save();
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = color.hex;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.radius * 2.1, 0, TAU);
  ctx.fill();
  ctx.restore();
  // Cincin warna inti (menunjukkan warna peluru aktif).
  ctx.save();
  ctx.strokeStyle = color.hex;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.radius + 6, 0, TAU);
  ctx.stroke();
  ctx.restore();
  // Inti putih.
  ctx.save();
  ctx.fillStyle = COLORS.player;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.radius, 0, TAU);
  ctx.fill();
  ctx.restore();
  // Panah bidik kecil ke arah kursor.
  const a = Math.atan2(aimY - p.y, aimX - p.x);
  ctx.save();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(p.x + Math.cos(a) * (p.radius + 10), p.y + Math.sin(a) * (p.radius + 10));
  ctx.lineTo(p.x + Math.cos(a) * (p.radius + 20), p.y + Math.sin(a) * (p.radius + 20));
  ctx.stroke();
  ctx.restore();
  // Busur cooldown dash di bawah inti.
  if (p.dashCooldown > 0) {
    const frac = 1 - p.dashCooldown / PLAYER.dashCooldown;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y + p.radius + 14, 8, -Math.PI / 2, -Math.PI / 2 + frac * TAU);
    ctx.stroke();
    ctx.restore();
  }
}

function drawPickup(ctx, pk) {
  const bob = Math.sin(pk.phase) * 3;
  ctx.save();
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = COLORS.pickup;
  ctx.beginPath();
  ctx.arc(pk.x, pk.y + bob, pk.radius * 1.8, 0, TAU);
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.fillStyle = COLORS.pickup;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.5;
  drawShape(ctx, 'star', pk.x, pk.y + bob, pk.radius, pk.phase * 0.5);
  ctx.stroke();
  ctx.restore();
}

function drawHud(ctx, w) {
  const mult = Math.min(1 + w.combo * SCORE.comboStep, SCORE.multiplierCap);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.text;
  // Skor besar atas-tengah.
  ctx.font = 'bold 13px ui-monospace, Menlo, Consolas, monospace';
  ctx.globalAlpha = 0.7;
  ctx.fillText('SCORE', ARENA.width / 2, 26);
  ctx.globalAlpha = 1;
  ctx.font = 'bold 36px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText(String(w.score), ARENA.width / 2, 62);
  // Multiplier di bawah skor, berdenyut saat naik.
  const pulse = w.comboTimer > SCORE.comboWindow - 0.15 ? 1.25 : 1;
  ctx.font = `bold ${Math.round(22 * pulse)}px ui-monospace, Menlo, Consolas, monospace`;
  ctx.fillStyle = mult >= 4 ? '#FFD60A' : COLORS.text;
  ctx.fillText(`×${mult.toFixed(2).replace(/\.?0+$/, '')}`, ARENA.width / 2, 92);
  if (w.combo >= 2) {
    ctx.font = 'bold 15px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillStyle = '#FFD60A';
    ctx.fillText(`COMBO ×${w.combo}`, ARENA.width / 2, 116);
  }
  ctx.restore();

  // Nyawa kiri-atas.
  ctx.save();
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 13px ui-monospace, Menlo, Consolas, monospace';
  ctx.globalAlpha = 0.7;
  ctx.fillText('LIVES', 20, 26);
  ctx.globalAlpha = 1;
  for (let i = 0; i < PLAYER.lives; i++) {
    ctx.beginPath();
    ctx.arc(30 + i * 30, 46, 9, 0, TAU);
    if (i < w.player.lives) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = ENEMY_COLORS[w.player.colorIndex].hex;
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  ctx.restore();

  // Wave kanan-atas.
  ctx.save();
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 24px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText(`WAVE ${w.wave}`, ARENA.width - 20, 34);
  ctx.font = 'bold 13px ui-monospace, Menlo, Consolas, monospace';
  ctx.globalAlpha = 0.7;
  const left = w.enemiesLeft;
  ctx.fillText(`ENEMIES ${Math.max(0, left)}`, ARENA.width - 20, 56);
  ctx.globalAlpha = 1;
  ctx.restore();

  if (w.muted) {
    ctx.save();
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = 'bold 12px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText('MUTED', ARENA.width - 20, ARENA.height - 16);
    ctx.restore();
  }
}

function drawBanner(ctx, w) {
  if (w.bannerTimer <= 0) return;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 44px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText(w.bannerText, ARENA.width / 2, ARENA.height / 2 - 10);
  if (w.bannerSub) {
    ctx.font = 'bold 20px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillStyle = '#FFD60A';
    ctx.fillText(w.bannerSub, ARENA.width / 2, ARENA.height / 2 + 28);
  }
  ctx.restore();
}

function drawMessage(ctx, w) {
  if (w.messageTimer <= 0) return;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFD60A';
  ctx.font = 'bold 20px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText(w.message, ARENA.width / 2, 150);
  ctx.restore();
}

function drawTitle(ctx, w) {
  // Musuh hiasan latar.
  for (const d of w.decor) {
    ctx.save();
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = ENEMY_COLORS[d.colorIndex].hex;
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1.5;
    drawShape(ctx, ENEMY_COLORS[d.colorIndex].shape, d.x, d.y, d.radius, d.angle);
    ctx.stroke();
    ctx.restore();
  }
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 72px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText('PRISM PULSE', ARENA.width / 2, 220);
  ctx.font = 'bold 20px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = '#00E5FF';
  ctx.fillText('Match the color. Break the prism.', ARENA.width / 2, 260);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '16px ui-monospace, Menlo, Consolas, monospace';
  const lines = [
    'WASD / Arrows — Move  |  Mouse — Aim  |  Click — Shoot',
    'Right-click / Space — Absorb  |  Shift — Dash',
    'R — Restart  |  P — Pause  |  M — Mute',
    '',
    'Shoot only the enemy that matches your core color.',
    'Absorb a nearby enemy to steal its color.',
  ];
  lines.forEach((line, i) => {
    ctx.fillText(line, ARENA.width / 2, 330 + i * 28);
  });
  ctx.font = 'bold 22px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = Math.floor(w.time * 2) % 2 === 0 ? '#FFD60A' : '#FFFFFF';
  ctx.fillText('CLICK TO START', ARENA.width / 2, 560);
  ctx.restore();
}

function drawGameOver(ctx, w) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,10,18,0.72)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.restore();
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FF3B30';
  ctx.font = 'bold 64px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText('GAME OVER', ARENA.width / 2, 240);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 28px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText(`FINAL SCORE: ${w.score}`, ARENA.width / 2, 310);
  ctx.font = '20px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText(`WAVE REACHED: ${w.wave}`, ARENA.width / 2, 350);
  ctx.fillText(`BEST COMBO: ${w.bestCombo}`, ARENA.width / 2, 382);
  ctx.font = 'bold 22px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillStyle = Math.floor(w.time * 2) % 2 === 0 ? '#FFD60A' : '#FFFFFF';
  ctx.fillText('Press R to play again', ARENA.width / 2, 460);
  ctx.restore();
}

function drawPaused(ctx, w) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,10,18,0.7)';
  ctx.fillRect(0, 0, ARENA.width, ARENA.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 48px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText('PAUSED', ARENA.width / 2, ARENA.height / 2 - 10);
  ctx.font = '20px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText('press P to resume', ARENA.width / 2, ARENA.height / 2 + 30);
  ctx.restore();
}

export function render(ctx, w, input) {
  ctx.save();
  if (w.shake > 0) {
    const wob = w.time * 47;
    ctx.translate(Math.sin(wob) * w.shake * 0.5, Math.cos(wob * 1.3) * w.shake * 0.5);
  }
  // Latar.
  ctx.fillStyle = COLORS.background;
  ctx.fillRect(-20, -20, ARENA.width + 40, ARENA.height + 40);
  ctx.strokeStyle = COLORS.grid;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = ARENA.grid; x < ARENA.width; x += ARENA.grid) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, ARENA.height);
  }
  for (let y = ARENA.grid; y < ARENA.height; y += ARENA.grid) {
    ctx.moveTo(0, y);
    ctx.lineTo(ARENA.width, y);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
  // Dinding arena.
  ctx.strokeStyle = COLORS.wall;
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, ARENA.width - 3, ARENA.height - 3);

  if (w.state === 'title') {
    drawTitle(ctx, w);
    ctx.restore();
    return;
  }

  for (const pk of w.pickups) drawPickup(ctx, pk);
  for (const e of w.enemies) drawEnemy(ctx, e, w.time);
  for (const b of w.bullets) {
    if (!b.active) continue;
    ctx.save();
    ctx.fillStyle = ENEMY_COLORS[b.colorIndex].hex;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius * 2, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  for (const pt of w.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  if (w.player && w.player.alive) drawPlayer(ctx, w.player, input.mouse.x, input.mouse.y, w.time);

  drawHud(ctx, w);
  drawBanner(ctx, w);
  drawMessage(ctx, w);

  if (w.state === 'gameover') drawGameOver(ctx, w);
  if (w.state === 'paused') drawPaused(ctx, w);
  ctx.restore();
}
