import type { PromptHistoryItem } from '../types';

const STORAGE_KEY = 'promptbuilder-history';

export function getHistory(): PromptHistoryItem[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return [];
    return JSON.parse(data);
  } catch {
    return [];
  }
}

export function saveToHistory(item: Omit<PromptHistoryItem, 'id' | 'createdAt' | 'lastModified'>): PromptHistoryItem {
  const history = getHistory();
  const newItem: PromptHistoryItem = {
    ...item,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    lastModified: new Date().toISOString()
  };
  history.unshift(newItem);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  return newItem;
}

export function updateHistoryItem(id: string, updates: Partial<PromptHistoryItem>): void {
  const history = getHistory();
  const index = history.findIndex(item => item.id === id);
  if (index !== -1) {
    history[index] = {
      ...history[index],
      ...updates,
      lastModified: new Date().toISOString()
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  }
}

export function deleteFromHistory(id: string): void {
  const history = getHistory();
  const filtered = history.filter(item => item.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
}

export function clearHistory(): void {
  localStorage.removeItem(STORAGE_KEY);
}

export function exportHistory(): string {
  const history = getHistory();
  return JSON.stringify(history, null, 2);
}

export function importHistory(jsonData: string): boolean {
  try {
    const data = JSON.parse(jsonData);
    if (!Array.isArray(data)) return false;
    
    // Validare basic
    const valid = data.every(item => 
      typeof item.id === 'string' &&
      typeof item.title === 'string' &&
      typeof item.generatedPrompt === 'string'
    );
    
    if (!valid) return false;
    
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function duplicateHistoryItem(id: string): PromptHistoryItem | null {
  const history = getHistory();
  const item = history.find(i => i.id === id);
  if (!item) return null;
  
  const duplicated = {
    ...item,
    title: `${item.title} (copie)`,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    lastModified: new Date().toISOString()
  };
  
  history.unshift(duplicated);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  return duplicated;
}
