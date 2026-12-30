// Nav: become opaque on scroll
const nav = document.getElementById('nav');
const burger = document.querySelector('.burger');
const mobileMenu = document.querySelector('.mobile-menu');

window.addEventListener('scroll', () => {
  nav.classList.toggle('scrolled', window.scrollY > 60);
}, { passive: true });

// Burger menu
burger.addEventListener('click', () => mobileMenu.classList.toggle('open'));
mobileMenu.querySelectorAll('a').forEach(a =>
  a.addEventListener('click', () => mobileMenu.classList.remove('open'))
);

// Hero subtle zoom on load
document.getElementById('hero').classList.add('loaded');

// Force hero video autoplay (some iOS browsers block the autoplay attribute)
const heroVideo = document.querySelector('.hero-video');
if (heroVideo) {
  const tryPlay = () => heroVideo.play().catch(() => {});
  tryPlay();
  document.addEventListener('touchstart', tryPlay, { once: true });
  document.addEventListener('click', tryPlay, { once: true });
}

// Footer year
document.getElementById('year').textContent = new Date().getFullYear();

// ── Gallery Carousel ──────────────────────────────────────────

const galleryItemEls = Array.from(document.querySelectorAll('#gallery .gallery-item'));
const galleryData = galleryItemEls.map(el => ({
  src: el.querySelector('img').getAttribute('src'),
  alt: el.querySelector('img').getAttribute('alt'),
  cat: el.dataset.cat
}));

let currentFilter = 'highlights';
let carouselIndex = 0;
let currentFilteredData = getFilteredData('highlights');

// Dataset used by the Show All lightbox (deduplicated when Show All opens)
let showAllData = galleryData;

function getItemsPerView() {
  if (window.innerWidth >= 900) return 3;
  if (window.innerWidth >= 600) return 2;
  return 1;
}

function getFilteredData(filter) {
  if (filter === 'all') return galleryData;
  return galleryData.filter(d => d.cat === filter);
}

// Strip category prefix and optional leading "N_" to get the base photo filename
function getBaseName(src) {
  const filename = src.split('/').pop();
  const withoutCat = filename.replace(/^(highlights|outdoors|interiors|bedrooms|winecellar)_/, '');
  return withoutCat.replace(/^\d+_/, '');
}

function updateMobileArrows() {
  carouselMobilePrev.disabled = carouselIndex === 0;
  carouselMobileNext.disabled = carouselIndex >= currentFilteredData.length - 1;
}

function renderCarousel() {
  const perView = getItemsPerView();
  const total = currentFilteredData.length;
  const isMobile = window.innerWidth <= 600;

  carouselIndex = total <= perView
    ? 0
    : Math.max(0, Math.min(carouselIndex, total - perView));

  const track = document.getElementById('carouselTrack');
  track.innerHTML = '';

  if (isMobile) {
    // All slides rendered at once — scroll-snap handles navigation natively
    currentFilteredData.forEach((item, i) => {
      const slide = document.createElement('div');
      slide.className = 'carousel-slide';
      const img = document.createElement('img');
      img.src = item.src;
      img.alt = item.alt;
      img.loading = 'lazy';
      slide.appendChild(img);
      slide.addEventListener('click', () => openLightbox(currentFilteredData, i));
      track.appendChild(slide);
    });
    carouselViewport.scrollLeft = 0;
    carouselIndex = 0;
    updateMobileArrows();
  } else {
    const page = currentFilteredData.slice(carouselIndex, carouselIndex + perView);
    page.forEach((item, i) => {
      const slide = document.createElement('div');
      slide.className = 'carousel-slide';
      const img = document.createElement('img');
      img.src = item.src;
      img.alt = item.alt;
      img.loading = 'lazy';
      slide.appendChild(img);
      const absIdx = carouselIndex + i;
      slide.addEventListener('click', () => openLightbox(currentFilteredData, absIdx));
      track.appendChild(slide);
    });
  }

  // Counter
  const counter = document.getElementById('carouselCounter');
  if (total === 0) {
    counter.textContent = '';
  } else {
    const end = Math.min(carouselIndex + perView, total);
    counter.textContent = isMobile
      ? `1 of ${total}`
      : `${carouselIndex + 1}–${end} of ${total}`;
  }

  // Arrow states (desktop only — arrows hidden on mobile)
  document.getElementById('carouselPrev').disabled = carouselIndex === 0;
  document.getElementById('carouselNext').disabled = carouselIndex + perView >= total;
}

