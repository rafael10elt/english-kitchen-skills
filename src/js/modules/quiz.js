import { quizQuestions } from '../../data/quiz-questions.js';
import { announce } from '../utils/dom.js';
import { readJSON, writeJSON } from '../utils/storage.js';

const STORAGE_KEY = 'quiz-best.v1';
const QUESTIONS_PER_ROUND = 10;
const OPTION_KEYS = ['A', 'B', 'C', 'D', 'E', 'F'];

function shuffle(items) {
  const copy = [...items];

  for (let index = copy.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[randomIndex]] = [copy[randomIndex], copy[index]];
  }

  return copy;
}

function readBestScore() {
  const value = readJSON(STORAGE_KEY, null);

  if (
    value &&
    Number.isInteger(value.score) &&
    Number.isInteger(value.total) &&
    value.total > 0 &&
    value.score >= 0 &&
    value.score <= value.total
  ) {
    return value;
  }

  return null;
}

export function initQuiz() {
  const area = document.getElementById('quizarea');
  const result = document.getElementById('quizresult');

  if (!area || !result) {
    return;
  }

  const questionElement = document.getElementById('question');
  const optionsElement = document.getElementById('options');
  const feedbackElement = document.getElementById('feedback');
  const nextButton = document.getElementById('next');
  const restartButton = document.getElementById('restart');
  const questionCount = document.getElementById('qcount');
  const progressBar = document.getElementById('quiz-bar');
  const progressElement = document.getElementById('quiz-progress');
  const scoreElement = document.getElementById('score');
  const resultNote = document.getElementById('resultnote');
  const bestElement = document.getElementById('best-score');

  if (
    !questionElement ||
    !optionsElement ||
    !feedbackElement ||
    !nextButton ||
    !restartButton ||
    !questionCount ||
    !progressBar ||
    !progressElement ||
    !scoreElement ||
    !resultNote ||
    !bestElement
  ) {
    return;
  }

  let round = [];
  let questionIndex = 0;
  let score = 0;
  let answered = false;
  let best = readBestScore();

  function renderBestScore() {
    if (!best) {
      bestElement.hidden = true;
      return;
    }

    bestElement.hidden = false;
    bestElement.textContent = `Best: ${best.score}/${best.total}`;
  }

  function updateProgress(completed, total) {
    const percentage = total > 0 ? (completed / total) * 100 : 0;
    progressBar.style.width = `${percentage}%`;
    progressElement.setAttribute('aria-valuemax', String(total));
    progressElement.setAttribute('aria-valuenow', String(completed));
  }

  function render({ focus = true } = {}) {
    const item = round[questionIndex];

    if (!item) {
      return;
    }

    answered = false;
    nextButton.disabled = true;
    nextButton.textContent = questionIndex === round.length - 1 ? 'See score' : 'Next question';
    feedbackElement.replaceChildren();
    optionsElement.replaceChildren();
    questionElement.textContent = item.question;
    questionCount.textContent = `Question ${questionIndex + 1} of ${round.length}`;
    updateProgress(questionIndex, round.length);

    const buttonsByChoice = new Map();
    const choices = shuffle(item.options);

    choices.forEach((choice, choiceIndex) => {
      const button = document.createElement('button');
      const key = document.createElement('span');
      const label = document.createElement('span');

      button.type = 'button';
      button.className = 'option';
      key.className = 'option__key';
      key.setAttribute('aria-hidden', 'true');
      key.textContent = OPTION_KEYS[choiceIndex] ?? String(choiceIndex + 1);
      label.className = 'option__text';
      label.textContent = choice;

      button.append(key, label);
      button.addEventListener('click', () => choose(button, choice, item, buttonsByChoice));
      optionsElement.append(button);
      buttonsByChoice.set(choice, button);
    });

    if (focus) {
      questionElement.focus({ preventScroll: true });
    }
  }

  function choose(button, choice, item, buttonsByChoice) {
    if (answered) {
      return;
    }

    answered = true;
    const isCorrect = choice === item.answer;

    buttonsByChoice.forEach((optionButton) => {
      optionButton.disabled = true;
    });

    if (isCorrect) {
      score += 1;
      button.classList.add('correct');
    } else {
      button.classList.add('wrong');
      buttonsByChoice.get(item.answer)?.classList.add('correct');
    }

    const feedbackText = document.createElement('span');

    if (isCorrect) {
      feedbackText.textContent = 'Correct! Well done.';
    } else {
      feedbackText.textContent = `Not quite. Correct answer: ${item.answer}.`;
    }

    feedbackElement.replaceChildren(feedbackText);

    if (!isCorrect && item.review) {
      const section = document.getElementById(item.review);
      const sectionTitle = section?.querySelector('.sumtitle__en')?.textContent.trim();
      const reviewLink = document.createElement('a');

      reviewLink.href = `#${item.review}`;
      reviewLink.className = 'feedback__review';
      reviewLink.textContent = sectionTitle ? `Review: ${sectionTitle}` : 'Review this topic';
      feedbackElement.append(' ', reviewLink);
    }

    nextButton.disabled = false;
  }

  function finish() {
    area.hidden = true;
    result.hidden = false;
    updateProgress(round.length, round.length);

    const percentage = round.length > 0 ? score / round.length : 0;
    const previousBestPercentage = best ? best.score / best.total : -1;
    const isNewBest = percentage > previousBestPercentage;

    scoreElement.textContent = `You scored ${score} / ${round.length}.`;

    let note;

    if (percentage === 1) {
      note = 'Perfect score. You are ready to use these words at work.';
    } else if (percentage >= 0.8) {
      note = 'Excellent. Review any missed words, then try again to keep them fresh.';
    } else if (percentage >= 0.5) {
      note = 'Good start. Practise the 20 essential words aloud, then try again.';
    } else {
      note = 'Keep going. Review the essential words and the hygiene section, then try again.';
    }

    if (isNewBest) {
      best = { score, total: round.length };
      writeJSON(STORAGE_KEY, best);
      renderBestScore();
      note = `New best score! ${note}`;
    } else if (best) {
      note = `${note} Your best is ${best.score}/${best.total}.`;
    }

    resultNote.textContent = note;
    scoreElement.focus({ preventScroll: true });
    announce(`Quiz complete. You scored ${score} out of ${round.length}.`);
  }

  function start({ focus = false } = {}) {
    if (!quizQuestions.length) {
      return;
    }

    round = shuffle(quizQuestions).slice(0, Math.min(QUESTIONS_PER_ROUND, quizQuestions.length));
    questionIndex = 0;
    score = 0;
    answered = false;
    area.hidden = false;
    result.hidden = true;
    render({ focus });
  }

  nextButton.addEventListener('click', () => {
    if (!answered) {
      return;
    }

    if (questionIndex < round.length - 1) {
      questionIndex += 1;
      render();
      return;
    }

    finish();
  });

  restartButton.addEventListener('click', () => {
    start({ focus: true });
  });

  renderBestScore();
  start();
}
