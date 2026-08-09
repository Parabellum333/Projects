/**
 * Dashboard Script pentru Meeting Recorder
 */

let allMeetings = [];
let currentView = 'meetings';
let selectedMeetingId = null;

// Elemente DOM
const navItems = document.querySelectorAll('.nav-item');
const views = document.querySelectorAll('.view');
const pageTitle = document.getElementById('page-title');
const meetingsList = document.getElementById('meetings-list');
const noMeetingsEl = document.getElementById('no-meetings');
const searchInput = document.getElementById('search-input');
const filterPlatform = document.getElementById('filter-platform');
const meetingModal = document.getElementById('meeting-modal');
const modalClose = document.getElementById('modal-close');
const btnNewRecording = document.getElementById('btn-new-recording');
const btnSaveApiKey = document.getElementById('btn-save-api-key');
const settingsApiKey = document.getElementById('settings-api-key');
const btnExportAll = document.getElementById('btn-export-all');
const btnClearAll = document.getElementById('btn-clear-all');
const tabBtns = document.querySelectorAll('.tab-btn');
const btnDownload = document.getElementById('btn-download');
const btnDeleteMeeting = document.getElementById('btn-delete-meeting');

// Inițializare
document.addEventListener('DOMContentLoaded', async () => {
  await loadMeetings();
  setupEventListeners();
  updateStats();
  await loadApiKey();
});

function setupEventListeners() {
  // Navigare
  navItems.forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const view = item.dataset.view;
      switchView(view);
    });
  });

  // Căutare și filtrare
  searchInput.addEventListener('input', filterMeetings);
  filterPlatform.addEventListener('change', filterMeetings);

  // Modal
  modalClose.addEventListener('click', closeModal);
  document.querySelector('.modal-overlay').addEventListener('click', closeModal);

  // Buton întâlnire nouă
  btnNewRecording.addEventListener('click', () => {
    chrome.tabs.create({ url: 'https://zoom.us/' });
  });

  // Setări API
  btnSaveApiKey.addEventListener('click', saveApiKey);

  // Export/Clear
  btnExportAll.addEventListener('click', exportAllData);
  btnClearAll.addEventListener('click', clearAllData);

  // Tab-uri în modal
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // Download și ștergere
  btnDownload.addEventListener('click', downloadCurrentMeeting);
  btnDeleteMeeting.addEventListener('click', deleteCurrentMeeting);

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !meetingModal.classList.contains('hidden')) {
      closeModal();
    }
  });
}

/**
 * Schimbă view-ul curent
 */
function switchView(view) {
  currentView = view;
  
  navItems.forEach(item => {
    item.classList.toggle('active', item.dataset.view === view);
  });
  
  views.forEach(v => {
    v.classList.toggle('active', v.id === `view-${view}`);
  });

  const titles = {
    'meetings': 'Istoric Întâlniri',
    'stats': 'Statistici',
    'settings': 'Setări'
  };
  
  pageTitle.textContent = titles[view] || 'Dashboard';
  
  if (view === 'stats') {
    updateStats();
  } else if (view === 'meetings') {
    renderMeetings(allMeetings);
  }
}

/**
 * Încarcă meeting-urile din storage
 */
async function loadMeetings() {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ action: 'getMeetings' }, (response) => {
      if (response.success) {
        allMeetings = response.meetings || [];
        renderMeetings(allMeetings);
      } else {
        allMeetings = [];
        renderMeetings([]);
      }
      resolve();
    });
  });
}

/**
 * Randeează lista de meeting-uri
 */
