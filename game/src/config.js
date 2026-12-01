// PRISM PULSE — config.js
// Semua konstanta permainan di satu tempat: palet, arena, gerak, skor, cooldown.

export const ARENA = {
  width: 960,
  height: 720,
  grid: 48,
};

export const COLORS = {
  background: '#0A0A12',
  grid: '#1A1A2E',
  wall: '#2A2A44',
  text: '#FFFFFF',
  telegraph: '#FF3B30',
  pickup: '#B14EFF',
  player: '#FFFFFF',
};

// Warna musuh: tiap warna selalu dipasangkan dengan satu bentuk.
export const ENEMY_COLORS = [
  { name: 'cyan', hex: '#00E5FF', shape: 'triangle' },
  { name: 'pink', hex: '#FF2D55', shape: 'circle' },
  { name: 'yellow', hex: '#FFD60A', shape: 'square' },
  { name: 'lime', hex: '#7CFF00', shape: 'diamond' },
];

export const PLAYER = {
  radius: 16,
  speed: 340,
  lives: 3,
  invulnAfterHit: 1.2,
  dashDistance: 140,
  dashTime: 0.12,
  dashCooldown: 1.5,
  dashInvuln: 0.15,
  absorbRadius: 120,
  absorbCloseRadius: 60,
  absorbCooldown: 0.4,
  absorbFailCooldown: 0.4,
  fireInterval: 0.16,
  bulletSpeed: 640,
  bulletRadius: 5,
};

export const ENEMY = {
  radius: 18,
  splitterRadius: 26,
  miniRadius: 12,
  drifterSpeed: 60,
  orbiterRadius: 200,
  orbiterSpeed: 1.1,
  orbiterRecolor: 3.0,
  chargerWait: 1.0,
  chargerSpeed: 520,
  weaverSpeed: 90,
  weaverAmplitude: 70,
  weaverFrequency: 3.2,
  telegraph: 0.6,
  spawnInterval: 0.5,
  spawnFlash: 0.3,
};

export const SCORE = {
  kill: 100,
  absorbClose: 250,
  pickup: 150,
  waveClearPerWave: 500,
  flawless: 1000,
  comboWindow: 2.5,
  comboStep: 0.25,
  multiplierCap: 8,
  chainWindow: 0.5,
};

export const WAVES = {
  baseCount: 4,
  perWaveExtra: 1,
  maxActiveColors: 4,
  pickupChance: 0.12,
  clearPause: 1.6,
  bannerTime: 1.0,
};

export const FX = {
  maxParticles: 300,
  shakeOnChain: 6,
  shakeOnFlawless: 4,
};

export const SHOTS = {
  playScore: 1250,
  playCombo: 5,
  playWave: 3,
  endScore: 3420,
  endWave: 5,
  endBestCombo: 9,
};
