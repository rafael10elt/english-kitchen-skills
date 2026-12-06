import {
  clearProgress,
  exportProgress,
  importProgress,
  readJSON,
  writeJSON,
} from '../utils/storage.js';

const BACKUP_NAME = 'technical-english-progress.json';

export function initSettings() {
  const themeSelect = document.getElementById('theme-mode');
  const exportButton = document.getElementById('export-progress');
  const importInput = document.getElementById('import-progress');
  const clearButton = document.getElementById('clear-progress');
  const status = document.getElementById('progress-status');

  const applyTheme = (theme) => {
    const selectedTheme = theme === 'light' ? 'light' : 'dark';
    document.documentElement.dataset.theme = selectedTheme;
    if (themeSelect) themeSelect.value = selectedTheme;
    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.content = selectedTheme === 'dark' ? '#111a16' : '#f7f4ec';
    writeJSON('theme.v1', selectedTheme);
  };

  applyTheme(readJSON('theme.v1', 'dark'));
  themeSelect?.addEventListener('change', () => applyTheme(themeSelect.value));

  exportButton?.addEventListener('click', () => {
    const data = exportProgress();
    if (!data) {
      status.textContent = 'Não foi possível acessar o armazenamento do navegador.';
      return;
    }

    const file = new Blob(
      [JSON.stringify({ version: 1, savedAt: new Date().toISOString(), progress: data }, null, 2)],
      { type: 'application/json' },
    );
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = BACKUP_NAME;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    status.textContent = 'Backup do progresso baixado.';
  });

  importInput?.addEventListener('change', async () => {
    const file = importInput.files?.[0];
    if (!file) return;

    try {
      const backup = JSON.parse(await file.text());
      const restored = importProgress(backup.progress);
      status.textContent = restored
        ? 'Backup restaurado. Atualizando as trilhas…'
        : 'Este arquivo não contém um backup de progresso válido.';
      if (restored) window.setTimeout(() => window.location.reload(), 500);
    } catch {
      status.textContent = 'Não foi possível ler o arquivo. Escolha um backup JSON válido.';
    }

    importInput.value = '';
  });

  clearButton?.addEventListener('click', () => {
    if (!window.confirm('Limpar todo o progresso e as pontuações salvas neste navegador?')) return;
    const cleared = clearProgress();
    if (cleared) {
      status.textContent = 'Progresso e pontuações removidos. Atualizando as trilhas…';
      window.setTimeout(() => window.location.reload(), 500);
    } else {
      status.textContent = 'Não foi possível limpar o armazenamento do navegador.';
    }
  });
}
