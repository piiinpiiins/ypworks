/* ============================================================
   Living Machines Lab — service site
   - Scroll reveal for [data-reveal] (same idea as the original motion.js).
     Loaded in <head> so the .motion class is set before paint.
   - Contact form: preselects the service from ?service=… and, until a
     form service is chosen, shows a notice instead of sending anything.
   ============================================================ */
(function () {
  "use strict";

  var root = document.documentElement;
  var reduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  if (!reduce && "IntersectionObserver" in window) root.classList.add("motion");

  function startReveal() {
    var els = document.querySelectorAll("[data-reveal]");
    if (!root.classList.contains("motion")) return;

    // stagger siblings inside the same grid
    Array.prototype.forEach.call(document.querySelectorAll("[data-stagger]"), function (grid) {
      Array.prototype.forEach.call(grid.querySelectorAll("[data-reveal]"), function (el, i) {
        el.style.setProperty("--i", i % 8);
      });
    });

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in-view");
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0 });

    Array.prototype.forEach.call(els, function (el) { observer.observe(el); });

    // safety net: reveal anything already on screen once everything has loaded
    window.addEventListener("load", function () {
      var vh = window.innerHeight || document.documentElement.clientHeight;
      Array.prototype.forEach.call(els, function (el) {
        var r = el.getBoundingClientRect();
        if (r.top < vh && r.bottom > 0) el.classList.add("in-view");
      });
    });
  }

  function initContactForm() {
    var form = document.getElementById("inquiry-form");
    if (!form) return;

    var params = new URLSearchParams(location.search);
    var service = params.get("service");
    if (service) {
      var radio = form.querySelector('input[name="service"][value="' + service.replace(/[^a-z-]/g, "") + '"]');
      if (radio) radio.checked = true;
    }

    var preview = document.getElementById("form-status");
    var result = document.getElementById("form-result");
    var button = form.querySelector('button[type="submit"]');
    var endpoint = form.getAttribute("data-endpoint");
    var en = (document.documentElement.lang || "").indexOf("en") === 0;
    var msg = en ? {
      sending: "Sending…",
      success: "Thank you, your inquiry has been received. I'll reply within 3 working days.",
      error: "Something went wrong. Please try again later, or email apinrec@gmail.com directly."
    } : {
      sending: "送出中…",
      success: "謝謝，已經收到你的洽詢。我會在 3 個工作天內回覆。",
      error: "送出失敗，請稍後再試，或直接寫信到 apinrec@gmail.com。"
    };

    function show(text) {
      result.textContent = text;
      result.hidden = false;
      result.focus();
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!form.reportValidity()) return;

      // Until the Formspree URL is filled into data-endpoint, nothing is sent or stored.
      if (!endpoint) {
        preview.hidden = false;
        preview.focus();
        return;
      }

      button.disabled = true;
      show(msg.sending);
      fetch(endpoint, {
        method: "POST",
        body: new FormData(form),
        headers: { Accept: "application/json" }
      }).then(function (res) {
        if (!res.ok) throw new Error(res.status);
        form.reset();
        show(msg.success);
      }).catch(function () {
        show(msg.error);
      }).then(function () {
        button.disabled = false;
      });
    });
  }

  function initCaseFilter() {
    var bar = document.getElementById("case-filter");
    if (!bar) return;
    var buttons = bar.querySelectorAll("button[data-filter]");
    var cards = document.querySelectorAll("[data-service]");

    function apply(filter) {
      Array.prototype.forEach.call(buttons, function (b) {
        b.setAttribute("aria-pressed", String(b.getAttribute("data-filter") === filter));
      });
      Array.prototype.forEach.call(cards, function (card) {
        var show = filter === "all" || card.getAttribute("data-service") === filter;
        card.hidden = !show;
        if (show) card.classList.add("in-view");
      });
    }

    Array.prototype.forEach.call(buttons, function (b) {
      b.addEventListener("click", function () { apply(b.getAttribute("data-filter")); });
    });

    var initial = new URLSearchParams(location.search).get("service");
    var valid = Array.prototype.some.call(buttons, function (b) { return b.getAttribute("data-filter") === initial; });
    apply(valid ? initial : "all");
  }

  // Short looping clips autoplay muted. For people who prefer reduced motion,
  // stop the autoplay and show the controls so they can play it themselves.
  function initVideos() {
    if (!reduce) return;
    Array.prototype.forEach.call(document.querySelectorAll("video[autoplay]"), function (v) {
      v.removeAttribute("autoplay");
      v.pause();
      v.controls = true;
    });
  }

  // Contact email link: add a subject line, naming the service when the page
  // was opened from a service button (contact.html?service=…).
  function initMailto() {
    var link = document.querySelector("a[data-mailto-subject]");
    if (!link) return;
    var en = (document.documentElement.lang || "").indexOf("en") === 0;
    var names = en
      ? { "workshops": "Workshops & Courses", "lab-setup": "Lab Setup Consulting", "material-rd": "Material R&D" }
      : { "workshops": "工作坊與課程", "lab-setup": "實驗室建置顧問", "material-rd": "材料研發合作" };
    var subject = link.getAttribute("data-mailto-subject");
    var service = new URLSearchParams(location.search).get("service");
    if (service && names.hasOwnProperty(service)) subject += (en ? ": " : "：") + names[service];
    link.href = link.getAttribute("href").split("?")[0] + "?subject=" + encodeURIComponent(subject);
  }

  // Review mode: ?marks in the URL shows the .ph / .tbc markers and their notes.
  function initMarks() {
    if (!/[?&]marks(=|&|$)/.test(location.search)) return;
    root.classList.add("show-marks");
    Array.prototype.forEach.call(document.querySelectorAll(".tbc[data-note]"), function (el) {
      el.title = el.getAttribute("data-note");
    });
  }

  function init() {
    startReveal();
    initContactForm();
    initCaseFilter();
    initVideos();
    initMailto();
    initMarks();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
