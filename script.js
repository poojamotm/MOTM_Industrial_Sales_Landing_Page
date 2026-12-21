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
    // mobile sticky CTA: show after hero, hide near the assessment/form
    var a = $('#assessment'), show = y > window.innerHeight * 0.7;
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

  /* ---------- Indian currency formatting ---------- */
  function trim(n, d) { return String(parseFloat(n.toFixed(d))); }
  function inr(v) {
    var neg = v < 0, a = Math.abs(v), s;
    if (a >= 1e7) s = '₹' + trim(a / 1e7, 2) + ' Cr';
    else if (a >= 1e5) s = '₹' + trim(a / 1e5, 2) + ' L';
    else s = '₹' + Math.round(a).toLocaleString('en-IN');
    return (neg && Math.round(a) !== 0 ? '−' : '') + s;
  }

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
  $$('.cards, .acc__tot, .chips, .vis, .faq').forEach(function (g) {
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

  /* ---------- Sales journey stepper (auto-advance + hover/click) ---------- */
  var steps = $$('#steps li'), cur = 0, timer = null, stepsSeen = false;
  function setStep(i) {
    cur = i;
    if (stepsEl) stepsEl.style.setProperty('--p', i / (steps.length - 1));
    steps.forEach(function (li, n) {
      li.classList.toggle('is-on', n === i);
      li.classList.toggle('is-done', n < i);
    });
  }
  function startSteps() {
    if (reduce || timer) return;
    timer = setInterval(function () { setStep((cur + 1) % steps.length); }, 1600);
  }
  function stopSteps() { clearInterval(timer); timer = null; }
  steps.forEach(function (li, i) {
    li.addEventListener('mouseenter', function () { stopSteps(); setStep(i); });
    li.addEventListener('click', function () { stopSteps(); setStep(i); });
    li.addEventListener('mouseleave', startSteps);
  });
  var stepsEl = $('#steps');
  if (stepsEl && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (e.isIntersecting) { if (!stepsSeen) { stepsSeen = true; setStep(0); } startSteps(); }
        else stopSteps();
      });
    }, { threshold: 0.4 }).observe(stepsEl);
  }

  /* ---------- FAQ: one open at a time ---------- */
  var dets = $$('#faqList details');
  dets.forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (d.open) dets.forEach(function (o) { if (o !== d) o.open = false; });
    });
  });

  /* ---------- Sales growth calculator ----------
     Annual incremental revenue = turnover × 10,000,000 × uplift / 100
     Monthly incremental revenue = annual / 12
     Annual contribution after fee = annual × margin / 100 − 12 × fee
     Monthly break-even revenue = fee / (margin / 100)
     Cumulative revenue at month m = monthly × m                          */
  var f = {
    turn: $('#cTurn'), up: $('#cUplift'), upR: $('#cUpliftR'), mar: $('#cMargin'),
    fee: $('#cFee'), mon: $('#cMonth')
  };
  var out = {
    monthly: $('#oMonthly'), annual: $('#oAnnual'), fee: $('#oFee'), contrib: $('#oContrib'),
    brk: $('#oBreak'), cum: $('#oCum'), m: $('#oM'), mOut: $('#cMonthOut'), cover: $('#oCover')
  };
  var err = $('#calcErr'), panel = $('.calc__out');
  var defaults = { turn: 10, up: 6, mar: 20, fee: 60000, mon: 6 };

  function fillRange(el, v) {
    var min = parseFloat(el.min), max = parseFloat(el.max);
    el.style.setProperty('--fill', Math.max(0, Math.min(100, (v - min) / (max - min) * 100)) + '%');
  }

  function num(el) { return el.value === '' ? NaN : parseFloat(el.value); }

  function calc() {
    var t = num(f.turn), u = num(f.up), m = num(f.mar), fee = num(f.fee), mo = parseInt(f.mon.value, 10);
    var msgs = [];
    [['turn', t], ['up', u], ['mar', m], ['fee', fee]].forEach(function (p) {
      var bad = isNaN(p[1]) || p[1] < 0;
      f[p[0]].classList.toggle('bad', bad);
      if (bad) msgs.push('Enter a non-negative amount for every field.');
    });
    var marginOk = !isNaN(m) && m > 0;
    if (!isNaN(m) && m <= 0) { f.mar.classList.add('bad'); msgs.push('Contribution margin must be greater than zero to calculate break-even.'); }

    out.mOut.textContent = mo; out.m.textContent = mo;
    fillRange(f.upR, isNaN(u) ? 0 : u); fillRange(f.mon, mo);
    if (msgs.length && (isNaN(t) || isNaN(u) || isNaN(fee) || t < 0 || u < 0 || fee < 0 || isNaN(m) || m < 0)) {
      err.textContent = msgs[0]; err.hidden = false;
      Object.keys(out).forEach(function (k) { if (out[k].tagName === 'B') out[k].textContent = '–'; });
      panel.dataset.state = ''; panel.style.setProperty('--cover', 0);
      return;
    }
    err.hidden = !msgs.length; err.textContent = msgs[0] || '';

    var annual = t * 1e7 * u / 100;
    var monthly = annual / 12;
    var contrib = annual * m / 100 - 12 * fee;
    var be = marginOk ? fee / (m / 100) : NaN;
    var cover = be > 0 ? monthly / be : NaN; // NaN when the fee or margin is 0: no break-even to compare against

    out.monthly.textContent = inr(monthly);
    out.annual.textContent = inr(annual);
    out.fee.textContent = inr(12 * fee);
    out.contrib.textContent = inr(contrib);
    out.contrib.classList.toggle('neg', contrib < 0);
    out.brk.textContent = marginOk ? inr(be) : '–';
    out.cover.textContent = isNaN(cover) ? '–' : trim(cover, 1) + '×';
    panel.style.setProperty('--cover', isNaN(cover) ? 0 : Math.min(cover / 2, 1)); // bar ends at 2× break-even
    panel.dataset.state = contrib < 0 ? 'neg' : 'pos';
    out.cum.textContent = inr(monthly * mo);

    // highlight matching scenario card
    $$('#scenTable [data-u]').forEach(function (b) {
      var on = parseFloat(b.dataset.u) === u && t === 10 && m === 20 && fee === 60000;
      b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', String(on));
    });
  }

  ['turn', 'up', 'mar', 'fee', 'mon'].forEach(function (k) { f[k].addEventListener('input', calc); });
  f.up.addEventListener('input', function () { f.upR.value = f.up.value; });
  f.upR.addEventListener('input', function () { f.up.value = f.upR.value; calc(); });

  $('#calcForm').addEventListener('submit', function (e) { e.preventDefault(); }); // results are live; never reload the page

  $$('#scenTable [data-u]').forEach(function (tr) {
    function load() {
      f.turn.value = 10; f.mar.value = 20; f.fee.value = 60000;
      f.up.value = tr.dataset.u; f.upR.value = tr.dataset.u;
      calc();
      panel.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });
    }
    tr.addEventListener('click', load);
  });

  $('#calcReset').addEventListener('click', function () {
    f.turn.value = defaults.turn; f.up.value = defaults.up; f.upR.value = defaults.up;
    f.mar.value = defaults.mar; f.fee.value = defaults.fee; f.mon.value = defaults.mon;
    calc();
  });
  calc();

  /* ---------- Inquiry form ---------- */
  var form = $('#leadForm'), thanks = $('#thanks'), btn = $('#submitBtn');
  var rules = {
    fName: function (v) { return v.trim().length >= 2 || 'Please enter your name.'; },
    fCompany: function (v) { return v.trim().length >= 2 || 'Please enter your company name.'; },
    fSite: function (v) {
      if (!v.trim()) return true;
      return /^(https?:\/\/)?([\w-]+\.)+[a-z]{2,}(\/\S*)?$/i.test(v.trim()) || 'Please enter a valid website address.';
    },
    fPhone: function (v) {
      var d = v.replace(/[^\d]/g, '');
      return (d.length >= 10 && d.length <= 13 && /^[+\d][\d\s\-()]+$/.test(v.trim())) || 'Please enter a valid contact number.';
    },
    fTurn: function (v) { return v.trim().length > 0 || 'Please enter your annual turnover.'; },
    fChal: function (v) { return v !== '' || 'Please select your primary sales challenge.'; }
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

  $$('.card, .faq details').forEach(function (el) {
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
