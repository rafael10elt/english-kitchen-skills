import { announce } from '../utils/dom.js';

const SPEECH_RATE = 0.9;
const LANGUAGE_PRIORITY = ['en-IE', 'en-GB', 'en-US', 'en-AU'];
const synth = window.speechSynthesis;
const isSupported = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;

let activeButton = null;
let cachedVoice = null;
let initialized = false;

function pickEnglishVoice() {
  if (!isSupported) {
    return null;
  }

  const voices = synth.getVoices().filter((voice) => voice.lang.toLowerCase().startsWith('en'));

  for (const language of LANGUAGE_PRIORITY) {
    const exactMatch = voices.find((voice) => voice.lang.replace('_', '-') === language);

    if (exactMatch) {
      return exactMatch;
    }
  }

  return voices.find((voice) => voice.localService) ?? voices[0] ?? null;
}

function refreshVoice() {
  cachedVoice = pickEnglishVoice();
}

function clearActiveButton() {
  if (!activeButton) {
    return;
  }

  activeButton.classList.remove('is-speaking');
  activeButton.removeAttribute('aria-busy');
  activeButton = null;
}

function speak(text, button) {
  if (!text) {
    return;
  }

  if (!isSupported) {
    announce('Speech playback is not supported in this browser.');
    return;
  }

  synth.cancel();
  clearActiveButton();

  const utterance = new SpeechSynthesisUtterance(text);
  const voice = cachedVoice ?? pickEnglishVoice();

  if (voice) {
    utterance.voice = voice;
    utterance.lang = voice.lang;
  } else {
    utterance.lang = 'en-IE';
  }

  utterance.rate = SPEECH_RATE;
  utterance.pitch = 1;

  if (button) {
    activeButton = button;
    button.classList.add('is-speaking');
    button.setAttribute('aria-busy', 'true');
  }

  const cleanup = () => {
    if (activeButton === button) {
      clearActiveButton();
    }
  };

  utterance.addEventListener('end', cleanup, { once: true });
  utterance.addEventListener('error', cleanup, { once: true });

  synth.speak(utterance);
}

export function initSpeech() {
  if (initialized) {
    return;
  }

  initialized = true;

  const audioNote = document.getElementById('audio-note');

  if (!isSupported) {
    document.documentElement.classList.add('speech-unsupported');

    if (audioNote) {
      audioNote.textContent =
        'Speech playback is not available in this browser, but you can still study all the vocabulary and phrases.';
    }

    return;
  }

  refreshVoice();
  synth.onvoiceschanged = refreshVoice;

  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) {
      return;
    }

    const button = event.target.closest('[data-say]');

    if (!button) {
      return;
    }

    event.preventDefault();
    speak(button.dataset.say ?? '', button);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      synth.cancel();
      clearActiveButton();
    }
  });
}
