// Popup script pentru gestionarea UI-ului

let isEnabled = true;

document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.getElementById('focusToggle');
  const statusText = document.getElementById('statusText');

  // Încarcă starea din chrome.storage
  chrome.storage.sync.get(['focusModeEnabled'], (result) => {
    isEnabled = result.focusModeEnabled !== false; // Default true
    toggle.checked = isEnabled;
    updateStatusText();
  });

  // Ascultă schimbările de la toggle
  toggle.addEventListener('change', () => {
    isEnabled = toggle.checked;
    
    // Salvează în storage
    chrome.storage.sync.set({ focusModeEnabled: isEnabled }, () => {
      console.log('Focus mode set to:', isEnabled);
    });

    // Trimite mesaj la content script
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0] && tabs[0].url.includes('youtube.com')) {
        chrome.tabs.sendMessage(tabs[0].id, {
          action: 'toggleFocusMode',
          enabled: isEnabled
        });
      }
    });

    updateStatusText();
  });

  function updateStatusText() {
    if (isEnabled) {
      statusText.textContent = 'Status: Activ ✓';
      statusText.style.background = 'rgba(76, 175, 80, 0.3)';
    } else {
      statusText.textContent = 'Status: Dezactivat';
      statusText.style.background = 'rgba(255, 255, 255, 0.2)';
    }
  }
});
