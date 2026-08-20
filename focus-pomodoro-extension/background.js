// Focus Pomodoro Timer - Background Service Worker

// Stare globală a extensiei
let focusMode = false;
let pomodoroState = {
  isRunning: false,
  isFocusSession: true, // true = focus, false = pauză
  timeRemaining: 25 * 60, // 25 minute în secunde
  sessionsCompleted: 0,
  currentSessionStart: null
};

// Site-uri default de blocat
const defaultBlockedSites = [
  'facebook.com',
  'twitter.com',
  'instagram.com',
  'tiktok.com',
  'youtube.com',
  'reddit.com',
  'netflix.com'
];

// Inițializare la pornirea extensiei
chrome.runtime.onInstalled.addListener(async () => {
  console.log('Focus Pomodoro Timer instalat!');
  
  // Setări inițiale
  const settings = {
    blockedSites: defaultBlockedSites,
    focusDuration: 25,
    breakDuration: 5,
    notificationsEnabled: true,
    dailySessions: 0,
    lastResetDate: new Date().toDateString()
  };
  
  await chrome.storage.local.set({ 
    settings: settings,
    pomodoroState: pomodoroState,
    sessionHistory: []
  });
  
  // Reset reguli de blocare
  await updateBlockingRules([]);
});

// Mesaje de la popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  handleMessage(message).then(sendResponse);
  return true; // Pentru răspuns asincron
});

async function handleMessage(message) {
  switch (message.action) {
    case 'TOGGLE_FOCUS':
      return await toggleFocusMode(message.enabled);
    
    case 'START_POMODORO':
      return await startPomodoro();
    
    case 'PAUSE_POMODORO':
      return await pausePomodoro();
    
    case 'RESET_POMODORO':
      return await resetPomodoro();
    
    case 'GET_STATE':
      return await getState();
    
    case 'UPDATE_SETTINGS':
      return await updateSettings(message.settings);
    
    case 'GET_SETTINGS':
      return await getSettings();
    
    case 'ADD_BLOCKED_SITE':
      return await addBlockedSite(message.site);
    
    case 'REMOVE_BLOCKED_SITE':
      return await removeBlockedSite(message.site);
    
    default:
      return { error: 'Acțiune necunoscută' };
  }
}

// Gestionare mod Focus
async function toggleFocusMode(enabled) {
  focusMode = enabled;
  
  if (enabled) {
    const { settings } = await chrome.storage.local.get('settings');
    await updateBlockingRules(settings.blockedSites || defaultBlockedSites);
    await sendNotification('Mod Focus Activat', 'Site-urile distractive sunt acum blocate!');
  } else {
    await updateBlockingRules([]);
    await sendNotification('Mod Focus Dezactivat', 'Blocarea site-urilor a fost oprită.');
  }
  
  await chrome.storage.local.set({ focusMode });
  return { focusMode };
}

// Gestionare reguli de blocare
async function updateBlockingRules(blockedSites) {
  const rules = blockedSites.map((site, index) => ({
    id: index + 1,
    priority: 1,
    action: {
      type: 'block'
    },
    condition: {
      urlFilter: `*://${site}/*`,
      resourceTypes: ['main_frame', 'sub_frame']
    }
  }));
  
  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: (await chrome.declarativeNetRequest.getDynamicRules()).map(r => r.id),
    addRules: rules
  });
  
  console.log(`Reguli de blocare actualizate: ${blockedSites.length} site-uri`);
}

// Timer Pomodoro
async function startPomodoro() {
  const { settings } = await chrome.storage.local.get('settings');
  const duration = pomodoroState.isFocusSession 
    ? (settings.focusDuration || 25) 
    : (settings.breakDuration || 5);
  
  pomodoroState.isRunning = true;
  pomodoroState.timeRemaining = duration * 60;
  pomodoroState.currentSessionStart = Date.now();
  
  await saveState();
  
  // Notificare început sesiune
  if (settings.notificationsEnabled !== false) {
    const title = pomodoroState.isFocusSession ? '🍅 Sesiune Focus' : '☕ Pauză';
    const message = pomodoroState.isFocusSession 
      ? `Următoarele ${duration} minute: concentrare totală!`
      : `Relaxează-te pentru ${duration} minute.`;
    await sendNotification(title, message);
  }
  
  // Alarmă pentru countdown
  chrome.alarms.create('pomodoroTimer', { periodInMinutes: 1 });
  
  return { success: true, state: pomodoroState };
}

async function pausePomodoro() {
  pomodoroState.isRunning = false;
  chrome.alarms.clear('pomodoroTimer');
  await saveState();
  return { success: true, state: pomodoroState };
}

