export const $ = (selector, root = document) => root.querySelector(selector);

export const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

/**
 * Lower-cases, removes accents and punctuation so searches such as
 * "frigideira" or "tabua de corte" match consistently.
 */
export function normalizeText(value = '') {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function debounce(callback, delay = 150) {
  let timerId;

  return (...args) => {
    window.clearTimeout(timerId);
    timerId = window.setTimeout(() => callback(...args), delay);
  };
}

const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

export const prefersReducedMotion = () => motionQuery.matches;

let announcementTimer;

/** Announces a short message through the app's polite live region. */
export function announce(message) {
  const region = document.getElementById('app-status');

  if (!region || !message) {
    return;
  }

  window.clearTimeout(announcementTimer);
  region.textContent = '';
  announcementTimer = window.setTimeout(() => {
    region.textContent = message;
  }, 60);
}
