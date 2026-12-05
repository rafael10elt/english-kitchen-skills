import { quizQuestions } from '../../data/quiz-questions.js';
import { $$ } from '../utils/dom.js';

export function initSiteInfo() {
  const words = $$('.lesson .word:not(.word--check)').length;
  const phrases = $$('.lesson .phrase').length;
  const sections = $$('.lesson').length;
  const stats = {
    words,
    phrases,
    sections,
    questions: quizQuestions.length,
  };

  $$('[data-stat]').forEach((element) => {
    const value = stats[element.dataset.stat];

    if (typeof value === 'number') {
      element.textContent = String(value);
    }
  });

  $$('.lesson').forEach((section) => {
    const countElement = section.querySelector('[data-item-count]');
    const wordCount = section.querySelectorAll('.word').length;
    const phraseCount = section.querySelectorAll('.phrase').length;

    if (!countElement) {
      return;
    }

    if (wordCount > 0 && phraseCount === 0) {
      countElement.textContent = `${wordCount} words`;
    } else if (phraseCount > 0 && wordCount === 0) {
      countElement.textContent = `${phraseCount} phrases`;
    } else if (wordCount + phraseCount > 0) {
      countElement.textContent = `${wordCount + phraseCount} items`;
    } else {
      countElement.hidden = true;
    }
  });

  $$('[data-year]').forEach((element) => {
    element.textContent = String(new Date().getFullYear());
  });
}
