import { useState, useEffect, useCallback } from 'react';
import type { AppSettings } from '../types';
import { getSettings, saveSettings } from '../services/settings';

export function useSettings() {
  const [settings, setSettingsState] = useState<AppSettings>(getSettings());
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setSettingsState(getSettings());
    setIsLoaded(true);
  }, []);

  const updateSettings = useCallback((updates: Partial<AppSettings>) => {
    saveSettings(updates);
    setSettingsState(prev => ({ ...prev, ...updates }));
  }, []);

  const resetSettings = useCallback(() => {
    localStorage.removeItem('promptbuilder-settings');
    const defaults = getSettings();
    setSettingsState(defaults);
  }, []);

  return {
    settings,
    updateSettings,
    resetSettings,
    isLoaded
  };
}
