// public/js/header-nav.js
// Versão defensiva + debug:
// - protege cliques do menu (captura) e força navegação limpa (preserva Ctrl/Cmd/middle-click).
// - reaplica highlight ativo com MutationObserver.
// - monkeypatch para logar quando URL.createObjectURL é chamado e quando anchors recebem href=blob:/data: ou atributo download.
//
// - Instale este arquivo em public/js e garanta apenas uma inclusão no header:
//   <script src="/js/header-nav.js" defer></script>

if (!window.__fourHeaderInit) {
  window.__fourHeaderInit = true;

  (function () {
    const GOLD = '#FFD700';
    const RETRIES = 8;
    const RETRY_DELAY = 120;

    /* ========== utilitários ========== */
    function normalizePath(p) { return (p || '').replace(/\/+$/, '') || '/'; }
    function basename(p) { const parts = p.split('/'); return parts[parts.length - 1] || '/'; }

    /* ========== destaque ativo (1 só) ========== */
    function clearAll(links) {
      links.forEach(a => {
        a.removeAttribute('aria-current');
        a.classList.remove('active');
        a.style.removeProperty('color');
        a.style.removeProperty('font-weight');
      });
    }
    function applyHighlight(a) {
      if (!a) return;
      a.setAttribute('aria-current', 'page');
      a.classList.add('active');
      a.style.setProperty('color', GOLD, 'important');
      a.style.setProperty('font-weight', '800', 'important');
    }

    function scoreMatch(linkPath, linkHash, curPath, curHash, linkBase, curBase) {
      if (linkPath === curPath && linkHash && linkHash === curHash) return 100;
      if (linkPath === curPath) return 80;
      if (linkBase && curBase && linkBase === curBase) return 60;
      if (linkHash && linkHash === curHash) return 50;
      if (linkHash && !linkPath.includes('/') && linkHash === curHash) return 40;
      return 0;
    }

    function updateActive(debug) {
      const links = Array.from(document.querySelectorAll('.nav-link'));
      if (debug) console.log('header-nav: links count', links.length);
      if (links.length === 0) return;

      const currentPath = normalizePath(location.pathname);
      const currentBasename = basename(currentPath);
      const currentHash = location.hash || '';

      if (debug) console.log('header-nav: currentPath=', currentPath, 'hash=', currentHash);

      clearAll(links);

      let best = null;
      let bestScore = -1;

      links.forEach(a => {
        const href = a.getAttribute('href') || '';
        let linkUrl;
        try { linkUrl = new URL(href, location.origin); }
        catch (e) { linkUrl = new URL(location.origin + location.pathname + href); }
        const linkPath = normalizePath(linkUrl.pathname);
        const linkHash = linkUrl.hash || '';
        const linkBasename = basename(linkPath);

        const score = scoreMatch(linkPath, linkHash, currentPath, currentHash, linkBasename, currentBasename);

        if (debug) {
          console.log('header-nav: candidate', a.textContent.trim(), { href, linkPath, linkHash, linkBasename, score });
        }

        if (score > bestScore) {
          bestScore = score;
          best = a;
        }
      });

      if (best && bestScore > 0) {
        applyHighlight(best);
        if (debug) console.log('header-nav: applied active to', best.textContent.trim(), 'score=', bestScore);
      } else if (debug) {
        console.log('header-nav: no suitable active link found (bestScore=', bestScore, ')');
      }
    }

    /* ========== proteção de clique do menu (capture) ========== */
    // handler que bloqueia handlers posteriores potencialmente problemáticos,
    // mas preserva Ctrl/Cmd/middle/shift -> permite abrir em nova aba ou comportamento esperado.
    function protectMenuClicks() {
      document.addEventListener('click', function (ev) {
        // procura o <a class="nav-link"> mais próximo do alvo
        let el = ev.target;
        while (el && el !== document) {
          if (el.matches && el.matches('a.nav-link')) break;
          el = el.parentNode;
        }
        if (!el || el === document) return; // não é clique em menu

        // Se for clique que abre em nova aba/janela (middle/cmd/ctrl/shift/alt), não interferir:
        if (ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) {
          return; // deixa o navegador/processamento normal
        }

        // Protege: evita handlers posteriores que possam criar blobs/downloads estranhos
        try {
          ev.stopImmediatePropagation();
        } catch (e) { /* ignore */ }
        ev.preventDefault();

        const href = el.getAttribute('href') || '';
        if (!href) return;

        // Force navigation in a reliable way
        // use assign para manter histórico
        window.location.assign(href);
      }, { capture: true, passive: false });
    }

    /* ========== monkeypatch para detectar criação de blobs/downloads ========== */
    function installDebugHooks() {
      // patch URL.createObjectURL
      try {
        if (!window.__createObjectURL_patched) {
          const origCreate = URL.createObjectURL;
          URL.createObjectURL = function (blob) {
            console.group('DEVLOG: URL.createObjectURL called');
            console.trace();
            console.log('blob:', blob);
            console.groupEnd();
            return origCreate.apply(this, arguments);
          };
          window.__createObjectURL_patched = true;
          console.log('header-nav: createObjectURL monkeypatched for debug');
        }
      } catch (e) {
        console.warn('header-nav: could not patch URL.createObjectURL', e);
      }

      // patch anchors setAttribute to detect download or blob href set
      try {
        if (!window.__anchor_setattr_patched) {
          const origSet = HTMLAnchorElement.prototype.setAttribute;
          HTMLAnchorElement.prototype.setAttribute = function (name, val) {
            if (name === 'href' && typeof val === 'string' && (val.startsWith('blob:') || val.startsWith('data:'))) {
              console.group('DEVLOG: anchor href set to blob/data');
              console.trace();
              console.log('element:', this, 'val:', val);
              console.groupEnd();
            }
            if (name === 'download') {
              console.group('DEVLOG: anchor download set');
              console.trace();
              console.log('element:', this, 'download value:', val);
              console.groupEnd();
            }
            return origSet.apply(this, arguments);
          };
          window.__anchor_setattr_patched = true;
          console.log('header-nav: anchor.setAttribute monkeypatched for debug');
        }
      } catch (e) {
        console.warn('header-nav: could not patch anchor.setAttribute', e);
      }
    }

    /* ========== observe para re-renders do menu ========== */
    function observeNav() {
      const container = document.querySelector('.nav-list') || document.querySelector('nav');
      if (!container) return null;
      const mo = new MutationObserver(() => {
        // pequeno delay para permitir framework terminar o render
        setTimeout(() => updateActive(false), 50);
      });
      mo.observe(container, { childList: true, subtree: true, attributes: true });
      return mo;
    }

    /* ========== hook history para SPAs ========== */
    function hookHistory() {
      const origPush = history.pushState;
      history.pushState = function () {
        origPush.apply(this, arguments);
        setTimeout(() => updateActive(false), 0);
      };
      const origReplace = history.replaceState;
      history.replaceState = function () {
        origReplace.apply(this, arguments);
        setTimeout(() => updateActive(false), 0);
      };
      window.addEventListener('popstate', () => updateActive(false));
      window.addEventListener('hashchange', () => updateActive(false));
      window.addEventListener('load', () => updateActive(false));
      document.addEventListener('DOMContentLoaded', () => updateActive(false));
    }

    /* ========== inic. ========== */
    function init() {
      installDebugHooks();
      protectMenuClicks();

      // tentativas caso nav-links apareçam depois
      let tries = 0;
      (function tryNow() {
        tries++;
        if (document.querySelectorAll('.nav-link').length > 0) {
          updateActive(true);
          observeNav();
        } else if (tries < RETRIES) {
          setTimeout(tryNow, RETRY_DELAY);
        } else {
          console.warn('header-nav: nenhuma .nav-link encontrada após retries');
          observeNav();
        }
      })();

      hookHistory();

      // expose manual trigger
      window.headerNav_forceUpdate = function (debug) { updateActive(Boolean(debug)); };
      console.log('header-nav: initialized');
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  })();
}