// Popup script for AI Sidebar Assistant

document.addEventListener('DOMContentLoaded', () => {
  const apiKeyInput = document.getElementById('api-key-input');
  const saveApiBtn = document.getElementById('save-api-btn');
  const apiStatus = document.getElementById('api-status');
  const openSidebarBtn = document.getElementById('open-sidebar-btn');
  const testConnectionBtn = document.getElementById('test-connection-btn');

  // Load saved API key
  loadApiKey();

  // Save API key
  saveApiBtn.addEventListener('click', async () => {
    const apiKey = apiKeyInput.value.trim();
    if (!apiKey) {
      showStatus('Te rog să introduci un API key valid!', 'error');
      return;
    }

    try {
      await saveApiKey(apiKey);
      showStatus('API key salvat cu succes! ✅', 'success');
      apiKeyInput.value = '';
    } catch (error) {
      showStatus(`Eroare la salvare: ${error.message}`, 'error');
    }
  });

  // Open sidebar in active tab
  openSidebarBtn.addEventListener('click', async () => {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab) {
        await chrome.tabs.sendMessage(tab.id, { action: 'toggleSidebar' });
        window.close();
      }
    } catch (error) {
      showStatus('Eroare: Reîncarcă pagina și încearcă din nou.', 'error');
    }
  });

  // Test connection
  testConnectionBtn.addEventListener('click', async () => {
    const apiKey = await getApiKeyFromStorage();
    if (!apiKey) {
      showStatus('Te rog să salvezi mai întâi un API key!', 'error');
      return;
    }

    testConnectionBtn.disabled = true;
    testConnectionBtn.textContent = '⏳ Se testează...';

    try {
      const response = await fetch('https://api.openai.com/v1/models', {
        headers: {
          'Authorization': `Bearer ${apiKey}`
        }
      });

      if (response.ok) {
        showStatus('Conexiune reușită! API key valid. ✅', 'success');
      } else {
        const errorData = await response.json();
        showStatus(`Eroare: ${errorData.error?.message || 'API key invalid'}`, 'error');
      }
    } catch (error) {
      showStatus(`Eroare de conexiune: ${error.message}`, 'error');
    } finally {
      testConnectionBtn.disabled = false;
      testConnectionBtn.textContent = '🔍 Testează Conexiunea';
    }
  });

  async function loadApiKey() {
    const apiKey = await getApiKeyFromStorage();
    if (apiKey) {
      showStatus('API key configurat! ✅', 'success');
      apiKeyInput.placeholder = 'sk-...' + apiKey.slice(-4);
    } else {
      showStatus('⚠️ API key necesar pentru funcționalitate', 'info');
    }
  }

  function getApiKeyFromStorage() {
    return new Promise((resolve) => {
      chrome.storage.sync.get(['openaiApiKey'], (result) => {
        resolve(result.openaiApiKey || '');
      });
    });
  }

  function saveApiKey(apiKey) {
    return new Promise((resolve, reject) => {
      chrome.storage.sync.set({ openaiApiKey: apiKey }, () => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve();
        }
      });
    });
  }

  function showStatus(message, type) {
    apiStatus.textContent = message;
    apiStatus.className = `status ${type}`;
  }
});
