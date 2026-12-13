// Navegación: al ir hacia delante la página empieza arriba; al volver atrás
// (con el botón "Volver" o con la flecha del navegador) recupera el punto donde estabas.
(function () {
  var KEY = 'pos:' + location.pathname;
  function get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }
  function del(k) { try { sessionStorage.removeItem(k); } catch (e) {} }
  try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (e) {}

  function save() { set(KEY, String(window.scrollY || window.pageYOffset || 0)); }
  var t;
  window.addEventListener('scroll', function () { clearTimeout(t); t = setTimeout(save, 120); }, { passive: true });
  window.addEventListener('pagehide', save);

  var nav = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0]) || {};
  var goingBack = nav.type === 'back_forward' || get('volver') === '1';
  del('volver');

  function apply() {
    if (location.hash) return;
    var y = goingBack ? parseInt(get(KEY) || '0', 10) : 0;
    window.scrollTo({ top: y, left: 0, behavior: 'instant' });
  }
  apply();
  document.addEventListener('DOMContentLoaded', apply);
  window.addEventListener('load', function () { if (goingBack) apply(); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) { goingBack = true; apply(); } });

  // Botón "Volver"
  Array.prototype.forEach.call(document.querySelectorAll('[data-back]'), function (a) {
    a.addEventListener('click', function (e) {
      save();
      set('volver', '1');
      var ref = null;
      try { ref = document.referrer ? new URL(document.referrer) : null; } catch (err) {}
      if (ref && ref.host === location.host && history.length > 1) { e.preventDefault(); history.back(); }
    });
  });
})();



// Downtown Life VIP — menú móvil y visor de fotos
(function () {
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('main-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });
  }

  var links = Array.prototype.slice.call(document.querySelectorAll('[data-lightbox]'));
  if (!links.length) return;
  var box = document.createElement('div');
  box.className = 'lightbox';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', 'Fotos del apartamento');
  box.innerHTML = '<button class="lb-close" type="button">Cerrar ✕</button>' +
    '<button class="lb-prev" type="button" aria-label="Foto anterior">‹</button>' +
    '<img alt="">' +
    '<button class="lb-next" type="button" aria-label="Foto siguiente">›</button>' +
    '<div class="lb-count"></div>';
  document.body.appendChild(box);
  var img = box.querySelector('img'), count = box.querySelector('.lb-count'), cur = 0, last = null;

  function show(i) {
    cur = (i + links.length) % links.length;
    img.src = links[cur].getAttribute('href');
    img.alt = (links[cur].querySelector('img') || {}).alt || '';
    count.textContent = (cur + 1) + ' / ' + links.length;
    box.classList.add('open');
  }
  function close() { box.classList.remove('open'); if (last) last.focus(); }

  links.forEach(function (a, i) {
    a.addEventListener('click', function (e) { e.preventDefault(); last = a; show(i); box.querySelector('.lb-close').focus(); });
  });
  box.querySelector('.lb-close').addEventListener('click', close);
  box.querySelector('.lb-prev').addEventListener('click', function (e) { e.stopPropagation(); show(cur - 1); });
  box.querySelector('.lb-next').addEventListener('click', function (e) { e.stopPropagation(); show(cur + 1); });
  box.addEventListener('click', function (e) { if (e.target === box) close(); });
  document.addEventListener('keydown', function (e) {
    if (!box.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowRight') show(cur + 1);
    if (e.key === 'ArrowLeft') show(cur - 1);
  });
})();

// WhatsApp: en móvil abre la app; en ordenador muestra un código QR para escanear con el móvil
(function () {
  var modal = document.getElementById('wa-modal');
  if (!modal) return;
  var isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
    (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
  if (isMobile) return;
  var last = null;
  function close() { modal.hidden = true; if (last) last.focus(); }
  Array.prototype.forEach.call(document.querySelectorAll('[data-wa]'), function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault(); last = a; modal.hidden = false;
      modal.querySelector('.wa-modal-x').focus();
    });
  });
  modal.querySelector('.wa-modal-x').addEventListener('click', close);
  modal.addEventListener('click', function (e) { if (e.target === modal) close(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !modal.hidden) close(); });
})();



