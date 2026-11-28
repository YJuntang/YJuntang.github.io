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

  // ── Scrollspy Active Section Tracking ────────────────────────

  const navLinks = Array.from(document.querySelectorAll('.nav-links a[href^="#"]'));
  const sections = Array.from(document.querySelectorAll('main section[id]'));
  const heroEl   = document.getElementById('hero');

  function updateHeroState() {
    if (!heroEl) return;
    const rect = heroEl.getBoundingClientRect();
    document.body.classList.toggle('in-hero', rect.bottom > window.innerHeight * 0.48);
  }

  if (navLinks.length > 0 && sections.length > 0) {
    updateHeroState();
    window.addEventListener('scroll', updateHeroState, { passive: true });

    if (window.CSS && CSS.supports('scroll-target-group: auto')) {
      const syncAriaCurrent = function () {
        updateHeroState();
        const inHero = document.body.classList.contains('in-hero');
        const current = inHero ? null : document.querySelector('.nav-links a:target-current');
        navLinks.forEach(function (link) {
          if (link === current) {
            link.setAttribute('aria-current', 'true');
          } else {
            link.removeAttribute('aria-current');
          }
        });
      };

      syncAriaCurrent();
      document.addEventListener('scrollend', syncAriaCurrent, { passive: true });
      window.addEventListener('hashchange', syncAriaCurrent);
    } else if ('IntersectionObserver' in window) {
      const setActiveLink = function (id) {
        navLinks.forEach(function (link) {
          const isActive = link.getAttribute('href') === '#' + id;
          link.classList.toggle('target-current', isActive);
          if (isActive) {
            link.setAttribute('aria-current', 'true');
          } else {
            link.removeAttribute('aria-current');
          }
        });
      };

      const spyObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              setActiveLink(entry.target.id);
            }
          });
        },
        { rootMargin: '-40% 0px -50% 0px', threshold: 0 }
      );

      sections.forEach(function (section) {
        spyObserver.observe(section);
      });
    }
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
