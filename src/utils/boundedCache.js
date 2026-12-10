/**
 * @file boundedCache.js
 * Lightweight bounded LRU cache backed by Map insertion order.
 * Prevents unbounded memory retention across repeated workspace navigation.
 */

export function createBoundedCache(maxEntries = 24, initialEntries = []) {
  const limit = Math.max(1, Number(maxEntries) || 24);
  const store = new Map(initialEntries);

  return {
    get(key) {
      if (!store.has(key)) return undefined;
      const value = store.get(key);
      // Refresh recency
      store.delete(key);
      store.set(key, value);
      return value;
    },
    has(key) {
      return store.has(key);
    },
    set(key, value) {
      if (store.has(key)) {
        store.delete(key);
      } else if (store.size >= limit) {
        const oldestKey = store.keys().next().value;
        store.delete(oldestKey);
      }
      store.set(key, value);
      return this;
    },
    delete(key) {
      return store.delete(key);
    },
    clear() {
      store.clear();
    },
    get size() {
      return store.size;
    },
    get capacity() {
      return limit;
    },
  };
}
