import { announce } from '../utils/dom.js';
import { readJSON, writeJSON } from '../utils/storage.js';

const MODEL_ID = 'onnx-community/Kokoro-82M-v1.0-ONNX';
const ACCENT_KEY = 'speech.accent.v1';
const VOICE_KEY = 'speech.voice.v1';
const FEMALE_VOICE_HINTS =
  /female|woman|emma|libby|sonia|amy|aria|jenny|samantha|zira|susan|karen|moira|tessa|ava|bella|isabella|lily|victoria|hazel|catherine|olivia|sarah|natasha|serena|kate|google uk english female/i;
const DEFAULT_VOICE = { 'en-GB': 'bf_emma', 'en-US': 'af_bella' };

let initialized = false;
let model = null;
let modelPromise = null;
let activeSource = null;
let activeButton = null;
let audioContext = null;
let accentSelect = null;
let voiceSelect = null;
let voiceStatus = null;
let downloadProgress = null;
let loadingBanner = null;
let loadingText = null;
let loadingBar = null;
let retryButton = null;

function selectedAccent() {
  return readJSON(ACCENT_KEY, 'en-GB') === 'en-US' ? 'en-US' : 'en-GB';
}

function systemVoices() {
  return 'speechSynthesis' in window ? window.speechSynthesis.getVoices() : [];
}

function femaleSystemVoices() {
  const accent = selectedAccent().toLowerCase();
  const english = systemVoices().filter((voice) => /^en(-|_|$)/i.test(voice.lang));
  const region = english.filter((voice) => voice.lang.toLowerCase().startsWith(accent));
  const choices = region.length ? region : english;
  return choices.filter((voice) => FEMALE_VOICE_HINTS.test(`${voice.name} ${voice.voiceURI}`));
}

function refreshVoiceOptions() {
  if (!voiceSelect) return;
  const voices = model
    ? Object.entries(model.voices).filter(
        ([id, voice]) =>
          id.startsWith(selectedAccent() === 'en-GB' ? 'b' : 'a') &&
          ['female', 'male'].includes(voice.gender?.toLowerCase()),
      )
    : [];
  const savedVoice = readJSON(VOICE_KEY, '');
  const preferred = DEFAULT_VOICE[selectedAccent()];
  const selected = voices.some(([id]) => id === savedVoice)
    ? savedVoice
    : voices.some(([id]) => id === preferred)
      ? preferred
      : voices[0]?.[0];

  voiceSelect.replaceChildren();
  voices.forEach(([id, voice]) => {
    const option = document.createElement('option');
    option.value = id;
    option.textContent = `${voice.name} — ${voice.gender.toLowerCase() === 'female' ? 'feminina' : 'masculina'}`;
    voiceSelect.append(option);
  });
  voiceSelect.disabled = voices.length <= 1;
  if (selected) {
    voiceSelect.value = selected;
    writeJSON(VOICE_KEY, selected);
  }
  if (voiceStatus && !model) {
    voiceStatus.textContent = femaleSystemVoices().length
      ? 'Voz feminina em inglês do aparelho disponível.'
      : 'Preparando a voz feminina em inglês…';
  } else if (voiceStatus && voices.length) {
    voiceStatus.textContent = `Vozes ${selectedAccent() === 'en-GB' ? 'britânicas' : 'americanas'} disponíveis. A voz selecionada será usada no áudio.`;
  }
}

function setLoadingText(message) {
  if (voiceStatus) voiceStatus.textContent = message;
  if (loadingText) loadingText.textContent = message;
}

function updateDownloadProgress(info) {
  if (info.status === 'progress' && info.total > 0) {
    if (loadingBanner) loadingBanner.hidden = false;
    if (downloadProgress) {
      downloadProgress.hidden = false;
      downloadProgress.value = info.progress;
    }
    if (loadingBar) loadingBar.value = info.progress;
    setLoadingText(`Baixando as vozes (${Math.round(info.progress)}%).`);
  } else if (info.status === 'download') {
    if (loadingBanner) loadingBanner.hidden = false;
    setLoadingText('Baixando vozes English (UK/US) para este navegador…');
  }
}

function loadModel() {
  if (model) return Promise.resolve(model);
  if (modelPromise) return modelPromise;
  if (loadingBanner) loadingBanner.hidden = false;
  setLoadingText('Preparando as vozes em inglês. Na primeira visita, o navegador baixa o modelo.');
  modelPromise = import('kokoro-js')
    .then(({ KokoroTTS }) =>
      KokoroTTS.from_pretrained(MODEL_ID, {
        dtype: 'q8',
        device: 'wasm',
        progress_callback: updateDownloadProgress,
      }),
    )
    .then((loadedModel) => {
      model = loadedModel;
      if (downloadProgress) downloadProgress.hidden = true;
      if (loadingBar) loadingBar.value = 100;
      if (loadingBanner) loadingBanner.hidden = true;
      if (retryButton) retryButton.hidden = true;
      refreshVoiceOptions();
      return model;
    })
    .catch((error) => {
      modelPromise = null;
      if (downloadProgress) downloadProgress.hidden = true;
      setLoadingText(
        `Não foi possível iniciar o áudio: ${error?.message || 'falha ao carregar o modelo'}`,
      );
      if (loadingBanner) loadingBanner.hidden = false;
      if (retryButton) retryButton.hidden = false;
      throw error;
    });
  return modelPromise;
}

