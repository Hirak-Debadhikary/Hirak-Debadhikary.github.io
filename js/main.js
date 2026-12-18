(function () {
  'use strict';
  var root = document.documentElement;
  root.classList.add('js');

  /* ---------- Theme toggle (dark / light) ---------- */
  var toggle = document.getElementById('themeToggle');
  var meta = document.querySelector('meta[name="theme-color"]');

  function applyTheme(t) {
    root.dataset.theme = t;
    if (meta) meta.setAttribute('content', t === 'light' ? '#f5f3ef' : '#14171c');
    toggle.setAttribute('aria-label', t === 'light' ? 'Switch to dark theme' : 'Switch to light theme');
  }
  applyTheme(root.dataset.theme || 'dark');

  toggle.addEventListener('click', function () {
    var next = root.dataset.theme === 'light' ? 'dark' : 'light';
    localStorage.setItem('theme', next);
    applyTheme(next);
  });

  // Follow the OS setting until the visitor picks a theme themselves
  matchMedia('(prefers-color-scheme: light)').addEventListener('change', function (e) {
    if (!localStorage.getItem('theme')) applyTheme(e.matches ? 'light' : 'dark');
  });

  /* ---------- Nav: scrolled state, mobile menu, active link ---------- */
  var nav = document.getElementById('nav');
  var menuBtn = document.getElementById('menuToggle');
  var links = document.getElementById('navLinks');

  function onScroll() { nav.classList.toggle('is-scrolled', window.scrollY > 12); }
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  function closeMenu() {
    links.classList.remove('is-open');
    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.setAttribute('aria-label', 'Open menu');
  }
  menuBtn.addEventListener('click', function () {
    var open = links.classList.toggle('is-open');
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });
  links.addEventListener('click', function (e) { if (e.target.closest('a')) closeMenu(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });

  var navAnchors = links.querySelectorAll('a');
  var spy = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      navAnchors.forEach(function (a) {
        a.classList.toggle('is-active', a.getAttribute('href') === '#' + entry.target.id);
      });
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  document.querySelectorAll('main section[id]').forEach(function (s) { spy.observe(s); });

  /* ---------- Reveal on scroll ---------- */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    reveals.forEach(function (el) {
      // Stagger siblings that enter together
      var siblings = Array.prototype.filter.call(el.parentElement.children, function (c) { return c.classList.contains('reveal'); });
      el.style.transitionDelay = Math.min(siblings.indexOf(el), 5) * 80 + 'ms';
      io.observe(el);
    });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* ---------- GitHub contribution calendar ---------- */
  var grid = document.getElementById('ghGrid');
  var total = document.getElementById('ghTotal');
  if (grid) {
    fetch('https://github-contributions-api.jogruber.de/v4/Hirak-Debadhikary?y=last')
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (data) {
        var days = data.contributions || [];
        if (!days.length) throw new Error('empty');
        // Pad the first column so weeks start on Sunday, like GitHub
        var pad = new Date(days[0].date + 'T00:00:00').getDay();
        var html = '';
        for (var p = 0; p < pad; p++) html += '<i style="visibility:hidden"></i>';
        days.forEach(function (d) {
          html += '<i data-l="' + d.level + '" title="' + d.count + ' contribution' + (d.count === 1 ? '' : 's') + ' on ' + d.date + '"></i>';
        });
        grid.innerHTML = html;
        var sum = (data.total && data.total.lastYear) != null ? data.total.lastYear
          : days.reduce(function (n, d) { return n + d.count; }, 0);
        total.textContent = sum.toLocaleString() + ' contributions in the last year';
      })
      .catch(function () {
        total.textContent = 'Activity is on my GitHub profile';
        grid.parentElement.style.display = 'none';
      });
  }

  /* ---------- Contact form → opens the visitor's mail app ---------- */
  var form = document.getElementById('contactForm');
  var note = document.getElementById('formNote');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var ok = true;
    form.querySelectorAll('input, textarea').forEach(function (f) {
      var bad = !f.value.trim() || (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(f.value));
      f.classList.toggle('is-invalid', bad);
      if (bad) ok = false;
    });
    if (!ok) { note.textContent = 'Please fill in every field with a valid email.'; return; }

    var d = new FormData(form);
    var body = d.get('message') + '\n\n— ' + d.get('name') + ' (' + d.get('email') + ')';
    window.location.href = 'mailto:debadhikaryhirak@gmail.com?subject=' +
      encodeURIComponent(d.get('subject')) + '&body=' + encodeURIComponent(body);
    note.textContent = 'Your message is ready in your email app.';
  });

  /* ---------- Footer year ---------- */
  document.getElementById('year').textContent = new Date().getFullYear();
})();
