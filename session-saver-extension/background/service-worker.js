// Service Worker pentru Session Saver
// Gestionează alarmele pentru backup automat

// Instalare extensie
chrome.runtime.onInstalled.addListener((details) => {
  console.log('Session Saver instalat:', details.reason);
  
  // Inițializare storage default
  chrome.storage.local.get(['sessions', 'backupSettings'], (result) => {
    if (!result.sessions) {
      chrome.storage.local.set({ sessions: [] });
    }
    if (!result.backupSettings) {
      chrome.storage.local.set({ 
        backupSettings: {
          enabled: false,
          frequency: 'daily', // 'daily' sau 'weekly'
          time: '02:00' // ora în format HH:MM
        }
      });
    }
  });
});

// Gestionare alarme pentru backup automat
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'sessionBackup') {
    performAutomaticBackup();
  }
});

// Funcție pentru programarea alarmelor
async function scheduleBackup() {
  const result = await chrome.storage.local.get(['backupSettings']);
  const settings = result.backupSettings;
  
  if (!settings || !settings.enabled) {
    chrome.alarms.clear('sessionBackup');
    return;
  }
  
  const [hours, minutes] = settings.time.split(':').map(Number);
  const now = new Date();
  let nextRun = new Date();
  nextRun.setHours(hours, minutes, 0, 0);
  
  if (nextRun <= now) {
    // Dacă ora a trecut astăzi, programează pentru mâine
    if (settings.frequency === 'daily') {
      nextRun.setDate(nextRun.getDate() + 1);
    } else if (settings.frequency === 'weekly') {
      // Programează pentru săptămâna viitoare în aceeași zi
      nextRun.setDate(nextRun.getDate() + 7);
    }
  }
  
  const delayInMinutes = (nextRun - now) / 1000 / 60;
  
  if (settings.frequency === 'daily') {
    chrome.alarms.create('sessionBackup', {
      delayInMinutes: Math.max(1, delayInMinutes),
      periodInMinutes: 24 * 60 // La fiecare 24 de ore
    });
  } else if (settings.frequency === 'weekly') {
    chrome.alarms.create('sessionBackup', {
      delayInMinutes: Math.max(1, delayInMinutes),
      periodInMinutes: 7 * 24 * 60 // La fiecare 7 zile
    });
  }
  
  console.log(`Backup automat programat: ${delayInMinutes.toFixed(2)} minute`);
}

// Funcție pentru backup automat
async function performAutomaticBackup() {
  try {
    const windows = await chrome.windows.getAll({ populate: true });
    const tabs = [];
    
    for (const window of windows) {
      if (window.tabs) {
        for (const tab of window.tabs) {
          if (tab.url && !tab.url.startsWith('chrome://')) {
            tabs.push({
              url: tab.url,
              title: tab.title,
              windowId: window.id,
              active: tab.active,
              pinned: tab.pinned
            });
          }
        }
      }
    }
    
    if (tabs.length === 0) {
      console.log('Nu există tab-uri de salvat pentru backup automat');
      return;
    }
    
    const sessionName = `Backup Automat - ${new Date().toLocaleDateString('ro-RO')}`;
    const timestamp = new Date().toISOString();
    
    const newSession = {
      id: Date.now().toString(),
      name: sessionName,
      timestamp: timestamp,
      windows: windows.map(w => ({
        id: w.id,
        tabs: w.tabs?.filter(t => t.url && !t.url.startsWith('chrome://')).map(t => ({
          url: t.url,
          title: t.title,
          active: t.active,
          pinned: t.pinned
        })) || []
      })),
      tabCount: tabs.length,
      autoBackup: true
    };
    
    const result = await chrome.storage.local.get(['sessions']);
    const sessions = result.sessions || [];
    sessions.push(newSession);
    await chrome.storage.local.set({ sessions });
    
    console.log(`Backup automat creat: ${sessionName} cu ${tabs.length} tab-uri`);
  } catch (error) {
    console.error('Eroare la backup automat:', error);
  }
}

// Ascultă mesajele de la popup și dashboard
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'scheduleBackup') {
    scheduleBackup().then(() => {
      sendResponse({ success: true });
    });
    return true;
  }
  
  if (message.action === 'getCurrentTabs') {
    getCurrentTabsData().then(tabs => {
      sendResponse({ tabs });
    });
    return true;
  }
});

// Funcție helper pentru obținerea tab-urilor curente
async function getCurrentTabsData() {
  const windows = await chrome.windows.getAll({ populate: true });
  const tabs = [];
  
  for (const window of windows) {
    if (window.tabs) {
      for (const tab of window.tabs) {
        if (tab.url && !tab.url.startsWith('chrome://')) {
          tabs.push({
            url: tab.url,
            title: tab.title,
            windowId: window.id,
            active: tab.active,
            pinned: tab.pinned
          });
        }
      }
    }
  }
  
  return tabs;
}

// Programează backup-ul la fiecare modificare a setărilor
chrome.storage.onChanged.addListener((changes, namespace) => {
  if (namespace === 'local' && changes.backupSettings) {
    scheduleBackup();
  }
});

// Programează backup-ul la startup
scheduleBackup();
