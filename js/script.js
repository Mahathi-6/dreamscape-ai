/* ==========================================================================
   DreamScape AI — Application script
   A dependency-free, progressive-enhancement layer.

   Contents:
     01. Utilities & storage
     02. Toasts
     03. Loading screen
     04. Appearance (theme + accents)
     05. Starfield canvas
     06. Custom cursor & pointer glow
     07. Header, scroll progress & mobile navigation
     08. Scroll reveal, counters & tilt
     09. FAQ, quote carousel & shared forms
     10. Journal
     11. Analytics
     12. Gallery & lightbox
     13. Story studio
     14. Contact
     15. Boot sequence
   ========================================================================== */
(function () {
  "use strict";

  /* 01. UTILITIES & STORAGE ============================================== */
  const $ = (selector, scope) => (scope || document).querySelector(selector);
  const $$ = (selector, scope) => Array.from((scope || document).querySelectorAll(selector));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  const KEY = {
    theme: "dreamscape.theme",
    accent: "dreamscape.accent",
    journal: "dreamscape.journal.v1",
    galleryLikes: "dreamscape.galleryLikes.v1",
    stories: "dreamscape.stories.v1",
    seen: "dreamscape.seen"
  };

  const store = {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw === null ? fallback : JSON.parse(raw);
      } catch (error) {
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
      } catch (error) {
        return false;
      }
    },
    raw(key, fallback) {
      try {
        return localStorage.getItem(key) || fallback;
      } catch (error) {
        return fallback;
      }
    },
    rawSet(key, value) {
      try {
        localStorage.setItem(key, value);
      } catch (error) {
        /* Storage can be unavailable in private contexts. */
      }
    }
  };

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const uid = () => "d" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  function escapeHTML(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function debounce(fn, wait) {
    let timer;
    return function () {
      const args = arguments;
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), wait);
    };
  }

  function formatDate(iso, opts) {
    const date = new Date((iso || "").slice(0, 10) + "T12:00:00");
    if (isNaN(date)) return "Unknown";
    return date.toLocaleDateString("en-US", opts || { month: "short", day: "numeric", year: "numeric" });
  }

  function daysAgoISO(days) {
    const date = new Date();
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() - days);
    return date.toISOString().slice(0, 10);
  }

  function titleCase(value) {
    return String(value || "")
      .toLowerCase()
      .replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
  }

  function hashString(value) {
    let hash = 2166136261;
    for (let i = 0; i < String(value).length; i++) {
      hash ^= String(value).charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }

  function seededRandom(seed) {
    let state = seed >>> 0;
    return function () {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const MOODS = [
    { id: "wonder", label: "Wonder", color: "#a78bfa" },
    { id: "awe", label: "Awe", color: "#67e8f9" },
    { id: "calm", label: "Calm", color: "#34d399" },
    { id: "joy", label: "Joy", color: "#fbbf24" },
    { id: "melancholy", label: "Melancholy", color: "#818cf8" },
    { id: "unease", label: "Unease", color: "#fb923c" },
    { id: "fear", label: "Fear", color: "#fb7185" }
  ];
  const CATEGORIES = ["Lucid", "Cosmic", "Recurring", "Surreal", "Peaceful", "Nightmare"];

  /* 02. TOASTS ========================================================== */
  const TOAST_ICONS = {
    success:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 13 4 4L19 7"/></svg>',
    error:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M12 7v6M12 17h.01"/></svg>',
    info:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 8h.01M11 12h1v5h1"/></svg>'
  };

  function toast(title, message, kind) {
    const stack = $("#toastStack") || (() => {
      const element = document.createElement("div");
      element.id = "toastStack";
      element.className = "toast-stack";
      element.setAttribute("aria-live", "polite");
      document.body.appendChild(element);
      return element;
    })();

    const node = document.createElement("div");
    node.className = "toast";
    node.setAttribute("role", kind === "error" ? "alert" : "status");
    if (kind === "error") node.dataset.kind = "error";
    node.innerHTML =
      '<span class="ti">' + (TOAST_ICONS[kind] || TOAST_ICONS.success) + "</span>" +
      "<span><strong>" + escapeHTML(title || "Done") + "</strong>" +
      (message ? escapeHTML(message) : "") + "</span>";
    stack.appendChild(node);

    const remove = () => {
      if (!node.isConnected) return;
      node.classList.add("is-out");
      setTimeout(() => node.remove(), 320);
    };
    const timer = setTimeout(remove, 4600);
    node.addEventListener("click", () => {
      clearTimeout(timer);
      remove();
    });
  }

  /* Expose a small public API for page-level extensions and debugging. */
  window.DreamScape = { toast, store, KEY, escapeHTML, formatDate, MOODS, CATEGORIES };

  /* 03. LOADING SCREEN ================================================== */
  function initLoader() {
    const loader = $("#loader");
    if (!loader) return;
    const bar = $("#loaderBar");
    const label = $("#loaderPct");
    const seen = store.raw(KEY.seen, "");
    let progress = 0;
    let finished = false;
    const started = performance.now();
    const minimum = seen ? 220 : 950;

    const paint = (value) => {
      progress = value;
      if (bar) bar.style.width = value + "%";
      if (label) label.textContent = Math.round(value);
    };

    const ticker = setInterval(() => {
      if (finished) return;
      progress = Math.min(90, progress + Math.random() * 11 + 2);
      paint(progress);
    }, 130);

    const finish = () => {
      if (finished) return;
      finished = true;
      clearInterval(ticker);
      paint(100);
      store.rawSet(KEY.seen, "1");
      setTimeout(() => {
        loader.classList.add("is-done");
        document.body.classList.add("is-ready");
        setTimeout(() => loader.remove(), 850);
      }, 240);
    };

    const begin = () => {
      const wait = Math.max(0, minimum - (performance.now() - started));
      setTimeout(finish, wait);
    };

    if (document.readyState === "complete") begin();
    else window.addEventListener("load", begin, { once: true });

    /* Guaranteed exit even if a resource stalls. */
    setTimeout(finish, 5200);
  }

  /* 04. APPEARANCE ====================================================== */
  function initAppearance() {
    const root = document.documentElement;
    const panel = $("#appearancePanel");
    const trigger = $("[data-appearance-toggle]");
    const themeMeta = $('meta[name="theme-color"]');

    const syncThemeMeta = () => {
      if (!themeMeta) return;
      themeMeta.setAttribute("content", root.dataset.theme === "light" ? "#f3f0fc" : "#0b1020");
    };

    const syncUI = () => {
      $$("[data-set-theme]").forEach((button) => {
        const active = button.dataset.setTheme === root.dataset.theme;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));
      });
      $$("[data-set-accent]").forEach((button) => {
        const active = button.dataset.setAccent === (root.dataset.accent || "violet");
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));
      });
    };

    const applyTheme = (theme) => {
      root.dataset.theme = theme === "light" ? "light" : "dark";
      store.rawSet(KEY.theme, root.dataset.theme);
      syncThemeMeta();
      syncUI();
    };

    const applyAccent = (accent) => {
      root.dataset.accent = accent || "violet";
      store.rawSet(KEY.accent, root.dataset.accent);
      syncUI();
    };

    syncUI();
    syncThemeMeta();

    $$("[data-set-theme]").forEach((button) => {
      button.addEventListener("click", () => applyTheme(button.dataset.setTheme));
    });
    $$("[data-set-accent]").forEach((button) => {
      button.addEventListener("click", () => applyAccent(button.dataset.setAccent));
    });

    if (!panel || !trigger) return;

    const close = (restoreFocus) => {
      panel.classList.remove("is-open");
      trigger.setAttribute("aria-expanded", "false");
      if (restoreFocus) trigger.focus();
    };
    const open = () => {
      panel.classList.add("is-open");
      trigger.setAttribute("aria-expanded", "true");
      const first = panel.querySelector("button");
      if (first) setTimeout(() => first.focus(), 80);
    };

    trigger.addEventListener("click", () => {
      if (panel.classList.contains("is-open")) close(true);
      else open();
    });

    document.addEventListener("click", (event) => {
      if (!panel.classList.contains("is-open")) return;
      if (panel.contains(event.target) || trigger.contains(event.target)) return;
      close(false);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && panel.classList.contains("is-open")) close(true);
    });
  }

  /* 05. STARFIELD ======================================================= */
  function initStarfield() {
    const canvas = $("#starfield");
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;

    let width = 0;
    let height = 0;
    let stars = [];
    let shooting = null;
    let nextShot = 0;
    let frame = 0;
    let running = true;

    const build = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * ratio);
      canvas.height = Math.floor(height * ratio);
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
      context.setTransform(ratio, 0, 0, ratio, 0, 0);

      const count = Math.min(190, Math.max(60, Math.floor((width * height) / 15000)));
      const random = seededRandom(20260501);
      stars = Array.from({ length: count }, () => ({
        x: random() * width,
        y: random() * height,
        r: random() * 1.5 + 0.35,
        alpha: random() * 0.55 + 0.15,
        phase: random() * Math.PI * 2,
        depth: random() * 0.7 + 0.3,
        speed: random() * 0.05 + 0.012,
        tint: random() > 0.82 ? (random() > 0.5 ? "#a5f3fc" : "#f9a8d4") : "#ffffff"
      }));
      nextShot = performance.now() + 5000;
    };

    const draw = (time) => {
      if (!running) return;
      context.clearRect(0, 0, width, height);

      for (let i = 0; i < stars.length; i++) {
        const star = stars[i];
        if (!reduceMotion) {
          star.y += star.speed;
          if (star.y > height + 3) star.y = -3;
        }
        const twinkle = reduceMotion ? 1 : 0.68 + Math.sin(time / 1400 + star.phase) * 0.32;
        context.globalAlpha = clamp(star.alpha * twinkle, 0, 1);
        context.fillStyle = star.tint;
        context.beginPath();
        context.arc(star.x, star.y, star.r * star.depth, 0, Math.PI * 2);
        context.fill();

        if (star.r > 1.35) {
          context.globalAlpha *= 0.22;
          context.beginPath();
          context.arc(star.x, star.y, star.r * 4, 0, Math.PI * 2);
          context.fill();
        }
      }

      if (!reduceMotion) {
        if (!shooting && time > nextShot) {
          shooting = {
            x: width * (0.15 + Math.random() * 0.5),
            y: height * (0.05 + Math.random() * 0.35),
            vx: 4.4 + Math.random() * 2.2,
            vy: 1.4 + Math.random() * 0.8,
            life: 1
          };
        }
        if (shooting) {
          shooting.x += shooting.vx * 2.4;
          shooting.y += shooting.vy * 2.4;
          shooting.life -= 0.018;
          const gradient = context.createLinearGradient(
            shooting.x,
            shooting.y,
            shooting.x - shooting.vx * 16,
            shooting.y - shooting.vy * 16
          );
          gradient.addColorStop(0, "rgba(255,255,255,0.9)");
          gradient.addColorStop(1, "rgba(255,255,255,0)");
          context.globalAlpha = clamp(shooting.life, 0, 1);
          context.strokeStyle = gradient;
          context.lineWidth = 1.3;
          context.beginPath();
          context.moveTo(shooting.x, shooting.y);
          context.lineTo(shooting.x - shooting.vx * 16, shooting.y - shooting.vy * 16);
          context.stroke();
          if (shooting.life <= 0 || shooting.x > width + 60 || shooting.y > height + 60) {
            shooting = null;
            nextShot = time + 9000 + Math.random() * 9000;
          }
        }
      }

      context.globalAlpha = 1;
      if (!reduceMotion) frame = requestAnimationFrame(draw);
    };

    build();
    if (reduceMotion) draw(0);
    else frame = requestAnimationFrame(draw);

    const rebuild = debounce(() => {
      build();
      if (reduceMotion) draw(0);
    }, 180);
    window.addEventListener("resize", rebuild);

    document.addEventListener("visibilitychange", () => {
      if (reduceMotion) return;
      if (document.hidden) {
        running = false;
        cancelAnimationFrame(frame);
      } else if (!running) {
        running = true;
        frame = requestAnimationFrame(draw);
      }
    });
  }

  /* 06. CUSTOM CURSOR & POINTER GLOW ===================================== */
  function initPointerFX() {
    if (!finePointer || reduceMotion) return;
    const dot = $(".cursor-dot");
    const ring = $(".cursor-ring");
    const glow = $(".pointer-glow");
    if (!dot || !ring) return;

    document.body.classList.add("has-cursor");
    const position = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const ringPosition = { x: position.x, y: position.y };
    const glowPosition = { x: position.x, y: position.y };
    let visible = false;

    window.addEventListener("pointermove", (event) => {
      position.x = event.clientX;
      position.y = event.clientY;
      dot.style.transform = "translate3d(" + position.x + "px," + position.y + "px,0)";
      if (!visible) {
        visible = true;
        bodyClassReady();
      }
    }, { passive: true });

    const bodyClassReady = () => document.body.classList.add("has-cursor");

    window.addEventListener("pointerdown", () => document.body.classList.add("cursor-down"));
    window.addEventListener("pointerup", () => document.body.classList.remove("cursor-down"));
    window.addEventListener("pointerleave", () => document.body.classList.remove("cursor-hover"));

    document.addEventListener("pointerover", (event) => {
      const interactive = event.target.closest("a, button, input, textarea, select, [role='button'], [data-cursor='hover']");
      document.body.classList.toggle("cursor-hover", Boolean(interactive));
    });

    const animate = () => {
      ringPosition.x += (position.x - ringPosition.x) * 0.16;
      ringPosition.y += (position.y - ringPosition.y) * 0.16;
      glowPosition.x += (position.x - glowPosition.x) * 0.055;
      glowPosition.y += (position.y - glowPosition.y) * 0.055;
      ring.style.transform = "translate3d(" + ringPosition.x + "px," + ringPosition.y + "px,0)";
      if (glow) glow.style.transform = "translate3d(" + glowPosition.x + "px," + glowPosition.y + "px,0)";
      requestAnimationFrame(animate);
    };
    animate();
  }

  /* 07. HEADER, PROGRESS & MOBILE NAV =================================== */
  function initChrome() {
    const header = $("#siteHeader");
    const progress = $(".scroll-progress span");
    const toTop = $("[data-to-top]");
    const docHeight = () => Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

    const onScroll = () => {
      const y = window.scrollY || window.pageYOffset;
      if (header) header.classList.toggle("is-scrolled", y > 18);
      if (progress) progress.style.transform = "scaleX(" + clamp(y / docHeight(), 0, 1) + ")";
      if (toTop) toTop.classList.toggle("is-visible", y > 620);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    if (toTop) {
      toTop.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
      });
    }

    const toggle = $("[data-menu-toggle]");
    const menu = $("#mobileMenu");
    if (!toggle || !menu) return;

    const setMenu = (open) => {
      menu.classList.toggle("is-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      menu.setAttribute("aria-hidden", String(!open));
      document.body.classList.toggle("no-scroll", open);
      if (open) {
        const first = menu.querySelector("a");
        if (first) setTimeout(() => first.focus(), 160);
      }
    };

    toggle.addEventListener("click", () => setMenu(!menu.classList.contains("is-open")));
    $$("a", menu).forEach((link) => link.addEventListener("click", () => setMenu(false)));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && menu.classList.contains("is-open")) {
        setMenu(false);
        toggle.focus();
      }
    });
    window.addEventListener("resize", debounce(() => {
      if (window.innerWidth > 980 && menu.classList.contains("is-open")) setMenu(false);
    }, 150));

    /* Footer year */
    $$("[data-year]").forEach((node) => { node.textContent = new Date().getFullYear(); });
  }

  /* 08. SCROLL REVEAL, COUNTERS & TILT ================================== */
  function initReveal() {
    $$("[data-stagger]").forEach((group) => {
      Array.from(group.children).forEach((child, index) => {
        if (!child.hasAttribute("data-reveal")) child.setAttribute("data-reveal", "");
        if (!child.style.getPropertyValue("--delay")) {
          child.style.setProperty("--delay", (index * 0.07).toFixed(2) + "s");
        }
      });
    });

    const items = $$("[data-reveal]");
    if (!items.length) return;

    if (!("IntersectionObserver" in window) || reduceMotion) {
      items.forEach((item) => item.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -5% 0px" });

    items.forEach((item) => observer.observe(item));
  }

  function initCounters() {
    const counters = $$("[data-count]");
    if (!counters.length) return;

    const run = (element) => {
      const target = parseFloat(element.dataset.count || "0");
      const suffix = element.dataset.suffix || "";
      const prefix = element.dataset.prefix || "";
      const decimals = parseInt(element.dataset.decimals || "0", 10);
      const duration = 1700;

      if (reduceMotion) {
        element.textContent = prefix + target.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix;
        return;
      }

      const start = performance.now();
      const step = (now) => {
        const t = clamp((now - start) / duration, 0, 1);
        const eased = 1 - Math.pow(1 - t, 3);
        const value = target * eased;
        element.textContent = prefix + value.toLocaleString("en-US", {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals
        }) + suffix;
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };

    if (!("IntersectionObserver" in window)) {
      counters.forEach(run);
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        run(entry.target);
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.5 });
    counters.forEach((counter) => observer.observe(counter));
  }

  function initPointerDecor() {
    $$(".spotlight").forEach((card) => {
      card.addEventListener("pointermove", (event) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", (event.clientX - rect.left) + "px");
        card.style.setProperty("--my", (event.clientY - rect.top) + "px");
      }, { passive: true });
    });

    if (!finePointer || reduceMotion) return;
    $$("[data-tilt]").forEach((element) => {
      const strength = parseFloat(element.dataset.tilt || "4");
      element.addEventListener("pointermove", (event) => {
        const rect = element.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        element.style.transform =
          "perspective(1100px) rotateX(" + (-y * strength) + "deg) rotateY(" + (x * strength) + "deg)";
      });
      element.addEventListener("pointerleave", () => {
        element.style.transform = "";
      });
    });
  }

  /* 09. FAQ, QUOTES & SHARED FORMS ====================================== */
  function initFaq() {
    const items = $$(".faq-item");
    if (!items.length) return;

    const setState = (item, open) => {
      const button = $(".faq-q", item);
      const panel = $(".faq-a", item);
      item.classList.toggle("is-open", open);
      if (button) button.setAttribute("aria-expanded", String(open));
      if (panel) {
        panel.setAttribute("aria-hidden", String(!open));
        if (open) panel.removeAttribute("inert");
        else panel.setAttribute("inert", "");
      }
    };

    items.forEach((item) => {
      setState(item, item.classList.contains("is-open"));
      const button = $(".faq-q", item);
      if (!button) return;
      button.addEventListener("click", () => {
        const isOpen = item.classList.contains("is-open");
        items.forEach((other) => setState(other, false));
        if (!isOpen) setState(item, true);
      });
    });
  }

  function initQuotes() {
    const stage = $("[data-quotes]");
    if (!stage) return;
    const slides = $$(".quote-slide", stage);
    const dots = $$(".quote-dot", stage);
    const prev = $("[data-quote-prev]", stage);
    const next = $("[data-quote-next]", stage);
    if (slides.length < 2) return;

    let index = 0;
    let timer = null;

    const show = (nextIndex, focusDot) => {
      index = (nextIndex + slides.length) % slides.length;
      slides.forEach((slide, i) => {
        const active = i === index;
        slide.classList.toggle("is-active", active);
        slide.setAttribute("aria-hidden", String(!active));
      });
      dots.forEach((dot, i) => {
        dot.classList.toggle("is-active", i === index);
        dot.setAttribute("aria-current", i === index ? "true" : "false");
        if (focusDot && i === index) dot.focus();
      });
    };

    const start = () => {
      stop();
      if (reduceMotion) return;
      timer = setInterval(() => show(index + 1), 7600);
    };
    const stop = () => {
      if (timer) clearInterval(timer);
      timer = null;
    };

    dots.forEach((dot, i) => dot.addEventListener("click", () => { show(i); start(); }));
    if (prev) prev.addEventListener("click", () => { show(index - 1); start(); });
    if (next) next.addEventListener("click", () => { show(index + 1); start(); });

    stage.addEventListener("pointerenter", stop);
    stage.addEventListener("pointerleave", start);
    stage.addEventListener("focusin", stop);
    stage.addEventListener("focusout", start);
    stage.addEventListener("keydown", (event) => {
      if (event.key === "ArrowRight") { event.preventDefault(); show(index + 1); }
      if (event.key === "ArrowLeft") { event.preventDefault(); show(index - 1); }
    });

    show(0);
    start();
  }

  function initNewsletter() {
    $$("[data-newsletter]").forEach((form) => {
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        const input = form.querySelector("input[type='email']");
        const value = input ? input.value.trim() : "";
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
          toast("Check your email", "Please enter a valid address to receive dispatches.", "error");
          if (input) input.focus();
          return;
        }
        toast("You're on the list", "A welcome letter is drifting toward " + value + ".");
        form.reset();
      });
    });
  }

  function initSharedForms() {
    /* Character counters */
    $$("[data-counter-for]").forEach((output) => {
      const field = $("#" + output.dataset.counterFor);
      if (!field) return;
      const limit = parseInt(field.getAttribute("maxlength") || "1000", 10);
      const update = () => { output.textContent = field.value.length + " / " + limit; };
      field.addEventListener("input", update);
      update();
    });

    /* Lucidity range paint */
    $$("input[type='range']").forEach((range) => {
      const paint = () => {
        const min = parseFloat(range.min || "0");
        const max = parseFloat(range.max || "100");
        const value = parseFloat(range.value || "0");
        const percent = ((value - min) / (max - min)) * 100;
        range.style.setProperty("--fill", percent + "%");
        const output = range.parentElement ? range.parentElement.querySelector("[data-range-out]") : null;
        if (output) output.textContent = value + " / " + max;
      };
      range.addEventListener("input", paint);
      paint();
    });
  }

  /* 10. JOURNAL ========================================================= */
  function seedDreams() {
    const entries = [
      {
        title: "The Library Beneath the Sea",
        date: daysAgoISO(1),
        category: "Lucid",
        mood: "awe",
        lucidity: 5,
        tags: ["ocean", "library", "breath"],
        body: "I stepped off a coral staircase and into a library where every book was bound in salt. The shelves rose past the surface of the water, and tiny silver fish swam between the pages, reading them as they passed. A librarian with the face of my old piano teacher handed me a volume titled The Things You Forgot to Say. When I opened it, the words lifted off the paper and became a school of luminous fish. I remember thinking: this is where language goes to breathe. I woke with my hand pressed against my chest, counting my breaths like pages."
      },
      {
        title: "Fox in the Neon Rain",
        date: daysAgoISO(3),
        category: "Surreal",
        mood: "wonder",
        lucidity: 4,
        tags: ["fox", "rain", "mirror"],
        body: "A fox made of television static trotted beside me through a city where the rain fell upward. Each droplet carried a miniature neon sign advertising a feeling I could almost remember. The fox spoke in my mother's voice and told me to stop looking for the exit. We passed a shop window full of mirrors, and in every mirror I was a different age. The smallest version of me pressed her palm to the glass. I pressed mine back. The rain turned to confetti, then to moths, then to nothing."
      },
      {
        title: "The House That Remembered Me",
        date: daysAgoISO(6),
        category: "Recurring",
        mood: "unease",
        lucidity: 3,
        tags: ["house", "staircase", "childhood"],
        body: "I entered my childhood home through a door that should have been a wardrobe. The rooms had been rearranged by someone with a cruel sense of geometry: the kitchen opened onto a staircase with no floors, and the hallway folded back into itself like a sentence I kept failing to finish. Family photographs watched me from the walls, but the faces had been replaced with windows. Somewhere upstairs, a radio played a song from the summer I turned nine. I knew I had dreamed this house before. The house knew it too. It creaked my name in the voice of my father, and I woke before I could answer."
      },
      {
        title: "Flight Over the Glass City",
        date: daysAgoISO(10),
        category: "Lucid",
        mood: "joy",
        lucidity: 5,
        tags: ["flying", "city", "glass"],
        body: "I remembered I was dreaming when I noticed the moon was reflected in the streets instead of the sky. I pushed off from a rooftop and rose above a city made entirely of glass, each tower humming a different note. People below moved like music-box figures, unaware that the whole city was a instrument. I flew low enough to see my reflection in the rooftops and waved at myself. She waved back a half-second late. We raced to the harbour, where the water was warm as a bath and full of stars. I woke laughing, still tasting altitude."
      },
      {
        title: "Grandmother's Tide",
        date: daysAgoISO(16),
        category: "Peaceful",
        mood: "melancholy",
        lucidity: 2,
        tags: ["grandmother", "ocean", "kitchen", "tide"],
        body: "My grandmother was cooking the ocean in her small blue kitchen. She stirred a pot of tide with a wooden spoon, adding salt and a handful of my childhood. The windows were open, and the sea leaned in to listen. She told me that grief is just love with nowhere to arrive, then ladled some of the tide into two bowls. It tasted of peaches and rain. We sat together without speaking while the water rose gently around our ankles. When I woke, the kitchen was still warm with her, and I cried the way you cry when someone returns something you thought was lost."
      },
      {
        title: "The Staircase With No Floors",
        date: daysAgoISO(23),
        category: "Nightmare",
        mood: "fear",
        lucidity: 2,
        tags: ["staircase", "house", "shadow"],
        body: "I was climbing a staircase that had no floors, only steps suspended in a dark so complete it felt wet. Behind me, something ascended at exactly my pace, never faster, never slower. I could hear it breathing in the pauses between my own breaths. At every landing there was a mirror, but my reflection was always one step behind. I tried to run and discovered the stairs had become a ladder, then a spine, then a voice. It said my name without using any of the letters. I woke on the floor beside my bed, convinced the staircase had followed me into the room."
      },
      {
        title: "A Constellation Called Home",
        date: daysAgoISO(31),
        category: "Cosmic",
        mood: "wonder",
        lucidity: 4,
        tags: ["stars", "home", "moon", "map"],
        body: "I floated above a coastline made of dark glass and watched the stars rearrange themselves into the floor plan of a house. The kitchen was Orion's belt; the bedroom was a small, patient cluster of light. A woman made of moonlight handed me a map and told me that home was not a place but a pattern I kept returning to. I traced the constellation with my finger and felt rooms opening inside me. Somewhere below, the ocean exhaled. I understood, for one impossible second, that I had always been the house and the sky and the person looking up at it."
      },
      {
        title: "The Orchard at 3:33",
        date: daysAgoISO(38),
        category: "Peaceful",
        mood: "calm",
        lucidity: 3,
        tags: ["orchard", "time", "fox", "moon"],
        body: "At exactly 3:33 in the morning, I found an orchard growing in the middle of my street. The trees bore fruit shaped like pocket watches, each one ticking at a different speed. A small brown fox slept beneath the oldest tree, and when I lay down beside it, the grass became a bed and the sky became a ceiling painted with slow, silver clouds. The watches chimed once, together, and the whole street was quiet in a way that felt earned. I woke at dawn with grass in my hair and no explanation. I have never wanted an explanation less."
      }
    ];

    return entries.map((entry, index) => ({
      ...entry,
      id: "seed-" + (index + 1),
      favorite: index === 0 || index === 6,
      createdAt: new Date(Date.now() - (index * 86400000)).toISOString()
    }));
  }

  function loadDreams() {
    const stored = store.get(KEY.journal, null);
    if (Array.isArray(stored)) return stored;
    const seeds = seedDreams();
    store.set(KEY.journal, seeds);
    return seeds;
  }

  function saveDreams(dreams) {
    return store.set(KEY.journal, dreams);
  }

  const JOURNAL_ICONS = {
    heart:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1L12 21l7.7-7.6 1.1-1a5.5 5.5 0 0 0 0-7.8Z"/></svg>',
    edit:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    trash:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v5M14 11v5"/></svg>',
    spark:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.9 6.1L20 11l-6.1 1.9L12 19l-1.9-6.1L4 11l6.1-1.9Z"/></svg>',
    calendar:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/></svg>',
    moon:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/></svg>'
  };

  function initJournal() {
    const grid = $("#journalGrid");
    if (!grid) return;

    const form = $("#dreamForm");
    const dialog = $("#dreamDialog");
    const confirmBox = $("#confirmDialog");
    const searchInput = $("#dreamSearch");
    const sortSelect = $("#dreamSort");
    const filters = $$("[data-category]", $("#journalFilters"));
    const state = { query: "", category: "All", sort: "newest" };
    let dreams = loadDreams();

    const moodById = (id) => MOODS.find((mood) => mood.id === id) || MOODS[0];

    const refreshStats = () => {
      const weekAgo = new Date();
      weekAgo.setHours(0, 0, 0, 0);
      weekAgo.setDate(weekAgo.getDate() - 6);
      const weekCount = dreams.filter((dream) => new Date(dream.date + "T12:00:00") >= weekAgo).length;
      const loved = dreams.filter((dream) => dream.favorite).length;
      const avg = dreams.length
        ? (dreams.reduce((sum, dream) => sum + Number(dream.lucidity || 0), 0) / dreams.length).toFixed(1)
        : "0.0";
      const set = (id, value) => {
        const node = $("#" + id);
        if (node) node.textContent = value;
      };
      set("statTotal", dreams.length);
      set("statWeek", weekCount);
      set("statLoved", loved);
      set("statAvg", avg);

      $$("[data-cat-count]").forEach((node) => {
        const category = node.dataset.catCount;
        node.textContent = category === "All"
          ? dreams.length
          : dreams.filter((dream) => dream.category === category).length;
      });
    };

    const emptyMarkup = (message, detail, action) =>
      '<div class="empty-state">' +
      '<span class="es-icon">' + JOURNAL_ICONS.moon + "</span>" +
      "<h3>" + escapeHTML(message) + "</h3>" +
      "<p>" + escapeHTML(detail) + "</p>" +
      (action ? '<button class="btn btn-ghost btn-sm" data-new-dream type="button">Record a dream</button>' : "") +
      "</div>";

    const cardMarkup = (dream) => {
      const mood = moodById(dream.mood);
      const loved = Boolean(dream.favorite);
      const tags = (dream.tags || []).slice(0, 4).map((tag) => "<span>" + escapeHTML(tag) + "</span>").join("");
      const lucidDots = Array.from({ length: 5 }, (_, i) =>
        '<i class="' + (i < Number(dream.lucidity || 0) ? "on" : "") + '"></i>'
      ).join("");
      return (
        '<article class="jcard" data-id="' + escapeHTML(dream.id) + '">' +
        '<div class="jcard-art" data-mood="' + escapeHTML(mood.id) + '">' +
        '<span class="jcard-glyph" aria-hidden="true">' + escapeHTML(dream.category.charAt(0)) + "</span>" +
        '<div class="jcard-art-meta">' +
        '<span class="jcard-cat">' + escapeHTML(dream.category) + "</span>" +
        '<span class="jcard-lucid" aria-label="Lucidity ' + escapeHTML(dream.lucidity) + ' of 5">' + lucidDots + "</span>" +
        "</div>" +
        '<button class="jcard-fav ' + (loved ? "is-loved" : "") + '" data-action="favorite" type="button" aria-pressed="' + loved + '" aria-label="' + (loved ? "Remove from favorites: " : "Add to favorites: ") + escapeHTML(dream.title) + '">' +
        JOURNAL_ICONS.heart +
        "</button>" +
        "</div>" +
        '<div class="jcard-body">' +
        '<div class="jcard-date"><span>' + escapeHTML(formatDate(dream.date, { month: "short", day: "numeric", year: "numeric" })) + '</span><span class="dot"></span><span>' + escapeHTML(mood.label) + " · " + escapeHTML(dream.category) + "</span></div>" +
        '<h3 class="jcard-title">' + escapeHTML(dream.title) + "</h3>" +
        '<p class="jcard-excerpt">' + escapeHTML(dream.body) + "</p>" +
        (tags ? '<div class="jcard-tags">' + tags + "</div>" : "") +
        '<div class="jcard-foot">' +
        '<span class="jcard-mood"><i style="background:' + escapeHTML(mood.color) + '"></i>' + escapeHTML(mood.label) + "</span>" +
        '<div class="j-actions">' +
        '<button class="j-action" data-action="edit" type="button" aria-label="Edit ' + escapeHTML(dream.title) + '">' + JOURNAL_ICONS.edit + "</button>" +
        '<button class="j-action del" data-action="delete" type="button" aria-label="Delete ' + escapeHTML(dream.title) + '">' + JOURNAL_ICONS.trash + "</button>" +
        "</div></div></div></article>"
      );
    };

    const filtered = () => {
      const query = state.query.trim().toLowerCase();
      let list = dreams.filter((dream) => {
        const categoryMatch = state.category === "All" || dream.category === state.category;
        if (!categoryMatch) return false;
        if (!query) return true;
        const haystack = [
          dream.title,
          dream.body,
          dream.category,
          moodById(dream.mood).label,
          (dream.tags || []).join(" ")
        ].join(" ").toLowerCase();
        return haystack.includes(query);
      });

      const sorters = {
        newest: (a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0),
        oldest: (a, b) => (a.date > b.date ? 1 : a.date < b.date ? -1 : 0),
        lucidity: (a, b) => Number(b.lucidity) - Number(a.lucidity),
        title: (a, b) => a.title.localeCompare(b.title)
      };
      return list.sort(sorters[state.sort] || sorters.newest);
    };

    const render = () => {
      const list = filtered();
      const countNode = $("#resultsCount");
      if (countNode) countNode.textContent = list.length;

      if (!list.length) {
        const hasAny = dreams.length > 0;
        grid.innerHTML = emptyMarkup(
          hasAny ? "No dreams surface here" : "Your journal is a blank sky",
          hasAny
            ? "Try a different search, mood, or category — the archive is deeper than it looks."
            : "Record the first fragment you remember. Even a colour, a feeling, or one strange image is enough.",
          !hasAny
        );
        if (!hasAny && countNode) countNode.textContent = "0";
        refreshStats();
        return;
      }

      grid.innerHTML = list.map((dream, index) =>
        cardMarkup(dream).replace("<article class=\"jcard\"", '<article style="animation-delay:' + (index * 0.045) + 's" class="jcard"')
      ).join("");
      refreshStats();
    };

    const clearErrors = () => {
      $$(".field.has-error", form).forEach((field) => field.classList.remove("has-error"));
      const live = $("#formStatus");
      if (live) live.textContent = "";
    };

    const setError = (input, message) => {
      const field = input ? input.closest(".field") : null;
      if (!field) return;
      field.classList.add("has-error");
      const note = $(".field-error", field);
      if (note) note.textContent = message;
      input.addEventListener("input", () => field.classList.remove("has-error"), { once: true });
    };

    const openEditor = (dream) => {
      if (!dialog || !form) return;
      form.reset();
      clearErrors();
      const heading = $("#dreamDialogTitle");
      $("#dreamId").value = dream ? dream.id : "";
      $("#dreamTitle").value = dream ? dream.title : "";
      $("#dreamDate").value = dream ? dream.date : daysAgoISO(0);
      $("#dreamCategory").value = dream ? dream.category : "Lucid";
      $("#dreamBody").value = dream ? dream.body : "";
      $("#dreamTags").value = dream ? (dream.tags || []).join(", ") : "";
      $("#dreamLucidity").value = dream ? dream.lucidity : 3;
      const moodInput = form.querySelector('input[name="mood"][value="' + (dream ? dream.mood : "wonder") + '"]');
      if (moodInput) moodInput.checked = true;
      const range = $("#dreamLucidity");
      if (range) range.dispatchEvent(new Event("input"));
      if (heading) heading.textContent = dream ? "Edit this dream" : "Record a new dream";
      dialog.showModal();
      document.body.classList.add("no-scroll");
      setTimeout(() => { $("#dreamTitle").focus(); }, 120);
    };

    const closeEditor = () => {
      if (dialog) dialog.close();
      document.body.classList.remove("no-scroll");
    };

    const askConfirm = (title, message, label) =>
      new Promise((resolve) => {
        if (!confirmBox) {
          resolve(window.confirm(message));
          return;
        }
        $("#confirmTitle").textContent = title;
        $("#confirmMessage").textContent = message;
        $("#confirmAccept").textContent = label || "Delete";
        confirmBox.showModal();
        const accept = $("#confirmAccept");
        const cancel = $("#confirmCancel");
        const done = (value) => {
          confirmBox.close();
          accept.removeEventListener("click", onAccept);
          cancel.removeEventListener("click", onCancel);
          confirmBox.removeEventListener("cancel", onCancelEvent);
          resolve(value);
        };
        const onAccept = () => done(true);
        const onCancel = () => done(false);
        const onCancelEvent = (event) => { event.preventDefault(); done(false); };
        accept.addEventListener("click", onAccept);
        cancel.addEventListener("click", onCancel);
        confirmBox.addEventListener("cancel", onCancelEvent);
      });

    const onGridClick = async (event) => {
      const actionButton = event.target.closest("[data-action]");
      if (!actionButton) return;
      const card = actionButton.closest(".jcard");
      if (!card) return;
      const dream = dreams.find((item) => item.id === card.dataset.id);
      if (!dream) return;
      const action = actionButton.dataset.action;

      if (action === "favorite") {
        dream.favorite = !dream.favorite;
        saveDreams(dreams);
        actionButton.classList.toggle("is-loved", dream.favorite);
        actionButton.setAttribute("aria-pressed", String(dream.favorite));
        actionButton.setAttribute("aria-label", (dream.favorite ? "Remove from favorites: " : "Add to favorites: ") + dream.title);
        refreshStats();
        toast(dream.favorite ? "Added to favorites" : "Removed from favorites", dream.title);
      }

      if (action === "edit") openEditor(dream);

      if (action === "delete") {
        const confirmed = await askConfirm(
          "Release this dream?",
          '"' + dream.title + '" will be removed from your local journal. This cannot be undone.',
          "Delete dream"
        );
        if (!confirmed) return;
        dreams = dreams.filter((item) => item.id !== dream.id);
        saveDreams(dreams);
        render();
        toast("Dream released", "Your journal has been updated.", "info");
      }
    };

    grid.addEventListener("click", onGridClick);

    /* New-dream triggers can live anywhere on the page. */
    document.addEventListener("click", (event) => {
      if (event.target.closest("[data-new-dream]")) openEditor(null);
    });

    $$("[data-close-dialog]").forEach((button) => {
      button.addEventListener("click", closeEditor);
    });

    if (dialog) {
      dialog.addEventListener("close", () => document.body.classList.remove("no-scroll"));
      dialog.addEventListener("click", (event) => {
        if (event.target === dialog) closeEditor();
      });
    }

    if (form) {
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        clearErrors();
        const title = $("#dreamTitle");
        const body = $("#dreamBody");
        const date = $("#dreamDate");
        const category = $("#dreamCategory");
        const tags = $("#dreamTags");
        const lucidity = $("#dreamLucidity");
        const moodInput = form.querySelector('input[name="mood"]:checked');
        let valid = true;

        if (!title.value.trim()) {
          setError(title, "Give this dream a name to remember it by.");
          valid = false;
        }
        if (body.value.trim().length < 20) {
          setError(body, "Add at least a sentence or two — fragments are welcome.");
          valid = false;
        }
        if (!date.value) {
          setError(date, "Choose the night this dream arrived.");
          valid = false;
        }
        if (!valid) {
          const status = $("#formStatus");
          if (status) status.textContent = "A few details are missing. Check the highlighted fields.";
          return;
        }

        const id = $("#dreamId").value;
        const payload = {
          id: id || uid(),
          title: title.value.trim(),
          date: date.value,
          category: category.value,
          mood: moodInput ? moodInput.value : "wonder",
          lucidity: Number(lucidity.value),
          tags: tags.value.split(",").map((tag) => tag.trim()).filter(Boolean).slice(0, 6),
          body: body.value.trim(),
          favorite: false,
          createdAt: new Date().toISOString()
        };

        if (id) {
          const existing = dreams.find((dream) => dream.id === id);
          payload.favorite = existing ? existing.favorite : false;
          payload.createdAt = existing ? existing.createdAt : payload.createdAt;
          dreams = dreams.map((dream) => (dream.id === id ? payload : dream));
          toast("Dream updated", "The archive remembers the new version.");
        } else {
          dreams = [payload, ...dreams];
          toast("Dream captured", "Your dream is safe in this browser.");
        }

        saveDreams(dreams);
        closeEditor();
        render();
      });
    }

    /* Search + filter controls */
    if (searchInput) {
      searchInput.addEventListener("input", debounce(() => {
        state.query = searchInput.value;
        render();
      }, 140));
    }
    if (sortSelect) {
      sortSelect.addEventListener("change", () => {
        state.sort = sortSelect.value;
        render();
      });
    }
    filters.forEach((button) => {
      button.addEventListener("click", () => {
        state.category = button.dataset.category;
        filters.forEach((other) => other.setAttribute("aria-pressed", String(other === button)));
        render();
      });
    });

    grid.addEventListener("click", (event) => {
      if (event.target.closest("[data-clear-filters]")) {
        state.query = "";
        state.category = "All";
        if (searchInput) searchInput.value = "";
        filters.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.category === "All")));
        render();
      }
    });

    render();
  }

  /* 11. ANALYTICS ======================================================= */
  function initAnalytics() {
    const donutHost = $("#categoryDonut");
    if (!donutHost) return;

    const dreams = loadDreams();
    const categoryColors = {
      Lucid: "#8B5CF6",
      Cosmic: "#06B6D4",
      Recurring: "#EC4899",
      Surreal: "#34D399",
      Peaceful: "#FBBF24",
      Nightmare: "#FB7185"
    };
    const moodById = (id) => MOODS.find((mood) => mood.id === id) || MOODS[0];
    const total = dreams.length;

    const parseISO = (iso) => new Date((iso || "").slice(0, 10) + "T12:00:00");
    const startOfWeek = (date) => {
      const copy = new Date(date);
      const day = (copy.getDay() + 6) % 7;
      copy.setDate(copy.getDate() - day);
      copy.setHours(0, 0, 0, 0);
      return copy;
    };
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    /* — KPIs — */
    const weekStart = new Date(now);
    weekStart.setDate(weekStart.getDate() - 6);
    const previousStart = new Date(now);
    previousStart.setDate(previousStart.getDate() - 13);
    const thisWeek = dreams.filter((dream) => parseISO(dream.date) >= weekStart).length;
    const lastWeek = dreams.filter((dream) => {
      const date = parseISO(dream.date);
      return date >= previousStart && date < weekStart;
    }).length;
    const avgLucidity = total
      ? dreams.reduce((sum, dream) => sum + Number(dream.lucidity || 0), 0) / total
      : 0;
    const lucidCount = dreams.filter((dream) => Number(dream.lucidity) >= 4).length;
    const dates = Array.from(new Set(dreams.map((dream) => dream.date))).sort();

    const setText = (id, value) => {
      const node = $("#" + id);
      if (node) node.textContent = value;
    };
    setText("kpiTotal", total);
    setText("kpiLucidity", avgLucidity.toFixed(1));
    setText("kpiWeek", thisWeek);
    setText("kpiTotalNote", total ? "across " + dates.length + " journaled nights" : "no dreams recorded yet");
    setText("kpiLucidityNote", lucidCount + " dreams at lucidity 4+");

    const weekNote = $("#kpiWeekNote");
    if (weekNote) {
      const delta = thisWeek - lastWeek;
      weekNote.innerHTML = delta === 0
        ? '<span class="trend">steady</span> vs. last week'
        : '<span class="trend ' + (delta < 0 ? "down" : "") + '">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + (delta > 0 ? "M12 19V5m0 0-6 6m6-6 6 6" : "M12 5v14m0 0 6-6m-6 6-6-6") + '"/></svg>' +
          (delta > 0 ? "+" : "") + delta + "</span> vs. last week";
    }

    /* — Keyword extraction (shared by KPI, cloud, insights) — */
    const stopwords = new Set(("the and that with this from have were was you your for are but not had has her his him she they them their there then than into onto over under about after before again while where when what which who whom whose how all any both each few more most other some such only own same too very can will just dont don't didn't i'm it's we're they're was were been being because through against between during without within across behind beside beyond toward towards upon among around down off out up one two three four five six seven eight nine ten something somewhere someone thing things really still even ever never always sometimes maybe almost become became felt feel feeling like looked looking seemed seemed could would should first last next another every each much many made make went came come take took know knew think thought remember remembered dream dreams dreaming woke waking wake sleep sleeping night nights").split(/\s+/));

    const keywordMap = new Map();
    dreams.forEach((dream) => {
      const source = (dream.body + " " + (dream.tags || []).join(" ")).toLowerCase();
      const words = source.match(/[a-z][a-z'-]{3,}/g) || [];
      const seen = new Set();
      words.forEach((raw) => {
        let word = raw.replace(/['-]+$/g, "");
        if (word.endsWith("'s")) word = word.slice(0, -2);
        if (word.length < 4 || stopwords.has(word)) return;
        if (word.endsWith("s") && word.length > 4) word = word.slice(0, -1);
        if (seen.has(word)) return;
        seen.add(word);
        keywordMap.set(word, (keywordMap.get(word) || 0) + 1);
      });
      (dream.tags || []).forEach((tag) => {
        const word = String(tag).toLowerCase().trim();
        if (word.length > 3) keywordMap.set(word, (keywordMap.get(word) || 0) + 1);
      });
    });
    const keywords = Array.from(keywordMap.entries())
      .filter(([, count]) => count > 1)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    setText("kpiMotifs", keywords.length);
    const motifNote = $("#kpiMotifsNote");
    if (motifNote) {
      motifNote.textContent = keywords.length
        ? "recurring across " + keywords.slice(0, 3).map((entry) => entry[0]).join(" · ")
        : "add more dreams to reveal patterns";
    }

    /* — Category donut — */
    const categoryCounts = CATEGORIES.map((category) => ({
      category,
      count: dreams.filter((dream) => dream.category === category).length
    })).filter((entry) => entry.count > 0);

    const radius = 48;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;
    const arcs = categoryCounts.map((entry) => {
      const portion = total ? entry.count / total : 0;
      const length = Math.max(portion * circumference - 2.5, 0);
      const arc =
        '<circle class="donut-arc" cx="60" cy="60" r="' + radius + '" fill="none" stroke="' +
        categoryColors[entry.category] + '" stroke-width="13" stroke-linecap="butt" ' +
        'stroke-dasharray="' + length.toFixed(2) + " " + (circumference - length).toFixed(2) + '" ' +
        'stroke-dashoffset="' + (-offset - 1.25).toFixed(2) + '" transform="rotate(-90 60 60)">' +
        "<title>" + escapeHTML(entry.category) + ": " + entry.count + " dreams</title></circle>";
      offset += portion * circumference;
      return arc;
    }).join("");

    donutHost.innerHTML =
      '<svg viewBox="0 0 120 120" role="img" aria-label="Dreams by category">' +
      '<circle cx="60" cy="60" r="' + radius + '" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="13"></circle>' +
      arcs +
      "</svg>" +
      '<div class="donut-center"><strong>' + total + "</strong><span>dreams</span></div>";

    const legend = $("#categoryLegend");
    if (legend) {
      legend.innerHTML = categoryCounts.length
        ? categoryCounts.map((entry) => {
            const percent = total ? Math.round((entry.count / total) * 100) : 0;
            return '<div class="legend-row"><i style="--c:' + categoryColors[entry.category] + '"></i>' +
              escapeHTML(entry.category) + "<b>" + percent + "%</b></div>";
          }).join("")
        : '<p class="small muted">No categories yet. Record a dream to begin.</p>';
    }

    /* — Frequency chart (last 8 weeks) — */
    const chartHost = $("#frequencyChart");
    if (chartHost) {
      const width = 720;
      const height = 240;
      const pad = { top: 22, right: 18, bottom: 34, left: 38 };
      const weeks = [];
      const thisWeekStart = startOfWeek(now);
      for (let i = 7; i >= 0; i--) {
        const start = new Date(thisWeekStart);
        start.setDate(start.getDate() - i * 7);
        const end = new Date(start);
        end.setDate(end.getDate() + 7);
        const count = dreams.filter((dream) => {
          const date = parseISO(dream.date);
          return date >= start && date < end;
        }).length;
        weeks.push({ start, count });
      }
      const maxCount = Math.max(2, ...weeks.map((week) => week.count));
      const innerW = width - pad.left - pad.right;
      const innerH = height - pad.top - pad.bottom;
      const step = weeks.length > 1 ? innerW / (weeks.length - 1) : innerW;
      const points = weeks.map((week, index) => ({
        x: pad.left + index * step,
        y: pad.top + innerH - (week.count / maxCount) * innerH,
        week
      }));

      let path = "M" + points[0].x + " " + points[0].y;
      for (let i = 1; i < points.length; i++) {
        const previous = points[i - 1];
        const point = points[i];
        const mid = (previous.x + point.x) / 2;
        path += " C " + mid + " " + previous.y + ", " + mid + " " + point.y + ", " + point.x + " " + point.y;
      }
      const baseline = pad.top + innerH;
      const areaPath = path + " L " + points[points.length - 1].x + " " + baseline + " L " + points[0].x + " " + baseline + " Z";

      const gridLines = [0, 1, 2, 3].map((i) => {
        const y = pad.top + (innerH / 3) * i;
        const value = Math.round(maxCount - (maxCount / 3) * i);
        return '<line class="grid-line" x1="' + pad.left + '" y1="' + y + '" x2="' + (width - pad.right) + '" y2="' + y + '"></line>' +
          '<text x="' + (pad.left - 10) + '" y="' + (y + 3) + '" text-anchor="end">' + value + "</text>";
      }).join("");

      const labels = points.map((point) =>
        '<text x="' + point.x + '" y="' + (height - 10) + '" text-anchor="middle">' +
        point.week.start.toLocaleDateString("en-US", { month: "short", day: "numeric" }) + "</text>"
      ).join("");

      const dots = points.map((point) => {
        const label = "Week of " + point.week.start.toLocaleDateString("en-US", { month: "short", day: "numeric" }) + ": " + point.week.count + " dream" + (point.week.count === 1 ? "" : "s");
        return '<circle class="point" cx="' + point.x + '" cy="' + point.y + '" r="4" tabindex="0" role="img" ' +
          'aria-label="' + escapeHTML(label) + '" data-tip="' + escapeHTML(label) + '"></circle>' +
          '<circle class="hit" cx="' + point.x + '" cy="' + point.y + '" r="16" data-tip="' + escapeHTML(label) + '"></circle>';
      }).join("");

      chartHost.innerHTML =
        '<svg viewBox="0 0 ' + width + " " + height + '" role="img" aria-label="Dream frequency over the last eight weeks">' +
        "<defs>" +
        '<linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">' +
        '<stop offset="0" stop-color="#8B5CF6" stop-opacity=".55"/>' +
        '<stop offset="1" stop-color="#8B5CF6" stop-opacity="0"/>' +
        "</linearGradient>" +
        '<linearGradient id="lineGrad" x1="0" y1="0" x2="1" y2="0">' +
        '<stop offset="0" stop-color="#8B5CF6"/>' +
        '<stop offset=".55" stop-color="#22D3EE"/>' +
        '<stop offset="1" stop-color="#F472B6"/>' +
        "</linearGradient>" +
        "</defs>" +
        gridLines +
        '<path class="area-fill" d="' + areaPath + '"></path>' +
        '<path class="line-path" d="' + path + '"></path>' +
        dots +
        labels +
        "</svg>";

      setText("frequencyRange", weeks[0].start.toLocaleDateString("en-US", { month: "short", day: "numeric" }) + " – " + now.toLocaleDateString("en-US", { month: "short", day: "numeric" }));

      let tip = $(".chart-tip");
      if (!tip) {
        tip = document.createElement("div");
        tip.className = "chart-tip";
        document.body.appendChild(tip);
      }
      const showTip = (target) => {
        const rect = target.getBoundingClientRect();
        tip.textContent = target.dataset.tip;
        tip.style.left = (rect.left + rect.width / 2) + "px";
        tip.style.top = (rect.top - 6) + "px";
        tip.classList.add("is-visible");
      };
      const hideTip = () => tip.classList.remove("is-visible");
      $$("[data-tip]", chartHost).forEach((target) => {
        target.addEventListener("pointerenter", () => showTip(target));
        target.addEventListener("pointerleave", hideTip);
        target.addEventListener("focus", () => showTip(target));
        target.addEventListener("blur", hideTip);
      });
    }

    /* — Mood distribution — */
    const moodHost = $("#moodBars");
    if (moodHost) {
      const counts = MOODS.map((mood) => ({
        ...mood,
        count: dreams.filter((dream) => dream.mood === mood.id).length
      }));
      const max = Math.max(1, ...counts.map((mood) => mood.count));
      moodHost.innerHTML = counts.map((mood) =>
        '<div class="bar-row"><span>' + escapeHTML(mood.label) + '</span>' +
        '<div class="bar-track"><div class="bar-fill" style="--c:' + mood.color + '" data-width="' + ((mood.count / max) * 100) + '"></div></div>' +
        "<b>" + mood.count + "</b></div>"
      ).join("");
      requestAnimationFrame(() => {
        $$(".bar-fill", moodHost).forEach((bar) => { bar.style.width = bar.dataset.width + "%"; });
      });
    }

    /* — Keyword cloud — */
    const cloud = $("#keywordCloud");
    if (cloud) {
      if (!keywords.length) {
        cloud.innerHTML = '<p class="small muted">Recurring symbols will appear here once you have at least two dreams. Repetition is where the meaning hides.</p>';
      } else {
        const top = keywords.slice(0, 14);
        const max = top[0][1];
        cloud.innerHTML = top.map(([word, count]) => {
          const size = (0.72 + (count / max) * 0.62).toFixed(2);
          return '<span class="kw" style="--s:' + size + 'rem" title="' + escapeHTML(word) + " appears in " + count + ' dreams">' +
            escapeHTML(titleCase(word)) + "<small>" + count + "</small></span>";
        }).join("");
      }
    }

    /* — Lucidity gauge — */
    const gauge = $("#gauge");
    if (gauge) {
      const percent = total ? clamp((avgLucidity / 5) * 100, 0, 100) : 0;
      gauge.style.setProperty("--p", percent.toFixed(1));
      setText("gaugeValue", avgLucidity.toFixed(1));
      setText("gaugeNote", total
        ? (avgLucidity >= 4 ? "High awareness. Your lucid mind is well practised." : avgLucidity >= 3 ? "A steady watcher. Occasional lucidity, strong recall." : "Dreams arrive as weather. Try a recall ritual before sleep.")
        : "Record dreams to measure lucidity.");
    }

    /* — Insights — */
    const insights = [];
    if (categoryCounts.length) {
      const topCategory = [...categoryCounts].sort((a, b) => b.count - a.count)[0];
      insights.push({
        icon: JOURNAL_ICONS.spark,
        title: "Dominant dream signature",
        body: "<b>" + escapeHTML(topCategory.category) + "</b> dreams shape your archive — " + topCategory.count + " of " + total + " entries, or " + Math.round((topCategory.count / total) * 100) + "% of the whole.",
        meta: "Category pattern"
      });
    }
    if (total) {
      const moodCounts = MOODS.map((mood) => ({ ...mood, count: dreams.filter((dream) => dream.mood === mood.id).length }));
      const topMood = moodCounts.sort((a, b) => b.count - a.count)[0];
      insights.push({
        icon: JOURNAL_ICONS.moon,
        title: "Emotional centre of gravity",
        body: "<b>" + escapeHTML(topMood.label) + "</b> is the feeling your dreams return to most, colouring " + topMood.count + " of your recorded nights.",
        meta: "Mood pattern"
      });
    }
    if (keywords.length) {
      const [word, count] = keywords[0];
      insights.push({
        icon: JOURNAL_ICONS.calendar,
        title: "A symbol asking for attention",
        body: "<b>" + escapeHTML(titleCase(word)) + "</b> recurs across " + count + " dreams. Recurring imagery often marks an unfinished question rather than a fixed meaning.",
        meta: "Recurring motif"
      });
    }
    if (total) {
      const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
      const dayCounts = weekdays.map((day) => ({ day, count: 0 }));
      dreams.forEach((dream) => { dayCounts[parseISO(dream.date).getDay()].count += 1; });
      const best = dayCounts.sort((a, b) => b.count - a.count)[0];
      insights.push({
        icon: JOURNAL_ICONS.spark,
        title: "Your recall rhythm",
        body: "Most dreams are captured on <b>" + escapeHTML(best.day) + "s</b>. Your journaling habit has the clearest signal around that day.",
        meta: "Temporal pattern"
      });
    }
    const insightHost = $("#insightList");
    if (insightHost) {
      insightHost.innerHTML = insights.length
        ? insights.map((insight) =>
            '<div class="insight"><span class="insight-icon">' + insight.icon + "</span><div><p>" + insight.body + "</p><small>" + insight.meta + "</small></div></div>"
          ).join("")
        : '<p class="small muted">Insights appear once your journal has a little weather in it.</p>';
    }

    const updated = $("#analyticsUpdated");
    if (updated) {
      updated.textContent = "Live from this browser · " + new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
    }

    /* — Export — */
    const exportButton = $("[data-export-journal]");
    if (exportButton) {
      exportButton.addEventListener("click", () => {
        const blob = new Blob([JSON.stringify(loadDreams(), null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "dreamscape-journal.json";
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
        toast("Journal exported", "A JSON copy of every dream is downloading.");
      });
    }

    window.addEventListener("storage", (event) => {
      if (event.key === KEY.journal) window.location.reload();
    });
  }

  /* 12. GALLERY & LIGHTBOX ============================================= */
  function initGallery() {
    const grid = $("#galleryGrid");
    if (!grid) return;

    const works = [
      { id: "g1", src: "assets/images/gallery-01.svg", w: 900, h: 1200, title: "The Violet Orchard", category: "Cosmic", dreamer: "Mara V.", date: "Nov 28", likes: 184, story: "A gateway opened between the pear trees behind my grandmother's orchard. The fruit glowed with names I had not spoken yet, and the air tasted faintly of rain that had not fallen." },
      { id: "g2", src: "assets/images/gallery-02.svg", w: 900, h: 900, title: "Tidewater Cathedral", category: "Nature", dreamer: "Jonah R.", date: "Nov 24", likes: 152, story: "The ocean pulled back to reveal a cathedral made of whalebone and sea glass. I walked its nave while the tide waited politely at the doors, holding its breath." },
      { id: "g3", src: "assets/images/gallery-03.svg", w: 900, h: 1125, title: "Nebula, Remembered", category: "Ethereal", dreamer: "Anaïs L.", date: "Nov 21", likes: 231, story: "I dreamed I was a nebula remembering what it was like to be a person. The stars kept asking me to describe the weather on Earth, and I kept saying: soft, blue, temporary." },
      { id: "g4", src: "assets/images/gallery-04.svg", w: 900, h: 1350, title: "The Watcher in the Reeds", category: "Nightmare", dreamer: "Ivo K.", date: "Nov 19", likes: 97, story: "Something stood in the reeds at the edge of the lake, patient as a lighthouse. It never moved, but every time I blinked it was a little closer. I woke before I could see its face. I am not sure it had one." },
      { id: "g5", src: "assets/images/gallery-05.svg", w: 900, h: 900, title: "Rift at the Edge of Morning", category: "Ethereal", dreamer: "Sera M.", date: "Nov 16", likes: 143, story: "The sky unstitched itself just before dawn and let a different sky through. For one breath I saw every version of my life happening at once, all of them looking up at the same impossible light." },
      { id: "g6", src: "assets/images/gallery-06.svg", w: 900, h: 1200, title: "Bloom of the Unsaid", category: "Surreal", dreamer: "Theo N.", date: "Nov 12", likes: 118, story: "Every sentence I had swallowed grew into a flower in my chest. By morning I was a garden. I have been trying to learn the names of what I did not say ever since." },
      { id: "g7", src: "assets/images/gallery-07.svg", w: 900, h: 1125, title: "Orbit of Small Gods", category: "Cosmic", dreamer: "Priya S.", date: "Nov 8", likes: 205, story: "Three tiny moons circled a sleeping planet in my bedroom. Each one had a door. I opened the smallest and found a version of myself who had chosen a completely different life, and she seemed happy." },
      { id: "g8", src: "assets/images/gallery-08.svg", w: 900, h: 1350, title: "The Quiet Monoliths", category: "Surreal", dreamer: "Elias F.", date: "Nov 4", likes: 76, story: "They rose out of the fog without sound, taller than any building I have ever seen. I understood they were not monuments but listeners, and that they had been waiting a very long time for someone to say something true." },
      { id: "g9", src: "assets/images/gallery-09.svg", w: 900, h: 900, title: "Lucid, At Last", category: "Lucid", dreamer: "Noor H.", date: "Oct 30", likes: 312, story: "I noticed the moon was on the wrong side of the sky, and the dream opened like a door. I flew over my sleeping city and touched every rooftop, just to prove I could." },
      { id: "g10", src: "assets/images/gallery-10.svg", w: 900, h: 1200, title: "Where the Sky Unstitches", category: "Cosmic", dreamer: "Mara V.", date: "Oct 26", likes: 166, story: "A seam of light opened above the sea and something enormous looked through. It was not frightening. It was like being seen by a sky that had been wondering where you went." },
      { id: "g11", src: "assets/images/gallery-11.svg", w: 900, h: 1125, title: "A Sea That Dreams Back", category: "Nature", dreamer: "Jonah R.", date: "Oct 22", likes: 128, story: "I swam into the horizon and discovered the sea was dreaming me. Its waves were thoughts, its salt was memory. When I surfaced, the shore had moved and my childhood was waiting on it." },
      { id: "g12", src: "assets/images/gallery-12.svg", w: 900, h: 900, title: "The Blue Hour", category: "Lucid", dreamer: "Sera M.", date: "Oct 18", likes: 271, story: "For one long blue hour I knew I was dreaming and chose to stay. No flying, no solving. I simply sat on a pier that did not exist and watched a sun that would never rise." }
    ];

    const filters = $$("[data-gallery-filter]");
    const countNode = $("#galleryCount");
    const dialog = $("#lightbox");
    const likes = store.get(KEY.galleryLikes, {});
    let activeFilter = "All";
    let list = works.slice();
    let index = 0;

    const isLiked = (id) => Boolean(likes[id]);

    const likeLabel = (work) => work.likes + (isLiked(work.id) ? 1 : 0);

    const refreshLikeUI = (id) => {
      $$("[data-like='" + id + "']").forEach((button) => {
        const work = works.find((item) => item.id === id);
        if (!work) return;
        const liked = isLiked(id);
        button.classList.toggle("is-liked", liked);
        button.setAttribute("aria-pressed", String(liked));
        button.setAttribute("aria-label", (liked ? "Unlike " : "Like ") + work.title + " (" + likeLabel(work) + " likes)");
        const count = button.querySelector("[data-like-count]");
        if (count) count.textContent = likeLabel(work);
      });
    };

    const toggleLike = (id) => {
      if (isLiked(id)) delete likes[id];
      else likes[id] = true;
      store.set(KEY.galleryLikes, likes);
      refreshLikeUI(id);
      if (likes[id]) toast("Saved to your constellation", "This artwork is now among your favourites.", "info");
    };

    grid.innerHTML = works.map((work) =>
      '<figure class="g-item" data-category="' + work.category + '" data-id="' + work.id + '">' +
      '<button class="g-open" type="button" data-open="' + work.id + '" aria-label="Open ' + escapeHTML(work.title) + ' in the lightbox">' +
      '<img src="' + work.src + '" width="' + work.w + '" height="' + work.h + '" loading="lazy" alt="' + escapeHTML(work.title + " — " + work.category + " dream artwork") + '">' +
      '<span class="g-overlay">' +
      '<span class="g-cat">' + escapeHTML(work.category) + "</span>" +
      '<span class="g-title">' + escapeHTML(work.title) + "</span>" +
      '<span class="g-meta">' + escapeHTML(work.dreamer) + "<i></i>" + escapeHTML(work.date) + " · " + escapeHTML(work.category) + "</span>" +
      "</span></button>" +
      '<button class="g-like ' + (isLiked(work.id) ? "is-liked" : "") + '" type="button" data-like="' + work.id + '" aria-pressed="' + isLiked(work.id) + '" aria-label="' + (isLiked(work.id) ? "Unlike " : "Like ") + escapeHTML(work.title) + " (" + likeLabel(work) + ' likes)">' +
      '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1L12 21l7.7-7.6 1.1-1a5.5 5.5 0 0 0 0-7.8Z"/></svg>' +
      "<span data-like-count>" + likeLabel(work) + "</span></button>" +
      "</figure>"
    ).join("");

    const applyFilter = () => {
      list = works.filter((work) => activeFilter === "All" || work.category === activeFilter);
      $$(".g-item", grid).forEach((item) => {
        item.classList.toggle("is-hidden", activeFilter !== "All" && item.dataset.category !== activeFilter);
      });
      if (countNode) countNode.textContent = list.length + (list.length === 1 ? " artwork" : " artworks");
    };

    filters.forEach((button) => {
      button.addEventListener("click", () => {
        activeFilter = button.dataset.galleryFilter;
        filters.forEach((other) => other.setAttribute("aria-pressed", String(other === button)));
        applyFilter();
      });
    });

    grid.addEventListener("click", (event) => {
      const likeButton = event.target.closest("[data-like]");
      if (likeButton) {
        event.stopPropagation();
        toggleLike(likeButton.dataset.like);
        return;
      }
      const openButton = event.target.closest("[data-open]");
      if (openButton) openLightbox(openButton.dataset.open);
    });

    const lbImage = $("#lbImage");
    const lbCategory = $("#lbCategory");
    const lbTitle = $("#lbTitle");
    const lbStory = $("#lbStory");
    const lbDreamer = $("#lbDreamer");
    const lbDate = $("#lbDate");
    const lbCounter = $("#lbCounter");
    const lbLike = $("#lbLike");
    const lbPrev = $("#lbPrev");
    const lbNext = $("#lbNext");

    const fillLightbox = () => {
      const work = list[index];
      if (!work) return;
      if (lbImage) {
        lbImage.src = work.src;
        lbImage.alt = work.title + " — " + work.category + " dream artwork";
      }
      if (lbCategory) lbCategory.textContent = work.category + " dream";
      if (lbTitle) lbTitle.textContent = work.title;
      if (lbStory) lbStory.textContent = work.story;
      if (lbDreamer) lbDreamer.textContent = work.dreamer;
      if (lbDate) lbDate.textContent = work.date + ", 2035";
      if (lbCounter) lbCounter.textContent = String(index + 1).padStart(2, "0") + " / " + String(list.length).padStart(2, "0");
      if (lbLike) {
        lbLike.dataset.like = work.id;
        refreshLikeUI(work.id);
        const count = lbLike.querySelector("[data-like-count]");
        if (count) count.textContent = likeLabel(work);
        lbLike.classList.toggle("is-liked", isLiked(work.id));
      }
      if (lbPrev) lbPrev.disabled = list.length < 2;
      if (lbNext) lbNext.disabled = list.length < 2;
    };

    const openLightbox = (id) => {
      list = works.filter((work) => activeFilter === "All" || work.category === activeFilter);
      index = Math.max(0, list.findIndex((work) => work.id === id));
      fillLightbox();
      if (dialog) {
        dialog.showModal();
        document.body.classList.add("no-scroll");
      }
    };

    const step = (direction) => {
      if (!list.length) return;
      index = (index + direction + list.length) % list.length;
      fillLightbox();
    };

    if (lbPrev) lbPrev.addEventListener("click", () => step(-1));
    if (lbNext) lbNext.addEventListener("click", () => step(1));
    if (lbLike) lbLike.addEventListener("click", () => toggleLike(lbLike.dataset.like));

    if (dialog) {
      dialog.addEventListener("close", () => document.body.classList.remove("no-scroll"));
      dialog.addEventListener("click", (event) => {
        if (event.target === dialog) dialog.close();
      });
      dialog.addEventListener("keydown", (event) => {
        if (event.key === "ArrowRight") { event.preventDefault(); step(1); }
        if (event.key === "ArrowLeft") { event.preventDefault(); step(-1); }
      });
      $$("[data-lb-close]").forEach((button) => button.addEventListener("click", () => dialog.close()));
    }

    applyFilter();
    refreshLikeUI("g1");
  }

  /* 13. STORY STUDIO ==================================================== */
  function initStoryStudio() {
    const form = $("#storyForm");
    const input = $("#dreamInput");
    if (!form || !input) return;

    const storyBody = $("#storyBody");
    const storyTitle = $("#storyTitle");
    const storyBadges = $("#storyBadges");
    const storyActions = $("#storyActions");
    const wordCount = $("#storyWordCount");
    const progress = $("#genProgress");
    const progressBar = $("#genBar");
    const progressStatus = $("#genStatus");
    const generateButton = $("#generateStory");
    const historyHost = $("#storyHistory");
    const historySection = $("#storyHistorySection");
    const journalPull = $("#journalPull");

    let current = null;
    let nonce = 0;
    let history = store.get(KEY.stories, []);
    if (!Array.isArray(history)) history = [];

    const GENRE_LABELS = { cosmic: "Cosmic", gothic: "Gothic", folkloric: "Folkloric", noir: "Noir", romantic: "Romantic" };
    const TONE_LABELS = { lyrical: "Lyrical", haunting: "Haunting", hopeful: "Hopeful" };
    const LENGTH_LABELS = { flash: "Flash", vignette: "Vignette", saga: "Saga" };

    const stops = new Set(("the and that with this from have were was you your for are but not had has her his him she they them their there then than into onto over under about after before again while where when what which who whom whose how all any both each few more most other some such only own same too very can will just dont don't didn't i'm it's we're they're was were been being because through against between during without within across behind beside beyond toward towards upon among around down off out up one two three four five six seven eight nine ten something somewhere someone thing things really still even ever never always sometimes maybe almost become became felt feel feeling like looked looking seemed could would should first last next another every each much many made make went came come take took know knew think thought remember remembered dream dreams dreaming woke waking wake sleep sleeping night nights").split(/\s+/));

    const settings = {
      cosmic: ["a coastline of black glass beneath three patient moons", "the observation deck of a star that had fallen asleep mid-sentence", "a city suspended inside a ring of violet dust"],
      gothic: ["a house with more doors than rooms", "a chapel where the candles burned cold", "a corridor lined with portraits that blinked when you passed"],
      folkloric: ["the edge of a forest that had no other side", "a village where every clock ran gently backward", "a road paved with river stones and the names of the lost"],
      noir: ["a rain-slick street after the last train had gone", "a hotel lobby where the clock had stopped at 3:17", "a diner at the edge of the city, lit like an aquarium"],
      romantic: ["a garden that existed only between two heartbeats", "a ballroom open to the night sky", "a shore where the tide wrote in cursive"]
    };
    const companions = [
      { name: "a fox with lantern eyes", pronoun: "it", line: "You are late, but the dream kept your place." },
      { name: "a stranger wearing your face", pronoun: "they", line: "You look different from the inside." },
      { name: "a heron assembled from static", pronoun: "it", line: "Carry this. You will need it before morning." },
      { name: "your grandmother, younger than you remember", pronoun: "she", line: "Sit. The tide is almost ready." },
      { name: "a child carrying a jar of moonlight", pronoun: "she", line: "I saved you a star. It is small, but it is yours." },
      { name: "a dog made of warm rain", pronoun: "it", line: "You came back. I knew you would come back." }
    ];
    const objects = [
      "a key that hums when it is remembered",
      "a mirror with no reflection but a heartbeat",
      "a map drawn on the inside of your wrist",
      "a jar of captured tide",
      "a book whose pages are all birds",
      "a small brass bell with no clapper",
      "a compass that points only toward what you miss"
    ];
    const times = ["three minutes before dawn", "the blue hour", "midnight and eleven minutes", "the hour when streetlights forget why they are on"];
    const sensations = ["the air has been expecting you", "someone has been dreaming you from the other side", "the world is holding its breath", "you have been here before and left something behind"];
    const actions = ["walking without a destination", "looking for a door you have seen before", "following a sound only you can hear", "carrying a lantern that gives off memory instead of light"];
    const surfaces = ["architecture", "weather", "colour of the air", "underside of everything", "quiet between two sounds"];
    const wakeImages = ["the ceiling is a pale, ordinary sky", "your room is full of the sea's quiet", "the morning light is the colour of the inside of a shell", "the clock insists it is 6:14 and has no memory of the dream"];
    const genreMiddles = {
      cosmic: "Above you, the sky rearranges itself into an instrument. Something enormous is playing it, and the notes arrive as weather. You feel briefly enormous, then briefly small, then exactly the right size.",
      gothic: "The house exhales. Somewhere a door closes that you never opened. The portraits turn their eyes away, as if granting you a privacy you did not ask for.",
      folkloric: "The road remembers everyone who has ever walked it. You can hear their footsteps folded into yours, a quiet chorus keeping time.",
      noir: "Rain writes its report against the glass. Every neon sign is advertising the same missing person. You check your reflection; it is still there, but it has stopped cooperating.",
      romantic: "The air turns the colour of a held breath. Everything softens at the edges, as if the world has decided, for one night, to be gentle with you."
    };
    const toneLines = {
      lyrical: "Grief and light, it turns out, are made of the same material. The dream does not explain itself; it simply becomes more true.",
      haunting: "Something behind you is patient in a way that feels almost kind. You do not turn around. You have learned what turning costs.",
      hopeful: "And yet the light holds. It always holds, even here. You wake with the taste of a beginning."
    };
    const titlePatterns = {
      cosmic: ["The {{k}} Constellation", "An Atlas of {{k}}", "What the {{k}} Remembers"],
      gothic: ["The {{k}} House", "What the {{k}} Remembers", "A Door for {{k}}"],
      folkloric: ["The {{k}} Road", "A Field Guide to {{k}}", "The Night the {{k}} Spoke"],
      noir: ["The {{k}} Case", "Letters from the {{k}}", "After the {{k}}"],
      romantic: ["The {{k}} Between Us", "A Small Astronomy of {{k}}", "Where the {{k}} Waits"]
    };

    const pick = (random, array) => array[Math.floor(random() * array.length)];

    const buildStory = (rawInput, genre, tone, length) => {
      const cleaned = rawInput.replace(/\s+/g, " ").trim();
      const words = cleaned.toLowerCase().match(/[a-z][a-z'-]{3,}/g) || [];
      const meaningful = words
        .map((word) => word.replace(/['-]+$/g, "").replace(/'s$/, ""))
        .filter((word) => word.length > 3 && !stops.has(word));
      const unique = Array.from(new Set(meaningful));
      const pool = unique.length ? unique : ["ocean", "door", "moon", "house", "rain"];
      const random = seededRandom(hashString(cleaned + genre + tone + length + nonce));
      const key = pick(random, pool);
      const key2 = pick(random, pool.filter((word) => word !== key).length ? pool.filter((word) => word !== key) : ["mirror", "forest", "staircase"]);
      const setting = pick(random, settings[genre]);
      const setting2 = pick(random, settings[genre]);
      const companion = pick(random, companions);
      const object = pick(random, objects);
      const secondObject = pick(random, objects);
      const time = pick(random, times);
      const sensation = pick(random, sensations);
      const action = pick(random, actions);
      const surface = pick(random, surfaces);
      const wake = pick(random, wakeImages);
      const capPronoun = companion.pronoun.charAt(0).toUpperCase() + companion.pronoun.slice(1);

      const excerptWords = cleaned.split(" ");
      let excerpt = excerptWords.slice(0, 16).join(" ");
      if (excerptWords.length > 16) excerpt += "…";

      const paragraphs = [];
      paragraphs.push(
        "It begins the way all true dreams begin: " + setting + ", " + time + ", and the quiet certainty that " + sensation + ". " +
        "You are " + action + " when " + companion.name + " arrives, carrying " + object + ". " +
        "“" + companion.line + "” " + capPronoun + " says. “The dream kept your place.”"
      );
      paragraphs.push(
        "You follow " + companion.name + " past " + setting2 + ". The word that keeps surfacing is " + key + ". " +
        "It is written into the " + surface + ", into the way the light leans, into the small architecture of everything you almost remember. " +
        "Every detail you carried in — the " + key + ", the " + key2 + ", the feeling of being watched by something benevolent — rearranges itself into a geography you can walk."
      );
      paragraphs.push(
        "The " + key + " is everywhere now: in the way " + key2 + " turns toward you like a listener, in the hush between one image and the next. " +
        "This is not a puzzle to solve. It is a language you are being taught to speak, one image at a time."
      );

      if (length !== "flash") {
        paragraphs.push(
          "You walk until the dream loosens its edges. " + genreMiddles[genre] + " " +
          companion.name + " stops. “Here,” " + companion.pronoun + " says. “This is where the dream keeps the thing you are not saying.” " +
          "You look down. In your hands: " + secondObject + ". It is warm, though it has never been alive."
        );
      }

      if (length === "saga") {
        paragraphs.push(
          "Time behaves strangely after that. The " + key + " multiplies; the " + key2 + " begins to hum. " +
          "You understand that you are not the only dreamer here. The place has been dreaming you back, patiently, for longer than you have had a name for it. " +
          "You say thank you, aloud, and the whole landscape answers in a colour you have never seen before."
        );
      }

      paragraphs.push(
        "When you wake, " + wake + ". The " + key + " is gone from the room, but its shape remains, the way light remains after a lamp is switched off. " +
        "You reach for your journal and write: “" + excerpt + "” " +
        toneLines[tone]
      );

      const pattern = pick(random, titlePatterns[genre]);
      const title = pattern.replace("{{k}}", titleCase(key));
      return { title, paragraphs, key };
    };

    const displayStory = (story, animate) => {
      current = story;
      if (!storyBody || !storyTitle) return;
      storyTitle.textContent = story.title;
      storyBody.innerHTML = '<div class="story-text">' +
        story.paragraphs.map((paragraph) => "<p>" + escapeHTML(paragraph) + "</p>").join("") +
        "</div>";
      if (storyBadges) {
        storyBadges.innerHTML =
          "<span>" + escapeHTML(story.genreLabel) + "</span>" +
          "<span>" + escapeHTML(story.toneLabel) + "</span>" +
          "<span>" + escapeHTML(story.lengthLabel) + "</span>";
      }
      if (storyActions) storyActions.hidden = false;
      if (wordCount) {
        const totalWords = story.paragraphs.join(" ").split(/\s+/).filter(Boolean).length;
        wordCount.textContent = totalWords + " words · " + story.paragraphs.length + " paragraphs";
      }
      if (animate) {
        $$(".story-text p", storyBody).forEach((paragraph) => {
          paragraph.style.animation = "none";
          void paragraph.offsetWidth;
          paragraph.style.animation = "";
        });
      }
    };

    const renderHistory = () => {
      if (!historyHost) return;
      const items = Array.isArray(history) ? history.slice(0, 3) : [];
      if (historySection) historySection.hidden = items.length === 0;
      if (!items.length) {
        historyHost.innerHTML = "";
        return;
      }
      historyHost.innerHTML = items.map((story, index) =>
        '<button class="mini-story" type="button" data-story-index="' + index + '">' +
        '<span class="ms-kicker">' + escapeHTML(story.genreLabel || "Story") + " · " + escapeHTML(story.toneLabel || "Lyrical") + "</span>" +
        "<h4>" + escapeHTML(story.title) + "</h4>" +
        "<p>" + escapeHTML(story.paragraphs[0]) + "</p>" +
        "</button>"
      ).join("");
    };

    if (historyHost) {
      historyHost.addEventListener("click", (event) => {
        const button = event.target.closest("[data-story-index]");
        if (!button) return;
        const story = history[Number(button.dataset.storyIndex)];
        if (!story) return;
        displayStory(story, true);
        const manuscript = $("#manuscript");
        if (manuscript) manuscript.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      });
    }

    /* Prompt starters */
    $$("[data-prompt]").forEach((chip) => {
      chip.addEventListener("click", () => {
        input.value = chip.dataset.prompt;
        input.dispatchEvent(new Event("input"));
        input.focus();
      });
    });

    /* Pull a dream from the journal */
    if (journalPull) {
      const dreams = loadDreams();
      journalPull.innerHTML = '<option value="">Pull a dream from your journal…</option>' +
        dreams.map((dream) => '<option value="' + escapeHTML(dream.id) + '">' + escapeHTML(dream.title) + "</option>").join("");
      journalPull.addEventListener("change", () => {
        const dream = dreams.find((item) => item.id === journalPull.value);
        if (!dream) return;
        input.value = dream.body;
        input.dispatchEvent(new Event("input"));
        input.focus();
        toast("Dream loaded", "“" + dream.title + "” is ready to be transformed.", "info");
      });
    }

    const readOptions = () => ({
      genre: (form.querySelector('input[name="storyGenre"]:checked') || {}).value || "cosmic",
      tone: (form.querySelector('input[name="storyTone"]:checked') || {}).value || "lyrical",
      length: (form.querySelector('input[name="storyLength"]:checked') || {}).value || "vignette"
    });

    const completeGeneration = (raw, options) => {
      nonce += 1;
      const built = buildStory(raw, options.genre, options.tone, options.length);
      const story = {
        title: built.title,
        paragraphs: built.paragraphs,
        genreLabel: GENRE_LABELS[options.genre],
        toneLabel: TONE_LABELS[options.tone],
        lengthLabel: LENGTH_LABELS[options.length],
        input: raw,
        createdAt: new Date().toISOString()
      };
      displayStory(story, true);
      history = [story, ...history.filter((entry) => entry.title !== story.title)].slice(0, 6);
      store.set(KEY.stories, history);
      renderHistory();
      toast("Story woven", "“" + story.title + "” is ready to read, copy, or keep.");
    };

    const generate = () => {
      const raw = input.value.trim();
      if (raw.length < 25) {
        const field = input.closest(".field");
        if (field) {
          field.classList.add("has-error");
          const note = field.querySelector(".field-error");
          if (note) note.textContent = "Give the story a little more to dream with — at least 25 characters.";
          input.addEventListener("input", () => field.classList.remove("has-error"), { once: true });
        }
        input.focus();
        toast("Not quite enough imagery", "Add a sentence or two from the dream first.", "error");
        return;
      }

      const options = readOptions();
      if (generateButton) generateButton.disabled = true;
      form.setAttribute("aria-busy", "true");
      if (progress) progress.classList.add("is-running");
      if (progressBar) progressBar.style.width = "8%";
      if (generateButton) generateButton.innerHTML = "Weaving the story…";

      const stages = ["Reading the symbols", "Finding the emotional centre", "Gathering imagery", "Weaving the narrative"];
      let stage = 0;
      if (progressStatus) progressStatus.textContent = stages[0];
      const ticker = setInterval(() => {
        stage = Math.min(stage + 1, stages.length - 1);
        if (progressStatus) progressStatus.textContent = stages[stage];
        if (progressBar) progressBar.style.width = [28, 52, 76, 92][stage] + "%";
      }, 520);

      setTimeout(() => {
        clearInterval(ticker);
        if (progressBar) progressBar.style.width = "100%";
        completeGeneration(raw, options);
        setTimeout(() => {
          if (progress) progress.classList.remove("is-running");
          if (generateButton) {
            generateButton.disabled = false;
            generateButton.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 1.9 6.1L20 11l-6.1 1.9L12 19l-1.9-6.1L4 11l6.1-1.9Z"/></svg>Weave my story';
          }
          form.removeAttribute("aria-busy");
        }, 320);
      }, 2350);
    };

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      generate();
    });

    const copyButton = $("#copyStory");
    if (copyButton) {
      copyButton.addEventListener("click", () => {
        if (!current) return;
        const text = current.title + "\n\n" + current.paragraphs.join("\n\n") + "\n\n— DreamScape AI";
        const clipboard = navigator.clipboard && window.isSecureContext
          ? navigator.clipboard.writeText(text)
          : new Promise((resolve, reject) => {
              const area = document.createElement("textarea");
              area.value = text;
              area.style.position = "fixed";
              area.style.opacity = "0";
              document.body.appendChild(area);
              area.select();
              try {
                document.execCommand("copy") ? resolve() : reject(new Error("Copy failed"));
              } catch (error) {
                reject(error);
              }
              area.remove();
            });
        clipboard.then(
          () => toast("Copied to clipboard", "The story is yours to carry anywhere."),
          () => toast("Could not copy", "Select the text manually and copy it from here.", "error")
        );
      });
    }

    const downloadButton = $("#downloadStory");
    if (downloadButton) {
      downloadButton.addEventListener("click", () => {
        if (!current) return;
        const text = current.title + "\n" + "A DreamScape AI story · " + current.genreLabel + " / " + current.toneLabel + "\n\n" +
          current.paragraphs.join("\n\n") + "\n\n— Generated with DreamScape AI";
        const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = current.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + ".txt";
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1200);
        toast("Story downloaded", "Your manuscript is saved as a text file.");
      });
    }

    const regenButton = $("#regenerateStory");
    if (regenButton) {
      regenButton.addEventListener("click", () => {
        if (current && current.input) input.value = current.input;
        generate();
      });
    }

    renderHistory();
  }

  /* 14. CONTACT ========================================================= */
  function initContact() {
    const form = $("#contactForm");
    if (!form) return;
    const success = $("#formSuccess");
    const status = $("#contactStatus");
    const submit = $("#contactSubmit");

    const showError = (control, message) => {
      if (!control) return;
      const field = control.closest(".field") || control.closest(".consent-field");
      control.setAttribute("aria-invalid", "true");
      if (field) {
        field.classList.add("has-error");
        const note = field.querySelector(".field-error");
        if (note) note.textContent = message;
      }
    };

    const clearError = (control) => {
      if (!control) return;
      control.removeAttribute("aria-invalid");
      const field = control.closest(".field") || control.closest(".consent-field");
      if (field) field.classList.remove("has-error");
    };

    $$("input, textarea, select", form).forEach((control) => {
      control.addEventListener("input", () => clearError(control));
      control.addEventListener("change", () => clearError(control));
    });

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const name = $("#contactName");
      const email = $("#contactEmail");
      const subject = $("#contactSubject");
      const message = $("#contactMessage");
      const consent = $("#contactConsent");
      let valid = true;

      if (!name.value.trim() || name.value.trim().length < 2) {
        showError(name, "Please tell us what to call you.");
        valid = false;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim())) {
        showError(email, "That email does not look complete.");
        valid = false;
      }
      if (!subject.value) {
        showError(subject, "Choose the closest topic.");
        valid = false;
      }
      if (!message.value.trim() || message.value.trim().length < 20) {
        showError(message, "A little more detail helps us help you.");
        valid = false;
      }
      if (!consent.checked) {
        showError(consent, "Please confirm we may reply to your message.");
        valid = false;
      }

      if (!valid) {
        if (status) status.textContent = "Some details need attention. Check the highlighted fields.";
        const firstInvalid = form.querySelector("[aria-invalid='true']");
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      if (submit) {
        submit.disabled = true;
        submit.textContent = "Sending…";
      }
      if (status) status.textContent = "Sending your message…";

      setTimeout(() => {
        const firstName = name.value.trim().split(" ")[0];
        form.hidden = true;
        if (success) {
          success.hidden = false;
          success.classList.add("is-visible");
          const heading = success.querySelector("h2");
          if (heading) {
            heading.textContent = "Thank you, " + firstName + ".";
            heading.focus();
          }
        }
        toast("Message received", "A real human will reply within two working days.");
        if (submit) {
          submit.disabled = false;
          submit.textContent = "Send message";
        }
        if (status) status.textContent = "";
      }, 850);
    });

    const again = $("#sendAnother");
    if (again) {
      again.addEventListener("click", () => {
        form.reset();
        form.hidden = false;
        if (success) {
          success.hidden = true;
          success.classList.remove("is-visible");
        }
        const counter = $("#contactMessageCount");
        if (counter) counter.textContent = "0 / 1000";
        const name = $("#contactName");
        if (name) name.focus();
      });
    }
  }

  /* 15. BOOT SEQUENCE =================================================== */
  function init() {
    initLoader();
    initAppearance();
    initStarfield();
    initPointerFX();
    initChrome();
    initReveal();
    initCounters();
    initPointerDecor();
    initFaq();
    initQuotes();
    initNewsletter();
    initSharedForms();

    const page = document.body.dataset.page;
    if (page === "journal") initJournal();
    if (page === "analytics") initAnalytics();
    if (page === "gallery") initGallery();
    if (page === "story") initStoryStudio();
    if (page === "contact") initContact();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
