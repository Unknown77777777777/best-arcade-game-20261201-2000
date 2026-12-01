// PRISM PULSE — main.js
// Bootstrap: canvas, loop requestAnimationFrame, state machine
// TITLE / PLAYING / WAVE_CLEAR / GAME_OVER / PAUSED, wiring input → world → render.

import { ARENA } from './config.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createWorld } from './world.js';
import { render } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1') || 1;

const audio = createAudio();
const input = createInput(canvas);
const api = createWorld(seed, audio);
const world = api.world;

api.makeDecor();

function resize() {
  const scale = Math.min(window.innerWidth / ARENA.width, window.innerHeight / ARENA.height);
  canvas.style.width = `${Math.floor(ARENA.width * scale)}px`;
  canvas.style.height = `${Math.floor(ARENA.height * scale)}px`;
}
window.addEventListener('resize', resize);
resize();

// Shot mode untuk screenshot juri: bangun state deterministik dari seed.
const shotMode = applyShot(api, params);

let lastTime = performance.now();

function frame(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.033);
  lastTime = now;

  // Input dibaca di awal frame dari state, bukan di handler.
  if (input.wasPressed('m', 'M')) {
    world.muted = audio.toggleMute();
  }
  if (input.wasPressed('r', 'R')) {
    if (world.state === 'gameover' || world.state === 'playing' || world.state === 'waveclear' || world.state === 'paused') {
      api.startGame();
    }
  }
  if (input.wasPressed('p', 'P', 'Escape')) {
    if (world.state === 'playing' || world.state === 'paused') api.togglePause();
  }
  if (world.state === 'title') {
    if (input.mouse.left || input.wasPressed(' ', 'Enter') || input.pressed.size > 0) {
      audio.unlock();
      api.startGame();
    }
  } else if (world.state === 'playing' || world.state === 'waveclear' || world.state === 'gameover') {
    if (input.mouse.left || input.wasPressed(' ')) audio.unlock();
  }

  api.update(dt, input);
  render(ctx, world, input);
  input.endFrame();
  requestAnimationFrame(frame);
}

// Canvas logis tetap 960x720; CSS yang menskalakan ke jendela.
canvas.width = ARENA.width;
canvas.height = ARENA.height;

if (!shotMode) {
  world.state = 'title';
}
requestAnimationFrame(frame);
