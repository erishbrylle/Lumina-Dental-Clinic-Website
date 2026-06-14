/*
  ============================================================
  FILE: scripts.js
  PROJECT: Lumina by Doctor Angelie — Dental Clinic Website
  DESCRIPTION: All JavaScript for the site. Vanilla JS only.
               Covers: sticky navbar, mobile menu, smooth scroll,
               active nav tracking, fade-in animations,
               booking form with Formspree + validation,
               back-to-top button.
  ============================================================
*/

'use strict';

/* ============================================================
   UTILITY HELPERS
   ============================================================ */

/**
 * Debounce: delays execution of fn until after `wait` ms
 * have elapsed since the last invocation.
 */
function debounce(fn, wait) {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), wait);
  };
}

/**
 * Throttle: calls fn at most once per `limit` ms.
 */
function throttle(fn, limit) {
  let lastCall = 0;
  return function (...args) {
    const now = Date.now();
    if (now - lastCall >= limit) {
      lastCall = now;
      fn.apply(this, args);
    }
  };
}

/* ============================================================
   1. STICKY NAVBAR + SCROLL SHADOW
   ============================================================ */
(function initNavbar() {
  const navbar = document.getElementById('navbar');
  if (!navbar) return;

  const SCROLL_THRESHOLD = 20;

  function updateNavbar() {
    const scrolled = window.scrollY > SCROLL_THRESHOLD;
    navbar.classList.toggle('scrolled', scrolled);
  }

  window.addEventListener('scroll', throttle(updateNavbar, 80), { passive: true });
  updateNavbar(); // run once on load
})();


/* ============================================================
   2. MOBILE HAMBURGER MENU
   ============================================================ */
(function initMobileMenu() {
  const hamburger = document.getElementById('hamburger');
  const navMenu   = document.getElementById('navMenu');
  if (!hamburger || !navMenu) return;

  function openMenu() {
    navMenu.classList.add('is-open');
    hamburger.setAttribute('aria-expanded', 'true');
    document.addEventListener('click', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
  }

  function closeMenu() {
    navMenu.classList.remove('is-open');
    hamburger.setAttribute('aria-expanded', 'false');
    document.removeEventListener('click', handleOutsideClick);
    document.removeEventListener('keydown', handleEscape);
  }

  function handleOutsideClick(e) {
    if (!navMenu.contains(e.target) && !hamburger.contains(e.target)) {
      closeMenu();
    }
  }

  function handleEscape(e) {
    if (e.key === 'Escape') closeMenu();
  }

  hamburger.addEventListener('click', () => {
    const isOpen = hamburger.getAttribute('aria-expanded') === 'true';
    isOpen ? closeMenu() : openMenu();
  });

  // Close menu on nav link click
  navMenu.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', closeMenu);
  });
})();


/* ============================================================
   3. ACTIVE NAV LINK ON SCROLL (Intersection Observer)
   ============================================================ */
(function initActiveNav() {
  const sections  = document.querySelectorAll('section[id], header[id]');
  const navLinks  = document.querySelectorAll('.nav-link[data-section]');

  if (!sections.length || !navLinks.length) return;

  const navbarH = parseInt(
    getComputedStyle(document.documentElement).getPropertyValue('--navbar-h') || '72',
    10
  );

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;

        const sectionId = entry.target.id;

        navLinks.forEach(link => {
          const matches = link.dataset.section === sectionId;
          link.classList.toggle('is-active', matches);
        });
      });
    },
    {
      rootMargin: `-${navbarH + 1}px 0px -55% 0px`,
      threshold: 0,
    }
  );

  sections.forEach(section => observer.observe(section));
})();


/* ============================================================
   4. FADE-IN ON SCROLL (Intersection Observer)
   ============================================================ */
(function initFadeIn() {
  const fadeEls = document.querySelectorAll('.fade-in');
  if (!fadeEls.length) return;

  // Respect reduced motion preference
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (prefersReduced) {
    fadeEls.forEach(el => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target); // animate once
        }
      });
    },
    {
      rootMargin: '0px 0px -60px 0px',
      threshold: 0.08,
    }
  );

  fadeEls.forEach(el => observer.observe(el));
})();


/* ============================================================
   5. BACK TO TOP BUTTON
   ============================================================ */
(function initBackToTop() {
  const btn = document.getElementById('backToTop');
  if (!btn) return;

  const SHOW_THRESHOLD = 400;

  function updateVisibility() {
    btn.classList.toggle('is-visible', window.scrollY > SHOW_THRESHOLD);
  }

  window.addEventListener('scroll', throttle(updateVisibility, 100), { passive: true });

  btn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  updateVisibility();
})();


/* ============================================================
   6. SMOOTH SCROLL FOR HASH LINKS (fallback for older browsers)
   ============================================================ */
(function initSmoothScroll() {
  // Modern browsers handle scroll-behavior: smooth in CSS.
  // This is a JS fallback for links that might not be covered.
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      const targetId = this.getAttribute('href').slice(1);
      if (!targetId) return; // handles href="#" safely

      const target = document.getElementById(targetId);
      if (!target) return;

      e.preventDefault();

      const navbarH = parseInt(
        getComputedStyle(document.documentElement).getPropertyValue('--navbar-h') || '72',
        10
      );
      const targetTop = target.getBoundingClientRect().top + window.scrollY - navbarH;

      window.scrollTo({ top: targetTop, behavior: 'smooth' });
    });
  });
})();


