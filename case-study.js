/* Case study pages: nav state, mobile menu, progress bar, reveal on scroll.
   script.js is not used here because it expects the landing page's form and sticky CTA. */
(function () {
  var nav = document.getElementById('nav'), burger = document.getElementById('burger'),
      links = document.getElementById('navLinks'), bar = document.getElementById('progress');
  function onScroll() {
    var y = window.scrollY, h = document.documentElement.scrollHeight - innerHeight;
    nav.classList.toggle('is-solid', y > 40);
    bar.style.width = (h > 0 ? y / h * 100 : 0) + '%';
  }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  function setMenu(open) {
    links.classList.toggle('open', open); nav.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  burger.addEventListener('click', function () { setMenu(!links.classList.contains('open')); });
  links.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });

  // stagger items inside each grid
  document.querySelectorAll('.cs-grid, .cs-feats, .cs-stats, .cs-icons').forEach(function (g) {
    Array.prototype.forEach.call(g.children, function (el, i) { el.classList.add('reveal'); el.style.setProperty('--d', (i * 0.08) + 's'); });
  });
  var els = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    els.forEach(function (el) { io.observe(el); });
  } else els.forEach(function (el) { el.classList.add('in'); });
})();
