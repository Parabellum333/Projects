import type { AppSettings } from '../types';

const STORAGE_KEY = 'promptbuilder-settings';

const defaultSettings: AppSettings = {
  ollamaUrl: 'http://localhost:11434',
  defaultModel: 'qwen3-coder',
  defaultLanguage: 'română',
  defaultAgent: 'qwen-code',
  theme: 'dark',
  temperature: 0.7,
  maxTimeout: 120
};

export function getSettings(): AppSettings {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return defaultSettings;
    const saved = JSON.parse(data);
    return { ...defaultSettings, ...saved };
  } catch {
    return defaultSettings;
  }
}

export function saveSettings(settings: Partial<AppSettings>): void {
  const current = getSettings();
  const updated = { ...current, ...settings };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
}

export function resetSettings(): void {
  localStorage.removeItem(STORAGE_KEY);
}
