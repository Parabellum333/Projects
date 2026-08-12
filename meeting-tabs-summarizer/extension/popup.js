// Popup script pentru Meeting Tabs Summarizer

document.addEventListener('DOMContentLoaded', () => {
  const detectTabsBtn = document.getElementById('detectTabs');
  const generateSummaryBtn = document.getElementById('generateSummary');
  const openSidebarBtn = document.getElementById('openSidebar');
  const tabsContainer = document.getElementById('tabsContainer');
  const tabsList = document.getElementById('tabsList');
  const loadingDiv = document.getElementById('loading');
  const statusDiv = document.getElementById('status');
  
  // Statistici
  const meetingsCountEl = document.getElementById('meetingsCount');
  const summariesCountEl = document.getElementById('summariesCount');
  const tasksCountEl = document.getElementById('tasksCount');

  let detectedTabs = [];

  // Încarcă statisticile din storage
  loadStats();

  // Detectează tab-urile de întâlniri
  detectTabsBtn.addEventListener('click', async () => {
    showLoading(true);
    
    try {
      const response = await chrome.runtime.sendMessage({ type: 'GET_MEETING_TABS' });
      detectedTabs = response.tabs || [];
      
      displayDetectedTabs(detectedTabs);
      updateStats({ meetings: detectedTabs.length });
      showStatus(`Am detectat ${detectedTabs.length} tab-uri de întâlniri`, 'success');
    } catch (error) {
      showStatus('Eroare la detectarea tab-urilor: ' + error.message, 'error');
    } finally {
      showLoading(false);
    }
  });

  // Generează rezumatul
  generateSummaryBtn.addEventListener('click', async () => {
    if (detectedTabs.length === 0) {
      showStatus('Mai întâi detectează tab-urile de întâlniri', 'error');
      return;
    }

    showLoading(true);
    
    try {
      // Extrage conținutul din fiecare tab
      const allContent = [];
      
      for (const tab of detectedTabs) {
        try {
          const response = await chrome.runtime.sendMessage({
            type: 'EXTRACT_PAGE_CONTENT',
            tabId: tab.id
          });
          
          if (response.success && response.content) {
            allContent.push(response.content);
          }
        } catch (error) {
          console.error(`Error extracting content from tab ${tab.id}:`, error);
        }
      }

      if (allContent.length === 0) {
        throw new Error('Nu s-a putut extrage conținut din niciun tab');
      }

      // Combină conținutul și trimite pentru generarea rezumatului
      const combinedContent = {
        meetingTabs: allContent,
        timestamp: new Date().toISOString(),
        totalTabs: allContent.length
      };

      const summaryResponse = await chrome.runtime.sendMessage({
        type: 'GENERATE_SUMMARY',
        content: combinedContent
      });

      if (summaryResponse.success) {
        // Salvează rezumatul în storage
        await saveSummary(summaryResponse.summary);
        
        // Extrage și salvează sarcinile de acțiune
        if (summaryResponse.summary.actionItems) {
          await chrome.runtime.sendMessage({
            type: 'SAVE_ACTION_ITEMS',
            actionItems: summaryResponse.summary.actionItems
          });
          
          updateStats({ 
            summaries: 1, 
            tasks: summaryResponse.summary.actionItems.length 
          });
        }
        
        showStatus('Rezumat generat cu succes!', 'success');
        
        // Deschide sidebar-ul automat
        chrome.runtime.sendMessage({ type: 'OPEN_SIDEBAR' });
      } else {
        throw new Error(summaryResponse.error || 'Generarea rezumatului a eșuat');
      }
    } catch (error) {
      showStatus('Eroare: ' + error.message, 'error');
    } finally {
      showLoading(false);
    }
  });

  // Deschide sidebar-ul
  openSidebarBtn.addEventListener('click', async () => {
    try {
      const [currentTab] = await chrome.tabs.query({ active: true, currentWindow: true });
      await chrome.runtime.sendMessage({ type: 'OPEN_SIDEBAR' });
      showStatus('Sidebar deschis', 'success');
    } catch (error) {
      showStatus('Eroare la deschiderea sidebar: ' + error.message, 'error');
    }
  });

  function displayDetectedTabs(tabs) {
    if (tabs.length === 0) {
      tabsContainer.style.display = 'none';
      return;
    }

    tabsList.innerHTML = tabs.map(tab => `
      <div class="tab-item">
        <div class="title">${escapeHtml(tab.title)}</div>
        <div class="url">${escapeHtml(tab.url)}</div>
        <div style="margin-top: 5px; opacity: 0.7;">Tip: ${tab.type}</div>
      </div>
    `).join('');

    tabsContainer.style.display = 'block';
  }

  function showLoading(show) {
    loadingDiv.style.display = show ? 'block' : 'none';
    detectTabsBtn.disabled = show;
    generateSummaryBtn.disabled = show;
    openSidebarBtn.disabled = show;
  }

  function showStatus(message, type) {
    statusDiv.textContent = message;
    statusDiv.className = `status ${type}`;
    statusDiv.style.display = 'block';
    
    setTimeout(() => {
      statusDiv.style.display = 'none';
    }, 5000);
  }

  async function loadStats() {
    try {
      const result = await chrome.storage.local.get(['stats']);
      const stats = result.stats || { meetings: 0, summaries: 0, tasks: 0 };
      
      meetingsCountEl.textContent = stats.meetings;
      summariesCountEl.textContent = stats.summaries;
      tasksCountEl.textContent = stats.tasks;
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  }

  async function updateStats(updates) {
    try {
      const result = await chrome.storage.local.get(['stats']);
      const stats = result.stats || { meetings: 0, summaries: 0, tasks: 0 };
      
      if (updates.meetings !== undefined) stats.meetings = updates.meetings;
      if (updates.summaries !== undefined) stats.summaries += updates.summaries;
      if (updates.tasks !== undefined) stats.tasks += updates.tasks;
      
      await chrome.storage.local.set({ stats });
      
      meetingsCountEl.textContent = stats.meetings;
      summariesCountEl.textContent = stats.summaries;
      tasksCountEl.textContent = stats.tasks;
    } catch (error) {
      console.error('Error updating stats:', error);
    }
  }

  async function saveSummary(summary) {
    try {
      const result = await chrome.storage.local.get(['summaries']);
      const summaries = result.summaries || [];
      
      summaries.unshift({
        id: Date.now(),
        timestamp: new Date().toISOString(),
        ...summary
      });
      
      // Păstrează doar ultimele 50 de rezumate
      if (summaries.length > 50) {
        summaries.splice(50);
      }
      
      await chrome.storage.local.set({ summaries });
    } catch (error) {
      console.error('Error saving summary:', error);
    }
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
});
