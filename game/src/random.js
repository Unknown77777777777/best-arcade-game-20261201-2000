// PRISM PULSE — random.js
// RNG berseed mulberry32. Semua spawn, warna, dan pola wave diturunkan dari
// generator ini supaya satu seed selalu menghasilkan permainan yang sama.
// Jangan pakai Math.random() untuk gameplay.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeRng(seed) {
  const next = mulberry32(seed);
  return {
    next,
    // Bilangan bulat 0..max-1.
    int(max) {
      return Math.floor(next() * max);
    },
    // Bilangan dalam [min, max).
    range(min, max) {
      return min + next() * (max - min);
    },
    // Pilih satu elemen array.
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
    // true dengan peluang p (0..1).
    chance(p) {
      return next() < p;
    },
  };
}