// ── Show All refs + helpers ──────────────────────────────────
const carouselWrap        = document.querySelector('.gallery-carousel-wrap');
const carouselCounterEl   = document.getElementById('carouselCounter');
const carouselMobileNavEl = document.getElementById('carouselMobileNav');
const carouselMobilePrev  = document.getElementById('carouselMobilePrev');
const carouselMobileNext  = document.getElementById('carouselMobileNext');
const showAllBtn          = document.getElementById('showAllBtn');
const galleryExpanded     = document.getElementById('galleryExpanded');
const showAllText         = showAllBtn.querySelector('.show-all-text');

function setCarouselVisible(visible) {
  carouselWrap.style.display        = visible ? '' : 'none';
  carouselCounterEl.style.display   = visible ? '' : 'none';
  carouselMobileNavEl.style.display = visible ? '' : 'none';
}

function closeShowAll() {
  // Restore all gallery items (undo deduplication)
  galleryItemEls.forEach(el => { el.style.display = ''; });
  showAllData = galleryData;
  galleryExpanded.classList.remove('open');
  showAllBtn.classList.remove('active');
  showAllText.textContent = 'Show all';
  setCarouselVisible(true);
}

// Filter buttons — also closes Show All if open
document.querySelectorAll('.filter-btn:not(.show-all-btn)').forEach(btn => {
  btn.addEventListener('click', () => {
    if (galleryExpanded.classList.contains('open')) closeShowAll();
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    currentFilteredData = getFilteredData(currentFilter);
    carouselIndex = 0;
    renderCarousel();
  });
});

// Carousel navigation — one slide at a time (desktop only)
document.getElementById('carouselPrev').addEventListener('click', () => {
  if (carouselIndex > 0) {
    carouselIndex--;
    renderCarousel();
  }
});

document.getElementById('carouselNext').addEventListener('click', () => {
  if (carouselIndex + getItemsPerView() < currentFilteredData.length) {
    carouselIndex++;
    renderCarousel();
  }
});

// Touch swipe on carousel — desktop only; mobile uses native scroll-snap
let carouselTouchX = 0;
const carouselViewport = document.querySelector('.carousel-viewport');
carouselViewport.addEventListener('touchstart', e => {
  carouselTouchX = e.touches[0].clientX;
}, { passive: true });
carouselViewport.addEventListener('touchend', e => {
  if (window.innerWidth <= 600) return; // scroll-snap handles mobile
  const dx = e.changedTouches[0].clientX - carouselTouchX;
  if (Math.abs(dx) > 50) {
    if (dx < 0 && carouselIndex + getItemsPerView() < currentFilteredData.length) {
      carouselIndex++;
      renderCarousel();
    } else if (dx > 0 && carouselIndex > 0) {
      carouselIndex--;
      renderCarousel();
    }
  }
});

// Mobile arrows below carousel — scroll one slide at a time
carouselMobilePrev.addEventListener('click', () => {
  const slide = carouselViewport.querySelector('.carousel-slide');
  if (slide) carouselViewport.scrollBy({ left: -(slide.offsetWidth + 12), behavior: 'smooth' });
});
carouselMobileNext.addEventListener('click', () => {
  const slide = carouselViewport.querySelector('.carousel-slide');
  if (slide) carouselViewport.scrollBy({ left: slide.offsetWidth + 12, behavior: 'smooth' });
});

