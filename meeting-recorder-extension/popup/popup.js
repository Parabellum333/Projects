/**
 * Popup Script pentru Meeting Recorder
 */

let isRecording = false;
let currentPlatform = null;

// Elemente DOM
const btnRecord = document.getElementById('btn-record');
const btnText = document.getElementById('btn-text');
const btnIcon = document.querySelector('.btn-icon');
const statusIndicator = document.getElementById('status-indicator');
const statusText = document.getElementById('status-text');
const platformName = document.getElementById('platform-name');
const platformBadge = document.getElementById('platform-badge');
const apiKeyInput = document.getElementById('api-key');
const btnSaveKey = document.getElementById('btn-save-key');
const totalMeetingsEl = document.getElementById('total-meetings');
const totalHoursEl = document.getElementById('total-hours');
const lastMeetingContent = document.getElementById('last-meeting-content');
const btnDashboard = document.getElementById('btn-dashboard');

// Inițializare
document.addEventListener('DOMContentLoaded', async () => {
  await loadApiKey();
  await updateStatus();
  await detectCurrentPlatform();
  await updateStats();
  await updateLastMeeting();
  
  setupEventListeners();
});

function setupEventListeners() {
  btnRecord.addEventListener('click', toggleRecording);
  btnSaveKey.addEventListener('click', saveApiKey);
  btnDashboard.addEventListener('click', openDashboard);
}

/**
 * Detectează platforma curentă
 */
async function detectCurrentPlatform() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    if (!tab) {
      setPlatformInfo(null, 'Nicio pagină activă');
      return;
    }

    const response = await chrome.runtime.sendMessage({ action: 'detectPlatform' });
    
    if (response.success && response.platform) {
      currentPlatform = response.platform;
      setPlatformInfo(response.platform, getPlatformDisplayName(response.platform));
    } else {
      setPlatformInfo(null, 'Nu este o platformă suportată');
    }
  } catch (error) {
    console.error('Eroare la detectarea platformei:', error);
    setPlatformInfo(null, 'Eroare detectare');
  }
}

function setPlatformInfo(platform, name) {
  const icons = {
    'zoom': '📹',
    'google-meet': '🎥',
    'teams': '💼',
    null: '🌐'
  };
  
  document.querySelector('.platform-icon').textContent = icons[platform] || '🌐';
  platformName.textContent = name;
  
  if (!platform) {
    platformBadge.style.opacity = '0.6';
  }
}

function getPlatformDisplayName(platform) {
  const names = {
    'zoom': 'Zoom',
    'google-meet': 'Google Meet',
    'teams': 'Microsoft Teams'
  };
  return names[platform] || 'Necunoscut';
}

/**
 * Încarcă cheia API din storage
 */
async function loadApiKey() {
  return new Promise((resolve) => {
    chrome.storage.sync.get(['openAIKey'], (result) => {
      if (result.openAIKey) {
        apiKeyInput.value = result.openAIKey.substring(0, 15) + '...';
      }
      resolve();
    });
  });
}

/**
 * Salvează cheia API în storage
 */
async function saveApiKey() {
  const key = apiKeyInput.value.trim();
  
  if (!key || key === 'sk-...' || key.endsWith('...')) {
    alert('Te rog să introduci o cheie API validă');
    return;
  }
  
  await chrome.storage.sync.set({ openAIKey: key });
  alert('Cheia API a fost salvată cu succes!');
  apiKeyInput.value = key.substring(0, 15) + '...';
}

/**
 * Actualizează starea UI bazat pe statusul înregistrării
 */
async function updateStatus() {
  const result = await chrome.storage.local.get(['isRecording', 'currentMeeting']);
  isRecording = result.isRecording || false;
  
  updateUIForRecording(isRecording, result.currentMeeting);
}

function updateUIForRecording(recording, meeting) {
  if (recording) {
    statusIndicator.className = 'status-indicator recording';
    statusText.textContent = 'Înregistrare în curs...';
    btnText.textContent = 'Oprește Înregistrarea';
    btnIcon.textContent = '⏹️';
    btnRecord.classList.add('recording');
  } else {
    statusIndicator.className = 'status-indicator idle';
    statusText.textContent = 'Gata de înregistrare';
    btnText.textContent = 'Începe Înregistrarea';
    btnIcon.textContent = '⏺️';
    btnRecord.classList.remove('recording');
  }
}

