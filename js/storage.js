/* =========================================================
   Fresco Interferometer — Safe localStorage Persistence
   ========================================================= */
(function (F) {
  'use strict';

  const PREFIX = 'fresco_interferometer_v1_';
  const memoryFallback = Object.create(null);

  function canUseLocalStorage() {
    try {
      const testKey = PREFIX + '__probe__';
      window.localStorage.setItem(testKey, '1');
      window.localStorage.removeItem(testKey);
      return true;
    } catch (_) {
      return false;
    }
  }

  const hasLocalStorage = canUseLocalStorage();

  const Storage = {
    isPersistent: hasLocalStorage,

    get(key, defaultValue) {
      const fullKey = PREFIX + key;
      try {
        const raw = hasLocalStorage
          ? window.localStorage.getItem(fullKey)
          : memoryFallback[fullKey];
        if (raw === null || raw === undefined) {
          return defaultValue;
        }
        return JSON.parse(raw);
      } catch (_) {
        return defaultValue;
      }
    },

    set(key, value) {
      const fullKey = PREFIX + key;
      const serialized = JSON.stringify(value);
      try {
        if (hasLocalStorage) {
          window.localStorage.setItem(fullKey, serialized);
        } else {
          memoryFallback[fullKey] = serialized;
        }
        return true;
      } catch (_) {
        memoryFallback[fullKey] = serialized;
        return false;
      }
    },

    remove(key) {
      const fullKey = PREFIX + key;
      try {
        if (hasLocalStorage) {
          window.localStorage.removeItem(fullKey);
        }
        delete memoryFallback[fullKey];
      } catch (_) {
        delete memoryFallback[fullKey];
      }
    },

    clearAll() {
      try {
        if (hasLocalStorage) {
          const toRemove = [];
          for (let i = 0; i < window.localStorage.length; i += 1) {
            const k = window.localStorage.key(i);
            if (k && k.startsWith(PREFIX)) {
              toRemove.push(k);
            }
          }
          toRemove.forEach((k) => window.localStorage.removeItem(k));
        }
      } catch (_) {
        // Ignore storage restrictions
      }
      Object.keys(memoryFallback).forEach((k) => delete memoryFallback[k]);
    }
  };

  F.Storage = Storage;
})(window.Fresco = window.Fresco || {});
