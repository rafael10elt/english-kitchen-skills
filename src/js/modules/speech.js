import { announce } from '../utils/dom.js';
import { readJSON, writeJSON } from '../utils/storage.js';

const SPEECH_RATE = 0.9;
const LANGUAGE_PRIORITY = ['en-IE', 'en-GB', 'en-US', 'en-AU'];
const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
const isSupported = Boolean(synth && 'SpeechSynthesisUtterance' in window);
const VOICE_KEY = 'speech.voice.v1';

let activeButton = null;
let cachedVoice = null;
let initialized = false;
let voiceSelect = null;
let voiceStatus = null;

function englishVoices() {
  return synth?.getVoices().filter((voice) => voice.lang.toLowerCase().startsWith('en')) ?? [];
}

function preferredVoice(voices) {
  for (const language of LANGUAGE_PRIORITY) {
    const voice = voices.find((item) => item.lang.replace('_', '-') === language);

    if (voice) return voice;
  }

  return voices[0] ?? null;
}

function refreshVoiceOptions() {
  if (!isSupported) return;
  const voices = englishVoices();
  const savedVoice = readJSON(VOICE_KEY, '');
  cachedVoice = voices.find((voice) => voice.voiceURI === savedVoice) ?? preferredVoice(voices);

  if (voiceSelect) {
    const previousSelection = voiceSelect.value || savedVoice;
    voiceSelect.replaceChildren();

    voices.forEach((voice) => {
      const option = document.createElement('option');
      option.value = voice.voiceURI;
      option.textContent = `${voice.name} (${voice.lang})`;
      voiceSelect.append(option);
    });

    if (voices.length) {
      voiceSelect.value = voices.some((voice) => voice.voiceURI === previousSelection)
        ? previousSelection
        : cachedVoice.voiceURI;
      cachedVoice = voices.find((voice) => voice.voiceURI === voiceSelect.value) ?? cachedVoice;
      voiceStatus.textContent = 'A voz escolhida será usada para todo o áudio em inglês.';
    } else {
      const option = document.createElement('option');
      option.value = '';
      option.textContent = 'Nenhuma voz em inglês disponível';
      voiceSelect.append(option);
      voiceSelect.disabled = true;
      voiceStatus.textContent = 'O sistema usará a configuração en-GB. Instale uma voz em inglês para escolher outra.';
    }
  }
}

function clearActiveButton() {
  if (!activeButton) return;
  activeButton.classList.remove('is-speaking');
  activeButton.removeAttribute('aria-busy');
  activeButton = null;
}

function speak(text, button) {
  if (!text) return;
  if (!isSupported) {
    announce('Speech playback is not supported in this browser.');
    return;
  }

  synth.cancel();
  clearActiveButton();
  const utterance = new SpeechSynthesisUtterance(text);
  const voices = englishVoices();
  const voice = cachedVoice && voices.some((item) => item.voiceURI === cachedVoice.voiceURI)
    ? cachedVoice
    : preferredVoice(voices);

  if (voice) {
    utterance.voice = voice;
    utterance.lang = voice.lang;
  } else {
    utterance.lang = 'en-GB';
  }

  utterance.rate = SPEECH_RATE;
  utterance.pitch = 1;

  if (button) {
    activeButton = button;
    button.classList.add('is-speaking');
    button.setAttribute('aria-busy', 'true');
  }

  const cleanup = () => {
    if (activeButton === button) clearActiveButton();
  };

  utterance.addEventListener('end', cleanup, { once: true });
  utterance.addEventListener('error', cleanup, { once: true });
  synth.speak(utterance);
}

export function initSpeech() {
  if (initialized) return;
  initialized = true;

  const audioNote = document.getElementById('audio-note');
  voiceSelect = document.getElementById('speech-voice');
  voiceStatus = document.getElementById('voice-status');

  if (!isSupported) {
    document.documentElement.classList.add('speech-unsupported');
    if (audioNote) audioNote.textContent = 'Speech playback is not available in this browser, but you can still study all the vocabulary and phrases.';
    if (voiceSelect) voiceSelect.disabled = true;
    if (voiceStatus) voiceStatus.textContent = 'A seleção de voz não é suportada neste navegador.';
    return;
  }

  refreshVoiceOptions();
  synth.addEventListener('voiceschanged', refreshVoiceOptions);
  voiceSelect?.addEventListener('change', () => {
    cachedVoice = englishVoices().find((voice) => voice.voiceURI === voiceSelect.value) ?? null;
    writeJSON(VOICE_KEY, voiceSelect.value);
    voiceStatus.textContent = 'Voz salva neste navegador.';
  });
  document.getElementById('preview-voice')?.addEventListener('click', (event) => {
    speak('Hello! This is an English pronunciation sample.', event.currentTarget);
  });

  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest('[data-say]');
    if (!button) return;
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