/* ============================================================
   7. BOOKING FORM — Validation + Formspree Submission
   ============================================================ */
(function initBookingForm() {
  const form        = document.getElementById('bookingForm');
  const successEl   = document.getElementById('formSuccess');
  const newReqBtn   = document.getElementById('newRequestBtn');
  const submitBtn   = document.getElementById('submitBtn');

  if (!form) return;

  // ---- Set min date on date picker (today, no Tuesdays visually noted) ----
  const dateInput = document.getElementById('prefDate');
  if (dateInput) {
    const today = new Date();
    const yyyy  = today.getFullYear();
    const mm    = String(today.getMonth() + 1).padStart(2, '0');
    const dd    = String(today.getDate()).padStart(2, '0');
    dateInput.min = `${yyyy}-${mm}-${dd}`;
  }

  // ---- Validation rules ----
  const VALIDATORS = {
    fullName: {
      el: () => document.getElementById('fullName'),
      errEl: () => document.getElementById('fullName-error'),
      validate(val) {
        if (!val.trim())            return 'Please enter your full name.';
        if (val.trim().length < 2)  return 'Name must be at least 2 characters.';
        return null;
      },
    },
    phone: {
      el: () => document.getElementById('phone'),
      errEl: () => document.getElementById('phone-error'),
      validate(val) {
        if (!val.trim()) return 'Please enter your phone number.';
        // Allow +63, 09, or international formats with spaces/dashes
        const phoneRe = /^[+]?[\d\s\-().]{7,20}$/;
        if (!phoneRe.test(val.trim())) return 'Please enter a valid phone number.';
        return null;
      },
    },
    email: {
      el: () => document.getElementById('email'),
      errEl: () => document.getElementById('email-error'),
      validate(val) {
        if (!val.trim()) return 'Please enter your email address.';
        const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRe.test(val.trim())) return 'Please enter a valid email address.';
        return null;
      },
    },
    service: {
      el: () => document.getElementById('service'),
      errEl: () => document.getElementById('service-error'),
      validate(val) {
        if (!val) return 'Please select a service.';
        return null;
      },
    },
    prefDate: {
      el: () => document.getElementById('prefDate'),
      errEl: () => document.getElementById('prefDate-error'),
      validate(val) {
        if (!val) return 'Please select a preferred date.';

        const chosen = new Date(val + 'T00:00:00');
        const today  = new Date();
        today.setHours(0, 0, 0, 0);

        if (chosen < today) return 'Please choose a date today or in the future.';

        // Day 2 = Tuesday (0=Sun, 1=Mon, 2=Tue ...)
        if (chosen.getDay() === 2) {
          return 'We are closed on Tuesdays. Please choose another day.';
        }

        return null;
      },
    },
    prefTime: {
      el: () => document.getElementById('prefTime'),
      errEl: () => document.getElementById('prefTime-error'),
      validate(val) {
        if (!val) return 'Please select a preferred time slot.';
        return null;
      },
    },
  };

  // ---- Show / clear field error ----
  function showError(fieldKey, message) {
    const el    = VALIDATORS[fieldKey].el();
    const errEl = VALIDATORS[fieldKey].errEl();
    if (!el || !errEl) return;
    el.classList.add('is-invalid');
    el.setAttribute('aria-invalid', 'true');
    errEl.textContent = message;
  }

  function clearError(fieldKey) {
    const el    = VALIDATORS[fieldKey].el();
    const errEl = VALIDATORS[fieldKey].errEl();
    if (!el || !errEl) return;
    el.classList.remove('is-invalid');
    el.removeAttribute('aria-invalid');
    errEl.textContent = '';
  }

  // ---- Validate a single field ----
  function validateField(fieldKey) {
    const el  = VALIDATORS[fieldKey].el();
    if (!el) return true;
    const err = VALIDATORS[fieldKey].validate(el.value);
    if (err) {
      showError(fieldKey, err);
      return false;
    } else {
      clearError(fieldKey);
      return true;
    }
  }

  // ---- Validate all fields; returns true if all pass ----
  function validateAll() {
    let allValid = true;
    Object.keys(VALIDATORS).forEach(key => {
      if (!validateField(key)) allValid = false;
    });
    return allValid;
  }

  // ---- Inline validation on blur/change ----
  Object.keys(VALIDATORS).forEach(key => {
    const el = VALIDATORS[key].el();
    if (!el) return;
    const eventType = (el.tagName === 'SELECT') ? 'change' : 'blur';
    el.addEventListener(eventType, () => validateField(key));
    // Clear error on input while user is typing
    el.addEventListener('input', () => {
      if (el.classList.contains('is-invalid')) validateField(key);
    });
  });

  // ---- Collect form data ----
  function getFormData() {
    const data = {};
    Object.keys(VALIDATORS).forEach(key => {
      const el = VALIDATORS[key].el();
      if (el) data[key] = el.value;
    });
    const msgEl = document.getElementById('message');
    if (msgEl) data.message = msgEl.value;
    return data;
  }

  // ---- Notify clinic owner via Messenger (fire-and-forget) ----
  function notifyMessenger(data) {
    fetch('/.netlify/functions/notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).catch(() => {
      // Silent fail — Messenger notification is best-effort.
      // The patient's booking already went through via Formspree.
    });
  }

  // ---- Submit handler ----
  form.addEventListener('submit', async function (e) {
    e.preventDefault();

    if (!validateAll()) {
      // Focus first invalid field
      const firstInvalid = form.querySelector('.is-invalid');
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    // Show loading state
    const originalBtnHTML = submitBtn.innerHTML;
    submitBtn.classList.add('btn--loading');
    submitBtn.innerHTML = 'Sending…';

    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { 'Accept': 'application/json' },
        body: new FormData(form),
      });

      if (response.ok) {
        // Capture data before reset, then notify clinic owner via Messenger
        const bookingData = getFormData();
        notifyMessenger(bookingData);

        // Show success state
        form.style.display = 'none';
        successEl.classList.add('is-visible');
        successEl.removeAttribute('aria-hidden');
        successEl.focus();
        form.reset();
      } else {
        // Formspree returns JSON errors
        const data = await response.json().catch(() => ({}));
        const errMsg = (data.errors && data.errors[0]?.message)
          || 'Submission failed. Please try again or contact us directly.';
        showSubmitError(errMsg);
      }
    } catch (networkErr) {
      showSubmitError(
        'Network error. Please check your connection and try again.'
      );
    } finally {
      submitBtn.classList.remove('btn--loading');
      submitBtn.innerHTML = originalBtnHTML;
    }
  });

  // ---- Show a submit-level error ----
  function showSubmitError(message) {
    let submitErrEl = document.getElementById('submit-error');
    if (!submitErrEl) {
      submitErrEl = document.createElement('p');
      submitErrEl.id = 'submit-error';
      submitErrEl.setAttribute('role', 'alert');
      submitErrEl.setAttribute('aria-live', 'assertive');
      submitErrEl.style.cssText = [
        'color: var(--color-error)',
        'background: var(--color-error-light)',
        'border: 1px solid var(--color-error)',
        'border-radius: var(--radius-md)',
        'padding: var(--space-3) var(--space-4)',
        'font-size: var(--text-sm)',
        'font-weight: 500',
        'text-align: center',
        'margin-top: var(--space-2)',
      ].join(';');
      submitBtn.parentNode.appendChild(submitErrEl);
    }
    submitErrEl.textContent = message;
    submitErrEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  // ---- "Submit another request" button ----
  if (newReqBtn) {
    newReqBtn.addEventListener('click', () => {
      successEl.classList.remove('is-visible');
      successEl.setAttribute('aria-hidden', 'true');
      form.style.display = '';

      // Reset all errors
      Object.keys(VALIDATORS).forEach(key => clearError(key));

      // Focus first field
      const firstInput = form.querySelector('input, select, textarea');
      if (firstInput) firstInput.focus();
    });
  }
})();