function renderMeetings(meetings) {
  if (meetings.length === 0) {
    meetingsList.innerHTML = '';
    noMeetingsEl.classList.remove('hidden');
    return;
  }

  noMeetingsEl.classList.add('hidden');
  
  meetingsList.innerHTML = meetings.map(meeting => {
    const date = new Date(meeting.startTime).toLocaleDateString('ro-RO', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    const duration = calculateDuration(meeting.startTime, meeting.endTime);
    const platformClass = meeting.platform || 'zoom';

    return `
      <div class="meeting-card" data-meeting-id="${meeting.id}">
        <div class="meeting-card-header">
          <div class="meeting-title">${escapeHtml(meeting.tabTitle || 'Meeting')}</div>
          <span class="meeting-platform-badge ${platformClass}">${getPlatformName(meeting.platform)}</span>
        </div>
        <div class="meeting-card-body">
          <div class="meeting-date">📅 ${date}</div>
          <div class="meeting-duration">⏱️ ${duration}</div>
          <span class="meeting-status ${meeting.status}">${getStatusName(meeting.status)}</span>
        </div>
      </div>
    `;
  }).join('');

  // Adaugă event listeners pentru click
  document.querySelectorAll('.meeting-card').forEach(card => {
    card.addEventListener('click', () => {
      const meetingId = card.dataset.meetingId;
      openMeetingDetail(meetingId);
    });
  });
}

/**
 * Filtrează meeting-urile după căutare și platformă
 */
function filterMeetings() {
  const searchTerm = searchInput.value.toLowerCase();
  const platformFilter = filterPlatform.value;

  let filtered = allMeetings;

  if (searchTerm) {
    filtered = filtered.filter(m => 
      (m.tabTitle && m.tabTitle.toLowerCase().includes(searchTerm)) ||
      (m.transcription && m.transcription.toLowerCase().includes(searchTerm))
    );
  }

  if (platformFilter !== 'all') {
    filtered = filtered.filter(m => m.platform === platformFilter);
  }

  renderMeetings(filtered);
}

/**
 * Deschide detaliile unui meeting
 */
async function openMeetingDetail(meetingId) {
  const meeting = allMeetings.find(m => m.id === meetingId);
  if (!meeting) return;

  selectedMeetingId = meetingId;

  // Populează modalul
  document.getElementById('modal-title').textContent = meeting.tabTitle || 'Meeting';
  document.getElementById('modal-platform').textContent = getPlatformName(meeting.platform);
  document.getElementById('modal-platform').className = `platform-badge ${meeting.platform}`;
  
  const date = new Date(meeting.startTime).toLocaleDateString('ro-RO', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
  document.getElementById('modal-date').textContent = date;
  document.getElementById('modal-duration').textContent = 
    calculateDuration(meeting.startTime, meeting.endTime);

  document.getElementById('modal-summary').textContent = meeting.summary || 'Niciun rezumat disponibil';
  document.getElementById('modal-transcription').textContent = meeting.transcription || 'Nicio transcriere disponibilă';

  // Încearcă să încarce audio-ul
  const audioData = await getAudioData(meetingId);
  const audioElement = document.getElementById('audio-element');
  if (audioData) {
    const blob = base64ToBlob(audioData, 'audio/webm');
    audioElement.src = URL.createObjectURL(blob);
    document.getElementById('modal-audio').classList.remove('hidden');
  } else {
    document.getElementById('modal-audio').innerHTML = '<p class="text-center">Audio indisponibil</p>';
  }

  // Reset la tab-ul summary
  switchTab('summary');

  meetingModal.classList.remove('hidden');
}

/**
 * Închide modalul
 */
function closeModal() {
  meetingModal.classList.add('hidden');
  selectedMeetingId = null;
  
  // Curăță audio URL
  const audioElement = document.getElementById('audio-element');
  if (audioElement.src) {
    URL.revokeObjectURL(audioElement.src);
    audioElement.src = '';
  }
}

/**
 * Schimbă tab-ul în modal
 */
function switchTab(tabName) {
  tabBtns.forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tabName);
  });

  document.querySelectorAll('.tab-pane').forEach(pane => {
    pane.classList.toggle('active', pane.id === `tab-${tabName}`);
  });
}

/**
 * Actualizează statisticile
 */
async function updateStats() {
  const meetings = allMeetings;
  
  // Total meetings
  document.getElementById('stat-total-meetings').textContent = meetings.length;

  // Total ore
  const totalMinutes = meetings.reduce((acc, m) => {
    if (m.startTime && m.endTime) {
      const start = new Date(m.startTime);
      const end = new Date(m.endTime);
      return acc + (end - start) / 60000;
    }
    return acc;
  }, 0);
  
  document.getElementById('stat-total-hours').textContent = (totalMinutes / 60).toFixed(1);

  // Total transcrieri
  const withTranscription = meetings.filter(m => m.transcription).length;
  document.getElementById('stat-total-transcriptions').textContent = withTranscription;

  // Durată medie
  const avgDuration = meetings.length > 0 ? Math.round(totalMinutes / meetings.length) : 0;
  document.getElementById('stat-avg-duration').textContent = avgDuration;

  // Platform chart
  renderPlatformChart(meetings);
}

