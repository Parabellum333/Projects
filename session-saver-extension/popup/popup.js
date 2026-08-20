// Popup logic for Session Saver

document.addEventListener('DOMContentLoaded', async () => {
  const sessionNameInput = document.getElementById('sessionName');
  const saveSessionBtn = document.getElementById('saveSession');
  const sessionsList = document.getElementById('sessionsList');
  const backupEnabledCheckbox = document.getElementById('backupEnabled');
  const backupFrequencySelect = document.getElementById('backupFrequency');
  const backupTimeInput = document.getElementById('backupTime');
  const exportSessionsBtn = document.getElementById('exportSessions');
  const importFileInput = document.getElementById('importFile');
  const openDashboardBtn = document.getElementById('openDashboard');

  // Load saved sessions
  await loadSessions();

  // Load backup settings
  await loadBackupSettings();

  // Save current session
  saveSessionBtn.addEventListener('click', async () => {
    const name = sessionNameInput.value.trim() || `Sesiune ${new Date().toLocaleString('ro-RO')}`;
    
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
        alert('Nu există tab-uri de salvat!');
        return;
      }

      const timestamp = new Date().toISOString();
      
      const newSession = {
        id: Date.now().toString(),
        name: name,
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
        autoBackup: false
      };

      const result = await chrome.storage.local.get(['sessions']);
      const sessions = result.sessions || [];
      sessions.unshift(newSession); // Add to beginning
      await chrome.storage.local.set({ sessions });

      sessionNameInput.value = '';
      await loadSessions();
      
      // Show success feedback
      saveSessionBtn.textContent = '✓ Salvat!';
      setTimeout(() => {
        saveSessionBtn.textContent = '💾 Salvează Sesiunea';
      }, 1500);
    } catch (error) {
      console.error('Eroare la salvarea sesiunii:', error);
      alert('A apărut o eroare la salvarea sesiunii.');
    }
  });

  // Backup settings change handlers
  backupEnabledCheckbox.addEventListener('change', async () => {
    await saveBackupSettings();
  });

  backupFrequencySelect.addEventListener('change', async () => {
    await saveBackupSettings();
  });

  backupTimeInput.addEventListener('change', async () => {
    await saveBackupSettings();
  });

  // Export sessions
  exportSessionsBtn.addEventListener('click', async () => {
    try {
      const result = await chrome.storage.local.get(['sessions']);
      const sessions = result.sessions || [];
      
      if (sessions.length === 0) {
        alert('Nu există sesiuni de exportat.');
        return;
      }

      const dataStr = JSON.stringify(sessions, null, 2);
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      
      const a = document.createElement('a');
      a.href = url;
      a.download = `session-saver-export-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Eroare la export:', error);
      alert('A apărut o eroare la export.');
    }
  });

  // Import sessions
  importFileInput.addEventListener('change', async (event) => {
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
      
      // Merge sessions, avoiding duplicates by ID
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
    
    // Reset file input
    importFileInput.value = '';
  });

  // Open dashboard
  openDashboardBtn.addEventListener('click', () => {
    chrome.tabs.create({ url: chrome.runtime.getURL('dashboard/dashboard.html') });
  });

  // Functions
  async function loadSessions() {
    try {
      const result = await chrome.storage.local.get(['sessions']);
      const sessions = result.sessions || [];
      
      if (sessions.length === 0) {
        sessionsList.innerHTML = '<p class="empty-message">Nu există sesiuni salvate.</p>';
        return;
      }

      sessionsList.innerHTML = sessions.slice(0, 5).map(session => `
        <div class="session-item" data-id="${session.id}">
          <div class="session-info">
            <span class="session-name">${escapeHtml(session.name)}</span>
            <span class="session-meta">${session.tabCount} tab-uri</span>
          </div>
          <div class="session-meta">
            ${formatDate(session.timestamp)}
            ${session.autoBackup ? ' • 🔄 Auto' : ''}
          </div>
          <div class="session-actions" style="margin-top: 6px;">
            <button class="btn btn-success restore-btn" data-id="${session.id}">🔄 Restaurează</button>
            <button class="btn btn-danger delete-btn" data-id="${session.id}">🗑️ Șterge</button>
          </div>
        </div>
      `).join('');

      // Add event listeners
      document.querySelectorAll('.restore-btn').forEach(btn => {
        btn.addEventListener('click', (e) => restoreSession(e.target.dataset.id));
      });

      document.querySelectorAll('.delete-btn').forEach(btn => {
        btn.addEventListener('click', (e) => deleteSession(e.target.dataset.id));
      });
    } catch (error) {
      console.error('Eroare la încărcarea sesiunilor:', error);
      sessionsList.innerHTML = '<p class="empty-message">Eroare la încărcare.</p>';
    }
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
  }

  async function saveBackupSettings() {
    const settings = {
      enabled: backupEnabledCheckbox.checked,
      frequency: backupFrequencySelect.value,
      time: backupTimeInput.value
    };

    await chrome.storage.local.set({ backupSettings: settings });
    chrome.runtime.sendMessage({ action: 'scheduleBackup' });
  }

  async function restoreSession(sessionId) {
    try {
      const result = await chrome.storage.local.get(['sessions']);
      const sessions = result.sessions || [];
      const session = sessions.find(s => s.id === sessionId);

      if (!session) {
        alert('Sesiunea nu a fost găsită.');
        return;
      }

      // Close all current windows (optional - can be modified)
      // For now, we'll create new windows for the session
      
      let firstWindow = true;
      for (const windowData of session.windows) {
        const tabs = windowData.tabs || [];
        if (tabs.length === 0) continue;

        const urls = tabs.map(t => t.url);
        
        if (firstWindow) {
          // Update existing window
          const currentWindow = await chrome.windows.getCurrent();
          await chrome.windows.update(currentWindow.id, {
            tabs: urls
          });
          firstWindow = false;
        } else {
          // Create new window
          await chrome.windows.create({
            tabs: urls,
            type: 'normal'
          });
        }
      }

      // Set active tab
      if (session.windows[0]?.tabs?.length > 0) {
        const tabs = await chrome.tabs.query({ windowId: (await chrome.windows.getCurrent()).id });
        const activeIndex = session.windows[0].tabs.findIndex(t => t.active);
        if (activeIndex >= 0 && tabs[activeIndex]) {
          await chrome.tabs.update(tabs[activeIndex].id, { active: true });
        }
      }

      window.close();
    } catch (error) {
      console.error('Eroare la restaurare:', error);
      alert('A apărut o eroare la restaurarea sesiunii.');
    }
  }

  async function deleteSession(sessionId) {
    if (!confirm('Sigur dorești să ștergi această sesiune?')) return;

    try {
      const result = await chrome.storage.local.get(['sessions']);
      const sessions = result.sessions || [];
      const filteredSessions = sessions.filter(s => s.id !== sessionId);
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
});
