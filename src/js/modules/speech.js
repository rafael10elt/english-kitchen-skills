import { announce } from '../utils/dom.js';
import { readJSON, writeJSON } from '../utils/storage.js';

const MODEL_ID = 'onnx-community/Kokoro-82M-v1.0-ONNX';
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

function accentCode() {
  return readJSON(ACCENT_KEY, 'en-GB') === 'en-US' ? 'a' : 'b';
}

function selectedAccent() {
  return accentCode() === 'a' ? 'en-US' : 'en-GB';
}

function selectedGender() {
  return readJSON(GENDER_KEY, 'female') === 'male' ? 'male' : 'female';
}

function currentSystemVoices() {
  return 'speechSynthesis' in window ? window.speechSynthesis.getVoices() : [];
}

function voiceGender(voice) {
  const label = `${voice.name} ${voice.voiceURI}`.toLowerCase();
  if (
    /female|woman|emma|libby|sonia|amy|aria|jenny|samantha|zira|susan|karen|moira|tessa|ava|bella/.test(
      label,
    )
  )
    return 'female';
  if (
    /male|man|george|ryan|brian|daniel|david|guy|arthur|oliver|tom|alex|fred|michael|fable/.test(
      label,
    )
  )
    return 'male';
  return 'unknown';
}

function matchingSystemVoices() {
  const accent = selectedAccent().toLowerCase();
  const gender = selectedGender();
  const english = currentSystemVoices().filter((voice) => /^en(-|_|$)/i.test(voice.lang));
  const exactAccent = english.filter((voice) => voice.lang.toLowerCase() === accent);
  const regional = exactAccent.length
    ? exactAccent
    : english.filter((voice) => voice.lang.toLowerCase().startsWith(accent));
  const accentVoices = regional.length ? regional : english;
  const genderVoices = accentVoices.filter((voice) => voiceGender(voice) === gender);
  return { voices: genderVoices, english, accentVoices };
}

function refreshVoiceOptions() {
  if (!voiceSelect) return;
  const { voices, english, accentVoices } = matchingSystemVoices();
  const savedVoice = readJSON(VOICE_KEY, '');
  const selected = voices.some((voice) => voice.voiceURI === savedVoice)
    ? savedVoice
    : voices[0]?.voiceURI;

  voiceSelect.replaceChildren();
  if (!voices.length) {
    const option = document.createElement('option');
    option.value = '';
    option.textContent = `Voz ${selectedGender() === 'female' ? 'feminina' : 'masculina'} local (automática)`;
    voiceSelect.append(option);
    writeJSON(VOICE_KEY, '');
  }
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
  if (voiceStatus) {
    voiceStatus.textContent = voices.length
      ? `${voices.length} voz(es) ${selectedGender() === 'female' ? 'feminina(s)' : 'masculina(s)'} disponíveis no aparelho.`
      : `O aparelho não identificou uma voz ${selectedGender() === 'female' ? 'feminina' : 'masculina'} em inglês. A fala usará a voz local correspondente.`;
    if (!accentVoices.length && english.length) {
      voiceStatus.textContent =
        'Não há voz do aparelho para este sotaque. A fala usará a voz local selecionada.';
    }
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
    setLoadingText(`Preparando voz local (${Math.round(info.progress)}%).`);
  } else if (info.status === 'download') {
    if (loadingBanner) loadingBanner.hidden = false;
    setLoadingText('Baixando voz local. O tamanho depende do navegador e da conexão…');
  }
}

function loadModel() {
  if (model) return Promise.resolve(model);
  if (modelPromise) return modelPromise;
  if (loadingBanner) loadingBanner.hidden = false;
  setLoadingText('Preparando a voz local. Na primeira utilização, é necessário baixar o modelo.');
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
      return model;
    })
    .catch((error) => {
      modelPromise = null;
      if (downloadProgress) downloadProgress.hidden = true;
      setLoadingText('Não foi possível preparar o áudio. Verifique a conexão e tente novamente.');
      if (loadingBanner) loadingBanner.hidden = false;
      if (retryButton) retryButton.hidden = false;
      announce('Não foi possível preparar o áudio. Verifique a conexão e tente novamente.');
      throw error;
    });
  return modelPromise;
}

