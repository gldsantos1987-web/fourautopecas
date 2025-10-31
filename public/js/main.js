// public/js/main.js
// Consolidated and fixed main script for Four Autopeças
// - loadPartial / ensureHeaderNavScript / attachHeaderEvents
// - reveal on scroll
// - product filters
// - external whatsapp shockwave (soft)
// - banner carousel (self-contained)
// - smooth scroll
// - initialization orchestrated with a single DOMContentLoaded handler

/* Helper: carregar partials HTML e inserir em container */
async function loadPartial(path, containerSelector) {
  try {
    const res = await fetch(path);
    if (!res.ok) {
      console.warn('Partial não encontrado:', path, res.status);
      return;
    }
    const html = await res.text();
    const container = document.querySelector(containerSelector);
    if (!container) return;
    container.innerHTML = html;

    // reatachar eventos depois do load
    attachHeaderEvents();

    // garantir que header-nav.js seja carregado e executado (quando o partial foi injetado via innerHTML)
    ensureHeaderNavScript();

    // se existir função que inicializa floats/elementos do header (opcional), chame-a
    if (window.initHeaderExtras) {
      try { window.initHeaderExtras(); } catch (e) { /* ignore */ }
    }
  } catch (err) {
    console.error("Erro ao carregar partial:", path, err);
  }
}

/* Certifica que /js/header-nav.js foi incluído e executado apenas uma vez */
function ensureHeaderNavScript() {
  if (window.__headerNavScriptLoaded) return;
  window.__headerNavScriptLoaded = true;

  const script = document.createElement('script');
  script.src = '/js/header-nav.js';
  script.defer = true;
  script.onload = () => {
    if (window.headerNav_forceUpdate) {
      try { window.headerNav_forceUpdate(true); } catch (e) { /* ignore */ }
    }
  };
  script.onerror = (e) => {
    console.error('Erro ao carregar /js/header-nav.js', e);
  };
  document.head.appendChild(script);
}

/* Attacha eventos do header (mobile menu) */
function attachHeaderEvents() {
  const toggle = document.getElementById('mobile-menu-toggle');
  const mobileMenu = document.getElementById('mobile-menu');
  if (toggle && mobileMenu && !toggle.__eventsAttached) {
    toggle.addEventListener('click', () => {
      mobileMenu.classList.toggle('hidden');
    });
    toggle.__eventsAttached = true;
  }
}

