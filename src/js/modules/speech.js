import { announce } from '../utils/dom.js';
import { readJSON, writeJSON } from '../utils/storage.js';

const ACCENT_KEY = 'speech.accent.v1';
const VOICE_KEY = 'speech.voice.v1';
const FEMALE_VOICE_HINTS =
  /female|woman|emma|libby|sonia|amy|aria|jenny|samantha|zira|susan|karen|moira|tessa|ava|bella|isabella|lily|victoria|hazel|catherine|olivia|sarah|natasha|serena|kate|google uk english female/i;

let initialized = false;
let accentSelect = null;
let voiceSelect = null;
let voiceStatus = null;
let activeButton = null;

function selectedAccent() {
  return readJSON(ACCENT_KEY, 'en-GB') === 'en-US' ? 'en-US' : 'en-GB';
}

function systemVoices() {
  return 'speechSynthesis' in window ? window.speechSynthesis.getVoices() : [];
}

function matchingVoices() {
  const english = systemVoices().filter((voice) => /^en(-|_|$)/i.test(voice.lang));
  const accent = selectedAccent().toLowerCase();
  const exact = english.filter((voice) => voice.lang.toLowerCase() === accent);
  const regional = exact.length
    ? exact
    : english.filter((voice) => voice.lang.toLowerCase().startsWith(accent));
  const choices = regional.length ? regional : english;
  const female = choices.filter((voice) =>
    FEMALE_VOICE_HINTS.test(`${voice.name} ${voice.voiceURI}`),
  );

  // Browsers do not expose a standard voice-gender field. Prefer clearly named
  // feminine voices; if the device hides gender, keep its English voices usable.
  return { voices: female.length ? female : choices, hasFemaleLabel: female.length > 0, english };
}

function refreshVoiceOptions() {
  if (!voiceSelect) return;
  const { voices, hasFemaleLabel, english } = matchingVoices();
  const savedVoice = readJSON(VOICE_KEY, '');
  const selected = voices.some((voice) => voice.voiceURI === savedVoice)
    ? savedVoice
    : voices[0]?.voiceURI;

  voiceSelect.replaceChildren();
  voices.forEach((voice) => {
    const option = document.createElement('option');
    option.value = voice.voiceURI;
    option.textContent = `${voice.name} (${voice.lang})`;
    voiceSelect.append(option);
  });
  voiceSelect.disabled = voices.length <= 1;
  if (selected) {
    voiceSelect.value = selected;
    writeJSON(VOICE_KEY, selected);
  }

  if (!voiceStatus) return;
  if (hasFemaleLabel) {
    voiceStatus.textContent = `${voices.length} voz(es) feminina(s) em inglês disponíveis no aparelho.`;
  } else if (voices.length) {
    voiceStatus.textContent =
      'O aparelho não informa o gênero das vozes; usando uma voz em inglês do sistema.';
  } else if (english.length) {
    voiceStatus.textContent = 'Não há voz disponível para o sotaque selecionado.';
  } else {
    voiceStatus.textContent = 'Nenhuma voz em inglês foi disponibilizada pelo aparelho.';
  }
}

function chooseVoice() {
  const voices = matchingVoices().voices;
  const saved = readJSON(VOICE_KEY, '');
  return voices.find((voice) => voice.voiceURI === saved) || voices[0] || null;
}

async function waitForVoices() {
  if (systemVoices().length) return;
  await new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      window.speechSynthesis.removeEventListener?.('voiceschanged', finish);
      resolve();
    };
    window.speechSynthesis.addEventListener?.('voiceschanged', finish, { once: true });
    setTimeout(finish, 1200);
  });
  refreshVoiceOptions();
}

function finishButton(button) {
  button?.classList.remove('is-speaking');
  button?.removeAttribute('aria-busy');
  if (activeButton === button) activeButton = null;
}

async function speak(text, button) {
  if (!text) return;
  if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
    if (voiceStatus) voiceStatus.textContent = 'Este navegador não oferece leitura de voz.';
    announce('Este navegador não oferece leitura de voz.');
    return;
  }

  await waitForVoices();
  const voice = chooseVoice();
  if (!voice) {
    if (voiceStatus)
      voiceStatus.textContent = 'Este aparelho não disponibilizou uma voz em inglês.';
    announce('Este aparelho não disponibilizou uma voz em inglês.');
    return;
  }

  window.speechSynthesis.cancel();
  activeButton?.classList.remove('is-speaking');
  activeButton?.removeAttribute('aria-busy');
  activeButton = button ?? null;
  button?.classList.add('is-speaking');
  button?.setAttribute('aria-busy', 'true');

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = voice?.lang || selectedAccent();
  if (voice) utterance.voice = voice;
  utterance.rate = 0.92;
  utterance.pitch = 1.05;
  utterance.onend = () => finishButton(button);
  utterance.onerror = (event) => {
    finishButton(button);
    if (voiceStatus)
      voiceStatus.textContent = `O aparelho não conseguiu iniciar a voz (${event.error || 'erro de síntese'}).`;
    announce('O aparelho não conseguiu iniciar a voz.');
  };

  window.speechSynthesis.speak(utterance);
  if (voiceStatus) voiceStatus.textContent = 'Falando com a voz em inglês do aparelho…';
}

export function initSpeech() {
  if (initialized) return;
  initialized = true;
  accentSelect = document.getElementById('speech-accent');
  voiceSelect = document.getElementById('speech-voice');
  voiceStatus = document.getElementById('voice-status');

  accentSelect.value = selectedAccent();
  accentSelect.addEventListener('change', () => {
    writeJSON(ACCENT_KEY, accentSelect.value);
    refreshVoiceOptions();
  });
  voiceSelect.addEventListener('change', () => writeJSON(VOICE_KEY, voiceSelect.value));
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

  refreshVoiceOptions();
  if ('speechSynthesis' in window) {
    window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoiceOptions);
    setTimeout(refreshVoiceOptions, 300);
    setTimeout(refreshVoiceOptions, 1200);
  }
}