function stopCurrentAudio() {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  if (activeSource) {
    try {
      activeSource.stop();
    } catch {
      /* já encerrado */
    }
    activeSource.disconnect();
    activeSource = null;
  }
  activeButton?.classList.remove('is-speaking');
  activeButton?.removeAttribute('aria-busy');
  activeButton = null;
}

function chooseSystemVoice() {
  const { voices } = matchingSystemVoices();
  const saved = readJSON(VOICE_KEY, '');
  return voices.find((voice) => voice.voiceURI === saved) || voices[0] || null;
}

async function waitForSystemVoices() {
  if (currentSystemVoices().length) return;
  await new Promise((resolve) => setTimeout(resolve, 700));
  refreshVoiceOptions();
}

function speakWithSystem(text, button, voice) {
  return new Promise((resolve, reject) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = voice?.lang || selectedAccent();
    if (voice) utterance.voice = voice;
    utterance.rate = 0.92;
    utterance.onend = () => {
      button?.classList.remove('is-speaking');
      button?.removeAttribute('aria-busy');
      if (activeButton === button) activeButton = null;
      resolve();
    };
    utterance.onerror = (event) => reject(new Error(event.error || 'speech synthesis failed'));
    window.speechSynthesis.speak(utterance);
    if (voiceStatus) voiceStatus.textContent = 'Falando com a voz do aparelho…';
    button?.classList.add('is-speaking');
    button?.setAttribute('aria-busy', 'true');
  });
}

async function speakWithModel(text, button) {
  const readyModel = await loadModel();
  const accent = selectedAccent();
  const gender = selectedGender();
  const defaultVoice = VOICE_NAMES[accent === 'en-GB' ? 'enGB' : 'enUS'][gender];
  const voices = Object.keys(readyModel.voices).filter((id) =>
    id.startsWith(accent === 'en-GB' ? 'b' : 'a'),
  );
  const modelVoice =
    voices.find((id) => readyModel.voices[id].gender?.toLowerCase() === gender) || defaultVoice;
  const result = await readyModel.generate(text, { voice: modelVoice });
  const Context = window.AudioContext || window.webkitAudioContext;
  if (Context) {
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
    audio.addEventListener('ended', () => URL.revokeObjectURL(url), { once: true });
  }
}

async function speak(text, button) {
  if (!text) return;
  stopCurrentAudio();
  activeButton = button ?? null;
  button?.classList.add('is-speaking');
  button?.setAttribute('aria-busy', 'true');
  try {
    let systemVoice = chooseSystemVoice();
    if (!systemVoice && 'speechSynthesis' in window) {
      await waitForSystemVoices();
      systemVoice = chooseSystemVoice();
    }
    if (systemVoice && 'speechSynthesis' in window) {
      await speakWithSystem(text, button, systemVoice);
    } else {
      await speakWithModel(text, button);
    }
  } catch {
    button?.classList.remove('is-speaking');
    button?.removeAttribute('aria-busy');
    if (activeButton === button) activeButton = null;
    if (
      voiceStatus?.textContent !==
      'Não foi possível preparar o áudio. Verifique a conexão e tente novamente.'
    ) {
      setLoadingText(
        'O áudio não iniciou. Tente novamente ou selecione outra voz nas configurações.',
      );
    }
    announce('O áudio não iniciou. Tente novamente ou selecione outra voz nas configurações.');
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
    // Some mobile browsers return an empty voice list until the first query.
    setTimeout(refreshVoiceOptions, 300);
    setTimeout(refreshVoiceOptions, 1200);
  }
}