/**
 * Randeează graficul pe platforme
 */
function renderPlatformChart(meetings) {
  const platforms = {
    'zoom': 0,
    'google-meet': 0,
    'teams': 0
  };

  meetings.forEach(m => {
    if (platforms.hasOwnProperty(m.platform)) {
      platforms[m.platform]++;
    }
  });

  const maxCount = Math.max(...Object.values(platforms), 1);
  const maxHeight = 150;

  const chartHtml = Object.entries(platforms).map(([platform, count]) => {
    const height = (count / maxCount) * maxHeight;
    return `
      <div class="platform-bar">
        <span class="platform-bar-count">${count}</span>
        <div class="platform-bar-fill" style="height: ${height}px;"></div>
        <span class="platform-bar-label">${getPlatformName(platform)}</span>
      </div>
    `;
  }).join('');

  document.getElementById('platform-chart').innerHTML = chartHtml;
}

/**
 * Încarcă cheia API din storage
 */
async function loadApiKey() {
  return new Promise((resolve) => {
    chrome.storage.sync.get(['openAIKey'], (result) => {
      if (result.openAIKey) {
        settingsApiKey.value = result.openAIKey.substring(0, 15) + '...';
      }
      resolve();
    });
  });
}

/**
 * Salvează cheia API
 */
async function saveApiKey() {
  const key = settingsApiKey.value.trim();
  
  if (!key || key === 'sk-...' || key.endsWith('...')) {
    alert('Te rog să introduci o cheie API validă');
    return;
  }
  
  await chrome.storage.sync.set({ openAIKey: key });
  alert('Cheia API a fost salvată cu succes!');
  settingsApiKey.value = key.substring(0, 15) + '...';
}

/**
 * Exportă toate datele
 */
async function exportAllData() {
  const data = {
    meetings: allMeetings,
    exportDate: new Date().toISOString()
  };

  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `meeting-recorder-export-${new Date().toISOString().split('T')[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Șterge toate datele
 */
async function clearAllData() {
  if (!confirm('Ești sigur că vrei să ștergi TOATE datele? Această acțiune nu poate fi anulată!')) {
    return;
  }

  await chrome.storage.local.clear();
  allMeetings = [];
  renderMeetings([]);
  updateStats();
  alert('Toate datele au fost șterse.');
}

/**
 * Descarcă meeting-ul curent ca JSON
 */
async function downloadCurrentMeeting() {
  if (!selectedMeetingId) return;

  const meeting = allMeetings.find(m => m.id === selectedMeetingId);
  if (!meeting) return;

  const blob = new Blob([JSON.stringify(meeting, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `meeting-${meeting.id}-${meeting.platform}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Șterge meeting-ul curent
 */
async function deleteCurrentMeeting() {
  if (!selectedMeetingId) return;

  if (!confirm('Ești sigur că vrei să ștergi această întâlnire?')) {
    return;
  }

  await chrome.runtime.sendMessage({ 
    action: 'deleteMeeting', 
    meetingId: selectedMeetingId 
  });

  await loadMeetings();
  updateStats();
  closeModal();
}

/**
 * Obține datele audio pentru un meeting
 */
async function getAudioData(meetingId) {
  return new Promise((resolve) => {
    chrome.storage.local.get([`audio_${meetingId}`], (result) => {
      resolve(result[`audio_${meetingId}`] || null);
    });
  });
}

/**
 * Utilitare
 */
function calculateDuration(start, end) {
  if (!start || !end) return '-';
  const minutes = Math.round((new Date(end) - new Date(start)) / 60000);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hours}h ${mins}m`;
}

function getPlatformName(platform) {
  const names = {
    'zoom': 'Zoom',
    'google-meet': 'Google Meet',
    'teams': 'Teams'
  };
  return names[platform] || platform;
}

function getStatusName(status) {
  const names = {
    'completed': 'Completat',
    'processing': 'Se procesează',
    'recording': 'Înregistrare'
  };
  return names[status] || status;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function base64ToBlob(base64, mimeType) {
  const byteCharacters = atob(base64);
  const byteNumbers = new Array(byteCharacters.length);
  for (let i = 0; i < byteCharacters.length; i++) {
    byteNumbers[i] = byteCharacters.charCodeAt(i);
  }
  const byteArray = new Uint8Array(byteNumbers);
  return new Blob([byteArray], { type: mimeType });
}
