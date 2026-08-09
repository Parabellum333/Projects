// Popup script pentru Grammar Checker Extension

document.addEventListener('DOMContentLoaded', () => {
  // Elemente DOM
  const enableToggle = document.getElementById('enableToggle');
  const apiProvider = document.getElementById('apiProvider');
  const apiKeyGroup = document.getElementById('apiKeyGroup');
  const apiKeyInput = document.getElementById('apiKey');
  const togglePassword = document.getElementById('togglePassword');
  const languageSelect = document.getElementById('language');
  const saveBtn = document.getElementById('saveBtn');
  const checkBtn = document.getElementById('checkBtn');
  const reloadBtn = document.getElementById('reloadBtn');
  const messageDiv = document.getElementById('message');
  const statusDot = document.getElementById('statusDot');
  const statusText = document.getElementById('statusText');
  const providerInfo = document.getElementById('providerInfo');
  const helpLink = document.getElementById('helpLink');

  let isEnabled = true;

  // Încarcă setările salvate
  loadSettings();

  // Event listener pentru toggle
  enableToggle.addEventListener('change', () => {
    isEnabled = enableToggle.checked;
    updateStatus();
    broadcastToggleState();
  });

  // Event listener pentru provider schimbare
  apiProvider.addEventListener('change', () => {
    updateApiKeyVisibility();
    updateProviderInfo();
  });

  // Toggle password visibility
  togglePassword.addEventListener('click', () => {
    const type = apiKeyInput.type === 'password' ? 'text' : 'password';
    apiKeyInput.type = type;
    togglePassword.textContent = type === 'password' ? '👁️' : '🙈';
  });

  // Salvare setări
  saveBtn.addEventListener('click', saveSettings);

  // Verificare câmp activ
  checkBtn.addEventListener('click', () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, { action: 'checkCurrentField' }, (response) => {
          if (chrome.runtime.lastError) {
            showMessage('Reîncarcă pagina pentru a activa extensia', 'error');
          } else {
            showMessage('Verificare inițiată!', 'success');
          }
        });
      }
    });
  });

  // Reîncărcare pagină
  reloadBtn.addEventListener('click', () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.tabs.reload(tabs[0].id);
        window.close();
      }
    });
  });

  // Help link
  helpLink.addEventListener('click', (e) => {
    e.preventDefault();
    chrome.tabs.create({ url: 'https://github.com/yourusername/grammar-checker-extension#readme' });
  });

  // Funcții helper
  function loadSettings() {
    chrome.runtime.sendMessage({ action: 'getSettings' }, (settings) => {
      if (settings) {
        apiProvider.value = settings.apiProvider || 'languagetool';
        apiKeyInput.value = settings.apiKey || '';
        languageSelect.value = settings.language || 'ro';
        
        updateApiKeyVisibility();
        updateProviderInfo();
        updateStatus();
      }
    });
  }

  function saveSettings() {
    const provider = apiProvider.value;
    const key = apiKeyInput.value.trim();
    const language = languageSelect.value;

    // Validare API key pentru OpenAI
    if (provider === 'openai' && !key) {
      showMessage('Te rugăm să introduci un API Key pentru OpenAI', 'error');
      return;
    }

    saveBtn.disabled = true;
    saveBtn.textContent = 'Se salvează...';

    chrome.runtime.sendMessage({
      action: 'saveSettings',
      apiKey: key,
      apiProvider: provider,
      language: language
    }, (response) => {
      saveBtn.disabled = false;
      saveBtn.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path>
          <polyline points="17 21 17 13 7 13 7 21"></polyline>
          <polyline points="7 3 7 8 15 8"></polyline>
        </svg>
        Salvează Setările
      `;

      if (response && response.success) {
        showMessage('Setările au fost salvate cu succes!', 'success');
        
        // Broadcast către content script
        broadcastSettingsUpdate(provider, language);
      } else {
        showMessage('Eroare la salvarea setărilor', 'error');
      }
    });
  }

  function updateApiKeyVisibility() {
    const provider = apiProvider.value;
    if (provider === 'openai') {
      apiKeyGroup.style.display = 'block';
    } else {
      apiKeyGroup.style.display = 'none';
    }
  }

  function updateProviderInfo() {
    const provider = apiProvider.value;
    if (provider === 'openai') {
      providerInfo.textContent = 'OpenAI oferă verificare avansată dar necesită API key (contra cost)';
    } else {
      providerInfo.textContent = 'LanguageTool oferă verificare gratuită fără API key';
    }
  }

  function updateStatus() {
    if (isEnabled) {
      statusDot.classList.remove('error');
      statusText.textContent = 'Extensie activă';
    } else {
      statusDot.classList.add('error');
      statusText.textContent = 'Extensie dezactivată';
    }
  }

  function broadcastToggleState() {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, {
          action: 'toggleChecker',
          enabled: isEnabled
        });
      }
    });
  }

  function broadcastSettingsUpdate(provider, language) {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      tabs.forEach(tab => {
        chrome.tabs.sendMessage(tab.id, {
          action: 'updateSettings',
          provider: provider,
          language: language
        });
      });
    });
  }

  function showMessage(text, type) {
    messageDiv.textContent = text;
    messageDiv.className = `message ${type}`;
    
    setTimeout(() => {
      messageDiv.classList.add('hidden');
    }, 3000);
  }
});
