"use strict";
/* =========================================================
   Servicios Especiales Térmicos · «El pulso térmico»
   Un solo bucle rAF: lee geometría → escribe variables CSS.
   Todo es progresivo: sin JS (o sin CDN) la página se ve completa.
   ========================================================= */

/* ÚNICO lugar donde vive el número de WhatsApp (formato 52 + 10 dígitos) */
const WHATSAPP_NUMBER = "525551369386";

(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const rand = (a, b) => a + Math.random() * (b - a);

  /* Interruptores de efectos: solo se activan cuando este script corre */
  if (!reduce) root.classList.add("pin-on", "ring-on", "rv");

  /* ---------- WhatsApp ---------- */
  const waUrl = (msg) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
  function initWA() {
    const ok = Boolean(WHATSAPP_NUMBER);
    $$("[data-wa]").forEach((a) => {
      if (!ok) { a.hidden = true; return; }
      a.href = waUrl(a.dataset.msg || "Hola, quiero información sobre sus servicios");
      a.target = "_blank";
      a.rel = "noopener";
    });
    if (!ok) {
      const send = $("#fsend"); if (send) send.hidden = true;
      const note = $(".fnote"); if (note) note.hidden = true;
      return;
    }
    const wa = $(".wa-float");
    if (wa) setTimeout(() => {
      wa.classList.add("show-label");
      setTimeout(() => wa.classList.remove("show-label"), 4200);
    }, 6000);
  }

  /* ---------- Cargador ---------- */
  const markReady = () => root.classList.add("ready");
  function initLoader() {
    const ld = $("#loader");
    if (!ld) { markReady(); return; }
    const temp = $("#ld-temp"), ring = $("#ld-ring");
    const dur = reduce ? 250 : 1500;
    const t0 = performance.now();
    let opened = false;
    const open = () => {
      if (opened) return; opened = true;
      ld.classList.add("open");
      markReady();
      setTimeout(() => ld.remove(), 800);
    };
    const step = (now) => {
      if (opened) return;
      const p = clamp((now - t0) / dur);
      const e = 1 - Math.pow(1 - p, 3);
      if (temp) temp.textContent = Math.round(38 - 34 * e);
      if (ring) ring.style.strokeDashoffset = String(377 * (1 - e));
      if (p < 1) requestAnimationFrame(step); else open();
    };
    requestAnimationFrame(step);
    setTimeout(open, 2000);
  }

  /* ---------- Reveal (IntersectionObserver + respaldo por geometría) ---------- */
  const revealEls = $$(".reveal");
  let pendingReveal = revealEls.slice();
  const show = (el) => el.classList.add("in");
  let io = null;
  if ("IntersectionObserver" in window) {
    io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } }), { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    revealEls.forEach((el) => io.observe(el));
  }
  function sweepReveal() {
    if (!pendingReveal.length) return;
    const vh = innerHeight;
    pendingReveal = pendingReveal.filter((el) => {
      if (el.classList.contains("in")) return false;
      const r = el.getBoundingClientRect();
      if (r.top < vh * 0.98 && r.bottom > 0) { show(el); return false; }
      return true;
    });
  }

  /* ---------- Ticks del manómetro ---------- */
  function buildTicks() {
    const g = $("#ticksA"); if (!g) return;
    const ns = "http://www.w3.org/2000/svg";
    for (let i = 0; i <= 120; i++) {
      const a = (-135 + (i * 270) / 120) * Math.PI / 180;
      const major = i % 15 === 0;
      const r1 = 198, r2 = major ? 186 : 192;
      const ln = document.createElementNS(ns, "line");
      ln.setAttribute("x1", (200 + r1 * Math.sin(a)).toFixed(2));
      ln.setAttribute("y1", (200 - r1 * Math.cos(a)).toFixed(2));
      ln.setAttribute("x2", (200 + r2 * Math.sin(a)).toFixed(2));
      ln.setAttribute("y2", (200 - r2 * Math.cos(a)).toFixed(2));
      ln.setAttribute("stroke", i > 90 ? "#E2762D" : major ? "#35466B" : "rgba(53,70,107,.45)");
      ln.setAttribute("stroke-width", major ? "2" : "1");
      g.appendChild(ln);
      if (major) {
        const t = document.createElementNS(ns, "text");
        t.setAttribute("x", (200 + 174 * Math.sin(a)).toFixed(2));
        t.setAttribute("y", (200 - 174 * Math.cos(a)).toFixed(2));
        t.setAttribute("text-anchor", "middle");
        t.setAttribute("dominant-baseline", "middle");
        t.textContent = String(-20 + (i / 15) * 10).replace("-", "−");
        g.appendChild(t);
      }
    }
  }

  /* ---------- Copos (canvas del hero) ---------- */
  const flakes = (() => {
    const cv = $("#flakes");
    if (!cv || reduce || !cv.getContext) return { draw() {}, size() {} };
    const ctx = cv.getContext("2d");
    let W = 0, H = 0, list = [], lastW = 0;
    const mk = (scatter) => {
      const z = Math.random();
      return { x: rand(0, W), y: scatter ? rand(0, H) : -30, z, s: 6 + z * 16, r: rand(0, 6.28), vr: rand(-0.6, 0.6) * (0.4 + z), vy: 8 + z * 22, ph: rand(0, 6.28) };
    };
    function size() {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight;
      if (!W || !H) return;
      lastW = W;
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = W < 700 ? 32 : 70;
      list = Array.from({ length: n }, () => mk(true));
    }
    function drawOne(f) {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.r);
      ctx.strokeStyle = `rgba(47,102,187,${(0.16 + 0.26 * f.z).toFixed(2)})`;
      ctx.lineWidth = 1;
      const s = f.s;
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        ctx.moveTo(0, 0); ctx.lineTo(0, -s);
        ctx.moveTo(-s * 0.22, -s * 0.78); ctx.lineTo(0, -s * 0.55); ctx.lineTo(s * 0.22, -s * 0.78);
        ctx.rotate(Math.PI / 3);
      }
      ctx.stroke();
      ctx.restore();
    }
    function draw(dt, px, vel) {
      if (!W) return;
      ctx.clearRect(0, 0, W, H);
      for (const f of list) {
        f.y += (f.vy + Math.abs(vel) * 18 * f.z) * dt;
        f.ph += dt * 0.6;
        f.x += (Math.sin(f.ph) * 8 + px * 60 * f.z) * dt;
        f.r += f.vr * dt;
        if (f.y > H + 30) Object.assign(f, mk(false));
        if (f.x < -30) f.x = W + 30; else if (f.x > W + 30) f.x = -30;
        drawOne(f);
      }
    }
    return { draw, size, get w() { return lastW; } };
  })();

  /* ---------- Estado compartido del motor ---------- */
  const pins = $$(".pin");
  const portal = $("#portal"), proc = $("#proceso"), obras = $("#obras");
  const hero = $("#inicio"), hdr = $("#hdr"), tkBand = $("#tkBand");
  const cards = $$(".sc");
  const secLinks = $$(".nav a"), secIds = ["servicios", "ciclo", "proceso", "obras", "contacto"];
  const secEls = secIds.map((id) => document.getElementById(id));
  const track = $("#track"), steps = $("#steps"), procN = $("#procN");
  const fbig = $("#fbig");
  const thVal = $(".th-val");
  const ringEl = $("#ring"), rcs = $$(".rc");
  let dirty = true, prevY = scrollY, lastThermo = "", lastProcN = "";
  let obrasP = 0;

  function scrollTick() {
    dirty = false;
    const y = scrollY, vh = innerHeight, vw = innerWidth;

    /* --- lecturas --- */
    const docH = root.scrollHeight - vh;
    const gp = docH > 0 ? clamp(y / docH) : 0;
    const pinR = pins.map((el) => { const r = el.getBoundingClientRect(); return { el, top: r.top, h: r.height }; });
    const heroR = hero.getBoundingClientRect();
    const nextTops = cards.map((c, i) => (cards[i + 1] ? cards[i + 1].getBoundingClientRect().top : null));
    const stepsR = steps ? steps.getBoundingClientRect() : null;
    const fbR = fbig ? fbig.getBoundingClientRect() : null;
    const secR = secEls.map((el) => (el ? el.getBoundingClientRect() : null));
    const trackW = track ? track.scrollWidth : 0;

    /* --- escrituras --- */
    root.style.setProperty("--gp", gp.toFixed(4));
    const temp = Math.round(38 - 56 * gp);
    const tTxt = (temp < 0 ? "−" + Math.abs(temp) : String(temp)) + "°";
    if (thVal && tTxt !== lastThermo) { thVal.textContent = tTxt; lastThermo = tTxt; }

    /* encabezado */
    const menuOpen = root.classList.contains("menu-open");
    hdr.classList.toggle("solid", y > 40);
    if (!menuOpen) {
      if (y > prevY + 4 && y > 220) hdr.classList.add("hide");
      else if (y < prevY - 4 || y < 220) hdr.classList.remove("hide");
    }
    prevY = y;

    /* navegación activa */
    let active = -1;
    secR.forEach((r, i) => { if (r && r.top <= vh * 0.4 && r.bottom > vh * 0.4) active = i; });
    secLinks.forEach((a) => a.classList.toggle("on", a.getAttribute("href") === "#" + (secIds[active] || "")));

    /* hero */
    const hs = clamp(-heroR.top / Math.max(1, heroR.height));
    if (!reduce) {
      hero.style.setProperty("--hs", hs.toFixed(3));
      hero.style.setProperty("--hd", (1 - 0.65 * clamp((hs - 0.3) / 0.7)).toFixed(3));
    }
    heroScroll = hs;

    /* pines */
    if (root.classList.contains("pin-on")) {
      pinR.forEach(({ el, top, h }) => {
        const span = h - vh;
        let p = span > 8 ? clamp(-top / span) : 1;
        if (el === proc && vw < 900) p = 1;
        el.style.setProperty("--p", p.toFixed(4));
        if (el === portal) {
          el.style.setProperty("--pr", clamp(p / 0.6).toFixed(4));
          el.style.setProperty("--t1", clamp((p - 0.62) / 0.18).toFixed(3));
          el.style.setProperty("--t2", clamp((p - 0.75) / 0.15).toFixed(3));
          el.style.setProperty("--t3", clamp((p - 0.85) / 0.12).toFixed(3));
        }
        if (el === proc && track) {
          if (vw >= 900) {
            track.style.setProperty("--tx", (-p * Math.max(0, trackW - vw)).toFixed(1));
            const n = String(Math.min(5, Math.floor(p * 5) + 1)).padStart(2, "0");
            if (procN && n !== lastProcN) { procN.textContent = n; lastProcN = n; }
          } else track.style.removeProperty("--tx");
        }
        if (el === obras) obrasP = p;
      });
    }

    /* línea de tiempo móvil */
    if (stepsR && steps) steps.style.setProperty("--tl", clamp((vh * 0.65 - stepsR.top) / Math.max(1, stepsR.height)).toFixed(3));

    /* tarjetas apiladas */
    if (!reduce) {
      cards.forEach((c, i) => {
        const nt = nextTops[i];
        if (nt == null) return;
        const stick = (vw >= 1024 ? 88 : 76) + (i + 1) * (vw >= 1024 ? 14 : 12);
        const t = clamp((vh - nt) / Math.max(1, vh - stick));
        c.style.setProperty("--s", (1 - 0.06 * t).toFixed(4));
        c.style.setProperty("--b", (1 - 0.1 * t).toFixed(3));
      });
    }

    /* pie */
    if (fbR && fbig) fbig.style.setProperty("--fp", clamp((vh - fbR.top) / (vh * 0.65)).toFixed(3));

    sweepReveal();
  }

  let heroScroll = 0;
  let ticking = false;
  const request = () => { dirty = true; if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; if (dirty) scrollTick(); }); } };
  addEventListener("scroll", request, { passive: true });
  addEventListener("resize", () => { request(); onResize(); });

  /* ---------- Bucle vivo ---------- */
  const vis = { hero: true, ticker: false, obras: false };
  if ("IntersectionObserver" in window) {
    const vio = new IntersectionObserver((es) => es.forEach((e) => { vis[e.target.dataset.v] = e.isIntersecting; }), { rootMargin: "80px" });
    [[hero, "hero"], [$(".ticker"), "ticker"], [obras, "obras"]].forEach(([el, k]) => { if (el) { el.dataset.v = k; vio.observe(el); } });
  } else { vis.ticker = vis.obras = true; }

  const ecgGlow = $("#ecgGlow"), ecgDot = $("#ecgDot");
  const ecgLen = ecgGlow && ecgGlow.getTotalLength ? ecgGlow.getTotalLength() : 0;
  const needleJ = $("#needleJ"), gaugeTilt = $("#gaugeTilt");
  const tracks = $$(".tk-track");
  let anims = [], ringAnims = [], rateT = 1, rateR = 1;
  const grabAnims = () => {
    try {
      anims = tracks.map((t) => t.getAnimations()[0]).filter(Boolean);
      ringAnims = [$("#ringA")].filter(Boolean).map((t) => t.getAnimations()[0]).filter(Boolean);
    } catch (e) { anims = []; ringAnims = []; }
  };
  let vel = 0, lastY = scrollY, last = performance.now(), drift = 0, ringHover = false;
  let ptr = { x: 0, y: 0 }, tilt = { rx: 0, ry: 0 }, ang = 0;
  let ecgT = 0;

  function loop(t) {
    requestAnimationFrame(loop);
    if (document.hidden) { last = t; return; }
    const dt = Math.min(0.05, (t - last) / 1000);
    last = t;
    const dy = scrollY - lastY; lastY = scrollY;
    vel += (dy - vel) * 0.2;

    /* ticker: velocidad y skew según el scroll */
    if (vis.ticker && tkBand && !reduce) {
      tkBand.style.setProperty("--sk", clamp(vel * 0.25, -6, 6).toFixed(2) + "deg");
      const r = 1 + Math.min(Math.abs(vel) * 0.35, 5);
      if (Math.abs(r - rateT) > 0.04) { rateT += (r - rateT) * 0.2; anims.forEach((a) => { try { a.playbackRate = rateT; } catch (e) {} }); }
    }
    /* hero */
    if (vis.hero && !reduce) {
      flakes.draw(dt, ptr.x, vel);
      const r = 1 + Math.min(Math.abs(vel) * 0.5, 8);
      if (Math.abs(r - rateR) > 0.04) { rateR += (r - rateR) * 0.15; ringAnims.forEach((a) => { try { a.playbackRate = rateR; } catch (e) {} }); }
      if (needleJ) needleJ.style.transform = `rotate(${(Math.sin(t / 170) * 1.1 + Math.sin(t / 53) * 0.5).toFixed(2)}deg)`;
      if (gaugeTilt) {
        const tx = fine ? -ptr.y * 16 : heroScroll * 6;
        const ty = fine ? ptr.x * 16 : 0;
        tilt.rx += (tx - tilt.rx) * 0.08; tilt.ry += (ty - tilt.ry) * 0.08;
        gaugeTilt.style.transform = `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`;
      }
      if (ecgGlow && ecgLen && root.classList.contains("ready")) {
        ecgT = (ecgT + dt / 5) % 1.12;
        const head = Math.min(1, ecgT);
        ecgGlow.style.strokeDashoffset = (0.1 - ecgT).toFixed(4);
        if (ecgDot) {
          const pt = ecgGlow.getPointAtLength(head * ecgLen);
          ecgDot.style.left = (pt.x / 1440 * 100).toFixed(2) + "%";
          ecgDot.style.top = (pt.y / 120 * 100).toFixed(2) + "%";
          ecgDot.style.opacity = ecgT < 1 ? "1" : "0";
        }
      }
    }
    /* anillo 3D de obras */
    if (vis.obras && ringEl && root.classList.contains("ring-on")) {
      if (!ringHover) drift += dt * 3;
      ang = obrasP * 300 + drift;
      ringEl.style.setProperty("--ang", ang.toFixed(2) + "deg");
      rcs.forEach((c, i) => {
        const a = ((i * 360) / 7 + ang) * Math.PI / 180;
        c.style.setProperty("--f", ((1 + Math.cos(a)) / 2).toFixed(3));
      });
    }
  }

  /* ---------- Punteros ---------- */
  if (fine) {
    const glow = $(".cglow");
    addEventListener("pointermove", (e) => {
      ptr.x = e.clientX / innerWidth - 0.5; ptr.y = e.clientY / innerHeight - 0.5;
      if (glow) { root.classList.add("glow"); glow.style.transform = `translate3d(${e.clientX}px,${e.clientY}px,0)`; }
    }, { passive: true });
    $$(".bc").forEach((c) => c.addEventListener("pointermove", (e) => {
      const r = c.getBoundingClientRect();
      c.style.setProperty("--mx", e.clientX - r.left + "px");
      c.style.setProperty("--my", e.clientY - r.top + "px");
    }));
    const cy = $("#ciclo"), cyTilt = $("#cyTilt");
    if (cy && cyTilt) {
      cy.addEventListener("pointermove", (e) => {
        const r = cy.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
        cyTilt.style.transform = `rotateY(${(nx * 10).toFixed(2)}deg) rotateX(${(-ny * 8).toFixed(2)}deg)`;
      });
      cy.addEventListener("pointerleave", () => { cyTilt.style.transform = ""; });
    }
  }
  if (ringEl) {
    ringEl.addEventListener("pointerenter", () => { ringHover = true; });
    ringEl.addEventListener("pointerleave", () => { ringHover = false; });
  }

  /* ---------- Chips con lecturas ilustrativas ---------- */
  function chipsWalk() {
    const a = $("#chA"), b = $("#chB");
    if (!a || !b) return;
    let va = 6.2, vb = 118;
    setInterval(() => {
      if (document.hidden || !vis.hero) return;
      va = clamp(va + rand(-0.3, 0.3), 5.4, 7.0);
      vb = clamp(vb + Math.round(rand(-3, 3)), 112, 124);
      a.textContent = va.toFixed(1); b.textContent = String(vb);
    }, 1200);
  }

  /* ---------- Menú móvil ---------- */
  function initMenu() {
    const burger = $("#burger"), menu = $("#menu");
    if (!burger || !menu) return;
    const set = (open) => {
      burger.setAttribute("aria-expanded", String(open));
      burger.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
      menu.classList.toggle("open", open);
      menu.setAttribute("aria-hidden", String(!open));
      root.classList.toggle("menu-open", open);
      root.style.overflow = open ? "hidden" : "";
      if (open) hdr.classList.remove("hide");
    };
    burger.addEventListener("click", () => set(burger.getAttribute("aria-expanded") !== "true"));
    $$("a", menu).forEach((a) => a.addEventListener("click", () => set(false)));
    addEventListener("keydown", (e) => { if (e.key === "Escape" && menu.classList.contains("open")) { set(false); burger.focus(); } });
    matchMedia("(min-width:1024px)").addEventListener("change", (m) => { if (m.matches) set(false); });
  }

  /* ---------- Ciclo de refrigeración ---------- */
  function initCycle() {
    const tabs = $$(".cy-tabs button"); if (!tabs.length) return;
    const nodes = $$(".nd");
    const data = [
      { n: "COMPRESOR", t: "70 °C", h: "Compresor", p: "El corazón del sistema: revisamos consumo eléctrico, aceite, vibración y presiones de trabajo." },
      { n: "CONDENSADOR", t: "48 °C", h: "Condensador", p: "Donde el calor sale: limpieza de serpentín, ventiladores y flujo de aire." },
      { n: "VÁLVULA DE EXPANSIÓN", t: "−2 °C", h: "Válvula de expansión", p: "Donde baja la presión y nace el frío: control del sobrecalentamiento y búsqueda de obstrucciones." },
      { n: "EVAPORADOR", t: "−6 °C", h: "Evaporador", p: "Donde el frío se entrega: escarcha, drenaje, filtros y temperatura de salida." }
    ];
    const panel = $("#cyPanel"), pt = $("#cyPT"), pp = $("#cyPP"), tt = $("#cyTemp"), tn = $("#cyName");
    let cur = 0, paused = false, inView = false;
    function set(i, focus) {
      cur = i;
      tabs.forEach((b, k) => { b.setAttribute("aria-selected", String(k === i)); b.tabIndex = k === i ? 0 : -1; });
      nodes.forEach((n, k) => n.classList.toggle("on", k === i));
      const d = data[i];
      pt.textContent = d.h; pp.textContent = d.p; tt.textContent = d.t; tn.textContent = d.n;
      panel.setAttribute("aria-labelledby", "cyt" + i);
      panel.classList.remove("swap"); void panel.offsetWidth; panel.classList.add("swap");
      if (focus) tabs[i].focus();
    }
    tabs.forEach((b, i) => {
      b.addEventListener("click", () => set(i));
      b.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); set((cur + 1) % 4, true); }
        if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); set((cur + 3) % 4, true); }
      });
    });
    nodes.forEach((n) => n.addEventListener("click", () => set(Number(n.dataset.i))));
    const g = $(".cy-grid");
    ["mouseenter", "focusin"].forEach((ev) => g.addEventListener(ev, () => { paused = true; }));
    ["mouseleave", "focusout"].forEach((ev) => g.addEventListener(ev, () => { paused = false; }));
    if ("IntersectionObserver" in window) new IntersectionObserver((es) => { inView = es[0].isIntersecting; }).observe(g); else inView = true;
    set(0);
    if (!reduce) setInterval(() => { if (!paused && inView && !document.hidden) set((cur + 1) % 4); }, 4000);
  }

  /* ---------- FAQ ---------- */
  function initFaq() {
    $$(".aq").forEach((b) => {
      b.addEventListener("click", () => {
        const open = b.getAttribute("aria-expanded") === "true";
        b.setAttribute("aria-expanded", String(!open));
        const p = document.getElementById(b.getAttribute("aria-controls"));
        if (p) p.classList.toggle("open", !open);
      });
    });
  }

  /* ---------- Palabra rotatoria ---------- */
  function initRot() {
    const el = $("#rot"); if (!el || reduce) return;
    const words = ["Casa", "Comercio", "Industria"]; let i = 0;
    setInterval(() => {
      if (document.hidden) return;
      i = (i + 1) % words.length;
      el.textContent = words[i];
      el.style.animation = "none"; void el.offsetWidth; el.style.animation = "";
    }, 2400);
  }

  /* ---------- Visor de fotos (FLIP) ---------- */
  function initLightbox() {
    const lb = $("#lb"); if (!lb || !rcs.length) return;
    const img = $("#lbImg"), cap = $("#lbCap"), bx = $("#lbX"), bp = $("#lbP"), bn = $("#lbN");
    let idx = 0, back = null;
    const fill = (i) => {
      idx = (i + rcs.length) % rcs.length;
      const src = $("img", rcs[idx]);
      img.src = src.currentSrc || src.src;
      img.alt = src.alt;
      cap.textContent = rcs[idx].dataset.cap || "";
    };
    function open(i) {
      back = document.activeElement;
      fill(i);
      lb.hidden = false;
      root.style.overflow = "hidden";
      const from = $("img", rcs[idx]).getBoundingClientRect();
      const go = () => {
        if (!reduce) {
          const to = img.getBoundingClientRect();
          if (to.width && from.width) {
            const s = from.width / to.width;
            img.style.transition = "none";
            img.style.transform = `translate(${from.left + from.width / 2 - (to.left + to.width / 2)}px,${from.top + from.height / 2 - (to.top + to.height / 2)}px) scale(${s})`;
            void img.offsetWidth;
            img.style.transition = "transform .55s cubic-bezier(.2,.7,.2,1)";
            img.style.transform = "";
          }
        }
        bx.focus();
      };
      (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(go);
    }
    function close() {
      lb.hidden = true;
      root.style.overflow = "";
      img.style.transition = ""; img.style.transform = "";
      if (back && back.focus) back.focus();
    }
    rcs.forEach((b, i) => b.addEventListener("click", () => open(i)));
    bx.addEventListener("click", close);
    bp.addEventListener("click", () => fill(idx - 1));
    bn.addEventListener("click", () => fill(idx + 1));
    lb.addEventListener("click", (e) => { if (e.target === lb) close(); });
    addEventListener("keydown", (e) => {
      if (lb.hidden) return;
      if (e.key === "Escape") close();
      else if (e.key === "ArrowLeft") fill(idx - 1);
      else if (e.key === "ArrowRight") fill(idx + 1);
      else if (e.key === "Tab") {
        const f = [bx, bp, bn]; const i = f.indexOf(document.activeElement);
        e.preventDefault();
        f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus();
      }
    });
  }

  /* ---------- Formulario → WhatsApp ---------- */
  function initForm() {
    const form = $("#form"); if (!form) return;
    const nombre = $("#f-nombre"), err = $("#e-nombre");
    nombre.addEventListener("input", () => { nombre.parentElement.classList.remove("bad"); err.textContent = ""; nombre.removeAttribute("aria-invalid"); });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!WHATSAPP_NUMBER) return;
      const n = nombre.value.trim();
      if (n.length < 2) {
        nombre.parentElement.classList.add("bad");
        nombre.setAttribute("aria-invalid", "true");
        err.textContent = "Escribe tu nombre para saber cómo dirigirnos a ti.";
        nombre.focus();
        return;
      }
      const sv = form.querySelector('input[name="servicio"]:checked');
      const ub = $("#f-ubic").value.trim(), ms = $("#f-msg").value.trim();
      let m = `Hola, soy ${n}.`;
      m += sv ? ` Me interesa: ${sv.value}.` : " Me interesa una revisión de mi equipo.";
      if (ub) m += ` Ubicación: ${ub}.`;
      if (ms) m += ` ${ms}`;
      window.open(waUrl(m), "_blank", "noopener");
    });
  }

  /* ---------- Resize ---------- */
  let rzT = 0;
  function onResize() {
    clearTimeout(rzT);
    rzT = setTimeout(() => { if (flakes.w !== innerWidth || !flakes.w) flakes.size(); }, 200);
  }

  /* ---------- Arranque ---------- */
  function init() {
    initWA();
    buildTicks();
    flakes.size();
    initMenu(); initCycle(); initFaq(); initRot(); initLightbox(); initForm(); chipsWalk();
    initLoader();
    scrollTick();
    requestAnimationFrame(loop);
    setTimeout(grabAnims, 300);
    setTimeout(() => { sweepReveal(); request(); }, 2000);
    setTimeout(sweepReveal, 4500);
    addEventListener("load", () => { flakes.size(); request(); grabAnims(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(request);
    document.addEventListener("visibilitychange", () => { last = performance.now(); });

    /* Dibujo del latido con anime.js (opcional) */
    const draw = () => {
      if (window.anime && $("#ecgBase")) {
        try { window.anime({ targets: "#ecgBase", strokeDashoffset: [1, 0], easing: "easeInOutSine", duration: 2200, delay: 1600 }); } catch (e) {}
      }
    };
    if (document.readyState === "complete") draw(); else addEventListener("load", draw);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
