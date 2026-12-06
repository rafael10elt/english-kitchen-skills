import { announce } from '../utils/dom.js';
import { readJSON, writeJSON } from '../utils/storage.js';

const MODEL_ID = 'onnx-community/Kokoro-82M-v1.0-ONNX';
const MODEL_DTYPE = 'q8';
const ACCENT_KEY = 'speech.accent.v1';
const GENDER_KEY = 'speech.gender.v1';
const VOICE_KEY = 'speech.voice.v1';
const VOICE_NAMES = {
  enGB: { female: 'bf_emma', male: 'bm_fable' },
  enUS: { female: 'af_bella', male: 'am_michael' },
};

let initialized = false;
let model = null;
let modelPromise = null;
let activeSource = null;
let activeButton = null;
let audioContext = null;
let accentSelect = null;
let genderSelect = null;
let voiceSelect = null;
let voiceStatus = null;
let downloadProgress = null;
let loadingBanner = null;
let loadingText = null;
let loadingBar = null;
let retryButton = null;

function setLoadingText(message) {
  if (voiceStatus) voiceStatus.textContent = message;
  if (loadingText) loadingText.textContent = message;
}

function accentCode() {
  return readJSON(ACCENT_KEY, 'en-GB') === 'en-US' ? 'a' : 'b';
}

function selectedAccent() {
  return accentCode() === 'a' ? 'en-US' : 'en-GB';
}

function selectedGender() {
  return readJSON(GENDER_KEY, 'female') === 'male' ? 'male' : 'female';
}

function refreshVoiceOptions() {
  if (!model || !voiceSelect) return;
  const accent = selectedAccent();
  const gender = selectedGender();
  const prefix = accent === 'en-GB' ? 'b' : 'a';
  const voices = Object.entries(model.voices).filter(
    ([id, voice]) => id.startsWith(prefix) && voice.gender.toLowerCase() === gender,
  );
  const savedVoice = readJSON(VOICE_KEY, '');
  const preferred = VOICE_NAMES[accent === 'en-GB' ? 'enGB' : 'enUS'][gender];
  const selected = voices.some(([id]) => id === savedVoice)
    ? savedVoice
    : voices.some(([id]) => id === preferred)
      ? preferred
      : voices[0]?.[0];

  voiceSelect.replaceChildren();
  voices.forEach(([id, voice]) => {
    const option = document.createElement('option');
    option.value = id;
    option.textContent = voice.name;
    voiceSelect.append(option);
  });
  voiceSelect.disabled = voices.length === 0;
  if (selected) {
    voiceSelect.value = selected;
    writeJSON(VOICE_KEY, selected);
  }
  if (voiceStatus) {
    voiceStatus.textContent = voices.length
      ? `Vozes ${accent === 'en-GB' ? 'britânicas' : 'americanas'} ${gender === 'female' ? 'femininas' : 'masculinas'} prontas neste navegador.`
      : 'Não há speakers disponíveis para esta seleção.';
  }
}

function updateDownloadProgress(info) {
  if (!downloadProgress) return;
  if (info.status === 'progress' && info.total > 0) {
    if (loadingBanner) loadingBanner.hidden = false;
    downloadProgress.hidden = false;
    downloadProgress.value = info.progress;
    if (loadingBar) loadingBar.value = info.progress;
    setLoadingText(
      `Baixando as vozes (${Math.round(info.progress)}%). O modelo fica no cache deste navegador.`,
    );
  } else if (info.status === 'download') {
    if (loadingBanner) loadingBanner.hidden = false;
    setLoadingText('Baixando as vozes English (UK/US) para este navegador…');
  }
}

