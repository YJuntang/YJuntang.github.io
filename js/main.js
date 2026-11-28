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
      themeColorMeta.content = (stored || getSystemScheme()) === 'dark' ? '#111113' : '#FAFAFA';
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

  // ── Navbar Scroll Blur Visibility ────────────────────────────

  const navbar = document.getElementById('navbar');

  function handleNavbarScroll() {
    if (window.scrollY > 4) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
  }

  if (navbar) {
    window.addEventListener('scroll', handleNavbarScroll, { passive: true });
    handleNavbarScroll();
  }

  // ── Scroll-triggered Animations (Progressive Enhancement) ────

  const animatedEls = document.querySelectorAll('.animate-on-scroll');
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!prefersReducedMotion && 'IntersectionObserver' in window && animatedEls.length > 0) {
    const viewportThreshold = window.innerHeight * 0.92;
    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.remove('is-hidden');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    animatedEls.forEach(function (el) {
      if (el.getBoundingClientRect().top > viewportThreshold) {
        el.classList.add('is-hidden');
        observer.observe(el);
      }
    });
  }

})();
