/* MOTM Technologies landing page — interactions */
(function () {
  'use strict';

  /* Set this to your form endpoint (Formspree, Google Apps Script, your CRM webhook, etc.).
     When left empty the form validates and shows the thank-you state without sending data. */
  var FORM_ENDPOINT = '';

  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Nav: solid on scroll, mobile menu, progress ---------- */
  var nav = $('#nav'), burger = $('#burger'), links = $('#navLinks'), bar = $('#progress'), stick = $('#stick');

  function onScroll() {
    var y = window.scrollY || document.documentElement.scrollTop;
    var h = document.documentElement.scrollHeight - window.innerHeight;
    nav.classList.toggle('is-solid', y > 40);
    bar.style.width = (h > 0 ? (y / h) * 100 : 0) + '%';
    // mobile sticky CTA: show after hero, hide near the contact form
    var a = $('#contact'), show = y > window.innerHeight * 0.7;
    if (a) {
      var r = a.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.6 && r.bottom > 0) show = false;
    }
    stick.classList.toggle('show', show);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  function closeMenu() {
    links.classList.remove('open');
    nav.classList.remove('menu-open');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Open menu');
  }
  burger.addEventListener('click', function () {
    var open = !links.classList.contains('open');
    links.classList.toggle('open', open);
    nav.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });
  $$('a', links).forEach(function (a) { a.addEventListener('click', closeMenu); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });

  /* ---------- Count-up ---------- */
  function countUp(el) {
    var end = parseFloat(el.dataset.count), dec = parseInt(el.dataset.decimals || '0', 10);
    var pre = el.dataset.prefix || '', suf = el.dataset.suffix || '';
    if (reduce) return;
    var t0 = null, dur = 1400;
    function tick(t) {
      if (!t0) t0 = t;
      var p = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - p, 3);
      el.textContent = pre + (end * e).toFixed(dec) + suf;
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = pre + end.toFixed(dec) + suf;
    }
    el.textContent = pre + (0).toFixed(dec) + suf;
    requestAnimationFrame(tick);
  }

  /* ---------- Reveal on scroll (with stagger inside card grids) ---------- */
  $$('.cards, .acc__tot, .chips, .vis').forEach(function (g) {
    $$('.reveal, li, details', g).forEach(function (el, i) {
      el.style.setProperty('--d', (i * 0.08) + 's');
    });
  });
  $$('.chips li, .vis li').forEach(function (el) { el.classList.add('reveal'); });

  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target;
        el.classList.add('in');
        $$('[data-count]', el).forEach(countUp);
        if (el.matches('[data-count]')) countUp(el);
        io.unobserve(el);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    $$('.reveal').forEach(function (el) { io.observe(el); });
  } else {
    $$('.reveal').forEach(function (el) { el.classList.add('in'); });
  }

  /* ---------- FAQ: one open at a time ---------- */
  var dets = $$('#faqList details');
  dets.forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (d.open) dets.forEach(function (o) { if (o !== d) o.open = false; });
    });
  });

  /* ---------- Inquiry form ---------- */
  var form = $('#leadForm'), thanks = $('#thanks'), btn = $('#submitBtn');
  var rules = {
    fName: function (v) { return v.trim().length >= 2 || 'Please enter your name.'; },
    fCompany: function (v) { return v.trim().length >= 2 || 'Please enter your company name.'; },
    fProduct: function (v) { return v.trim().length >= 2 || 'Please enter your product or industry.'; },
    fPhone: function (v) {
      var d = v.replace(/[^\d]/g, '');
      return (d.length >= 10 && d.length <= 13 && /^[+\d][\d\s\-()]+$/.test(v.trim())) || 'Please enter a valid phone/WhatsApp number.';
    },
    fReq: function (v) { return v !== '' || 'Please select your primary business growth requirement.'; }
  };
  function check(el) {
    var res = rules[el.id](el.value), field = el.closest('.field');
    var ok = res === true;
    field.classList.toggle('invalid', !ok);
    $('.err', field).textContent = ok ? '' : res;
    el.setAttribute('aria-invalid', String(!ok));
    return ok;
  }
  Object.keys(rules).forEach(function (id) {
    var el = document.getElementById(id);
    el.addEventListener('blur', function () { if (el.value !== '' || el.closest('.field').classList.contains('invalid')) check(el); });
    el.addEventListener('input', function () { if (el.closest('.field').classList.contains('invalid')) check(el); });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var first = null;
    Object.keys(rules).forEach(function (id) {
      var el = document.getElementById(id);
      if (!check(el) && !first) first = el;
    });
    if (first) { first.focus(); return; }

    var data = {};
    new FormData(form).forEach(function (v, k) { data[k] = v; });
    btn.classList.add('is-loading');

    function done() {
      form.hidden = true; thanks.hidden = false;
      thanks.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    }
    if (!FORM_ENDPOINT) { setTimeout(done, 600); return; }
    fetch(FORM_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(data)
    }).then(function (r) {
      if (!r.ok) throw new Error('bad status');
      done();
    }).catch(function () {
      btn.classList.remove('is-loading');
      alert('Sorry, something went wrong. Please try again.');
    });
  });

  /* ---------- Redesign extras: scrollspy, spotlight, hero tilt, back-to-top ---------- */
  var spyLinks = $$('#navLinks a[href^="#"]:not(.btn)');
  if ('IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (!e.isIntersecting) return;
        spyLinks.forEach(function (a) { a.classList.toggle('is-active', a.getAttribute('href') === '#' + e.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    spyLinks.forEach(function (a) {
      var t = document.getElementById(a.getAttribute('href').slice(1));
      if (t) spy.observe(t);
    });
  }

  $$('.card').forEach(function (el) {
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      el.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  var hv = $('.hv'), hero = $('.hero');
  if (hv && hero && !reduce && window.matchMedia('(hover: hover)').matches) {
    hero.addEventListener('pointermove', function (e) {
      var r = hv.getBoundingClientRect();
      var x = (e.clientX - (r.left + r.width / 2)) / window.innerWidth;
      var y = (e.clientY - (r.top + r.height / 2)) / window.innerHeight;
      hv.style.transform = 'perspective(900px) rotateY(' + (x * 4) + 'deg) rotateX(' + (-y * 4) + 'deg)';
    });
    hero.addEventListener('pointerleave', function () { hv.style.transform = ''; });
  }

  var toTop = $('#toTop');
  window.addEventListener('scroll', function () { toTop.classList.toggle('show', (window.scrollY || 0) > 900); }, { passive: true });
  toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });
})();
