// Dashboard logic for Session Saver

document.addEventListener('DOMContentLoaded', async () => {
  // Elements
  const searchInput = document.getElementById('searchInput');
  const sortSelect = document.getElementById('sortSelect');
  const sessionsTableBody = document.getElementById('sessionsTableBody');
  const exportAllBtn = document.getElementById('exportAllBtn');
  const importFileInput = document.getElementById('importFile');
  const deleteAllBtn = document.getElementById('deleteAllBtn');
  
  // Backup elements
  const backupEnabledCheckbox = document.getElementById('backupEnabled');
  const backupFrequencySelect = document.getElementById('backupFrequency');
  const backupTimeInput = document.getElementById('backupTime');
  const backupStatusText = document.getElementById('backupStatusText');
  const backupStatusDiv = document.getElementById('backupStatus');
  
  // Modal elements
  const sessionModal = document.getElementById('sessionModal');
  const closeModalBtn = document.getElementById('closeModal');
  const modalTitle = document.getElementById('modalTitle');
  const modalSessionInfo = document.getElementById('modalSessionInfo');
  const modalTabsList = document.getElementById('modalTabsList');
  const modalRestoreBtn = document.getElementById('modalRestoreBtn');

  let currentSessions = [];
  let selectedSessionId = null;

  // Initialize
  await loadDashboard();

  // Event listeners
  searchInput.addEventListener('input', filterAndSortSessions);
  sortSelect.addEventListener('change', filterAndSortSessions);
  
  exportAllBtn.addEventListener('click', exportAllSessions);
  importFileInput.addEventListener('change', importSessions);
  deleteAllBtn.addEventListener('click', deleteAllSessions);
  
  backupEnabledCheckbox.addEventListener('change', saveBackupSettings);
  backupFrequencySelect.addEventListener('change', saveBackupSettings);
  backupTimeInput.addEventListener('change', saveBackupSettings);
  
  closeModalBtn.addEventListener('click', closeModal);
  sessionModal.addEventListener('click', (e) => {
    if (e.target === sessionModal) closeModal();
  });
  modalRestoreBtn.addEventListener('click', restoreSelectedSession);

  // Functions
  async function loadDashboard() {
    await loadSessions();
    await loadBackupSettings();
    updateStats();
  }

  async function loadSessions() {
    try {
      const result = await chrome.storage.local.get(['sessions']);
      currentSessions = result.sessions || [];
      filterAndSortSessions();
    } catch (error) {
      console.error('Eroare la încărcarea sesiunilor:', error);
      sessionsTableBody.innerHTML = `
        <tr>
          <td colspan="5" class="empty-message">Eroare la încărcarea sesiunilor.</td>
        </tr>
      `;
    }
  }

  function filterAndSortSessions() {
    const searchTerm = searchInput.value.toLowerCase().trim();
    const sortBy = sortSelect.value;

    let filtered = currentSessions.filter(session => 
      session.name.toLowerCase().includes(searchTerm)
    );

    // Sort
    switch (sortBy) {
      case 'newest':
        filtered.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
        break;
      case 'oldest':
        filtered.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
        break;
      case 'name':
        filtered.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'tabs':
        filtered.sort((a, b) => b.tabCount - a.tabCount);
        break;
    }

    renderTable(filtered);
    updateStats();
  }

  function renderTable(sessions) {
    if (sessions.length === 0) {
      sessionsTableBody.innerHTML = `
        <tr>
          <td colspan="5" class="empty-message">Nu există sesiuni salvate.</td>
        </tr>
      `;
      return;
    }

    sessionsTableBody.innerHTML = sessions.map(session => `
      <tr data-id="${session.id}">
        <td>
          <strong>${escapeHtml(session.name)}</strong>
        </td>
        <td>${formatDate(session.timestamp)}</td>
        <td>${session.tabCount}</td>
        <td>
          ${session.autoBackup 
            ? '<span style="color: #28a745;">🔄 Auto</span>' 
            : '<span style="color: #6c757d;">📌 Manual</span>'}
        </td>
        <td>
          <button class="btn btn-info view-btn" data-id="${session.id}">👁️ Detalii</button>
          <button class="btn btn-success restore-btn" data-id="${session.id}">🔄 Restaurează</button>
          <button class="btn btn-danger delete-btn" data-id="${session.id}">🗑️</button>
        </td>
      </tr>
    `).join('');

    // Add event listeners
    document.querySelectorAll('.view-btn').forEach(btn => {
      btn.addEventListener('click', (e) => viewSession(e.target.dataset.id));
    });

    document.querySelectorAll('.restore-btn').forEach(btn => {
      btn.addEventListener('click', (e) => restoreSession(e.target.dataset.id));
    });

    document.querySelectorAll('.delete-btn').forEach(btn => {
      btn.addEventListener('click', (e) => deleteSession(e.target.dataset.id));
    });
  }

  function updateStats() {
    const totalSessions = currentSessions.length;
    const totalTabs = currentSessions.reduce((sum, s) => sum + s.tabCount, 0);
    const autoBackups = currentSessions.filter(s => s.autoBackup).length;
    
    const lastAutoBackup = currentSessions
      .filter(s => s.autoBackup)
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))[0];

    document.getElementById('totalSessions').textContent = totalSessions;
    document.getElementById('totalTabs').textContent = totalTabs;
    document.getElementById('autoBackups').textContent = autoBackups;
    document.getElementById('lastBackup').textContent = lastAutoBackup 
      ? formatDateShort(lastAutoBackup.timestamp) 
      : '-';
  }

  async function loadBackupSettings() {
    const result = await chrome.storage.local.get(['backupSettings']);
    const settings = result.backupSettings || {
      enabled: false,
      frequency: 'daily',
      time: '02:00'
    };

    backupEnabledCheckbox.checked = settings.enabled;
    backupFrequencySelect.value = settings.frequency;
    backupTimeInput.value = settings.time;
    
    updateBackupStatus(settings.enabled);
  }

  function updateBackupStatus(enabled) {
    if (enabled) {
      backupStatusDiv.className = 'backup-status active';
      backupStatusText.textContent = 'Activat • Backup-ul va rula conform programării';
    } else {
      backupStatusDiv.className = 'backup-status inactive';
      backupStatusText.textContent = 'Dezactivat';
    }
  }

  async function saveBackupSettings() {
    const settings = {
      enabled: backupEnabledCheckbox.checked,
      frequency: backupFrequencySelect.value,
      time: backupTimeInput.value
    };

    await chrome.storage.local.set({ backupSettings: settings });
    chrome.runtime.sendMessage({ action: 'scheduleBackup' });
    updateBackupStatus(settings.enabled);
  }

  async function exportAllSessions() {
    if (currentSessions.length === 0) {
      alert('Nu există sesiuni de exportat.');
      return;
    }

    const dataStr = JSON.stringify(currentSessions, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `session-saver-export-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  async function importSessions(event) {
    const file = event.target.files[0];
    if (!file) return;

    try {
      const text = await file.text();
      const importedSessions = JSON.parse(text);
      
      if (!Array.isArray(importedSessions)) {
        throw new Error('Format invalid');
      }

      const result = await chrome.storage.local.get(['sessions']);
      const existingSessions = result.sessions || [];
      
      const existingIds = new Set(existingSessions.map(s => s.id));
      const newSessions = importedSessions.filter(s => !existingIds.has(s.id));
      
      const mergedSessions = [...newSessions, ...existingSessions];
      await chrome.storage.local.set({ sessions: mergedSessions });
      
      await loadSessions();
      alert(`Au fost importate ${newSessions.length} sesiuni.`);
    } catch (error) {
      console.error('Eroare la import:', error);
      alert('Fișier invalid sau corupt.');
    }
    
    importFileInput.value = '';
  }

  async function deleteAllSessions() {
    if (!confirm('⚠️ Sigur dorești să ștergi TOATE sesiunile? Această acțiune nu poate fi anulată.')) return;

    try {
      await chrome.storage.local.set({ sessions: [] });
      await loadSessions();
    } catch (error) {
      console.error('Eroare la ștergere:', error);
      alert('A apărut o eroare.');
    }
  }

  function viewSession(sessionId) {
    const session = currentSessions.find(s => s.id === sessionId);
    if (!session) return;

    selectedSessionId = sessionId;
    modalTitle.textContent = session.name;
    
    modalSessionInfo.innerHTML = `
      <p><strong>Data:</strong> ${formatDate(session.timestamp)}</p>
      <p><strong>Număr tab-uri:</strong> ${session.tabCount}</p>
      <p><strong>Tip:</strong> ${session.autoBackup ? '🔄 Backup Automat' : '📌 Manual'}</p>
      <p><strong>Număr ferestre:</strong> ${session.windows.length}</p>
    `;

    modalTabsList.innerHTML = session.windows.flatMap((w, wIndex) => 
      w.tabs.map(tab => `
        <li>
          <span>📄</span>
          <a href="${tab.url}" target="_blank" title="${escapeHtml(tab.title)}">${escapeHtml(tab.title)}</a>
          ${tab.pinned ? '📌' : ''}
        </li>
      `)
    ).join('');

    sessionModal.classList.add('show');
  }

  function closeModal() {
    sessionModal.classList.remove('show');
    selectedSessionId = null;
  }

  async function restoreSelectedSession() {
    if (selectedSessionId) {
      await restoreSession(selectedSessionId);
      closeModal();
    }
  }

  async function restoreSession(sessionId) {
    try {
      const session = currentSessions.find(s => s.id === sessionId);
      if (!session) {
        alert('Sesiunea nu a fost găsită.');
        return;
      }

      let firstWindow = true;
      for (const windowData of session.windows) {
        const tabs = windowData.tabs || [];
        if (tabs.length === 0) continue;

        const urls = tabs.map(t => t.url);
        
        if (firstWindow) {
          const currentWindow = await chrome.windows.getCurrent();
          await chrome.windows.update(currentWindow.id, {
            tabs: urls
          });
          firstWindow = false;
        } else {
          await chrome.windows.create({
            tabs: urls,
            type: 'normal'
          });
        }
      }

      if (session.windows[0]?.tabs?.length > 0) {
        const tabs = await chrome.tabs.query({ windowId: (await chrome.windows.getCurrent()).id });
        const activeIndex = session.windows[0].tabs.findIndex(t => t.active);
        if (activeIndex >= 0 && tabs[activeIndex]) {
          await chrome.tabs.update(tabs[activeIndex].id, { active: true });
        }
      }

      alert('✅ Sesiune restaurată cu succes!');
      await loadSessions();
    } catch (error) {
      console.error('Eroare la restaurare:', error);
      alert('A apărut o eroare la restaurarea sesiunii.');
    }
  }

  async function deleteSession(sessionId) {
    if (!confirm('Sigur dorești să ștergi această sesiune?')) return;

    try {
      const filteredSessions = currentSessions.filter(s => s.id !== sessionId);
      await chrome.storage.local.set({ sessions: filteredSessions });
      await loadSessions();
    } catch (error) {
      console.error('Eroare la ștergere:', error);
      alert('A apărut o eroare la ștergerea sesiunii.');
    }
  }

  // Helper functions
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function formatDate(isoString) {
    const date = new Date(isoString);
    return date.toLocaleString('ro-RO', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function formatDateShort(isoString) {
    const date = new Date(isoString);
    return date.toLocaleDateString('ro-RO', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  }
});