// Portada: las fotos cambian solas en orden aleatorio cada 6 segundos (fundido suave)
(function () {
  var box = document.querySelector('[data-slideshow]');
  if (!box) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var imgs = Array.prototype.slice.call(box.querySelectorAll('img'));
  if (imgs.length < 2) return;
  function load(im) {
    if (im.dataset.src) {
      if (im.dataset.srcset) im.srcset = im.dataset.srcset;
      im.src = im.dataset.src;
      im.removeAttribute('data-src'); im.removeAttribute('data-srcset');
    }
  }
  var current = 0, order = [];
  function shuffle() {
    order = imgs.map(function (_, i) { return i; }).filter(function (i) { return i !== current; });
    for (var i = order.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = order[i]; order[i] = order[j]; order[j] = t; }
  }
  function next() {
    if (!order.length) shuffle();
    var n = order.shift(), im = imgs[n];
    load(im);
    var show = function () {
      imgs[current].classList.remove('is-active'); im.classList.add('is-active'); current = n;
      if (order.length) load(imgs[order[0]]);
    };
    if (im.complete && im.naturalWidth) show(); else im.addEventListener('load', show, { once: true });
  }
  window.addEventListener('load', function () {
    shuffle(); load(imgs[order[0]]);
    setInterval(function () { if (!document.hidden) next(); }, 6000);
  });
})();

// Botón "Compartir": en el móvil abre el menú de compartir del teléfono (como TikTok);
// si no está disponible, muestra opciones (WhatsApp, Facebook, Telegram, X y copiar enlace).
(function () {
  var box = document.querySelector('[data-share]');
  if (!box) return;
  var d = box.dataset, btn = box.querySelector('[data-share-btn]'), menu = box.querySelector('.share-menu');
  function toggle(open) { menu.hidden = !open; btn.setAttribute('aria-expanded', String(open)); }
  btn.addEventListener('click', function () {
    if (navigator.share) {
      navigator.share({ title: d.title, url: d.url }).catch(function (err) {
        if (!err || err.name !== 'AbortError') toggle(menu.hidden);
      });
    } else { toggle(menu.hidden); }
  });
  document.addEventListener('click', function (e) { if (!box.contains(e.target)) toggle(false); });
  box.querySelector('[data-share-copy]').addEventListener('click', function () {
    var sp = this.querySelector('span'), old = sp.textContent;
    var ok = function () { sp.textContent = d.copied; setTimeout(function () { sp.textContent = old; }, 2000); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(d.url).then(ok, function () { window.prompt('', d.url); });
    } else { window.prompt('', d.url); }
  });
})();

// Comodidades: se muestran plegadas y se abren con un botón
(function () {
  var w = document.querySelector('[data-collapse]');
  if (!w) return;
  var b = w.querySelector('[data-collapse-btn]'), label = b.textContent;
  b.addEventListener('click', function () {
    var open = w.classList.toggle('is-collapsed') === false;
    b.setAttribute('aria-expanded', String(open));
    b.textContent = open ? 'Ver menos' : label;
    if (!open) w.scrollIntoView({ block: 'start' });
  });
})();

