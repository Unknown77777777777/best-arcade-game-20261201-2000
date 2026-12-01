// PRISM PULSE — input.js
// Keadaan keyboard + mouse. Event handler hanya mencatat state; logika game
// membaca state ini di awal frame, bukan di dalam handler.

export function createInput(canvas) {
  const keys = {};
  const mouse = { x: 480, y: 360, left: false, right: false, moved: false };

  // Edge-trigger: tombol yang baru ditekan pada frame ini.
  const pressed = new Set();
  const released = new Set();

  function onKeyDown(e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
      e.preventDefault();
    }
    if (!keys[e.key]) pressed.add(e.key);
    keys[e.key] = true;
  }

  function onKeyUp(e) {
    keys[e.key] = false;
    released.add(e.key);
  }

  function updateMouse(e) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * 960;
    mouse.y = ((e.clientY - rect.top) / rect.height) * 720;
    mouse.moved = true;
  }

  function onMouseDown(e) {
    updateMouse(e);
    if (e.button === 0) mouse.left = true;
    if (e.button === 2) {
      mouse.right = true;
      pressed.add('MouseRight');
    }
  }

  function onMouseUp(e) {
    if (e.button === 0) mouse.left = false;
    if (e.button === 2) mouse.right = false;
  }

  function onContextMenu(e) {
    e.preventDefault();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', updateMouse);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  canvas.addEventListener('contextmenu', onContextMenu);

  return {
    keys,
    mouse,
    pressed,
    released,
    // Apakah tombol sedang ditahan (huruf besar/kecil tidak penting).
    down(...names) {
      return names.some((n) => keys[n] || keys[n.toLowerCase()] || keys[n.toUpperCase()]);
    },
    // Apakah tombol baru ditekan pada frame ini.
    wasPressed(...names) {
      return names.some((n) => pressed.has(n) || pressed.has(n.toLowerCase()) || pressed.has(n.toUpperCase()));
    },
    // Dipanggil di akhir frame: bersihkan edge-trigger.
    endFrame() {
      pressed.clear();
      released.clear();
    },
  };
}
