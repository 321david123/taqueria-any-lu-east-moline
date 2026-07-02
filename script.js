/* =========================================================
   TAQUERIA ANY LU — interactions
   ========================================================= */
(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Lenis smooth scroll (single rAF driver) ---------- */
  var lenis = null;
  if (window.Lenis && !reduce) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true, wheelMultiplier: 1 });
    function raf(t) { lenis.raf(t); requestAnimationFrame(raf); }
    requestAnimationFrame(raf);
  }

  /* ---------- GSAP / ScrollTrigger ---------- */
  if (window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    if (lenis) { lenis.on("scroll", ScrollTrigger.update); }

    /* Reveal on scroll */
    gsap.utils.toArray("[data-reveal]").forEach(function (el) {
      gsap.fromTo(el, { opacity: 0, y: 28 }, {
        opacity: 1, y: 0, duration: 1, ease: "power3.out",
        scrollTrigger: { trigger: el, start: "top 88%" },
        onStart: function () { el.classList.add("is-visible"); }
      });
    });

    /* Hero headline lines */
    gsap.set("[data-hero-line]", { opacity: 0, y: 36 });
    gsap.to("[data-hero-line]", {
      opacity: 1, y: 0, duration: 1.1, ease: "power4.out",
      stagger: 0.12, delay: 0.25
    });

    /* Hero parallax (image drifts up on scroll) */
    if (!reduce) {
      gsap.to("#heroImg", {
        yPercent: 12, ease: "none",
        scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true }
      });
    }

    /* Parallax media blocks */
    if (!reduce) {
      gsap.utils.toArray("[data-parallax]").forEach(function (img) {
        gsap.fromTo(img, { yPercent: -6 }, {
          yPercent: 6, ease: "none",
          scrollTrigger: { trigger: img.closest("[data-parallax-wrap]") || img, start: "top bottom", end: "bottom top", scrub: true }
        });
      });
    }

    /* Letter-split signature titles */
    gsap.utils.toArray("[data-letters]").forEach(function (title) {
      var text = title.textContent;
      title.setAttribute("aria-label", text);
      title.innerHTML = "";
      text.split("").forEach(function (ch) {
        var span = document.createElement("span");
        span.className = "ltr";
        span.setAttribute("aria-hidden", "true");
        span.textContent = ch === " " ? " " : ch;
        title.appendChild(span);
      });
      gsap.fromTo(title.querySelectorAll(".ltr"),
        { opacity: 0, y: 24 },
        {
          opacity: 1, y: 0, duration: 0.6, ease: "power3.out", stagger: 0.025,
          scrollTrigger: { trigger: title, start: "top 86%" }
        });
    });

    /* Stat counters */
    gsap.utils.toArray("[data-count]").forEach(function (el) {
      var end = parseFloat(el.getAttribute("data-count"));
      var dec = parseInt(el.getAttribute("data-decimals") || "0", 10);
      var suffix = el.getAttribute("data-suffix") || "";
      var obj = { v: 0 };
      gsap.to(obj, {
        v: end, duration: 1.8, ease: "power2.out",
        scrollTrigger: { trigger: el, start: "top 88%", once: true },
        onUpdate: function () { el.textContent = obj.v.toFixed(dec) + suffix; },
        onComplete: function () { el.textContent = end.toFixed(dec) + suffix; }
      });
    });
  }

  /* ---------- Nav solid on scroll ---------- */
  var nav = document.getElementById("nav");
  function onScroll() {
    if (!nav) return;
    if (window.scrollY > 40) nav.classList.add("is-solid");
    else nav.classList.remove("is-solid");
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile overlay ---------- */
  var toggle = document.getElementById("navToggle");
  var overlay = document.getElementById("overlay");
  var overlayClose = document.getElementById("overlayClose");
  function openOverlay() {
    if (!overlay) return;
    overlay.classList.add("is-open");
    toggle && toggle.setAttribute("aria-expanded", "true");
    if (lenis) lenis.stop();
    document.body.style.overflow = "hidden";
  }
  function closeOverlay() {
    if (!overlay) return;
    overlay.classList.remove("is-open");
    toggle && toggle.setAttribute("aria-expanded", "false");
    if (lenis) lenis.start();
    document.body.style.overflow = "";
  }
  toggle && toggle.addEventListener("click", openOverlay);
  overlayClose && overlayClose.addEventListener("click", closeOverlay);
  overlay && overlay.querySelectorAll(".overlay__nav a").forEach(function (a) {
    a.addEventListener("click", closeOverlay);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeOverlay();
  });

  /* ---------- Smooth anchor scroll ---------- */
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener("click", function (e) {
      var id = a.getAttribute("href");
      if (id === "#" || id === "#top") {
        e.preventDefault();
        if (lenis) lenis.scrollTo(0); else window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      var target = document.querySelector(id);
      if (target) {
        e.preventDefault();
        if (lenis) lenis.scrollTo(target, { offset: -70 });
        else target.scrollIntoView({ behavior: "smooth" });
      }
    });
  });

  /* ---------- Menu tabs ---------- */
  var tabs = document.querySelectorAll(".menu__tab");
  var panels = document.querySelectorAll(".menu__panel");
  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      var name = tab.getAttribute("data-tab");
      tabs.forEach(function (t) {
        var on = t === tab;
        t.classList.toggle("is-active", on);
        t.setAttribute("aria-selected", on ? "true" : "false");
      });
      panels.forEach(function (p) {
        p.classList.toggle("is-active", p.getAttribute("data-panel") === name);
      });
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    });
  });

  /* ---------- Highlight today's row ONLY when actually open now ---------- */
  (function () {
    var hours = document.getElementById("hours");
    if (!hours) return;
    var rows = hours.querySelectorAll("tbody tr");
    if (!rows.length) return;
    // Open/close in minutes from midnight; close > 1440 would run past midnight into the next day.
    var HRS = {
      0: { o: 600, c: 900 },   // Sun 10:00 AM – 3:00 PM
      1: null,                 // Mon closed
      2: { o: 600, c: 1200 },  // Tue 10:00 AM – 8:00 PM
      3: { o: 600, c: 1200 },  // Wed 10:00 AM – 8:00 PM
      4: { o: 600, c: 1200 },  // Thu 10:00 AM – 8:00 PM
      5: { o: 600, c: 1380 },  // Fri 10:00 AM – 11:00 PM
      6: { o: 600, c: 1140 }   // Sat 10:00 AM – 7:00 PM
    };
    // Row order in markup: 0 Mon (closed), 1 Tue–Thu, 2 Fri, 3 Sat, 4 Sun
    var ROW = { 1: 0, 2: 1, 3: 1, 4: 1, 5: 2, 6: 3, 0: 4 };
    var d = new Date();
    var day = d.getDay(); // 0 Sun .. 6 Sat
    var now = d.getHours() * 60 + d.getMinutes();
    var idx = null;
    var t = HRS[day];
    if (t && now >= t.o && now < Math.min(t.c, 1440)) idx = ROW[day]; // today's shift, up to midnight
    if (idx == null) {
      var yday = (day + 6) % 7;
      var yt = HRS[yday];
      if (yt && yt.c > 1440 && now < yt.c - 1440) idx = ROW[yday]; // still open from last night's late shift
    }
    if (idx == null) return; // closed right now → no highlight, no "Open now"
    if (rows[idx] && !rows[idx].querySelector(".closed")) {
      rows[idx].classList.add("is-now");
    }
  })();

  /* ---------- Gallery swiper ---------- */
  if (window.Swiper && document.querySelector(".gallery__swiper")) {
    new Swiper(".gallery__swiper", {
      slidesPerView: "auto",
      spaceBetween: 20,
      grabCursor: true,
      navigation: { prevEl: ".gallery__btn--prev", nextEl: ".gallery__btn--next" },
      breakpoints: { 760: { spaceBetween: 28 } }
    });
  }

  /* ---------- Reviews swiper ---------- */
  if (window.Swiper && document.querySelector(".reviews__swiper")) {
    new Swiper(".reviews__swiper", {
      slidesPerView: 1,
      loop: true,
      autoplay: reduce ? false : { delay: 5500, disableOnInteraction: false },
      pagination: { el: ".reviews__dots", clickable: true },
      effect: "fade",
      fadeEffect: { crossFade: true }
    });
  }

})();
