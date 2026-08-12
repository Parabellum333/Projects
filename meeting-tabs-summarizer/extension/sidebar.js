// Sidebar script pentru Meeting Tabs Summarizer

document.addEventListener('DOMContentLoaded', () => {
  const loadingSection = document.getElementById('loadingSection');
  const emptyState = document.getElementById('emptyState');
  const summarySection = document.getElementById('summarySection');
  const summaryContent = document.getElementById('summaryContent');
  const summaryTimestamp = document.getElementById('summaryTimestamp');
  const actionItemsList = document.getElementById('actionItemsList');
  const tabsList = document.getElementById('tabsList');
  const saveTasksBtn = document.getElementById('saveTasksBtn');
  const clearTasksBtn = document.getElementById('clearTasksBtn');
  const exportBtn = document.getElementById('exportBtn');

  let currentSummary = null;
  let currentActionItems = [];

  // Încarcă datele din storage
  loadLatestSummary();

  async function loadLatestSummary() {
    showLoading(true);
    
    try {
      const result = await chrome.storage.local.get(['summaries', 'actionItems']);
      
      if (result.summaries && result.summaries.length > 0) {
        currentSummary = result.summaries[0];
        currentActionItems = result.actionItems || currentSummary.actionItems || [];
        
        displaySummary(currentSummary);
        displayActionItems(currentActionItems);
        displayTabs(currentSummary.meetingTabs || []);
        
        emptyState.style.display = 'none';
        summarySection.style.display = 'block';
      } else {
        emptyState.style.display = 'block';
        summarySection.style.display = 'none';
      }
    } catch (error) {
      console.error('Error loading summary:', error);
      emptyState.innerHTML = `
        <div class="empty-state-icon">⚠️</div>
        <h3>Eroare la încărcare</h3>
        <p>${error.message}</p>
      `;
    } finally {
      showLoading(false);
    }
  }

  function displaySummary(summary) {
    if (!summary) return;

    // Formatează rezumatul ca HTML
    let html = '';
    
    if (summary.overview) {
      html += `<p><strong>Prezentare generală:</strong></p>`;
      html += `<p>${formatText(summary.overview)}</p>`;
    }
    
    if (summary.keyPoints && summary.keyPoints.length > 0) {
      html += `<p style="margin-top: 15px;"><strong>Puncte cheie:</strong></p>`;
      html += `<ul>`;
      summary.keyPoints.forEach(point => {
        html += `<li>${formatText(point)}</li>`;
      });
      html += `</ul>`;
    }
    
    if (summary.decisions && summary.decisions.length > 0) {
      html += `<p style="margin-top: 15px;"><strong>Decizii luate:</strong></p>`;
      html += `<ol>`;
      summary.decisions.forEach(decision => {
        html += `<li>${formatText(decision)}</li>`;
      });
      html += `</ol>`;
    }

    summaryContent.innerHTML = html;
    
    // Afișează timestamp-ul
    if (summary.timestamp) {
      const date = new Date(summary.timestamp);
      summaryTimestamp.textContent = `Generat pe: ${date.toLocaleString('ro-RO')}`;
    }
  }

  function displayActionItems(items) {
    if (!items || items.length === 0) {
      actionItemsList.innerHTML = '<li style="color: #999; padding: 12px;">Nu există sarcini de acțiune</li>';
      return;
    }

    actionItemsList.innerHTML = items.map((item, index) => `
      <li class="action-item ${item.completed ? 'completed' : ''}" data-index="${index}">
        <input type="checkbox" ${item.completed ? 'checked' : ''} onchange="toggleTask(${index})">
        <div class="action-item-content">
          <div class="action-item-title">${escapeHtml(item.title || item.task || 'Sarcină nedefinită')}</div>
          <div class="action-item-desc">${escapeHtml(item.description || item.assignee || '')}</div>
        </div>
      </li>
    `).join('');
  }

  function displayTabs(tabs) {
    if (!tabs || tabs.length === 0) {
      tabsList.innerHTML = '<li style="color: #999; padding: 12px;">Nu există tab-uri analizate</li>';
      return;
    }

    tabsList.innerHTML = tabs.map(tab => `
      <li class="tab-item">
        <div class="title">${escapeHtml(tab.title || 'Fără titlu')}</div>
        <div class="url">${escapeHtml(tab.url || '')}</div>
        <span class="type">${translateType(tab.type || 'other')}</span>
      </li>
    `).join('');
  }

  function formatText(text) {
    if (!text) return '';
    // Înlocuiește newline-urile cu <br>
    return text.replace(/\n/g, '<br>');
  }

  // Funcție globală pentru a fi accesată din HTML
  window.toggleTask = async (index) => {
    try {
      currentActionItems[index].completed = !currentActionItems[index].completed;
      
      // Salvează în storage
      await chrome.storage.local.set({ actionItems: currentActionItems });
      
      // Reafișează lista
      displayActionItems(currentActionItems);
    } catch (error) {
      console.error('Error toggling task:', error);
    }
  };

  // Salvează sarcinile
  saveTasksBtn.addEventListener('click', async () => {
    try {
      await chrome.runtime.sendMessage({
        type: 'SAVE_ACTION_ITEMS',
        actionItems: currentActionItems
      });
      
      alert('Sarcinile au fost salvate cu succes!');
    } catch (error) {
      alert('Eroare la salvarea sarcinilor: ' + error.message);
    }
  });

  // Golește lista de sarcini
  clearTasksBtn.addEventListener('click', async () => {
    if (confirm('Ești sigur că vrei să golești lista de sarcini?')) {
      currentActionItems = [];
      displayActionItems(currentActionItems);
      
      try {
        await chrome.storage.local.set({ actionItems: [] });
      } catch (error) {
        console.error('Error clearing tasks:', error);
      }
    }
  });

  // Exportă rezumatul
  exportBtn.addEventListener('click', () => {
    if (!currentSummary) {
      alert('Nu există niciun rezumat de exportat');
      return;
    }

    const exportData = {
      title: 'Meeting Summary',
      timestamp: currentSummary.timestamp,
      overview: currentSummary.overview,
      keyPoints: currentSummary.keyPoints,
      decisions: currentSummary.decisions,
      actionItems: currentActionItems,
      meetingTabs: currentSummary.meetingTabs
    };

    // Descarcă ca fișier JSON
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meeting-summary-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  });

  function showLoading(show) {
    loadingSection.style.display = show ? 'block' : 'none';
    if (!show) {
      // Ascunde loading după un scurt delay pentru a evita flicker
      setTimeout(() => {
        loadingSection.style.display = 'none';
      }, 100);
    }
  }

  function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function translateType(type) {
    const types = {
      'google_meet': 'Google Meet',
      'zoom': 'Zoom',
      'google_docs': 'Google Docs',
      'google_chat': 'Google Chat',
      'teams': 'Microsoft Teams',
      'slack': 'Slack',
      'other': 'Altele'
    };
    return types[type] || type;
  }

  // Ascultă actualizările din storage
  chrome.storage.onChanged.addListener((changes, namespace) => {
    if (namespace === 'local') {
      if (changes.summaries) {
        loadLatestSummary();
      }
      if (changes.actionItems) {
        currentActionItems = changes.actionItems.newValue || [];
        displayActionItems(currentActionItems);
      }
    }
  });
});
