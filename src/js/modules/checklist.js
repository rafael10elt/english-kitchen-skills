import { $$, announce } from '../utils/dom.js';
import { readJSON, removeJSON, writeJSON } from '../utils/storage.js';

const STORAGE_KEY = 'learned-words.v1';

export function initChecklist() {
  const list = document.getElementById('essential-list');

  if (!list) {
    return;
  }

  const inputs = $$('input[type="checkbox"][data-word]', list);

  if (!inputs.length) {
    return;
  }

  const validWords = new Set(inputs.map((input) => input.dataset.word));
  const storedWords = readJSON(STORAGE_KEY, []);
  const learned = new Set(
    Array.isArray(storedWords) ? storedWords.filter((word) => validWords.has(word)) : [],
  );

  const count = document.getElementById('learned-count');
  const bar = document.getElementById('learned-bar');
  const progress = document.getElementById('learned-progress');
  const resetButton = document.getElementById('reset-learned');
  const total = inputs.length;

  inputs.forEach((input) => {
    input.checked = learned.has(input.dataset.word);
  });

  function update({ announceCompletion = false } = {}) {
    const size = learned.size;
    const percentage = total > 0 ? (size / total) * 100 : 0;

    if (count) {
      count.textContent = `${size} / ${total} learned`;
    }

    if (bar) {
      bar.style.width = `${percentage}%`;
    }

    if (progress) {
      progress.setAttribute('aria-valuemax', String(total));
      progress.setAttribute('aria-valuenow', String(size));
    }

    if (resetButton) {
      resetButton.disabled = size === 0;
    }

    if (announceCompletion && size === total) {
      announce(`All ${total} essential words marked as learned.`);
    }
  }

  list.addEventListener('change', (event) => {
    const input = event.target;

    if (!(input instanceof HTMLInputElement) || input.type !== 'checkbox') {
      return;
    }

    const word = input.dataset.word;

    if (!word) {
      return;
    }

    if (input.checked) {
      learned.add(word);
    } else {
      learned.delete(word);
    }

    writeJSON(STORAGE_KEY, [...learned]);
    update({ announceCompletion: input.checked });
  });

  resetButton?.addEventListener('click', () => {
    learned.clear();
    inputs.forEach((input) => {
      input.checked = false;
    });
    removeJSON(STORAGE_KEY);
    update();
    announce('Progress reset. All essential words are unmarked.');
    list.querySelector('input')?.focus();
  });

  update();
}
