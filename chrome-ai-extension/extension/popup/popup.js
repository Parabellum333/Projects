// Popup JavaScript

document.addEventListener('DOMContentLoaded', async () => {
  // Load settings
  const settings = await chrome.storage.local.get([
    'darkModeEnabled',
    'adBlockEnabled', 
    'grammarCheckEnabled'
  ]);

  document.getElementById('dark-mode-toggle').checked = settings.darkModeEnabled || false;
  document.getElementById('adblock-toggle').checked = settings.adBlockEnabled !== false;
  document.getElementById('grammar-toggle').checked = settings.grammarCheckEnabled !== false;

  // Feature buttons
  document.querySelectorAll('.feature-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      handleFeatureClick(btn.dataset.feature);
    });
  });

  // Toggle listeners
  document.getElementById('dark-mode-toggle').addEventListener('change', (e) => {
    chrome.storage.local.set({ darkModeEnabled: e.target.checked });
    chrome.runtime.sendMessage({ action: 'toggleDarkMode', enabled: e.target.checked });
  });

  document.getElementById('adblock-toggle').addEventListener('change', (e) => {
    chrome.storage.local.set({ adBlockEnabled: e.target.checked });
  });

  document.getElementById('grammar-toggle').addEventListener('change', (e) => {
    chrome.storage.local.set({ grammarCheckEnabled: e.target.checked });
    chrome.runtime.sendMessage({ action: 'toggleGrammarCheck', enabled: e.target.checked });
  });

  document.getElementById('open-dashboard').addEventListener('click', () => {
    chrome.tabs.create({ url: 'http://localhost:3000/dashboard' });
  });
});

function handleFeatureClick(feature) {
  const featureActions = {
    'ai-companion': () => {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        chrome.tabs.sendMessage(tabs[0].id, { action: 'toggleSidebar' });
      });
    },
    'dark-mode': () => {
      chrome.storage.local.get('darkModeEnabled', (result) => {
        const newState = !result.darkModeEnabled;
        chrome.storage.local.set({ darkModeEnabled: newState });
        chrome.runtime.sendMessage({ action: 'toggleDarkMode', enabled: newState });
      });
    },
    'tab-manager': () => {
      chrome.tabs.query({ currentWindow: true }, (tabs) => {
        const sessionName = `Session ${new Date().toLocaleDateString()}`;
        chrome.runtime.sendMessage({
          action: 'saveSession',
          name: sessionName,
          tabs: tabs.map(t => ({ url: t.url, title: t.title }))
        });
      });
    }
  };

  if (featureActions[feature]) {
    featureActions[feature]();
  } else {
    alert(`${feature} - Coming soon!`);
  }
}
