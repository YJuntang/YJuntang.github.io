/* ============================================================
   yjuntang.github.io — Main JavaScript
   ============================================================ */

(function () {
  'use strict';

  // ── Dark Mode Toggle (System default + explicit override) ───

  const themeToggle    = document.getElementById('theme-toggle');
  const colorMeta      = document.querySelector('meta[name="color-scheme"]');
  const themeColorMeta = document.querySelector('meta[name="theme-color"]');
  const STORAGE_KEY    = 'theme-preference';
  const darkQuery      = window.matchMedia('(prefers-color-scheme: dark)');

  function getSystemScheme() {
    return darkQuery.matches ? 'dark' : 'light';
  }

  function getStoredScheme() {
    try {
      const value = localStorage.getItem(STORAGE_KEY);
      return value === 'light' || value === 'dark' ? value : null;
    } catch {
      return null;
    }
  }

  function setStoredScheme(theme) {
    try {
      if (theme) {
        localStorage.setItem(STORAGE_KEY, theme);
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Storage disabled or blocked; runtime toggle still applies
    }
  }

  function getEffectiveScheme() {
    return getStoredScheme() || getSystemScheme();
  }

  function syncThemeMeta() {
    const stored = getStoredScheme();
    if (stored) {
      document.documentElement.setAttribute('data-theme', stored);
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    if (colorMeta) {
      colorMeta.content = stored || 'light dark';
    }
    if (themeColorMeta) {
      themeColorMeta.content = (stored || getSystemScheme()) === 'dark' ? '#151514' : '#FFFFFF';
    }
  }

  function toggleTheme() {
    const target = getEffectiveScheme() === 'dark' ? 'light' : 'dark';
    // Store only when diverging from current OS preference; revert to system when matching
    setStoredScheme(target !== getSystemScheme() ? target : null);
    syncThemeMeta();
  }

  syncThemeMeta();

  if (themeToggle) {
    themeToggle.addEventListener('click', toggleTheme);
  }

  darkQuery.addEventListener('change', function () {
    // Keep any explicit stored override intact; only refresh browser chrome color when following system
    if (!getStoredScheme()) {
      syncThemeMeta();
    }
  });

  window.addEventListener('storage', function (e) {
    if (e.key === STORAGE_KEY) {
      syncThemeMeta();
    }
  });

})();
