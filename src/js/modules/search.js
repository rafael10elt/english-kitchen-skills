import { $$, debounce, normalizeText } from '../utils/dom.js';

const SEARCH_DELAY = 120;

export function initSearch() {
  const input = document.getElementById('study-search');
  const clearButton = document.getElementById('clear-search');
  const status = document.getElementById('search-status');
  const nav = document.getElementById('section-nav');
  const lessons = $$('.lesson');
  const cards = $$('.lesson .word, .lesson .phrase');

  if (!input) {
    return;
  }

  const navLinks = nav ? $$('a[data-nav-link]', nav) : [];
  const sectionByLink = new Map();

  navLinks.forEach((link) => {
    const section = document.querySelector(link.hash);

    if (section) {
      sectionByLink.set(link, section);
    }
  });

  const cardIndex = cards.map((card) => {
    const section = card.closest('.lesson');
    const sectionTitle = section?.querySelector('.sumtitle__en')?.textContent ?? '';
    const sectionSubtitle = section?.querySelector('.sumtitle__pt')?.textContent ?? '';

    return {
      element: card,
      section,
      text: normalizeText(`${sectionTitle} ${sectionSubtitle} ${card.textContent ?? ''}`),
    };
  });

  let previousOpenState = null;
  let activeQuery = '';

  function updateNavVisibility() {
    sectionByLink.forEach((section, link) => {
      link.hidden = section.hidden;
    });
  }

  function restore() {
    cards.forEach((card) => {
      card.hidden = false;
    });

    lessons.forEach((section) => {
      section.hidden = false;

      const details = section.querySelector('details');

      if (details && previousOpenState?.has(section.id)) {
        details.open = previousOpenState.get(section.id);
      }

      section.querySelectorAll('.grid').forEach((grid) => {
        grid.hidden = false;
      });

      section.querySelectorAll('.subhead').forEach((head) => {
        head.hidden = false;
      });

      section.querySelectorAll('.callout').forEach((callout) => {
        callout.hidden = false;
      });
    });

    previousOpenState = null;
    activeQuery = '';
    updateNavVisibility();

    if (status) {
      status.hidden = true;
      status.textContent = '';
    }

    if (clearButton) {
      clearButton.hidden = true;
    }
  }

  function groupHasVisibleCards(head) {
    let sibling = head.nextElementSibling;

    while (sibling) {
      if (sibling.classList.contains('subhead')) {
        break;
      }

      if (!sibling.hidden) {
        if (sibling.matches('.word:not([hidden]), .phrase:not([hidden])')) {
          return true;
        }

        if (
          sibling.matches('.grid') &&
          sibling.querySelector('.word:not([hidden]), .phrase:not([hidden])')
        ) {
          return true;
        }
      }

      sibling = sibling.nextElementSibling;
    }

    return false;
  }

  function filter(rawQuery) {
    const query = normalizeText(rawQuery);

    if (clearButton) {
      clearButton.hidden = rawQuery.length === 0;
    }

    if (!query) {
      restore();
      return;
    }

    if (activeQuery === '') {
      previousOpenState = new Map();

      lessons.forEach((section) => {
        const details = section.querySelector('details');

        if (details) {
          previousOpenState.set(section.id, details.open);
        }
      });
    }

    activeQuery = query;

    let totalMatches = 0;

    cardIndex.forEach(({ element, text }) => {
      const matches = text.includes(query);
      element.hidden = !matches;

      if (matches) {
        totalMatches += 1;
      }
    });

    lessons.forEach((section) => {
      let visibleCards = 0;

      section.querySelectorAll('.word, .phrase').forEach((card) => {
        if (!card.hidden) {
          visibleCards += 1;
        }
      });

      const hasMatches = visibleCards > 0;
      section.hidden = !hasMatches;

      const details = section.querySelector('details');

      if (details && hasMatches) {
        details.open = true;
      }

      section.querySelectorAll('.grid').forEach((grid) => {
        const hasVisibleCard = grid.querySelector('.word:not([hidden]), .phrase:not([hidden])');
        grid.hidden = !hasVisibleCard;
      });

      section.querySelectorAll('.callout').forEach((callout) => {
        callout.hidden = true;
      });

      section.querySelectorAll('.subhead').forEach((head) => {
        head.hidden = !groupHasVisibleCards(head);
      });
    });

    updateNavVisibility();

    if (status) {
      const trimmedQuery = rawQuery.trim();
      status.hidden = false;
      status.textContent =
        totalMatches === 0
          ? `No matches for “${trimmedQuery}”. Try “knife”, “hygiene” or “mise en place”.`
          : `${totalMatches} ${totalMatches === 1 ? 'match' : 'matches'} for “${trimmedQuery}”.`;
    }
  }

  const applyFilter = debounce(filter, SEARCH_DELAY);

  input.addEventListener('input', () => {
    if (input.value.length === 0) {
      filter('');
      return;
    }

    applyFilter(input.value);
  });

  input.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && input.value.length > 0) {
      event.preventDefault();
      input.value = '';
      filter('');
      input.focus();
    }
  });

  clearButton?.addEventListener('click', () => {
    input.value = '';
    filter('');
    input.focus();
  });

  filter(input.value);
}
