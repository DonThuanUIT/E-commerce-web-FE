// Select English before loading modules whose UI messages are initialized at import time.
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: { getItem: (key) => (key === 'atelier.language' ? 'en' : null) },
});
