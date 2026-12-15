import '@testing-library/jest-dom/vitest';
import fc from 'fast-check';
import { afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';

// Node recientes definen un `localStorage` global propio que oculta el de jsdom
// (y no funciona sin --localstorage-file). Se sustituye por un Storage en memoria.
class MemoryStorage {
  #datos = new Map();
  get length() {
    return this.#datos.size;
  }
  key(i) {
    return [...this.#datos.keys()][i] ?? null;
  }
  getItem(k) {
    return this.#datos.has(String(k)) ? this.#datos.get(String(k)) : null;
  }
  setItem(k, v) {
    this.#datos.set(String(k), String(v));
  }
  removeItem(k) {
    this.#datos.delete(String(k));
  }
  clear() {
    this.#datos.clear();
  }
}
Object.defineProperty(globalThis, 'localStorage', {
  value: new MemoryStorage(),
  configurable: true,
  writable: true,
});

// Mínimo de 100 iteraciones por propiedad.
fc.configureGlobal({ numRuns: 100 });

afterEach(() => {
  cleanup();
  localStorage.clear();
  document.documentElement.removeAttribute('data-high-contrast');
});