async function resetPomodoro() {
  pomodoroState.isRunning = false;
  pomodoroState.isFocusSession = true;
  const { settings } = await chrome.storage.local.get('settings');
  pomodoroState.timeRemaining = (settings.focusDuration || 25) * 60;
  pomodoroState.currentSessionStart = null;
  chrome.alarms.clear('pomodoroTimer');
  await saveState();
  return { success: true, state: pomodoroState };
}

// Alarmă pentru timer
chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === 'pomodoroTimer' && pomodoroState.isRunning) {
    pomodoroState.timeRemaining -= 60;
    
    if (pomodoroState.timeRemaining <= 0) {
      await handleSessionComplete();
    }
    
    await saveState();
  }
});

async function handleSessionComplete() {
  const { settings } = await chrome.storage.local.get('settings');
  
  if (pomodoroState.isFocusSession) {
    // Sesiune focus completă
    pomodoroState.sessionsCompleted++;
    
    // Reset daily counter dacă e o zi nouă
    const today = new Date().toDateString();
    if (settings.lastResetDate !== today) {
      settings.dailySessions = 0;
      settings.lastResetDate = today;
      await chrome.storage.local.set({ settings });
    }
    
    settings.dailySessions = (settings.dailySessions || 0) + 1;
    
    // Salvare în istoric
    const history = (await chrome.storage.local.get('sessionHistory')).sessionHistory || [];
    history.push({
      date: new Date().toISOString(),
      type: 'focus',
      duration: settings.focusDuration || 25
    });
    await chrome.storage.local.set({ sessionHistory: history.slice(-100) }); // Păstrează ultimele 100
    
    await sendNotification(
      '🎉 Sesiune Completă!',
      `Ai terminat o sesiune de ${settings.focusDuration} minute! Ia o pauză.`
    );
    
    // Tranziție la pauză
    pomodoroState.isFocusSession = false;
    pomodoroState.timeRemaining = (settings.breakDuration || 5) * 60;
  } else {
    // Pauză completă
    await sendNotification(
      '⏰ Pauza s-a încheiat',
      'E timpul să revii la lucru!'
    );
    
    // Tranziție la focus
    pomodoroState.isFocusSession = true;
    pomodoroState.timeRemaining = (settings.focusDuration || 25) * 60;
  }
  
  // Continuă automat dacă e activ
  if (pomodoroState.isRunning) {
    pomodoroState.currentSessionStart = Date.now();
  }
  
  await chrome.storage.local.set({ settings });
}

// Utilitare
async function getState() {
  const stored = await chrome.storage.local.get(['focusMode', 'pomodoroState']);
  return {
    focusMode: stored.focusMode ?? false,
    pomodoroState: stored.pomodoroState ?? pomodoroState
  };
}

async function getSettings() {
  const { settings } = await chrome.storage.local.get('settings');
  return settings || {
    blockedSites: defaultBlockedSites,
    focusDuration: 25,
    breakDuration: 5,
    notificationsEnabled: true,
    dailySessions: 0
  };
}

async function updateSettings(newSettings) {
  const { settings } = await chrome.storage.local.get('settings');
  const updated = { ...settings, ...newSettings };
  await chrome.storage.local.set({ settings: updated });
  
  // Actualizează regulile de blocare dacă s-au schimbat site-urile
  if (newSettings.blockedSites && focusMode) {
    await updateBlockingRules(updated.blockedSites);
  }
  
  return updated;
}

async function addBlockedSite(site) {
  const { settings } = await chrome.storage.local.get('settings');
  const sites = settings.blockedSites || defaultBlockedSites;
  
  // Normalizează site-ul
  site = site.replace(/^https?:\/\//, '').replace(/\/.*$/, '');
  
  if (!sites.includes(site)) {
    sites.push(site);
    await chrome.storage.local.set({ 
      settings: { ...settings, blockedSites: sites }
    });
    
    if (focusMode) {
      await updateBlockingRules(sites);
    }
  }
  
  return sites;
}

async function removeBlockedSite(site) {
  const { settings } = await chrome.storage.local.get('settings');
  const sites = (settings.blockedSites || defaultBlockedSites).filter(s => s !== site);
  
  await chrome.storage.local.set({ 
    settings: { ...settings, blockedSites: sites }
  });
  
  if (focusMode) {
    await updateBlockingRules(sites);
  }
  
  return sites;
}

async function saveState() {
  await chrome.storage.local.set({ pomodoroState });
}

async function sendNotification(title, message) {
  try {
    await chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icons/icon128.png',
      title: title,
      message: message
    });
  } catch (error) {
    console.error('Eroare la trimiterea notificării:', error);
  }
}

// Curățenie la închiderea extensiei
chrome.runtime.onSuspend.addListener(async () => {
  await saveState();
});
