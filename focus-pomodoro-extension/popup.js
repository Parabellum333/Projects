// Focus Pomodoro Timer - Popup Script

let timerInterval = null;
let currentState = {
  focusMode: false,
  pomodoroState: {
    isRunning: false,
    isFocusSession: true,
    timeRemaining: 25 * 60,
    sessionsCompleted: 0
  }
};

let currentSettings = {
  blockedSites: [],
  focusDuration: 25,
  breakDuration: 5,
  notificationsEnabled: true,
  dailySessions: 0
};

// Inițializare la încărcare
document.addEventListener('DOMContentLoaded', async () => {
  await loadState();
  await loadSettings();
  setupEventListeners();
  updateTimerDisplay();
  updateStats();
});

// Încarcă starea din background
async function loadState() {
  try {
    const response = await chrome.runtime.sendMessage({ action: 'GET_STATE' });
    if (response) {
      currentState = response;
      updateUI();
    }
  } catch (error) {
    console.error('Eroare la încărcarea stării:', error);
  }
}

// Încarcă setările
async function loadSettings() {
  try {
    currentSettings = await chrome.runtime.sendMessage({ action: 'GET_SETTINGS' });
    if (currentSettings) {
      document.getElementById('focusDuration').value = currentSettings.focusDuration || 25;
      document.getElementById('breakDuration').value = currentSettings.breakDuration || 5;
      document.getElementById('notificationsEnabled').checked = currentSettings.notificationsEnabled !== false;
      document.getElementById('focusToggle').checked = currentState.focusMode;
      
      renderBlockedSites();
      updateStats();
    }
  } catch (error) {
    console.error('Eroare la încărcarea setărilor:', error);
  }
}

// Setup event listeners
function setupEventListeners() {
  // Buton Start/Pause
  document.getElementById('startPauseBtn').addEventListener('click', toggleTimer);
  
  // Buton Reset
  document.getElementById('resetBtn').addEventListener('click', resetTimer);
  
  // Toggle Focus Mode
  document.getElementById('focusToggle').addEventListener('change', async (e) => {
    try {
      await chrome.runtime.sendMessage({ 
        action: 'TOGGLE_FOCUS', 
        enabled: e.target.checked 
      });
      currentState.focusMode = e.target.checked;
    } catch (error) {
      console.error('Eroare la toggle focus:', error);
      e.target.checked = !e.target.checked;
    }
  });
  
  // Setări durată focus
  document.getElementById('focusDuration').addEventListener('change', async (e) => {
    const value = parseInt(e.target.value);
    if (value >= 1 && value <= 60) {
      await chrome.runtime.sendMessage({ 
        action: 'UPDATE_SETTINGS', 
        settings: { focusDuration: value } 
      });
      currentSettings.focusDuration = value;
      if (!currentState.pomodoroState.isRunning) {
        currentState.pomodoroState.timeRemaining = value * 60;
        updateTimerDisplay();
      }
    }
  });
  
  // Setări durată pauză
  document.getElementById('breakDuration').addEventListener('change', async (e) => {
    const value = parseInt(e.target.value);
    if (value >= 1 && value <= 30) {
      await chrome.runtime.sendMessage({ 
        action: 'UPDATE_SETTINGS', 
        settings: { breakDuration: value } 
      });
      currentSettings.breakDuration = value;
    }
  });
  
  // Notificări
  document.getElementById('notificationsEnabled').addEventListener('change', async (e) => {
    await chrome.runtime.sendMessage({ 
      action: 'UPDATE_SETTINGS', 
      settings: { notificationsEnabled: e.target.checked } 
    });
    currentSettings.notificationsEnabled = e.target.checked;
  });
  
  // Tab-uri
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => switchTab(tab.dataset.tab));
  });
  
  // Adaugă site blocat
  document.getElementById('addSiteBtn').addEventListener('click', addBlockedSite);
  document.getElementById('newSiteInput').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addBlockedSite();
  });
}

// Comutare tab-uri
function switchTab(tabName) {
  document.querySelectorAll('.tab').forEach(tab => tab.classList.remove('active'));
  document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
  
  document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
  document.getElementById(`${tabName}Tab`).classList.add('active');
}

