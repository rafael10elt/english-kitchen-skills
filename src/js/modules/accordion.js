import { $$, announce } from '../utils/dom.js';

export function initAccordionControls() {
  const lessonDetails = $$('.lesson details');

  if (!lessonDetails.length) {
    return;
  }

  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) {
      return;
    }

    const button = event.target.closest('[data-action]');

    if (!button) {
      return;
    }

    const action = button.dataset.action;

    if (action === 'expand-all') {
      lessonDetails.forEach((details) => {
        details.open = true;
      });
      announce('All study sections expanded.');
    }

    if (action === 'collapse-all') {
      lessonDetails.forEach((details) => {
        details.open = false;
      });
      announce('All study sections collapsed.');
    }
  });
}