/* Reveal on scroll (fade-in) */
function initRevealOnScroll() {
  // Guard: IntersectionObserver pode não existir em browsers muito antigos
  if (typeof IntersectionObserver === 'undefined') {
    // fallback: show all
    document.querySelectorAll('.fade-in').forEach(el => el.classList.add('show'));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('show');
        // optionally unobserve to improve perf
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  document.querySelectorAll('.fade-in').forEach(el => observer.observe(el));
}

/* Filtros de produtos simples por data-category */
function initProductFilters() {
  const filterButtons = document.querySelectorAll('[data-filter]');
  if (!filterButtons.length) return;
  filterButtons.forEach(btn => {
    if (btn.__eventsAttached) return;
    btn.addEventListener('click', () => {
      const cat = btn.getAttribute('data-filter');
      document.querySelectorAll('.product-card').forEach(card => {
        if (cat === 'all' || card.dataset.category === cat) {
          card.classList.remove('hidden');
        } else {
          card.classList.add('hidden');
        }
      });
      // estado ativo visual
      filterButtons.forEach(b => b.classList.remove('text-[#E10600]','font-semibold'));
      btn.classList.add('text-[#E10600]','font-semibold');
    });
    btn.__eventsAttached = true;
  });
}

/* --- INÍCIO: shockwave suave — DISSIPAÇÃO DISCRETA --- */
(function initExternalWhatsappShockwaveSoft(){
  const BTN_ID = 'whatsapp-float-btn';
  const SHOCK_ID = 'wh-shockwave-external-soft';
  const STYLE_ID = 'wh-shockwave-soft-keyframes';

  function injectKeyframes() {
    if (document.getElementById(STYLE_ID)) return;
    const s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent = `
      @keyframes shockwave-soft {
        0% {
          transform: translate(-50%, -50%) scale(0.55);
          opacity: 0.65;
        }
        100% {
          transform: translate(-50%, -50%) scale(1.9);
          opacity: 0;
        }
      }
    `;
    document.head.appendChild(s);
  }

  function ensureShock() {
    let el = document.getElementById(SHOCK_ID);
    if (el) return el;
    el = document.createElement('div');
    el.id = SHOCK_ID;
    Object.assign(el.style, {
      position: 'fixed',
      left: '0px',
      top: '0px',
      width: '200px',
      height: '200px',
      pointerEvents: 'none',
      borderRadius: '50%',
      transformOrigin: 'center center',
      zIndex: '100000',
      background: 'radial-gradient(circle, rgba(37,211,102,0.85) 0%, rgba(37,211,102,0.45) 35%, rgba(37,211,102,0.12) 65%, rgba(37,211,102,0) 100%)',
      filter: 'blur(4px)',
      boxShadow: '0 6px 16px rgba(37,211,102,0.12)'
    });
    injectKeyframes();
    el.style.animation = 'shockwave-soft 700ms cubic-bezier(.25,.8,.25,1) infinite';
    // small stagger so it looks continuous but not harsh
    el.style.animationDelay = '0s';
    document.body.appendChild(el);
    return el;
  }

  function update(shockEl, btnEl) {
    const r = btnEl.getBoundingClientRect();
    const btnRadius = Math.max(r.width, r.height) / 2;
    const shockDiameter = Math.max(140, Math.round(btnRadius * 2.6));
    shockEl.style.width = shockDiameter + 'px';
    shockEl.style.height = shockDiameter + 'px';

    const cx = Math.round(r.left + r.width / 2);
    const cy = Math.round(r.top + r.height / 2);

    const offsetFraction = 0.06;
    const viewportCenterX = window.innerWidth / 2;
    const viewportCenterY = window.innerHeight / 2;
    const dirX = cx - viewportCenterX;
    const dirY = cy - viewportCenterY;
    const len = Math.max(1, Math.hypot(dirX, dirY));
    const nx = dirX / len;
    const ny = dirY / len;
    const ox = Math.round(cx + nx * btnRadius * offsetFraction);
    const oy = Math.round(cy + ny * btnRadius * offsetFraction);

    shockEl.style.left = ox + 'px';
    shockEl.style.top = oy + 'px';

    shockEl.style.transform = 'translate(-50%, -50%) scale(0.55)';
  }

  function start() {
    const btn = document.getElementById(BTN_ID);
    if (!btn) return;
    const shock = ensureShock();
    update(shock, btn);
    window.addEventListener('resize', () => update(shock, btn));
    window.addEventListener('scroll', () => update(shock, btn), { passive: true });
    const interval = setInterval(() => {
      if (!document.body.contains(btn)) { clearInterval(interval); return; }
      update(shock, btn);
    }, 220);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
    window.addEventListener('load', start);
  } else {
    start();
  }
})();
/* --- FIM: shockwave suave --- */

/* Carousel simple, no dependencies
   This IIFE will initialize only if #banner-carousel exists */
(function initBannerCarousel() {
  function setup(container) {
    const slides = Array.from(container.querySelectorAll('.carousel-slide'));
    if (!slides.length) return;

    const prevBtn = container.querySelector('.carousel-prev');
    const nextBtn = container.querySelector('.carousel-next');
    const indicators = Array.from(container.querySelectorAll('.indicator'));

    let idx = 0;
    let autoplay = true;
    let timer = null;
    const AUTOPLAY_MS = 5000;

    function show(i) {
      slides.forEach((s, si) => {
        if (si === i) {
          s.classList.remove('hidden');
          s.classList.add('active');
          s.setAttribute('aria-hidden', 'false');
        } else {
          s.classList.add('hidden');
          s.classList.remove('active');
          s.setAttribute('aria-hidden', 'true');
        }
      });

      indicators.forEach((dot, di) => {
        dot.classList.toggle('active', di === i);
        dot.classList.toggle('bg-white/60', di !== i);
        dot.setAttribute('aria-selected', di === i ? 'true' : 'false');
        dot.tabIndex = di === i ? 0 : -1;
      });

      idx = i;
    }

    function next() { show((idx + 1) % slides.length); }
    function prev() { show((idx - 1 + slides.length) % slides.length); }

    // indicators click
    indicators.forEach((btn, i) => {
      btn.addEventListener('click', () => { pauseAutoplay(); show(i); });
    });

    // prev/next click
    if (prevBtn) prevBtn.addEventListener('click', () => { pauseAutoplay(); prev(); });
    if (nextBtn) nextBtn.addEventListener('click', () => { pauseAutoplay(); next(); });

    // pause on hover/focus
    container.addEventListener('mouseenter', pauseAutoplay);
    container.addEventListener('mouseleave', resumeAutoplay);
    container.addEventListener('focusin', pauseAutoplay);
    container.addEventListener('focusout', resumeAutoplay);

    function startAutoplay() {
      if (!autoplay) return;
      stopAutoplay();
      timer = setInterval(next, AUTOPLAY_MS);
    }
    function stopAutoplay() { if (timer) { clearInterval(timer); timer = null; } }
    function pauseAutoplay() { autoplay = false; stopAutoplay(); }
    function resumeAutoplay() { autoplay = true; startAutoplay(); }

    // Wire up WhatsApp buttons inside slides to include slide-specific text (if provided)
    container.querySelectorAll('.btn-whatsapp').forEach(btn => {
      if (btn.__whAttached) return;
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const userText = btn.getAttribute('data-wh-text') || 'Olá, quero fazer um pedido!';
        const number = '5511956951213'; // ajuste se precisar
        const url = `https://wa.me/${number}?text=${encodeURIComponent(userText)}`;
        window.open(url, '_blank', 'noopener');
      });
      btn.__whAttached = true;
    });

    // keyboard navigation
    container.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { pauseAutoplay(); prev(); }
      if (e.key === 'ArrowRight') { pauseAutoplay(); next(); }
    });

    // init
    show(0);
    startAutoplay();

    // expose for debugging if needed
    container.__carousel = { show, next, prev, startAutoplay, stopAutoplay };
  }

  function initIfReady() {
    const container = document.getElementById('banner-carousel');
    if (container) {
      setup(container);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initIfReady);
    window.addEventListener('load', initIfReady);
  } else {
    initIfReady();
  }
})();

/* Smooth scroll for internal anchors (optional) */
function initSmoothAnchors() {
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    // guard: avoid overriding links that have custom handlers (we keep default prevent+scroll)
    if (anchor.__smoothAttached) return;
    anchor.addEventListener('click', function (e) {
      const href = this.getAttribute('href');
      if (!href || href === '#') return;
      const target = document.querySelector(href);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
    anchor.__smoothAttached = true;
  });
}

/* Document ready: inject partials and initialize features */
document.addEventListener('DOMContentLoaded', async () => {
  // load header/footer partials (if present in markup)
  if (document.getElementById('site-header')) {
    await loadPartial('/partials/header.html', '#site-header');
  }
  if (document.getElementById('site-footer')) {
    await loadPartial('/partials/footer.html', '#site-footer');
  }

  // initialize UI behaviors
  initRevealOnScroll();
  initProductFilters();
  initSmoothAnchors();

  // Note: carousel and shockwave modules self-initialize if their elements exist.
});