// Render listă site-uri blocate
function renderBlockedSites() {
  const container = document.getElementById('blockedSitesList');
  container.innerHTML = '';
  
  const sites = currentSettings.blockedSites || [];
  sites.forEach(site => {
    const item = document.createElement('div');
    item.className = 'blocked-site-item';
    item.innerHTML = `
      <span>${site}</span>
      <button class="remove-site" data-site="${site}">×</button>
    `;
    container.appendChild(item);
  });
  
  // Event listeners pentru butoanele de ștergere
  container.querySelectorAll('.remove-site').forEach(btn => {
    btn.addEventListener('click', async () => {
      const site = btn.dataset.site;
      await removeBlockedSite(site);
    });
  });
}

// Adaugă site blocat
async function addBlockedSite() {
  const input = document.getElementById('newSiteInput');
  const site = input.value.trim();
  
  if (site) {
    try {
      await chrome.runtime.sendMessage({ 
        action: 'ADD_BLOCKED_SITE', 
        site: site 
      });
      await loadSettings();
      input.value = '';
    } catch (error) {
      console.error('Eroare la adăugarea site-ului:', error);
      alert('Eroare la adăugarea site-ului');
    }
  }
}

// Șterge site blocat
async function removeBlockedSite(site) {
  try {
    await chrome.runtime.sendMessage({ 
      action: 'REMOVE_BLOCKED_SITE', 
      site: site 
    });
    await loadSettings();
  } catch (error) {
    console.error('Eroare la ștergerea site-ului:', error);
  }
}

// Toggle timer Start/Pause
async function toggleTimer() {
  const btn = document.getElementById('startPauseBtn');
  
  if (currentState.pomodoroState.isRunning) {
    // Pauză
    await chrome.runtime.sendMessage({ action: 'PAUSE_POMODORO' });
    await loadState();
  } else {
    // Start
    await chrome.runtime.sendMessage({ action: 'START_POMODORO' });
    await loadState();
  }
}

// Reset timer
async function resetTimer() {
  await chrome.runtime.sendMessage({ action: 'RESET_POMODORO' });
  await loadState();
}

// Actualizează UI
function updateUI() {
  const { pomodoroState } = currentState;
  
  // Actualizează tipul sesiunii
  const sessionTypeEl = document.getElementById('sessionType');
  sessionTypeEl.textContent = pomodoroState.isFocusSession ? '🍅 Mod Focus' : '☕ Pauză';
  sessionTypeEl.style.color = pomodoroState.isFocusSession ? '#ff6b6b' : '#4ecdc4';
  
  // Actualizează butonul Start/Pause
  const btn = document.getElementById('startPauseBtn');
  btn.textContent = pomodoroState.isRunning ? 'Pauză' : 'Start';
  btn.className = pomodoroState.isRunning ? 'btn btn-danger' : 'btn btn-primary';
  
  // Actualizează timer display
  updateTimerDisplay();
  
  // Actualizează statistici
  updateStats();
}

// Actualizează afișajul timer-ului
function updateTimerDisplay() {
  const { timeRemaining, isFocusSession } = currentState.pomodoroState;
  const minutes = Math.floor(timeRemaining / 60);
  const seconds = timeRemaining % 60;
  
  const timerEl = document.getElementById('timer');
  timerEl.textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  
  // Schimbă culoarea în funcție de sesiune
  if (isFocusSession) {
    timerEl.style.color = '#ff6b6b';
  } else {
    timerEl.style.color = '#4ecdc4';
  }
}

// Actualizează statisticile
function updateStats() {
  const dailyEl = document.getElementById('dailySessions');
  const totalEl = document.getElementById('totalSessions');
  
  dailyEl.textContent = currentSettings.dailySessions || 0;
  totalEl.textContent = currentState.pomodoroState.sessionsCompleted || 0;
}

// Polling pentru actualizare în timp real
setInterval(async () => {
  if (currentState.pomodoroState.isRunning) {
    await loadState();
  }
}, 1000);

// Actualizează la fiecare secundă pentru timer
setInterval(() => {
  if (currentState.pomodoroState.isRunning) {
    currentState.pomodoroState.timeRemaining = Math.max(0, currentState.pomodoroState.timeRemaining - 1);
    updateTimerDisplay();
  }
}, 1000);
