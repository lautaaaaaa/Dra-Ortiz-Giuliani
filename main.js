(function () {
  "use strict";

  var $ = function (sel, scope) { return (scope || document).querySelector(sel); };
  var $$ = function (sel, scope) { return Array.from((scope || document).querySelectorAll(sel)); };

  function safe(fn, name) {
    try { fn(); } catch (e) { console.warn("[" + name + "]", e); }
  }

  /* ── Nav solidify ── */
  function initNavSolidify() {
    var nav = $("#main-nav");
    if (!nav) return;
    var check = function () {
      if (window.scrollY > 80) nav.classList.add("is-solid");
      else nav.classList.remove("is-solid");
    };
    window.addEventListener("scroll", check, { passive: true });
    check();
  }

  /* ── Mobile menu ── */
  function initMobileMenu() {
    var btn = $("#nav-hamburger");
    var links = $(".nav__links");
    if (!btn || !links) return;
    btn.addEventListener("click", function () {
      var open = links.classList.toggle("is-open");
      btn.setAttribute("aria-expanded", open);
      document.body.style.overflow = open ? "hidden" : "";
    });
    links.addEventListener("click", function (e) {
      if (e.target.tagName === "A") {
        links.classList.remove("is-open");
        btn.setAttribute("aria-expanded", "false");
        document.body.style.overflow = "";
      }
    });
  }

  /* ── Reveal on scroll ── */
  function initReveals() {
    var els = $$(".reveal:not([data-split])");
    if (!els.length) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add("is-visible");
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.01, rootMargin: "0px 0px -2% 0px" });
    els.forEach(function (el) { io.observe(el); });
    setTimeout(function () {
      els.forEach(function (el) {
        if (!el.classList.contains("is-visible") && el.getBoundingClientRect().top < window.innerHeight) {
          el.classList.add("is-visible");
        }
      });
    }, 6000);
  }

  /* ── Before/After sliders ── */
  function initBeforeAfterSliders() {
    $$("[data-slider]").forEach(function (slider) {
      var id = slider.dataset.slider;
      var afterEl = $("#ba-after-" + id);
      var handleEl = $("#ba-handle-" + id);
      if (!afterEl || !handleEl) return;
      var dragging = false;
      function update(x) {
        var rect = slider.getBoundingClientRect();
        var pct = Math.max(0, Math.min(100, ((x - rect.left) / rect.width) * 100));
        afterEl.style.clipPath = "inset(0 0 0 " + pct + "%)";
        handleEl.style.left = pct + "%";
      }
      slider.addEventListener("mousedown", function (e) { e.preventDefault(); dragging = true; update(e.clientX); });
      window.addEventListener("mousemove", function (e) { if (dragging) { e.preventDefault(); update(e.clientX); } });
      window.addEventListener("mouseup", function () { dragging = false; });
      slider.addEventListener("touchstart", function (e) { e.preventDefault(); dragging = true; update(e.touches[0].clientX); });
      window.addEventListener("touchmove", function (e) { if (dragging) { e.preventDefault(); update(e.touches[0].clientX); } }, { passive: false });
      window.addEventListener("touchend", function () { dragging = false; });
    });
  }

  /* ── Booking calendar ── */
  function initBookingCalendar() {
    var daysContainer = $("#booking-days");
    var monthLabel = $("#booking-month-label");
    var prevBtn = $("#booking-prev");
    var nextBtn = $("#booking-next");
    var slotsEl = $("#booking-slots");
    var formWrap = $("#booking-form-wrap");
    var form = $("#booking-form");
    var successEl = $("#booking-success");
    if (!daysContainer) return;

    var now = new Date();
    var currentMonth = now.getMonth();
    var currentYear = now.getFullYear();
    var selectedDate = null;
    var selectedSlot = null;
    var months = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];

    function renderMonth() {
      monthLabel.textContent = months[currentMonth] + " " + currentYear;
      prevBtn.disabled = (currentMonth === now.getMonth() && currentYear === now.getFullYear());
      daysContainer.innerHTML = "";
      var first = new Date(currentYear, currentMonth, 1);
      var startDay = (first.getDay() + 6) % 7;
      var daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
      for (var i = 0; i < startDay; i++) {
        var empty = document.createElement("div");
        empty.className = "booking-day is-empty";
        daysContainer.appendChild(empty);
      }
      for (var d = 1; d <= daysInMonth; d++) {
        var btn = document.createElement("button");
        btn.className = "booking-day";
        btn.textContent = d;
        btn.type = "button";
        var thisDate = new Date(currentYear, currentMonth, d);
        if (thisDate < new Date(now.getFullYear(), now.getMonth(), now.getDate())) {
          btn.classList.add("is-past");
        }
        if (d === now.getDate() && currentMonth === now.getMonth() && currentYear === now.getFullYear()) {
          btn.classList.add("is-today");
        }
        if (thisDate.getDay() === 0) btn.classList.add("is-past");
        btn.dataset.day = d;
        btn.addEventListener("click", selectDay);
        daysContainer.appendChild(btn);
      }
    }

    function selectDay(e) {
      $$(".booking-day.is-selected", daysContainer).forEach(function (b) { b.classList.remove("is-selected"); });
      e.target.classList.add("is-selected");
      selectedDate = e.target.dataset.day + " " + months[currentMonth] + " " + currentYear;
      slotsEl.hidden = false;
      formWrap.hidden = true;
      successEl.hidden = true;
    }

    prevBtn.addEventListener("click", function () {
      currentMonth--;
      if (currentMonth < 0) { currentMonth = 11; currentYear--; }
      renderMonth();
    });
    nextBtn.addEventListener("click", function () {
      currentMonth++;
      if (currentMonth > 11) { currentMonth = 0; currentYear++; }
      renderMonth();
    });

    $$(".slot:not(.slot--busy)").forEach(function (s) {
      s.addEventListener("click", function () {
        $$(".slot.is-selected").forEach(function (b) { b.classList.remove("is-selected"); });
        s.classList.add("is-selected");
        selectedSlot = s.dataset.time;
        formWrap.hidden = false;
      });
    });

    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var inputs = $$(".booking-input", form);
        var name = inputs[0] ? inputs[0].value.trim() : "";
        var phone = inputs[1] ? inputs[1].value.trim() : "";
        if (!name || !phone) return;
        var msg = "Hola Dra. Ortiz, soy " + name + ". Quiero agendar una evaluación para el " + (selectedDate || "próximo día disponible") + " a las " + (selectedSlot || "") + ". Mi teléfono es " + phone + ".";
        window.open("https://wa.me/17872702737?text=" + encodeURIComponent(msg), "_blank");
        formWrap.hidden = true;
        slotsEl.hidden = true;
        successEl.hidden = false;
      });
    }

    renderMonth();
  }

  /* ── WhatsApp float ── */
  function initWAFloat() {
    var waFloat = $("#wa-float");
    if (!waFloat) return;
    var shown = false;
    window.addEventListener("scroll", function () {
      if (!shown && window.scrollY > 300) {
        shown = true;
        waFloat.classList.add("is-visible");
      }
    }, { passive: true });
  }

  /* ── Smooth scroll ── */
  function initSmoothScroll() {
    document.addEventListener("click", function (e) {
      var a = e.target.closest('a[href^="#"]');
      if (!a) return;
      var id = a.getAttribute("href");
      if (!id || id === "#") return;
      var el = document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      var navOffset = 80;
      window.scrollTo({
        top: el.getBoundingClientRect().top + window.scrollY - navOffset,
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
      });
    });
  }

  /* ── Count up animation ── */
  function initCountUp() {
    $$("[data-count-to]").forEach(function (el) {
      var target = parseInt(el.dataset.countTo, 10);
      var suffix = el.dataset.suffix || "";
      var animated = false;
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting && !animated) {
            animated = true;
            io.unobserve(el);
            var start = 0;
            var duration = 2000;
            var startTime = null;
            function step(timestamp) {
              if (!startTime) startTime = timestamp;
              var progress = Math.min((timestamp - startTime) / duration, 1);
              var eased = 1 - Math.pow(1 - progress, 3);
              el.textContent = Math.floor(eased * target) + suffix;
              if (progress < 1) requestAnimationFrame(step);
            }
            requestAnimationFrame(step);
          }
        });
      }, { threshold: 0.3 });
      io.observe(el);
    });
  }

  /* ── Hero entrance ── */
  function initHeroReady() {
    var hero = $(".hero");
    if (!hero) return;
    hero.style.opacity = "0";
    setTimeout(function () {
      hero.style.transition = "opacity 1s var(--ease-out)";
      hero.style.opacity = "1";
    }, 100);
  }

  /* ── GSAP reveals (if available) ── */
  function initGSAPReveals() {
    if (!window.gsap || !window.ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);
  }

  /* ── Boot ── */
  function boot() {
    safe(initHeroReady, "initHeroReady");
    safe(initNavSolidify, "initNavSolidify");
    safe(initMobileMenu, "initMobileMenu");
    safe(initReveals, "initReveals");
    safe(initBeforeAfterSliders, "initBeforeAfterSliders");
    safe(initBookingCalendar, "initBookingCalendar");
    safe(initWAFloat, "initWAFloat");
    safe(initSmoothScroll, "initSmoothScroll");
    safe(initCountUp, "initCountUp");
    safe(initGSAPReveals, "initGSAPReveals");
    document.documentElement.classList.add("is-ready");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
