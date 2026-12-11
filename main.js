/* =============================================================
   Lugares Sandwichería — main.js
   Patrón IIFE + <script defer>. El contenido está en el HTML;
   aquí solo se añade interacción.
   ============================================================= */
(function () {
  "use strict";

  var D = window.__BRAND__ || {};
  var ITEMS = D.items || {};
  var COMBO = D.comboPrice || 9;
  var WA = D.whatsapp || "51970565529";

  var $ = function (sel, scope) { return (scope || document).querySelector(sel); };
  var $$ = function (sel, scope) { return Array.prototype.slice.call((scope || document).querySelectorAll(sel)); };
  var reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fineHover = window.matchMedia && matchMedia("(hover: hover) and (pointer: fine)").matches;
  var escHTML = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var soles = function (n) { return "S/ " + n; };

  function safe(fn, name) {
    try { fn(); } catch (e) { if (window.console) console.warn("[" + name + "]", e); }
  }

  /* ---------- Navegación ---------- */
  function initNav() {
    var nav = $("[data-nav]");
    if (!nav) return;
    var onScroll = function () { nav.classList.toggle("is-scrolled", window.scrollY > 24); };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    // Menú móvil
    var burger = $("[data-burger]");
    var menu = $("[data-mobile-menu]");
    if (burger && menu) {
      var setOpen = function (open) {
        burger.setAttribute("aria-expanded", String(open));
        burger.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
        burger.querySelector("use").setAttribute("href", open ? "#i-close" : "#i-menu");
        menu.setAttribute("aria-hidden", String(!open));
        document.documentElement.classList.toggle("menu-open", open);
        if (open) { var first = menu.querySelector("a"); if (first) first.focus({ preventScroll: true }); }
      };
      burger.addEventListener("click", function () {
        setOpen(burger.getAttribute("aria-expanded") !== "true");
      });
      menu.addEventListener("click", function (e) { if (e.target.closest("a")) setOpen(false); });
      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && burger.getAttribute("aria-expanded") === "true") { setOpen(false); burger.focus(); }
      });
      window.addEventListener("resize", function () { if (window.innerWidth >= 960) setOpen(false); });
    }

    // Scroll-spy de los enlaces
    var links = $$(".nav-link");
    var sections = links.map(function (a) { return $(a.getAttribute("href")); }).filter(Boolean);
    if (!sections.length) return;
    var spy = function () {
      var y = window.scrollY + window.innerHeight * 0.35, active = -1;
      sections.forEach(function (s, i) { if (s.offsetTop <= y) active = i; });
      links.forEach(function (a, i) { a.classList.toggle("is-active", i === active); });
    };
    spy();
    window.addEventListener("scroll", spy, { passive: true });
  }

  /* ---------- Anclas con desplazamiento suave nativo ---------- */
  function initAnchors() {
    document.addEventListener("click", function (e) {
      var a = e.target.closest('a[href^="#"]');
      if (!a) return;
      var id = a.getAttribute("href");
      if (!id || id === "#") return;
      var el = document.getElementById(id.slice(1));
      if (!el) return;
      // Si el destino es una pestaña de la carta, actívala primero
      var panel = el.closest('[role="tabpanel"]');
      if (panel && window.__activateTab) window.__activateTab(panel.id);
      var target = panel ? $("#carta") : el;
      e.preventDefault();
      var navH = ($("[data-nav]") || {}).offsetHeight || 72;
      window.scrollTo({
        top: target.getBoundingClientRect().top + window.scrollY - navH - 8,
        behavior: reduced ? "auto" : "smooth"
      });
      if (history.replaceState) history.replaceState(null, "", id);
    });
  }

  /* ---------- Abierto / cerrado (hora de Lima) ---------- */
  function limaNow() {
    var parts = new Intl.DateTimeFormat("en-US", {
      timeZone: D.timezone || "America/Lima", weekday: "short", hour: "numeric", minute: "numeric", hour12: false
    }).formatToParts(new Date());
    var get = function (t) { var p = parts.filter(function (x) { return x.type === t; })[0]; return p ? p.value : ""; };
    var day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
    var h = parseInt(get("hour"), 10) % 24, m = parseInt(get("minute"), 10);
    return { day: day, min: h * 60 + m };
  }
  function fmtTime(min) {
    min = min % 1440;
    var h = Math.floor(min / 60), m = min % 60;
    var suf = h < 12 ? "a.m." : "p.m.";
    var h12 = h % 12 === 0 ? 12 : h % 12;
    return h12 + (m ? ":" + (m < 10 ? "0" : "") + m : "") + " " + suf;
  }
  var DAY_NAMES = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

  function openState() {
    var H = D.hours || {};
    var now = limaNow();
    if (now.day < 0) return null;
    var today = H[now.day], prev = H[(now.day + 6) % 7];
    // ¿Seguimos abiertos desde anoche?
    if (prev && prev[1] > 1440 && now.min < prev[1] - 1440) return { open: true, closes: prev[1] };
    if (today && now.min >= today[0] && now.min < today[1]) return { open: true, closes: today[1] };
    // Próxima apertura
    if (today && now.min < today[0]) return { open: false, when: "hoy", at: today[0] };
    for (var i = 1; i <= 7; i++) {
      var d = (now.day + i) % 7;
      if (H[d]) return { open: false, when: i === 1 ? "mañana" : "el " + DAY_NAMES[d], at: H[d][0] };
    }
    return null;
  }

  function initOpenStatus() {
    var st = openState();
    var nodes = $$("[data-open-status]");
    if (st) {
      var text = st.open
        ? "Abierto ahora · cierra a " + (st.closes % 1440 < 120 ? "la " : "las ") + fmtTime(st.closes)
        : "Cerrado ahora · abre " + st.when + " a " + (st.at < 120 ? "la " : "las ") + fmtTime(st.at);
      nodes.forEach(function (n) {
        n.classList.add(st.open ? "is-open" : "is-closed");
        var t = n.querySelector("[data-open-text]");
        if (t) t.textContent = text;
      });
    }
    // Resaltar la fila de hoy en la tabla de horarios
    var now = limaNow();
    $$(".hours tr[data-days]").forEach(function (tr) {
      if (tr.getAttribute("data-days").split(" ").indexOf(String(now.day)) > -1) tr.classList.add("is-today");
    });
  }

  /* ---------- Pestañas de la carta ---------- */
  function initTabs() {
    var list = $("[data-tabs]");
    if (!list) return;
    var tabs = $$('[role="tab"]', list);
    var ind = $(".tab-indicator", list);
    var panels = tabs.map(function (t) { return document.getElementById(t.getAttribute("aria-controls")); });

    function moveIndicator(tab) {
      if (!ind || !tab) return;
      list.style.setProperty("--ind-w", tab.offsetWidth + "px");
      list.style.setProperty("--ind-x", tab.offsetLeft + "px");
    }
    function activate(tab, focus) {
      tabs.forEach(function (t, i) {
        var on = t === tab;
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
        if (panels[i]) panels[i].hidden = !on;
      });
      moveIndicator(tab);
      if (focus) tab.focus();
      // Mantén la pestaña visible si la barra se desplaza en móvil
      var l = tab.offsetLeft - 12, r = tab.offsetLeft + tab.offsetWidth + 12;
      if (l < list.scrollLeft || r > list.scrollLeft + list.clientWidth) list.scrollTo({ left: l, behavior: "smooth" });
    }
    window.__activateTab = function (panelId) {
      var t = tabs.filter(function (x) { return x.getAttribute("aria-controls") === panelId; })[0];
      if (t) activate(t);
    };

    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () { activate(t); });
      t.addEventListener("keydown", function (e) {
        var k = e.key, n = null;
        if (k === "ArrowRight") n = tabs[(i + 1) % tabs.length];
        else if (k === "ArrowLeft") n = tabs[(i - 1 + tabs.length) % tabs.length];
        else if (k === "Home") n = tabs[0];
        else if (k === "End") n = tabs[tabs.length - 1];
        if (n) { e.preventDefault(); activate(n, true); }
      });
    });

    var initial = tabs[0];
    var hash = (location.hash || "").slice(1);
    tabs.forEach(function (t) { if (t.getAttribute("aria-controls") === hash) initial = t; });
    activate(initial);
    window.addEventListener("resize", function () { moveIndicator($('[aria-selected="true"]', list)); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { moveIndicator($('[aria-selected="true"]', list)); });
  }

  /* ---------- Revelado al hacer scroll ---------- */
  function initReveals() {
    var els = $$("[data-reveal], [data-reveal-mask]");
    if (!("IntersectionObserver" in window)) {
      els.forEach(function (el) { el.classList.add("is-revealed"); });
      document.documentElement.classList.add("reveals-on");
      return;
    }
    // Un elemento recortado al 100 % (clip-path) nunca "intersecta":
    // para las máscaras observamos su contenedor y revelamos la máscara.
    var targets = new Map();
    els.forEach(function (el) {
      var watch = el.hasAttribute("data-reveal-mask") ? (el.parentElement || el) : el;
      if (!targets.has(watch)) targets.set(watch, []);
      targets.get(watch).push(el);
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        (targets.get(e.target) || []).forEach(function (el) { el.classList.add("is-revealed"); });
        io.unobserve(e.target);
      });
    }, { threshold: 0.01, rootMargin: "0px 0px -6% 0px" });
    targets.forEach(function (_, watch) { io.observe(watch); });
    document.documentElement.classList.add("reveals-on");

    // Red de seguridad: a los 6 s, revela lo que esté visible y siga oculto
    setTimeout(function () {
      $$("[data-reveal]:not(.is-revealed), [data-reveal-mask]:not(.is-revealed)").forEach(function (el) {
        if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add("is-revealed");
      });
    }, 6000);
  }

  /* ---------- Tilt suave en las tarjetas de favoritos ---------- */
  function initTilt() {
    if (!fineHover) return;
    $$(".fav-card").forEach(function (card) {
      if (card.dataset.tiltBound) return;
      card.dataset.tiltBound = "1";
      var MAX = 6, tx = 0, ty = 0, cx = 0, cy = 0, raf = null;
      function loop() {
        cx += (tx - cx) * 0.16; cy += (ty - cy) * 0.16;
        card.style.setProperty("--rx", cx.toFixed(2) + "deg");
        card.style.setProperty("--ry", cy.toFixed(2) + "deg");
        raf = (Math.abs(tx - cx) > 0.03 || Math.abs(ty - cy) > 0.03) ? requestAnimationFrame(loop) : null;
      }
      card.addEventListener("mousemove", function (e) {
        var r = card.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        tx = -(py - 0.5) * MAX; ty = (px - 0.5) * MAX;
        card.style.setProperty("--gx", (px * 100).toFixed(1) + "%");
        card.style.setProperty("--gy", (py * 100).toFixed(1) + "%");
        if (!raf) raf = requestAnimationFrame(loop);
      });
      card.addEventListener("mouseout", function (e) {
        if (card.contains(e.relatedTarget)) return;
        tx = 0; ty = 0;
        if (!raf) raf = requestAnimationFrame(loop);
      });
    });
  }

  /* ---------- Contadores ---------- */
  function initCountUp() {
    var els = $$("[data-count-to]");
    if (!els.length || !("IntersectionObserver" in window)) return;
    var run = function (el) {
      var target = parseFloat(el.getAttribute("data-count-to"));
      var dec = (el.getAttribute("data-count-to").split(".")[1] || "").length;
      var t0 = null, dur = 1400;
      var step = function (t) {
        if (!t0) t0 = t;
        var p = Math.min(1, (t - t0) / dur);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent = (target * eased).toFixed(dec);
        if (p < 1) requestAnimationFrame(step); else el.textContent = target.toFixed(dec);
      };
      requestAnimationFrame(step);
    };
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { run(e.target); io.unobserve(e.target); } });
    }, { threshold: 0.5 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------- Movimiento con GSAP (hero + sello) ---------- */
  function initHeroMotion() {
    var gsap = window.gsap, ST = window.ScrollTrigger;
    if (!gsap || !ST) return;
    gsap.registerPlugin(ST);
    var img = $(".hero-frame img");
    if (img) {
      gsap.fromTo(img, { yPercent: 0, scale: 1.06 }, {
        yPercent: reduced ? 3 : 8, scale: 1.12, ease: "none",
        scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true }
      });
    }
    // El sello "rueda" con el scroll, además de su giro lento en CSS
    $$("[data-seal]").forEach(function (seal) {
      var roll = seal.querySelector("[data-seal-roll]");
      if (!roll) return;
      gsap.fromTo(roll, { rotation: 0 }, {
        rotation: 220, ease: "none",
        scrollTrigger: { trigger: seal, start: "top bottom", end: "bottom top", scrub: 0.6 }
      });
    });
  }

  /* ---------- Pedido (carrito) por WhatsApp ---------- */
  function initCart() {
    var KEY = "lugares-pedido-v1";
    var drawer = $("[data-cart]");
    if (!drawer) return;
    var fab = $("[data-cart-open]"), scrim = $(".cart-scrim");
    var listEl = $("[data-cart-list]"), emptyEl = $("[data-cart-empty]");
    var optsEl = $("[data-cart-options]"), footEl = $("[data-cart-foot]");
    var totalEl = $("[data-cart-total]"), totalFab = $("[data-cart-total-fab]"), countEl = $("[data-cart-count]");
    var sendEl = $("[data-cart-send]"), nameEl = $("[data-cart-name]"), noteEl = $("[data-cart-note]");
    var toast = $("[data-toast]");
    var lastFocus = null, toastTimer = null;
    var dirEl = $("[data-cart-dir]");
    var upsellBox = $("[data-cart-upsell]"), upsellList = $("[data-cart-upsell-list]");
    /* Lo que más se suma sin pensarlo: papas, limonada de hierba luisa, un topping o camote */
    var UPSELL = ["papas-junior", "limonada-hl", "topping", "camote", "papas-grande", "gaseosa"];
    var sticky = $("[data-wa-sticky]"), pastHero = false;
    var modeNow = function () { return (drawer.querySelector('input[name="modo"]:checked') || {}).value || "Recojo en el local"; };

    var cart = [];
    try { cart = JSON.parse(localStorage.getItem(KEY) || "[]").filter(function (l) { return ITEMS[l.id] && l.qty > 0; }); } catch (_) { cart = []; }
    var persist = function () { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (_) {} };

    var unit = function (l) { return ITEMS[l.id].price + (l.combo ? COMBO : 0); };
    var total = function () { return cart.reduce(function (s, l) { return s + unit(l) * l.qty; }, 0); };
    var count = function () { return cart.reduce(function (s, l) { return s + l.qty; }, 0); };
    var lineName = function (l) { return ITEMS[l.id].name + (l.combo ? " (combo)" : ""); };
    var find = function (id, combo) { return cart.filter(function (l) { return l.id === id && !!l.combo === !!combo; })[0]; };

    function add(id, combo) {
      if (!ITEMS[id]) return;
      var l = find(id, combo);
      if (l) l.qty += 1; else cart.push({ id: id, qty: 1, combo: !!combo });
      persist(); render();
      showToast(ITEMS[id].name + (combo ? " en combo" : "") + " agregado");
      if (fab) { fab.classList.remove("is-bump"); void fab.offsetWidth; fab.classList.add("is-bump"); }
    }

    function waText() {
      var mode = modeNow();
      var delivery = /delivery/i.test(mode);
      var lines = ["Hola Lugares, quiero hacer este pedido:", ""];
      cart.forEach(function (l) {
        lines.push("• " + l.qty + "× " + lineName(l) + " — " + soles(unit(l) * l.qty));
      });
      if (cart.some(function (l) { return l.combo; })) lines.push("  (combo = " + (D.comboLabel || "papas nativas + limonada") + ")");
      lines.push("", "Total: " + soles(total()));
      if (delivery) {
        lines.push("Entrega: delivery");
        lines.push("Dirección: " + (dirEl && dirEl.value.trim() ? dirEl.value.trim() : "les comparto mi ubicación por aquí"));
      } else {
        lines.push("Entrega: recojo en el local (Av. Ernesto Diez Canseco 347)");
      }
      if (nameEl && nameEl.value.trim()) lines.push("A nombre de: " + nameEl.value.trim());
      if (noteEl && noteEl.value.trim()) lines.push("Indicaciones: " + noteEl.value.trim());
      lines.push("", delivery ? "¿Me confirman el costo del delivery y la hora de llegada?" : "¿En cuánto tiempo estaría listo para recoger?");
      return lines.join("\n");
    }

    function renderUpsell() {
      if (!upsellBox || !upsellList) return;
      var inCart = {};
      cart.forEach(function (l) { inCart[l.id] = true; });
      /* Si ya hay un combo, las papas junior vienen incluidas: no se ofrecen otra vez */
      if (cart.some(function (l) { return l.combo; })) inCart["papas-junior"] = true;
      var picks = UPSELL.filter(function (id) { return ITEMS[id] && !inCart[id]; }).slice(0, 4);
      upsellBox.hidden = !cart.length || !picks.length;
      upsellList.innerHTML = picks.map(function (id) {
        var it = ITEMS[id];
        return '<button type="button" class="upsell-chip" data-add="' + id + '"><strong>+ ' + escHTML(it.name) + "</strong><small>" + (id === "topping" ? "+" : "") + soles(it.price) + "</small></button>";
      }).join("");
    }

    function syncChrome() {
      var delivery = /delivery/i.test(modeNow());
      $$("[data-only-delivery]", drawer).forEach(function (el) { el.hidden = !delivery; });
      document.documentElement.classList.toggle("has-cart", count() > 0);
      if (sticky) sticky.hidden = !(pastHero && count() === 0);
    }
    function updateSend() {
      if (sendEl) sendEl.href = "https://wa.me/" + WA + "?text=" + encodeURIComponent(waText());
    }

    function render() {
      var n = count(), t = total();
      if (countEl) countEl.textContent = n;
      if (totalFab) totalFab.textContent = soles(t);
      if (totalEl) totalEl.textContent = soles(t);
      if (fab) {
        fab.hidden = n === 0;
        fab.setAttribute("aria-label", "Ver tu pedido: " + n + (n === 1 ? " producto" : " productos") + ", " + soles(t));
      }
      if (emptyEl) emptyEl.hidden = n > 0;
      if (optsEl) optsEl.hidden = n === 0;
      if (footEl) footEl.hidden = n === 0;
      if (listEl) {
        listEl.innerHTML = cart.map(function (l, i) {
          var it = ITEMS[l.id];
          return '<li class="cart-line">' +
            '<p class="cart-line-name">' + escHTML(it.name) + "</p>" +
            '<p class="cart-line-price">' + soles(unit(l) * l.qty) + "</p>" +
            '<div class="cart-line-meta">' +
              '<div class="qty" role="group" aria-label="Cantidad de ' + escHTML(it.name) + '">' +
                '<button type="button" data-qty="-1" data-line="' + i + '" aria-label="Quitar uno"><svg class="icon" aria-hidden="true"><use href="#i-minus"/></svg></button>' +
                "<output>" + l.qty + "</output>" +
                '<button type="button" data-qty="1" data-line="' + i + '" aria-label="Agregar uno"><svg class="icon" aria-hidden="true"><use href="#i-plus"/></svg></button>' +
              "</div>" +
              (it.sandwich
                ? '<label class="combo-toggle"><input type="checkbox" data-combo-line="' + i + '"' + (l.combo ? " checked" : "") + "> Hazlo combo (+S/ " + COMBO + ")</label>"
                : "") +
            "</div>" +
          "</li>";
        }).join("");
      }
      renderUpsell();
      syncChrome();
      updateSend();
    }

    function showToast(msg) {
      if (!toast) return;
      toast.textContent = msg;
      toast.classList.add("is-visible");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { toast.classList.remove("is-visible"); }, 1800);
    }

    function open() {
      lastFocus = document.activeElement;
      drawer.setAttribute("aria-hidden", "false");
      if (scrim) { scrim.hidden = false; requestAnimationFrame(function () { scrim.classList.add("is-visible"); }); }
      document.documentElement.classList.add("cart-open");
      var c = drawer.querySelector(".cart-close"); if (c) setTimeout(function () { c.focus(); }, 60);
    }
    function close() {
      drawer.setAttribute("aria-hidden", "true");
      if (scrim) { scrim.classList.remove("is-visible"); setTimeout(function () { scrim.hidden = true; }, 400); }
      document.documentElement.classList.remove("cart-open");
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    // Botones "Agregar"
    document.addEventListener("click", function (e) {
      var b = e.target.closest("[data-add]");
      if (!b) return;
      add(b.getAttribute("data-add"), b.hasAttribute("data-combo"));
      b.classList.add("is-added");
      var label = b.querySelector("span");
      var prev = label ? label.textContent : null;
      if (label) label.textContent = "Agregado";
      setTimeout(function () { b.classList.remove("is-added"); if (label && prev) label.textContent = prev; }, 1300);
    });

    if (fab) fab.addEventListener("click", open);
    $$("[data-cart-close]").forEach(function (el) { el.addEventListener("click", close); });
    document.addEventListener("keydown", function (e) {
      if (drawer.getAttribute("aria-hidden") === "true") return;
      if (e.key === "Escape") { close(); return; }
      if (e.key === "Tab") {
        var f = $$('button, a[href], input, textarea, [tabindex]:not([tabindex="-1"])', drawer).filter(function (x) { return !x.closest("[hidden]"); });
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    drawer.addEventListener("click", function (e) {
      var q = e.target.closest("[data-qty]");
      if (q) {
        var i = +q.getAttribute("data-line"), l = cart[i];
        if (!l) return;
        l.qty += +q.getAttribute("data-qty");
        if (l.qty <= 0) cart.splice(i, 1);
        persist(); render();
        if (!cart.length) { var c = drawer.querySelector(".cart-close"); if (c) c.focus(); }
      }
      if (e.target.closest("[data-cart-clear]")) { cart = []; persist(); render(); }
    });
    drawer.addEventListener("change", function (e) {
      var cb = e.target.closest("[data-combo-line]");
      if (cb) {
        var i = +cb.getAttribute("data-combo-line"), l = cart[i];
        if (!l) return;
        var other = find(l.id, cb.checked);
        if (other && other !== l) { other.qty += l.qty; cart.splice(i, 1); } else { l.combo = cb.checked; }
        persist(); render();
        return;
      }
      syncChrome();
      updateSend();
    });
    drawer.addEventListener("input", updateSend);

    var heroActions = $(".hero-actions");
    if (sticky && heroActions && "IntersectionObserver" in window) {
      new IntersectionObserver(function (es) {
        pastHero = !es[0].isIntersecting && es[0].boundingClientRect.top < 0;
        syncChrome();
      }).observe(heroActions);
    }

    render();
  }

  /* ---------- Arranque ---------- */
  function boot() {
    safe(initNav, "initNav");
    safe(initAnchors, "initAnchors");
    safe(initOpenStatus, "initOpenStatus");
    safe(initTabs, "initTabs");
    safe(initReveals, "initReveals");
    safe(initTilt, "initTilt");
    safe(initCountUp, "initCountUp");
    safe(initCart, "initCart");
    if (window.gsap && window.ScrollTrigger) safe(initHeroMotion, "initHeroMotion");
    document.documentElement.classList.add("is-ready");
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
