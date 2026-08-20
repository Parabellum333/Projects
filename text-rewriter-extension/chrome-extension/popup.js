// Popup script - gestionează setările extensiei

document.addEventListener('DOMContentLoaded', () => {
  const apiKeyInput = document.getElementById('apiKey');
  const backendUrlInput = document.getElementById('backendUrl');
  const saveBtn = document.getElementById('saveBtn');
  const statusDiv = document.getElementById('status');

  // Încarcă setările salvate
  loadSettings();

  // Salvează setările la click
  saveBtn.addEventListener('click', saveSettings);

  async function loadSettings() {
    chrome.runtime.sendMessage({ action: 'getAPIKey' }, (response) => {
      if (response) {
        apiKeyInput.value = response.apiKey || '';
        backendUrlInput.value = response.backendUrl || 'http://localhost:3000';
      }
    });
  }

  async function saveSettings() {
    const apiKey = apiKeyInput.value.trim();
    const backendUrl = backendUrlInput.value.trim();

    if (!apiKey) {
      showStatus('Te rugăm să introduci o cheie API validă', 'error');
      return;
    }

    if (!backendUrl) {
      showStatus('Te rugăm să introduci URL-ul backend-ului', 'error');
      return;
    }

    try {
      await new Promise((resolve, reject) => {
        chrome.runtime.sendMessage(
          { 
            action: 'saveSettings', 
            apiKey: apiKey, 
            backendUrl: backendUrl 
          }, 
          (response) => {
            if (response && response.success) {
              resolve();
            } else {
              reject(new Error('Eroare la salvarea setărilor'));
            }
          }
        );
      });

      showStatus('Setările au fost salvate cu succes!', 'success');
      
      // Ascunde mesajul după 3 secunde
      setTimeout(() => {
        statusDiv.className = 'status';
        statusDiv.textContent = '';
      }, 3000);

    } catch (error) {
      showStatus(error.message, 'error');
    }
  }

  function showStatus(message, type) {
    statusDiv.textContent = message;
    statusDiv.className = `status ${type}`;
  }
});
