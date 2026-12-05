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
