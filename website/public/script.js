/* PixlGuard website — tiny progressive-enhancement script.
   No dependencies, no cookies, no analytics, no network requests. */

document.documentElement.classList.add('js');

document.addEventListener('DOMContentLoaded', function () {
  var header = document.querySelector('[data-header]');
  var nav = document.querySelector('[data-nav]');
  var toggle = document.querySelector('[data-nav-toggle]');

  var toggleLabel = toggle ? toggle.querySelector('.sr-only') : null;

  function closeNav() {
    if (!nav || !toggle) return;
    nav.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
    if (toggleLabel) toggleLabel.textContent = 'Open navigation';
  }

  if (nav && toggle) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (toggleLabel) toggleLabel.textContent = open ? 'Close navigation' : 'Open navigation';
    });
    nav.querySelectorAll('.nav-links a').forEach(function (link) {
      link.addEventListener('click', closeNav);
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') closeNav();
    });
    document.addEventListener('click', function (event) {
      if (!nav.classList.contains('is-open')) return;
      if (event.target instanceof Node && !nav.contains(event.target)) closeNav();
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 940) closeNav();
    });
  }

  if (header) {
    var onScroll = function () {
      header.classList.toggle('is-scrolled', window.scrollY > 8);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  var revealItems = document.querySelectorAll('.reveal');
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if ('IntersectionObserver' in window && !reduceMotion) {
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -7% 0px', threshold: 0.06 }
    );
    revealItems.forEach(function (item) {
      observer.observe(item);
    });
  } else {
    revealItems.forEach(function (item) {
      item.classList.add('is-visible');
    });
  }

  // Public beta state. After 5 February 2027 23:59:59 UTC the download panel
  // is swapped for the closed notice and the beta CTAs change wording.
  var BETA_END = Date.UTC(2027, 1, 5, 23, 59, 59);
  var now = Date.now();
  var expired = now > BETA_END;

  document.querySelectorAll('[data-beta-download]').forEach(function (el) {
    el.hidden = expired;
  });
  document.querySelectorAll('[data-beta-closed]').forEach(function (el) {
    el.hidden = !expired;
  });

  var countdownText = '5 February 2027, 23:59 UTC';
  if (expired) {
    countdownText = 'Ended 5 February 2027 · read & export only';
  } else {
    var daysLeft = Math.floor((BETA_END - now) / 86400000);
    countdownText =
      daysLeft < 1
        ? 'Ends today · 5 February 2027, 23:59 UTC'
        : 'Ends in ' + daysLeft + ' days · 5 February 2027, 23:59 UTC';
  }
  document.querySelectorAll('[data-beta-countdown]').forEach(function (el) {
    el.textContent = countdownText;
  });

  if (expired) {
    document.querySelectorAll('[data-beta-nav-label]').forEach(function (el) {
      el.textContent = 'Beta ended';
    });
    document.querySelectorAll('[data-beta-cta-label]').forEach(function (el) {
      el.textContent = 'Beta ended — details';
    });
    document.querySelectorAll('[data-beta-hero-line]').forEach(function (el) {
      el.textContent = 'Public beta ended · this build is read & export only';
    });
  }

  // Copy SHA-256 hashes without any external library.
  function fallbackCopy(text) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.className = 'sr-only';
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand('copy');
    } catch (err) {
      /* clipboard unavailable — the hash is still selectable on the page */
    }
    document.body.removeChild(area);
  }

  var copyStatus = document.createElement('span');
  copyStatus.className = 'sr-only';
  copyStatus.setAttribute('role', 'status');
  copyStatus.setAttribute('aria-live', 'polite');
  document.body.appendChild(copyStatus);

  document.querySelectorAll('[data-copy]').forEach(function (button) {
    var resetTimer = null;
    button.addEventListener('click', function () {
      var text = button.getAttribute('data-copy') || '';
      var label = button.textContent;
      var done = function () {
        button.textContent = 'Copied';
        copyStatus.textContent = 'Copied to clipboard';
        window.clearTimeout(resetTimer);
        resetTimer = window.setTimeout(function () {
          button.textContent = label;
        }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () {
          fallbackCopy(text);
          done();
        });
      } else {
        fallbackCopy(text);
        done();
      }
    });
  });
});
