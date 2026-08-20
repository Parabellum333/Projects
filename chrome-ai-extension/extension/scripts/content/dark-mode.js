// Dark Mode for All Sites

(function() {
  if (window.darkModeLoaded) return;
  window.darkModeLoaded = true;

  const DARK_MODE_CLASS = 'ai-dark-mode-enabled';
  let isEnabled = false;

  // Check initial state
  chrome.storage.local.get('darkModeEnabled', (result) => {
    isEnabled = result.darkModeEnabled || false;
    if (isEnabled) applyDarkMode();
  });

  // Listen for toggle messages
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'toggleDarkMode') {
      isEnabled = message.enabled;
      if (isEnabled) {
        applyDarkMode();
      } else {
        removeDarkMode();
      }
    }
  });

  function applyDarkMode() {
    document.documentElement.classList.add(DARK_MODE_CLASS);
    
    const style = document.createElement('style');
    style.id = 'ai-dark-mode-style';
    style.textContent = `
      .${DARK_MODE_CLASS}, .${DARK_MODE_CLASS} body {
        filter: invert(0.9) hue-rotate(180deg) !important;
      }
      .${DARK_MODE_CLASS} img, 
      .${DARK_MODE_CLASS} video,
      .${DARK_MODE_CLASS} canvas,
      .${DARK_MODE_CLASS} svg {
        filter: invert(1) hue-rotate(180deg) !important;
      }
      .${DARK_MODE_CLASS} ::-webkit-scrollbar {
        width: 10px;
      }
      .${DARK_MODE_CLASS} ::-webkit-scrollbar-track {
        background: #1a1a1a;
      }
      .${DARK_MODE_CLASS} ::-webkit-scrollbar-thumb {
        background: #444;
        border-radius: 5px;
      }
    `;
    
    document.head.appendChild(style);
  }

  function removeDarkMode() {
    document.documentElement.classList.remove(DARK_MODE_CLASS);
    const style = document.getElementById('ai-dark-mode-style');
    if (style) style.remove();
  }
})();
