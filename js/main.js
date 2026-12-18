(function () {
  'use strict';
  var root = document.documentElement;
  root.classList.add('js');

  var reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  var hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';
  var motion = hasGsap && !reduceMotion;

  /* =========================================================
     Smooth scroll (Lenis) driven by GSAP's ticker
     ========================================================= */
  var lenis = null;
  if (motion) {
    gsap.registerPlugin(ScrollTrigger);
    if (typeof window.Lenis !== 'undefined') {
      lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 1, smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
      gsap.ticker.lagSmoothing(0);
    }
  }

  function scrollToTarget(hash) {
    var target = hash === '#top' ? 0 : document.querySelector(hash);
    if (target === null) return;
    if (lenis) {
      lenis.scrollTo(target, { duration: 1.5, easing: function (t) { return 1 - Math.pow(1 - t, 4); } });
    } else if (target === 0) {
      window.scrollTo(0, 0);
    } else {
      target.scrollIntoView();
    }
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var hash = a.getAttribute('href');
    if (hash.length < 2) return;
    e.preventDefault();
    closeMenu();
    scrollToTarget(hash);
    history.replaceState(null, '', hash === '#top' ? location.pathname : hash);
  });

  /* =========================================================
     Theme toggle (dark / light)
     ========================================================= */
  var meta = document.querySelector('meta[name="theme-color"]');
  var toggles = document.querySelectorAll('[data-theme-toggle]');

  function applyTheme(t) {
    root.dataset.theme = t;
    if (meta) meta.setAttribute('content', t === 'light' ? '#f5f3ef' : '#14171c');
    toggles.forEach(function (b) {
      if (b.classList.contains('theme-toggle')) b.setAttribute('aria-label', t === 'light' ? 'Switch to dark theme' : 'Switch to light theme');
    });
  }
  applyTheme(root.dataset.theme || 'dark');

  toggles.forEach(function (b) {
    b.addEventListener('click', function () {
      var next = root.dataset.theme === 'light' ? 'dark' : 'light';
      localStorage.setItem('theme', next);
      applyTheme(next);
    });
  });
  matchMedia('(prefers-color-scheme: light)').addEventListener('change', function (e) {
    if (!localStorage.getItem('theme')) applyTheme(e.matches ? 'light' : 'dark');
  });

  /* =========================================================
     Round menu button + slide-in menu
     ========================================================= */
  var fab = document.getElementById('fab');
  var menu = document.getElementById('menu');
  var lastFocus = null;

  function updateFab(y) { fab.classList.toggle('is-visible', y > 140); }
  if (lenis) lenis.on('scroll', function (l) { updateFab(l.scroll); });
  else window.addEventListener('scroll', function () { updateFab(window.scrollY); }, { passive: true });
  updateFab(window.scrollY);

  function openMenu() {
    lastFocus = document.activeElement;
    menu.hidden = false;
    requestAnimationFrame(function () { menu.classList.add('is-open'); });
    if (lenis) lenis.stop();
    menu.querySelector('.menu__close').focus({ preventScroll: true });
  }
  function closeMenu() {
    if (!menu.classList.contains('is-open')) return;
    menu.classList.remove('is-open');
    if (lenis) lenis.start();
    setTimeout(function () { if (!menu.classList.contains('is-open')) menu.hidden = true; }, 700);
    if (lastFocus) lastFocus.focus({ preventScroll: true });
  }
  document.querySelectorAll('[data-menu-open]').forEach(function (b) { b.addEventListener('click', openMenu); });
  document.querySelectorAll('[data-menu-close]').forEach(function (b) { b.addEventListener('click', closeMenu); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });

  /* =========================================================
     Reveal on scroll
     ========================================================= */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -60px 0px' });

    reveals.forEach(function (el) {
      var siblings = Array.prototype.filter.call(el.parentElement.children, function (c) { return c.classList.contains('reveal'); });
      el.style.transitionDelay = Math.min(siblings.indexOf(el), 5) * 90 + 'ms';
      io.observe(el);
    });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* =========================================================
     Scroll-linked motion (GSAP ScrollTrigger)
     ========================================================= */
  if (motion) {
    // Parallax: images drift slower than the page
    document.querySelectorAll('[data-parallax]').forEach(function (el) {
      var amp = Math.abs(parseFloat(el.dataset.parallax)) || 10;
      gsap.fromTo(el, { yPercent: -amp * 0.7 }, {
        yPercent: amp * 0.7, ease: 'none',
        scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true }
      });
    });

    // Hero copy eases up and fades a touch as you leave the hero
    gsap.to('[data-hero-copy]', {
      yPercent: -12, opacity: 0.35, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true }
    });

    // Rounded page edge flattens while the footer slides up from underneath
    gsap.to('#curve', {
      height: 0, ease: 'none',
      scrollTrigger: { trigger: '#footer', start: 'top bottom', end: 'top 15%', scrub: true }
    });
    gsap.from('#footerInner', {
      yPercent: -40, ease: 'none',
      scrollTrigger: { trigger: '#footer', start: 'top bottom', end: 'bottom bottom', scrub: true }
    });

    // Marquee: drifts continuously, follows scroll direction, speeds up with scroll velocity
    var track = document.getElementById('marquee');
    if (track) {
      var x = 0, dir = -1, base = 0.035;
      if (lenis) lenis.on('scroll', function (l) { if (l.direction) dir = l.direction === 1 ? -1 : 1; });
      gsap.ticker.add(function () {
        var boost = lenis ? Math.min(Math.abs(lenis.velocity) * 0.012, 0.5) : 0;
        x += dir * (base + boost);
        if (x <= -50) x += 50;
        if (x > 0) x -= 50;
        gsap.set(track, { xPercent: x });
      });
    }

    // Magnetic buttons
    if (finePointer) {
      document.querySelectorAll('.magnetic').forEach(function (el) {
        var inner = el.querySelector('.magnetic__inner');
        var strength = el.classList.contains('round') ? 0.4 : 0.3;
        el.addEventListener('mousemove', function (e) {
          var r = el.getBoundingClientRect();
          var dx = e.clientX - (r.left + r.width / 2);
          var dy = e.clientY - (r.top + r.height / 2);
          gsap.to(el, { x: dx * strength, y: dy * strength, duration: 0.6, ease: 'power3.out' });
          if (inner) gsap.to(inner, { x: dx * 0.18, y: dy * 0.18, duration: 0.6, ease: 'power3.out' });
        });
        el.addEventListener('mouseleave', function () {
          gsap.to(el, { x: 0, y: 0, duration: 1.1, ease: 'elastic.out(1, 0.3)' });
          if (inner) gsap.to(inner, { x: 0, y: 0, duration: 1.1, ease: 'elastic.out(1, 0.3)' });
        });
      });
    }

    // Layout can shift once web fonts arrive
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
    window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  }

  /* =========================================================
     GitHub contribution calendar
     ========================================================= */
  var grid = document.getElementById('ghGrid');
  var total = document.getElementById('ghTotal');
  if (grid) {
    fetch('https://github-contributions-api.jogruber.de/v4/Hirak-Debadhikary?y=last')
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (data) {
        var days = data.contributions || [];
        if (!days.length) throw new Error('empty');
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
      })
      .finally(function () { if (motion) ScrollTrigger.refresh(); });
  }

  /* =========================================================
     Contact form → opens the visitor's mail app
     ========================================================= */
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

  /* =========================================================
     Footer: local time in India, year
     ========================================================= */
  var timeEl = document.getElementById('localTime');
  function tick() {
    try {
      timeEl.textContent = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }).format(new Date()) + ' IST (UTC+5:30)';
    } catch (err) { timeEl.textContent = 'IST (UTC+5:30)'; }
  }
  tick();
  setInterval(tick, 30000);
  document.getElementById('year').textContent = new Date().getFullYear();
})();
