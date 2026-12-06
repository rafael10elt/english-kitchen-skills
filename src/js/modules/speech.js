import { announce } from '../utils/dom.js';
import { readJSON, writeJSON } from '../utils/storage.js';

const SPEECH_RATE = 0.9;
const synth = 'speechSynthesis' in window ? window.speechSynthesis : null;
const isSupported = Boolean(synth && 'SpeechSynthesisUtterance' in window);
const VOICE_KEY = 'speech.voice.v1';
const ACCENT_KEY = 'speech.accent.v1';

let activeButton = null;
let cachedVoice = null;
let initialized = false;
let voiceSelect = null;
let voiceStatus = null;
let accentSelect = null;

function englishVoices() {
  return synth?.getVoices().filter((voice) => voice.lang.toLowerCase().startsWith('en')) ?? [];
}

function voicesForAccent() {
  const accent = readJSON(ACCENT_KEY, 'en-GB');
  return englishVoices().filter((voice) =>
    voice.lang.replace('_', '-').toLowerCase().startsWith(accent.toLowerCase()),
  );
}

function refreshVoiceOptions() {
  if (!isSupported) return;
  const voices = voicesForAccent();
  const savedVoice = readJSON(VOICE_KEY, '');
  cachedVoice = voices.find((voice) => voice.voiceURI === savedVoice) ?? voices[0] ?? null;

  if (voiceSelect) {
    const previousSelection = voiceSelect.value || savedVoice;
    voiceSelect.replaceChildren();

    voices.forEach((voice) => {
      const option = document.createElement('option');
      option.value = voice.voiceURI;
      option.textContent = `${voice.name} (${voice.lang})`;
      voiceSelect.append(option);
    });

    if (voices.length && cachedVoice) {
      voiceSelect.disabled = false;
      voiceSelect.value = voices.some((voice) => voice.voiceURI === previousSelection)
        ? previousSelection
        : cachedVoice.voiceURI;
      cachedVoice = voices.find((voice) => voice.voiceURI === voiceSelect.value) ?? cachedVoice;
      voiceStatus.textContent = `Voz ${cachedVoice.name} (${cachedVoice.lang}) selecionada.`;
    } else {
      const option = document.createElement('option');
      option.value = '';
      option.textContent = `Nenhuma voz ${readJSON(ACCENT_KEY, 'en-GB')} instalada`;
      voiceSelect.append(option);
      voiceSelect.disabled = true;
      cachedVoice = null;
      voiceStatus.textContent =
        'Não encontrei uma voz deste sotaque. Instale uma voz em inglês nas configurações do sistema e atualize esta página. O áudio fica pausado para evitar usar uma voz de outro idioma.';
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
  const voice = cachedVoice ?? voicesForAccent()[0] ?? null;
  if (!voice) {
    announce(
      `No ${readJSON(ACCENT_KEY, 'en-GB')} English voice is installed. Add an English voice in Settings.`,
    );
    if (voiceStatus)
      voiceStatus.textContent =
        'Nenhuma voz compatível instalada. Consulte “Como adicionar uma voz em inglês”.';
    return;
  }
  utterance.voice = voice;
  utterance.lang = voice.lang;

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
  accentSelect = document.getElementById('speech-accent');

  if (!isSupported) {
    document.documentElement.classList.add('speech-unsupported');
    if (audioNote)
      audioNote.textContent =
        'Speech playback is not available in this browser, but you can still study all the vocabulary and phrases.';
    if (voiceSelect) voiceSelect.disabled = true;
    if (voiceStatus) voiceStatus.textContent = 'A seleção de voz não é suportada neste navegador.';
    return;
  }

  refreshVoiceOptions();
  synth.addEventListener('voiceschanged', refreshVoiceOptions);
  if (accentSelect) {
    accentSelect.value = readJSON(ACCENT_KEY, 'en-GB');
    accentSelect.addEventListener('change', () => {
      writeJSON(ACCENT_KEY, accentSelect.value);
      refreshVoiceOptions();
    });
  }
  voiceSelect?.addEventListener('change', () => {
    cachedVoice = voicesForAccent().find((voice) => voice.voiceURI === voiceSelect.value) ?? null;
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
