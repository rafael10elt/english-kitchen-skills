import { $$, prefersReducedMotion } from '../utils/dom.js';

const BACK_TO_TOP_OFFSET = 700;

export function initNavigation() {
  const nav = document.getElementById('section-nav');
  const links = nav ? $$('a[data-nav-link]', nav) : [];
  const sectionEntries = links
    .map((link) => ({
      link,
      section: document.querySelector(link.hash),
    }))
    .filter(({ section }) => section instanceof HTMLElement);
  const backToTop = document.getElementById('back-to-top');
  const pageTitle = document.getElementById('page-title');
  const reduceMotion = prefersReducedMotion();

  let activeId = '';
  let scrollTicking = false;

  function clearActiveLink() {
    activeId = '';
    links.forEach((link) => {
      link.removeAttribute('aria-current');
    });
  }

  function setActiveLink(id) {
    if (!id || id === activeId) {
      return;
    }

    activeId = id;

    links.forEach((link) => {
      if (link.hash === `#${id}`) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    });

    const activeLink = links.find((link) => link.hash === `#${id}`);

    if (nav && activeLink && nav.scrollWidth > nav.clientWidth + 8) {
      const targetLeft = activeLink.offsetLeft - (nav.clientWidth - activeLink.offsetWidth) / 2;
      nav.scrollTo({
        left: Math.max(0, targetLeft),
        behavior: reduceMotion ? 'auto' : 'smooth',
      });
    }
  }

  function updateActiveSection() {
    // Read the section crossing the upper third of the viewport. This avoids
    // highlighting the previous section while the next one is still entering.
    const readingLine = Math.max(120, Math.min(window.innerHeight * 0.35, 300));
    let currentSection = null;

    for (const { section } of sectionEntries) {
      if (section.hidden) {
        continue;
      }

      const rect = section.getBoundingClientRect();

      if (rect.top <= readingLine && rect.bottom > readingLine) {
        currentSection = section;
        break;
      }
    }

    if (currentSection) {
      setActiveLink(currentSection.id);
      return;
    }

    if (activeId) {
      const activeSection = sectionEntries.find(({ section }) => section.id === activeId)?.section;

      if (activeSection?.hidden) {
        clearActiveLink();
      }
    }
  }

  function toggleBackToTop() {
    if (backToTop) {
      backToTop.hidden = window.scrollY < BACK_TO_TOP_OFFSET;
    }
  }

  // Deep links and nav clicks should reveal the section, not just scroll to a
  // closed <details> summary.
  function revealHashTarget() {
    const id = window.location.hash.slice(1);

    if (!id) {
      return;
    }

    const target = document.getElementById(id);

    if (!target) {
      return;
    }

    const details = target.matches('details')
      ? target
      : target.closest('.lesson')?.querySelector('details');

    if (details && !details.open) {
      details.open = true;
    }
  }

  const handleScroll = () => {
    if (scrollTicking) {
      return;
    }

    scrollTicking = true;
    window.requestAnimationFrame(() => {
      scrollTicking = false;
      updateActiveSection();
      toggleBackToTop();
    });
  };

  window.addEventListener('scroll', handleScroll, { passive: true });
  window.addEventListener('resize', handleScroll, { passive: true });
  window.addEventListener('hashchange', revealHashTarget);
  revealHashTarget();
  handleScroll();

  if (backToTop) {
    backToTop.addEventListener('click', () => {
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      });
      pageTitle?.focus({ preventScroll: true });
    });
  }
}