/* ============================================================
   8. NAVBAR CTA — hidden on mobile (handled via CSS), but
      ensure clicks on any "Book Appointment" CTA still scroll
      correctly to the booking section.
   ============================================================ */
(function initCTALinks() {
  document.querySelectorAll('a[href="#booking"]').forEach(link => {
    link.addEventListener('click', function (e) {
      const target = document.getElementById('booking');
      if (!target) return;

      e.preventDefault();

      const navbarH = parseInt(
        getComputedStyle(document.documentElement).getPropertyValue('--navbar-h') || '72',
        10
      );

      const targetTop = target.getBoundingClientRect().top + window.scrollY - navbarH;
      window.scrollTo({ top: targetTop, behavior: 'smooth' });
    });
  });
})();


/* ============================================================
   9. SERVICE CARDS — keyboard accessibility (Enter/Space to
      activate focus state for keyboard users browsing cards)
   ============================================================ */
(function initServiceCards() {
  document.querySelectorAll('.service-card[tabindex="0"]').forEach(card => {
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        card.classList.toggle('is-focused');
      }
    });
    card.addEventListener('blur', () => card.classList.remove('is-focused'));
  });
})();


/* ============================================================
   10. ANNOUNCE PAGE READY (screen reader notification)
   ============================================================ */
(function announceReady() {
  const liveRegion = document.createElement('div');
  liveRegion.setAttribute('aria-live', 'polite');
  liveRegion.setAttribute('aria-atomic', 'true');
  liveRegion.className = 'sr-only';
  liveRegion.style.cssText = [
    'position: absolute',
    'width: 1px',
    'height: 1px',
    'padding: 0',
    'margin: -1px',
    'overflow: hidden',
    'clip: rect(0,0,0,0)',
    'white-space: nowrap',
    'border: 0',
  ].join(';');
  document.body.appendChild(liveRegion);

  window.addEventListener('load', () => {
    liveRegion.textContent = 'Lumina by Doctor Angelie website loaded.';
  });
})();
