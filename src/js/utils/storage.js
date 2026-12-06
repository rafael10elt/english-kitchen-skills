const PREFIX = 'kitchen-english';

const storageKey = (name) => `${PREFIX}.${name}`;

export function readJSON(name, fallback) {
  try {
    const rawValue = window.localStorage.getItem(storageKey(name));

    return rawValue === null ? fallback : JSON.parse(rawValue);
  } catch {
    return fallback;
  }
}

export function writeJSON(name, value) {
  try {
    window.localStorage.setItem(storageKey(name), JSON.stringify(value));
    return true;
  } catch {
    // Safari private mode and strict cookie settings can block localStorage.
    return false;
  }
}

export function removeJSON(name) {
  try {
    window.localStorage.removeItem(storageKey(name));
  } catch {
    // Nothing to do: the app still works for the current session.
  }
}

const progressName = (name) =>
  name === 'learned-words.v1' ||
  name === 'quiz-best.v1' ||
  (name.startsWith('areas.') && (name.endsWith('.learned.v1') || name.endsWith('.quiz-best.v1')));

export function exportProgress() {
  const data = {};

  try {
    Object.keys(window.localStorage).forEach((key) => {
      const name = key.startsWith(`${PREFIX}.`) ? key.slice(PREFIX.length + 1) : '';

      if (progressName(name)) {
        data[name] = JSON.parse(window.localStorage.getItem(key));
      }
    });
  } catch {
    return null;
  }

  return data;
}

export function importProgress(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return false;
  }

  const entries = Object.entries(data);

  if (entries.some(([name]) => !progressName(name))) {
    return false;
  }

  if (!clearProgress()) return false;
  return entries.every(([name, value]) => writeJSON(name, value));
}

export function clearProgress() {
  try {
    Object.keys(window.localStorage).forEach((key) => {
      const name = key.startsWith(`${PREFIX}.`) ? key.slice(PREFIX.length + 1) : '';

      if (progressName(name)) {
        window.localStorage.removeItem(key);
      }
    });
  } catch {
    return false;
  }

  return true;
}