// Mobile: update counter and arrow states as user scrolls between snapped slides
carouselViewport.addEventListener('scroll', () => {
  if (window.innerWidth > 600) return;
  const slide = carouselViewport.querySelector('.carousel-slide');
  if (!slide) return;
  const slideWidth = slide.offsetWidth + 12;
  const idx = Math.round(carouselViewport.scrollLeft / slideWidth);
  const total = currentFilteredData.length;
  if (idx !== carouselIndex && idx >= 0 && idx < total) {
    carouselIndex = idx;
    document.getElementById('carouselCounter').textContent = `${idx + 1} of ${total}`;
    updateMobileArrows();
  }
}, { passive: true });

// Resize: re-render to adjust slides per view
let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(renderCarousel, 150);
}, { passive: true });

// Initial render
renderCarousel();

// ── Show All toggle ──────────────────────────────────────────
showAllBtn.addEventListener('click', () => {
  const opening = !galleryExpanded.classList.contains('open');

  if (opening) {
    // Deduplicate gallery items by base photo filename
    const seen = new Set();
    const unique = [];
    galleryItemEls.forEach((el, i) => {
      const src = el.querySelector('img').getAttribute('src');
      const base = getBaseName(src);
      if (seen.has(base)) {
        el.style.display = 'none';
      } else {
        seen.add(base);
        el.style.display = '';
        unique.push(galleryData[i]);
      }
    });
    showAllData = unique;

    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    showAllBtn.classList.add('active');
    showAllText.textContent = 'Hide all';
    galleryExpanded.classList.add('open');
    setCarouselVisible(false);
  } else {
    closeShowAll();
    document.querySelector('[data-filter="highlights"]').classList.add('active');
    currentFilter = 'highlights';
    currentFilteredData = getFilteredData('highlights');
    carouselIndex = 0;
    renderCarousel();
  }
});

// Expanded grid item clicks → lightbox (uses deduplicated showAllData when Show All is open)
galleryItemEls.forEach(el => {
  el.addEventListener('click', () => {
    const src = el.querySelector('img').getAttribute('src');
    const idx = showAllData.findIndex(d => d.src === src);
    if (idx >= 0) openLightbox(showAllData, idx);
  });
});

// ── Lightbox ────────────────────────────────────────────────
const lightbox = document.getElementById('lightbox');
const lbImg    = document.getElementById('lb-img');
const lbClose  = document.querySelector('.lb-close');
const lbPrev   = document.querySelector('.lb-prev');
const lbNext   = document.querySelector('.lb-next');

let lbItems = [];
let lbIndex = 0;