function loadModel() {
  if (model) return Promise.resolve(model);
  if (modelPromise) return modelPromise;
  if (loadingBanner) loadingBanner.hidden = false;
  setLoadingText(
    'Preparando as vozes locais. Na primeira visita, o download é de aproximadamente 90 MB.',
  );
  if (downloadProgress) {
    downloadProgress.hidden = false;
    downloadProgress.value = 0;
  }

  modelPromise = import('kokoro-js')
    .then(({ KokoroTTS }) =>
      KokoroTTS.from_pretrained(MODEL_ID, {
        dtype: MODEL_DTYPE,
        device: 'wasm',
        progress_callback: updateDownloadProgress,
      }),
    )
    .then((loadedModel) => {
      model = loadedModel;
      if (downloadProgress) {
        downloadProgress.hidden = true;
        downloadProgress.value = 100;
      }
      if (loadingBar) loadingBar.value = 100;
      if (loadingBanner) loadingBanner.hidden = true;
      if (retryButton) retryButton.hidden = true;
      refreshVoiceOptions();
      return model;
    })
    .catch((error) => {
      modelPromise = null;
      if (downloadProgress) downloadProgress.hidden = true;
      setLoadingText('Não foi possível baixar as vozes. Verifique a conexão e tente novamente.');
      if (loadingBanner) loadingBanner.hidden = false;
      if (retryButton) retryButton.hidden = false;
      announce(
        'The local English voices could not be downloaded. Check your connection and try again.',
      );
      throw error;
    });

  return modelPromise;
}

async function speak(text, button) {
  if (!text) return;
  if (!audioContext && 'AudioContext' in window) audioContext = new AudioContext();
  const resumedAudio = audioContext?.resume();

  if (activeSource) {
    activeSource.stop();
    activeSource.disconnect();
    activeSource = null;
  }
  activeButton?.classList.remove('is-speaking');
  activeButton?.removeAttribute('aria-busy');
  activeButton = button ?? null;

  if (button) {
    button.classList.add('is-speaking');
    button.setAttribute('aria-busy', 'true');
  }
  if (voiceStatus) voiceStatus.textContent = 'Gerando áudio em inglês…';

  try {
    const readyModel = await loadModel();
    await resumedAudio;
    const voice = voiceSelect?.value || readJSON(VOICE_KEY, 'bf_emma');
    const result = await readyModel.generate(text, { voice });

    if (audioContext) {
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
          if (activeButton === button) {
            button?.classList.remove('is-speaking');
            button?.removeAttribute('aria-busy');
            activeButton = null;
          }
        },
        { once: true },
      );
      source.start();
    } else {
      const url = URL.createObjectURL(result.toBlob());
      const audio = new Audio(url);
      await audio.play();
      audio.addEventListener(
        'ended',
        () => {
          URL.revokeObjectURL(url);
          button?.classList.remove('is-speaking');
          button?.removeAttribute('aria-busy');
          if (activeButton === button) activeButton = null;
        },
        { once: true },
      );
    }
  } catch {
    button?.classList.remove('is-speaking');
    button?.removeAttribute('aria-busy');
    if (activeButton === button) activeButton = null;
  }
}

export function initSpeech() {
  if (initialized) return;
  initialized = true;
  accentSelect = document.getElementById('speech-accent');
  genderSelect = document.getElementById('speech-gender');
  voiceSelect = document.getElementById('speech-voice');
  voiceStatus = document.getElementById('voice-status');
  downloadProgress = document.getElementById('speech-download-progress');
  loadingBanner = document.getElementById('voice-loading');
  loadingText = document.getElementById('voice-loading-text');
  loadingBar = document.getElementById('voice-loading-bar');
  retryButton = document.getElementById('retry-voice-download');

  accentSelect.value = selectedAccent();
  genderSelect.value = selectedGender();
  accentSelect.addEventListener('change', () => {
    writeJSON(ACCENT_KEY, accentSelect.value);
    refreshVoiceOptions();
  });
  genderSelect.addEventListener('change', () => {
    writeJSON(GENDER_KEY, genderSelect.value);
    refreshVoiceOptions();
  });
  voiceSelect.addEventListener('change', () => {
    writeJSON(VOICE_KEY, voiceSelect.value);
    refreshVoiceOptions();
  });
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

  loadModel().catch(() => {});
}