// Medición: aviso de cookies + Google Analytics 4 y/o Píxel de Meta. Solo actúa si hay algún ID configurado.
// Nada se carga hasta que la persona pulsa "Aceptar". Cada clic en un botón de Airbnb se mide como
// "click_reservar" (GA4) y "Lead" (Meta), con la página desde la que se hizo, para saber qué canal convierte.
(function () {
  var pid = window.DLV_PIXEL, ga = window.DLV_GA4, aw = window.DLV_ADS, awConv = window.DLV_ADS_CONV, cl = window.DLV_CLARITY;
  if (!pid && !ga && !aw && !cl) return;
  var bar = document.getElementById('cookie-bar');
  var KEY = 'dlv-consent';
  function get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function set(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  var loaded = false;
  function load() {
    if (loaded) return; loaded = true;
    if (ga || aw) {
      var s = document.createElement('script'); s.async = true;
      s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(ga || aw);
      document.head.appendChild(s);
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      if (ga) window.gtag('config', ga);
      if (aw) window.gtag('config', aw);
    }
    if (cl) {
      (function (c, l, a, r, i, t, y) {
        c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
        t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + encodeURIComponent(i);
        y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
      })(window, document, 'clarity', 'script', cl);
      window.clarity('consent');  // solo llegamos aquí si la persona aceptó las cookies
    }
    if (pid) {
      !function (f, b, e, v, n, t, s) {
        if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
        if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
        t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
      }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
      window.fbq('init', pid);
      window.fbq('track', 'PageView');
    }
  }
  function showBar() { if (bar) bar.hidden = false; }
  function hideBar() { if (bar) bar.hidden = true; }

  var c = get();
  if (c === 'yes') load(); else if (c !== 'no') showBar();

  if (bar) Array.prototype.forEach.call(bar.querySelectorAll('[data-consent]'), function (b) {
    b.addEventListener('click', function () {
      var v = b.getAttribute('data-consent'); set(v); hideBar();
      if (v === 'yes') load();
    });
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-cookie-settings]'), function (b) {
    b.addEventListener('click', function () { showBar(); });
  });

  // Clics en "Reservar en Airbnb"
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="airbnb."]');
    if (!a || !loaded) return;
    if (window.gtag) window.gtag('event', 'click_reservar', { pagina: location.pathname, link_url: a.href, transport_type: 'beacon' });
    if (window.gtag && awConv) window.gtag('event', 'conversion', { send_to: awConv, value: 1.0, currency: 'EUR', transport_type: 'beacon' });
    if (window.fbq) window.fbq('track', 'Lead', { content_name: 'Reservar en Airbnb', content_category: location.pathname });
  }, true);

  // Clics en "Escríbenos por WhatsApp"
  document.addEventListener('click', function (e) {
    var n = e.target.closest && e.target.closest('a.wa-naviera');
    if (n) { if (loaded && window.gtag) window.gtag('event', 'click_naviera', { pagina: location.pathname, link_url: n.href, transport_type: 'beacon' }); return; }
    var a = e.target.closest && e.target.closest('a[href*="wa.me/"]');
    if (!a || !loaded || /[?&]text=/.test(a.href)) return; // los botones de "compartir por WhatsApp" no cuentan
    if (window.gtag) window.gtag('event', 'click_whatsapp', { pagina: location.pathname, link_url: a.href, transport_type: 'beacon' });
    if (window.fbq) window.fbq('track', 'Contact', { content_category: location.pathname });
  }, true);
})();

// Buscador de fechas: abre Airbnb con las fechas y viajeros ya puestos (mínimo 2 noches).
(function () {
  function iso(d) { return d.toISOString().slice(0, 10); }
  function add(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  Array.prototype.forEach.call(document.querySelectorAll('form.date-picker'), function (f) {
    var ci = f.elements.check_in, co = f.elements.check_out, note = f.querySelector('.dp-note'), base = note.textContent;
    var today = new Date(); today.setHours(12, 0, 0, 0);
    ci.min = iso(today); co.min = iso(add(today, 2));
    ci.addEventListener('change', function () {
      if (!ci.value) return;
      var m = add(new Date(ci.value + 'T12:00:00'), 2); co.min = iso(m);
      if (!co.value || co.value < co.min) co.value = iso(m);
      note.classList.remove('is-error'); note.textContent = base;
    });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!ci.value || !co.value || co.value < iso(add(new Date(ci.value + 'T12:00:00'), 2))) {
        note.textContent = f.getAttribute('data-err'); note.classList.add('is-error'); (ci.value ? co : ci).focus(); return;
      }
      var url = f.getAttribute('data-airbnb') + '?check_in=' + ci.value + '&check_out=' + co.value + '&adults=' + f.elements.adults.value;
      var w = window.open(url, '_blank', 'noopener');
      if (!w) {  // si el navegador bloquea la ventana nueva, dejamos el enlace a mano
        note.classList.remove('is-error');
        note.innerHTML = '<a href="' + url + '" target="_blank" rel="noopener"><strong>' + (document.documentElement.lang === 'en' ? 'Open Airbnb with your dates →' : 'Abrir Airbnb con tus fechas →') + '</strong></a>';
      }
      var where = f.getAttribute('data-where');
      if (window.gtag) window.gtag('event', 'click_reservar', { pagina: location.pathname, buscador: where, link_url: url, transport_type: 'beacon' });
      if (window.fbq) window.fbq('track', 'Lead', { content_name: 'Buscador de fechas', content_category: location.pathname });
    });
  });
})();