function openLightbox(items, index) {
  lbItems = items;
  lbIndex = index;
  updateLightboxImage();
  lightbox.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function updateLightboxImage() {
  const item = lbItems[lbIndex];
  lbImg.src = item.src;
  lbImg.alt = item.alt;
}

function closeLightbox() {
  lightbox.classList.remove('open');
  document.body.style.overflow = '';
  lbImg.src = '';
}

function showLbNext() {
  lbIndex = (lbIndex + 1) % lbItems.length;
  updateLightboxImage();
}

function showLbPrev() {
  lbIndex = (lbIndex - 1 + lbItems.length) % lbItems.length;
  updateLightboxImage();
}

lbClose.addEventListener('click', closeLightbox);
lbNext.addEventListener('click', showLbNext);
lbPrev.addEventListener('click', showLbPrev);

lightbox.addEventListener('click', e => {
  if (e.target === lightbox) closeLightbox();
});

document.addEventListener('keydown', e => {
  if (!lightbox.classList.contains('open')) return;
  if (e.key === 'Escape')     closeLightbox();
  if (e.key === 'ArrowRight') showLbNext();
  if (e.key === 'ArrowLeft')  showLbPrev();
});

// Touch swipe in lightbox
let touchStartX = 0;
lightbox.addEventListener('touchstart', e => { touchStartX = e.touches[0].clientX; }, { passive: true });
lightbox.addEventListener('touchend', e => {
  const dx = e.changedTouches[0].clientX - touchStartX;
  if (Math.abs(dx) > 50) dx < 0 ? showLbNext() : showLbPrev();
});

// ── Amenities toggle ────────────────────────────────────────
function toggleAmenities() {
  const preview = document.getElementById('amenitiesPreview');
  const full    = document.getElementById('amenitiesFull');
  if (full.classList.contains('show')) {
    full.classList.remove('show');
    preview.classList.remove('hidden');
  } else {
    full.classList.add('show');
    preview.classList.add('hidden');
  }
}
document.querySelectorAll('.amenity-toggle').forEach(btn =>
  btn.addEventListener('click', toggleAmenities)
);

// ── Booking form ────────────────────────────────────────────
const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

function toISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDisplayDate(date) {
  return `${date.getDate()} ${MONTH_NAMES[date.getMonth()]} ${date.getFullYear()}`;
}

const checkinHidden       = document.getElementById('checkinDate');
const checkoutHidden      = document.getElementById('checkoutDate');
const bookingForm         = document.getElementById('bookingForm');
const privacyConsent      = document.getElementById('privacyConsent');
const submitButtonWrap    = document.getElementById('submitButtonWrap');
const submitButton        = bookingForm.querySelector('.btn-submit');

function updateSubmitButton() {
  const enabled = privacyConsent.checked;
  submitButton.disabled = !enabled;
  submitButtonWrap.classList.toggle('is-enabled', enabled);
  submitButtonWrap.tabIndex = enabled ? -1 : 0;
  submitButtonWrap.classList.remove('is-visible');
}

privacyConsent.addEventListener('change', updateSubmitButton);
submitButtonWrap.addEventListener('click', () => {
  if (privacyConsent.checked) return;
  submitButtonWrap.classList.add('is-visible');
});
submitButtonWrap.addEventListener('pointerleave', () => {
  submitButtonWrap.classList.remove('is-visible');
});
document.addEventListener('click', e => {
  if (!submitButtonWrap.contains(e.target)) {
    submitButtonWrap.classList.remove('is-visible');
  }
});
updateSubmitButton();

const dateBoxCheckin   = document.getElementById('dateBoxCheckin');
const dateBoxCheckout  = document.getElementById('dateBoxCheckout');
const checkinDisplay   = document.getElementById('checkinDisplay');
const checkoutDisplay  = document.getElementById('checkoutDisplay');
const clearCheckin     = document.getElementById('clearCheckin');
const clearCheckout    = document.getElementById('clearCheckout');

function setActiveBox(box) {
  dateBoxCheckin.classList.toggle('date-box--active', box === 'checkin');
  dateBoxCheckout.classList.toggle('date-box--active', box === 'checkout');
}

function clearActiveBox() {
  dateBoxCheckin.classList.remove('date-box--active');
  dateBoxCheckout.classList.remove('date-box--active');
}

function updateCheckinUI(date) {
  if (date) {
    checkinDisplay.textContent = formatDisplayDate(date);
    checkinDisplay.classList.add('date-box__value--set');
    clearCheckin.hidden = false;
    checkinHidden.value = toISODate(date);
  } else {
    checkinDisplay.textContent = 'Add date';
    checkinDisplay.classList.remove('date-box__value--set');
    clearCheckin.hidden = true;
    checkinHidden.value = '';
  }
  dateBoxCheckin.classList.remove('date-box--error');
}

function updateCheckoutUI(date) {
  if (date) {
    checkoutDisplay.textContent = formatDisplayDate(date);
    checkoutDisplay.classList.add('date-box__value--set');
    clearCheckout.hidden = false;
    checkoutHidden.value = toISODate(date);
  } else {
    checkoutDisplay.textContent = 'Add date';
    checkoutDisplay.classList.remove('date-box__value--set');
    clearCheckout.hidden = true;
    checkoutHidden.value = '';
  }
  dateBoxCheckout.classList.remove('date-box--error');
}

const SHOW_MONTHS = window.innerWidth >= 768 ? 2 : 1;

// Restrict bookings to at most 18 months from today
const MAX_BOOKING_MONTHS = 18;
const maxBookingDate = new Date();
maxBookingDate.setMonth(maxBookingDate.getMonth() + MAX_BOOKING_MONTHS);

// ── Availability data ────────────────────────────────────────
let bookedRanges = [];
fetch('data/bookings.json')
  .then(r => r.json())
  .then(data => { bookedRanges = data.booked || []; })
  .catch(() => { bookedRanges = []; });

function isBookedSaturday(d) {
  for (const r of bookedRanges) {
    const from = new Date(r.from + 'T00:00:00');
    const to   = new Date(r.to   + 'T00:00:00');
    if (d >= from && d < to) return true;
  }
  return false;
}

function maxCheckoutDate(ci) {
  let max = new Date(ci);
  max.setDate(max.getDate() + 28);
  for (const r of bookedRanges) {
    const from = new Date(r.from + 'T00:00:00');
    if (from > ci && from < max) max = from;
  }
  // enforce global maximum booking date
  if (max > maxBookingDate) max = new Date(maxBookingDate);
  return max;
}

function stayOverlapsBooking(ci, co) {
  for (const r of bookedRanges) {
    const from = new Date(r.from + 'T00:00:00');
    const to   = new Date(r.to   + 'T00:00:00');
    if (ci < to && co > from) return true;
  }
  return false;
}

let rangePicker;

function updateCalendarDays(fp) {
  const hasCheckin = !!checkinHidden.value;
  const maxCo = hasCheckin ? maxCheckoutDate(new Date(checkinHidden.value + 'T00:00:00')) : null;

  fp.calendarContainer.querySelectorAll('.flatpickr-day').forEach(dayElem => {
    if (!dayElem.dateObj) return;
    const d = dayElem.dateObj;

    if (!dayElem._listenerAdded) {
      dayElem._listenerAdded = true;
      dayElem.addEventListener('click', e => { if (dayElem._blocked) e.stopPropagation(); });
    }

    dayElem.classList.remove('not-saturday', 'is-booked');
    dayElem.removeAttribute('title');
    dayElem._blocked = false;

    if (d.getDay() !== 6) {
      dayElem.classList.add('not-saturday');
      dayElem._blocked = true;
      return;
    }

    if (isBookedSaturday(d)) {
      dayElem.classList.add('is-booked');
      dayElem.title = 'Booked';
      if (!hasCheckin || (maxCo && d > maxCo)) dayElem._blocked = true;
      return;
    }

    // block dates beyond the global booking limit
    if (d > maxBookingDate) {
      dayElem.classList.add('not-saturday');
      dayElem._blocked = true;
      return;
    }

    if (maxCo && d > maxCo) {
      dayElem.classList.add('not-saturday');
      dayElem._blocked = true;
    }
  });
}

rangePicker = flatpickr('#rangeFlatpickr', {
  mode: 'range',
  dateFormat: 'Y-m-d',
  minDate: 'today',
  maxDate: toISODate(maxBookingDate),
  showMonths: SHOW_MONTHS,
  positionElement: document.getElementById('datePickerRow'),
  disableMobile: true,
  onOpen(_sd, _ds, fp) { updateCalendarDays(fp); },
  onMonthChange(_sd, _ds, fp) { updateCalendarDays(fp); },
  onYearChange(_sd, _ds, fp) { updateCalendarDays(fp); },
  onChange(selectedDates) {
    if (selectedDates.length === 0) {
      updateCheckinUI(null);
      updateCheckoutUI(null);
      setTimeout(() => updateCalendarDays(rangePicker), 0);
    } else if (selectedDates.length === 1) {
      if (selectedDates[0].getDay() !== 6) { rangePicker.clear(); return; }
      updateCheckinUI(selectedDates[0]);
      updateCheckoutUI(null);
      setActiveBox('checkout');
      setTimeout(() => updateCalendarDays(rangePicker), 0);
    } else {
      const [ci, co] = selectedDates;
      const weeks = Math.round((co - ci) / (7 * 24 * 3600 * 1000));
      if (weeks < 1 || weeks > 4 || stayOverlapsBooking(ci, co)) {
        rangePicker.setDate([ci], false);
        updateCheckinUI(ci);
        updateCheckoutUI(null);
        setActiveBox('checkout');
        setTimeout(() => updateCalendarDays(rangePicker), 0);
        return;
      }
      updateCheckinUI(ci);
      updateCheckoutUI(co);
      clearActiveBox();
      rangePicker.close();
    }
  },
  onClose() { clearActiveBox(); }
});

// CHECK-IN box click — clears everything and restarts
dateBoxCheckin.addEventListener('click', e => {
  if (clearCheckin.contains(e.target)) return;
  rangePicker.clear();
  setActiveBox('checkin');
  rangePicker.open();
});

// CHECKOUT box click — opens calendar; starts from check-in step if none set yet
dateBoxCheckout.addEventListener('click', e => {
  if (clearCheckout.contains(e.target)) return;
  setActiveBox(checkinHidden.value ? 'checkout' : 'checkin');
  rangePicker.open();
});

// Clear check-in: wipe both dates
clearCheckin.addEventListener('click', e => {
  e.stopPropagation();
  rangePicker.clear();
});

// Clear checkout: keep check-in, re-open for new checkout
clearCheckout.addEventListener('click', e => {
  e.stopPropagation();
  if (rangePicker.selectedDates.length >= 1) {
    const ci = rangePicker.selectedDates[0];
    rangePicker.setDate([ci], false);
    updateCheckoutUI(null);
    setActiveBox('checkout');
    rangePicker.open();
  } else {
    rangePicker.clear();
  }
});

// Keyboard support for the date boxes
[dateBoxCheckin, dateBoxCheckout].forEach(box => {
  box.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); box.click(); }
  });
});

