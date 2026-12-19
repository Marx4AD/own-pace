(function () {
  'use strict';

  // sanitize(raw) gets the parsed value, or null, and returns a complete valid state.
  function open(key, sanitize) {
    // Private browsing and blocked storage still get a working page for this visit.
    let memory = null;
    return {
      load() {
        let raw = memory;
        try { raw = JSON.parse(window.localStorage.getItem(key)) ?? memory; } catch (_) { /* corrupt or blocked */ }
        try { return sanitize(raw); } catch (_) { return sanitize(null); }
      },
      save(state) {
        const text = JSON.stringify(state);
        memory = JSON.parse(text);
        try { window.localStorage.setItem(key, text); return true; } catch (_) { return false; }
      },
      clear() {
        memory = null;
        try { window.localStorage.removeItem(key); } catch (_) { /* nothing stored */ }
      },
    };
  }

  window.OP_STORE = Object.freeze({ open });
})();