/**
 * Pornește sau oprește înregistrarea
 */
async function toggleRecording() {
  if (isRecording) {
    await stopRecording();
  } else {
    await startRecording();
  }
}

async function startRecording() {
  if (!currentPlatform) {
    alert('Te rog navighează la o întâlnire pe Zoom, Google Meet sau Microsoft Teams');
    return;
  }

  // Verifică dacă există cheia API
  const result = await chrome.storage.sync.get(['openAIKey']);
  if (!result.openAIKey) {
    alert('Te rog configurează cheia API OpenAI înainte de a începe înregistrarea');
    document.querySelector('details').open = true;
    return;
  }

  try {
    btnRecord.disabled = true;
    btnText.textContent = 'Se pornește...';
    
    const response = await chrome.runtime.sendMessage({ action: 'startRecording' });
    
    if (response.success) {
      isRecording = true;
      updateUIForRecording(true, null);
    } else {
      alert(`Eroare: ${response.error}`);
      btnText.textContent = 'Începe Înregistrarea';
    }
  } catch (error) {
    console.error('Eroare la pornirea înregistrării:', error);
    alert('Eroare la pornirea înregistrării: ' + error.message);
  } finally {
    btnRecord.disabled = false;
  }
}

async function stopRecording() {
  try {
    btnRecord.disabled = true;
    statusIndicator.className = 'status-indicator processing';
    statusText.textContent = 'Se procesează...';
    btnText.textContent = 'Se procesează...';
    
    const response = await chrome.runtime.sendMessage({ action: 'stopRecording' });
    
    if (response.success) {
      isRecording = false;
      updateUIForRecording(false, null);
      await updateStats();
      await updateLastMeeting();
      alert('Înregistrarea a fost procesată cu succes!');
    } else {
      alert(`Eroare: ${response.error}`);
      updateUIForRecording(false, null);
    }
  } catch (error) {
    console.error('Eroare la oprirea înregistrării:', error);
    alert('Eroare la oprirea înregistrării: ' + error.message);
    updateUIForRecording(false, null);
  } finally {
    btnRecord.disabled = false;
  }
}

/**
 * Actualizează statisticile
 */
async function updateStats() {
  const meetings = await getMeetings();
  totalMeetingsEl.textContent = meetings.length;
  
  // Calculează orele totale
  const totalMinutes = meetings.reduce((acc, meeting) => {
    if (meeting.startTime && meeting.endTime) {
      const start = new Date(meeting.startTime);
      const end = new Date(meeting.endTime);
      return acc + (end - start) / 60000;
    }
    return acc;
  }, 0);
  
  const totalHours = (totalMinutes / 60).toFixed(1);
  totalHoursEl.textContent = totalHours;
}

/**
 * Actualizează ultima întâlnire
 */
async function updateLastMeeting() {
  const meetings = await getMeetings();
  
  if (meetings.length === 0) {
    lastMeetingContent.innerHTML = '<p class="no-meetings">Nicio întâlnire încă</p>';
    return;
  }
  
  const lastMeeting = meetings[0];
  const date = new Date(lastMeeting.startTime).toLocaleDateString('ro-RO', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  });
  
  lastMeetingContent.innerHTML = `
    <div class="meeting-info">
      <div class="meeting-platform">${getPlatformDisplayName(lastMeeting.platform)}</div>
      <div>${lastMeeting.tabTitle || 'Meeting'}</div>
      <div class="meeting-date">${date}</div>
    </div>
  `;
}

/**
 * Obține toate meeting-urile
 */
async function getMeetings() {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ action: 'getMeetings' }, (response) => {
      resolve(response.success ? response.meetings : []);
    });
  });
}

/**
 * Deschide dashboard-ul
 */
function openDashboard() {
  const dashboardUrl = chrome.runtime.getURL('dashboard/dashboard.html');
  chrome.tabs.create({ url: dashboardUrl });
}