bookingForm.addEventListener('submit', e => {
  e.preventDefault();

  const checkinISO  = checkinHidden.value;
  const checkoutISO = checkoutHidden.value;

  if (!checkinISO) {
    dateBoxCheckin.classList.add('date-box--error');
    setActiveBox('checkin');
    rangePicker.open();
    dateBoxCheckin.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }
  if (!checkoutISO) {
    dateBoxCheckout.classList.add('date-box--error');
    setActiveBox('checkout');
    rangePicker.open();
    dateBoxCheckout.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }

  if (!bookingForm.reportValidity()) return;

  submitButton.disabled = true;
  submitButton.textContent = 'Opening Email…';

  const formData = new FormData(bookingForm);
  const lines = [
    'Check-in Date',
    formData.get('Check-in Date') || 'Not provided',
    '',
    'Check-out Date',
    formData.get('Check-out Date') || 'Not provided',
    '',
    'Number of Guests',
    formData.get('Number of Guests') || 'Not provided',
    '',
    'Pets',
    formData.get('Pets') || 'Not provided',
    '',
    'First Name',
    formData.get('First Name') || 'Not provided',
    '',
    'Last Name',
    formData.get('Last Name') || 'Not provided',
    '',
    'Email Address',
    formData.get('Email Address') || 'Not provided',
    '',
    'Phone Number',
    formData.get('Phone Number') || 'Not provided',
    '',
    'Country of Residence',
    formData.get('Country of Residence') || 'Not provided',
    '',
    'Message',
    formData.get('Message') || 'Not provided',
    '',
    'Privacy Consent',
    formData.get('Privacy Consent') || 'Not provided'
  ];

  const subject = encodeURIComponent('New booking request — Casa del Lupino Bianco');
  const body = encodeURIComponent(lines.join('\n'));
  window.location.href = `mailto:info@casadellupinobianco.com?subject=${subject}&body=${body}`;

  document.getElementById('bookingEmailNotice').textContent =
    'Your email app should now open with the booking details. Please review and send the email to complete your request.';
  submitButton.disabled = !privacyConsent.checked;
  submitButton.textContent = 'Create Booking Email';
});