function finishButton(button) {
  button?.classList.remove('is-speaking');
  button?.removeAttribute('aria-busy');
  if (activeButton === button) activeButton = null;
}

function speakWithSystem(text, button, voice) {
  return new Promise((resolve, reject) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = voice.lang;
    utterance.voice = voice;
    utterance.rate = 0.92;
    utterance.onend = () => {
      finishButton(button);
      resolve();
    };
    utterance.onerror = (event) => reject(new Error(event.error || 'speech synthesis failed'));
    window.speechSynthesis.speak(utterance);
    if (voiceStatus) voiceStatus.textContent = 'Falando com a voz feminina do aparelho…';
  });
}

async function speakWithModel(text, button) {
  const readyModel = await loadModel();
  const voice = voiceSelect?.value || DEFAULT_VOICE[selectedAccent()];
  const result = await readyModel.generate(text, { voice });
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) {
    const url = URL.createObjectURL(result.toBlob());
    const audio = new Audio(url);
    audio.addEventListener('ended', () => URL.revokeObjectURL(url), { once: true });
    await audio.play();
    audio.addEventListener('ended', () => finishButton(button), { once: true });
    return;
  }

  audioContext ||= new Context();
  await audioContext.resume();
  const buffer = audioContext.createBuffer(1, result.audio.length, result.sampling_rate);
  buffer.copyToChannel(result.audio, 0);
  const source = audioContext.createBufferSource();
  activeSource = source;
  source.buffer = buffer;
  source.connect(audioContext.destination);
  source.addEventListener(
    'ended',
    () => {
      if (activeSource === source) activeSource = null;
      finishButton(button);
    },
    { once: true },
  );
  source.start();
  if (voiceStatus) voiceStatus.textContent = 'Falando com a voz selecionada…';
}

async function speak(text, button) {
  if (!text) return;
  if (audioContext?.state === 'suspended') audioContext.resume().catch(() => {});
  if (!audioContext && (window.AudioContext || window.webkitAudioContext)) {
    const Context = window.AudioContext || window.webkitAudioContext;
    audioContext = new Context();
    audioContext.resume().catch(() => {});
  }
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  if (activeSource) {
    try {
      activeSource.stop();
    } catch {
      // Já foi encerrado.
    }
    activeSource.disconnect();
    activeSource = null;
  }
  finishButton(activeButton);
  activeButton = button ?? null;
  button?.classList.add('is-speaking');
  button?.setAttribute('aria-busy', 'true');

  try {
    const selectedModelVoice = voiceSelect?.value && model?.voices?.[voiceSelect.value];
    const nativeVoice = femaleSystemVoices()[0];
    if (selectedModelVoice) await speakWithModel(text, button);
    else if (nativeVoice) await speakWithSystem(text, button, nativeVoice);
    else await speakWithModel(text, button);
  } catch (error) {
    finishButton(button);
    if (!loadingBanner?.hidden) {
      announce('Não foi possível iniciar a voz feminina. Tente novamente.');
      return;
    }
    if (voiceStatus)
      voiceStatus.textContent = `O áudio não iniciou: ${error?.message || 'erro de reprodução'}`;
    announce('O áudio não iniciou. Tente novamente.');
  }
}

export function initSpeech() {
  if (initialized) return;
  initialized = true;
  accentSelect = document.getElementById('speech-accent');
  voiceSelect = document.getElementById('speech-voice');
  voiceStatus = document.getElementById('voice-status');
  downloadProgress = document.getElementById('speech-download-progress');
  loadingBanner = document.getElementById('voice-loading');
  loadingText = document.getElementById('voice-loading-text');
  loadingBar = document.getElementById('voice-loading-bar');
  retryButton = document.getElementById('retry-voice-download');

  accentSelect.value = selectedAccent();
  accentSelect.addEventListener('change', () => {
    writeJSON(ACCENT_KEY, accentSelect.value);
    refreshVoiceOptions();
  });
  voiceSelect.addEventListener('change', () => writeJSON(VOICE_KEY, voiceSelect.value));
  document.getElementById('preview-voice')?.addEventListener('click', (event) => {
    speak('Hello! This is an English pronunciation sample.', event.currentTarget);
  });
  retryButton?.addEventListener('click', () => loadModel().catch(() => {}));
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
  loadModel().catch(() => {});
}
