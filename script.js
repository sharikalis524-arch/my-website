/* Sayyed Dental Clinic - Vanilla JS interactions
   - Mobile menu toggle + close on navigation
   - Active nav link highlight (IntersectionObserver)
   - Service "Book Now" buttons prefill appointment form
   - Appointment form validation + success message + reset
   - Testimonials slider (buttons, dots, autoplay, swipe)
   - Scroll reveals (fade in)
   - Gallery lightbox
*/

(() => {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

  // Footer year
  const yearEl = $("#year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  // Mobile nav
  const navToggle = $("#navToggle");
  const navMenu = $("#navMenu");

  const setNavOpen = (open) => {
    if (!navToggle || !navMenu) return;
    navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    navMenu.classList.toggle("open", open);
    document.body.style.overflow = open ? "hidden" : "";
  };

  if (navToggle && navMenu) {
    navToggle.addEventListener("click", () => {
      const open = navToggle.getAttribute("aria-expanded") !== "true";
      setNavOpen(open);
    });

    // Close on link click (mobile)
    $$(".nav-link", navMenu).forEach((a) => {
      a.addEventListener("click", () => setNavOpen(false));
    });

    // Close on Escape / outside click
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") setNavOpen(false);
    });
    document.addEventListener("click", (e) => {
      const isDesktop = window.matchMedia("(min-width: 980px)").matches;
      if (isDesktop) return;
      if (!navMenu.classList.contains("open")) return;
      const withinMenu = navMenu.contains(e.target);
      const withinToggle = navToggle.contains(e.target);
      if (!withinMenu && !withinToggle) setNavOpen(false);
    });
  }

  // Hide floating buttons near top for cleanliness
  const floatBtns = $$(".float");
  const setFloatHidden = () => {
    const hidden = window.scrollY < 240;
    floatBtns.forEach((b) => b.classList.toggle("hidden", hidden));
  };
  setFloatHidden();
  window.addEventListener("scroll", setFloatHidden, { passive: true });

  // Scroll reveal animations
  const revealEls = $$(".reveal");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reducedMotion) {
    revealEls.forEach((el) => el.classList.add("in"));
  } else if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            io.unobserve(entry.target);
          }
        }
      },
      { root: null, threshold: 0.12 }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    // Fallback: show everything
    revealEls.forEach((el) => el.classList.add("in"));
  }

  // Active nav highlight on scroll
  const navLinks = $$(".nav-link");
  const linkById = new Map(
    navLinks
      .map((a) => {
        const href = a.getAttribute("href") || "";
        const id = href.startsWith("#") ? href.slice(1) : "";
        return [id, a];
      })
      .filter(([id]) => Boolean(id))
  );

  const sectionIds = ["home", "services", "appointment", "team", "gallery", "contact"];
  const sections = sectionIds.map((id) => document.getElementById(id)).filter(Boolean);

  const setActiveLink = (id) => {
    navLinks.forEach((a) => a.classList.remove("active"));
    const link = linkById.get(id);
    if (link) link.classList.add("active");
  };

  if ("IntersectionObserver" in window && sections.length) {
    const secObserver = new IntersectionObserver(
      (entries) => {
        // Choose the most visible intersecting section
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => (b.intersectionRatio || 0) - (a.intersectionRatio || 0))[0];
        if (visible?.target?.id) setActiveLink(visible.target.id);
      },
      {
        root: null,
        threshold: [0.22, 0.35, 0.5, 0.65],
      }
    );
    sections.forEach((s) => secObserver.observe(s));
  } else {
    // Fallback: highlight Home
    setActiveLink("home");
  }

  // Services "Book Now" -> prefill dropdown + scroll
  const form = $("#appointmentForm");
  const serviceSelect = form ? $("select[name='service']", form) : null;
  const nameInput = form ? $("input[name='name']", form) : null;

  $$(".book-service").forEach((btn) => {
    btn.addEventListener("click", () => {
      const service = btn.getAttribute("data-service") || "";
      if (serviceSelect) {
        const options = Array.from(serviceSelect.options);
        const match = options.find((o) => o.textContent === service);
        if (match) serviceSelect.value = match.value;
        serviceSelect.dispatchEvent(new Event("change", { bubbles: true }));
      }
      const target = document.getElementById("appointment");
      if (target) target.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
      // Small delay to allow scroll, then focus
      window.setTimeout(() => nameInput?.focus?.(), 250);
    });
  });

  // Appointment form validation
  const alertEl = $("#formAlert");

  const showAlert = (type, message) => {
    if (!alertEl) return;
    alertEl.classList.remove("success", "error", "show");
    alertEl.classList.add("show", type);
    alertEl.textContent = message;
  };

  const clearAlert = () => {
    if (!alertEl) return;
    alertEl.classList.remove("success", "error", "show");
    alertEl.textContent = "";
  };

  const setInvalid = (el, invalid) => {
    if (!el) return;
    el.setAttribute("aria-invalid", invalid ? "true" : "false");
  };

  const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i.test(email.trim());
  const normalizePhone = (phone) => phone.replace(/[^\d+]/g, "").trim();
  const isValidPhone = (phone) => {
    const p = normalizePhone(phone);
    // Accept +country or local; require at least 10 digits
    const digits = p.replace(/\D/g, "");
    return digits.length >= 10;
  };

  const setMinDateToday = () => {
    if (!form) return;
    const dateEl = $("input[name='date']", form);
    if (!dateEl) return;
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    dateEl.min = `${yyyy}-${mm}-${dd}`;
  };
  setMinDateToday();

  if (form) {
    const inputs = $$("input, select", form);
    inputs.forEach((el) => {
      el.addEventListener("input", () => setInvalid(el, false));
      el.addEventListener("change", () => setInvalid(el, false));
      el.addEventListener("focus", clearAlert);
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      clearAlert();

      const data = new FormData(form);
      const name = String(data.get("name") || "").trim();
      const phone = String(data.get("phone") || "").trim();
      const email = String(data.get("email") || "").trim();
      const date = String(data.get("date") || "").trim();
      const time = String(data.get("time") || "").trim();
      const service = String(data.get("service") || "").trim();

      let firstInvalid = null;

      const nameEl = $("input[name='name']", form);
      const phoneEl = $("input[name='phone']", form);
      const emailEl = $("input[name='email']", form);
      const dateEl = $("input[name='date']", form);
      const timeEl = $("input[name='time']", form);
      const serviceEl = $("select[name='service']", form);

      const mark = (el, ok) => {
        setInvalid(el, !ok);
        if (!ok && !firstInvalid) firstInvalid = el;
      };

      mark(nameEl, name.length >= 2);
      mark(phoneEl, isValidPhone(phone));
      mark(emailEl, isValidEmail(email));
      mark(dateEl, Boolean(date));
      mark(timeEl, Boolean(time));
      mark(serviceEl, Boolean(service));

      if (firstInvalid) {
        showAlert("error", "Please fill all required fields correctly.");
        firstInvalid.focus?.();
        return;
      }

      showAlert(
        "success",
        `Appointment request received. We’ll contact you shortly to confirm your ${service} slot on ${date} at ${time}.`
      );
      form.reset();
      setMinDateToday();
    });
  }

  // Testimonials slider
  const slider = document.querySelector("[data-slider]");
  if (slider) {
    const track = slider.querySelector("[data-track]");
    const prevBtn = slider.querySelector("[data-prev]");
    const nextBtn = slider.querySelector("[data-next]");
    const dotsWrap = slider.querySelector("[data-dots]");
    const slides = track ? Array.from(track.children) : [];

    let index = 0;
    let autoplay = null;
    const AUTOPLAY_MS = 5200;

    const renderDots = () => {
      if (!dotsWrap) return;
      dotsWrap.innerHTML = "";
      slides.forEach((_, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "dot-btn";
        b.setAttribute("aria-label", `Go to testimonial ${i + 1}`);
        b.setAttribute("aria-current", i === index ? "true" : "false");
        b.addEventListener("click", () => goTo(i, true));
        dotsWrap.appendChild(b);
      });
    };

    const update = () => {
      if (!track) return;
      const x = -index * 100;
      track.style.transform = `translateX(${x}%)`;
      $$(".dot-btn", dotsWrap || document).forEach((d, i) =>
        d.setAttribute("aria-current", i === index ? "true" : "false")
      );
    };

    const goTo = (i, userInitiated = false) => {
      index = clamp(i, 0, Math.max(0, slides.length - 1));
      update();
      if (userInitiated) restartAutoplay();
    };

    const next = (userInitiated = false) => {
      const atEnd = index >= slides.length - 1;
      goTo(atEnd ? 0 : index + 1, userInitiated);
    };

    const prev = (userInitiated = false) => {
      const atStart = index <= 0;
      goTo(atStart ? slides.length - 1 : index - 1, userInitiated);
    };

    const stopAutoplay = () => {
      if (autoplay) window.clearInterval(autoplay);
      autoplay = null;
    };

    const startAutoplay = () => {
      if (reducedMotion) return;
      stopAutoplay();
      autoplay = window.setInterval(() => next(false), AUTOPLAY_MS);
    };

    const restartAutoplay = () => {
      stopAutoplay();
      startAutoplay();
    };

    renderDots();
    update();
    startAutoplay();

    prevBtn?.addEventListener("click", () => prev(true));
    nextBtn?.addEventListener("click", () => next(true));

    // Pause on hover/focus (desktop)
    slider.addEventListener("mouseenter", stopAutoplay);
    slider.addEventListener("mouseleave", startAutoplay);
    slider.addEventListener("focusin", stopAutoplay);
    slider.addEventListener("focusout", startAutoplay);

    // Swipe support
    let startX = 0;
    let dx = 0;
    let isDown = false;

    const onDown = (x) => {
      isDown = true;
      startX = x;
      dx = 0;
      stopAutoplay();
    };
    const onMove = (x) => {
      if (!isDown) return;
      dx = x - startX;
    };
    const onUp = () => {
      if (!isDown) return;
      isDown = false;
      const threshold = 40;
      if (dx > threshold) prev(true);
      else if (dx < -threshold) next(true);
      startAutoplay();
    };

    slider.addEventListener("pointerdown", (e) => onDown(e.clientX));
    slider.addEventListener("pointermove", (e) => onMove(e.clientX));
    slider.addEventListener("pointerup", onUp);
    slider.addEventListener("pointercancel", onUp);
    slider.addEventListener("pointerleave", onUp);
  }

  // Gallery lightbox
  const lightbox = $("#lightbox");
  const lightboxImg = $("#lightboxImg");
  const openLightbox = (src) => {
    if (!lightbox || !lightboxImg) return;
    lightboxImg.src = src;
    lightbox.classList.add("open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  };
  const closeLightbox = () => {
    if (!lightbox || !lightboxImg) return;
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
    lightboxImg.src = "";
    document.body.style.overflow = "";
  };

  $$(".gallery-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      const src = btn.getAttribute("data-lightbox");
      if (src) openLightbox(src);
    });
  });

  if (lightbox) {
    $$("[data-close]", lightbox).forEach((el) => el.addEventListener("click", closeLightbox));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && lightbox.classList.contains("open")) closeLightbox();
    });
  }
})();

