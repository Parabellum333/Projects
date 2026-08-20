// Content script pentru manipularea DOM-ului pe YouTube

let isEnabled = true;

// Selectorii pentru elementele de eliminat
const selectors = {
  secondary: '#secondary',           // Videoclipuri sugerate
  comments: '#comments',            // Comentarii
  playlist: '#playlist',            // Playlist-uri laterale
  shorts: 'ytd-rich-section-renderer, ytd-reel-shelf-renderer, ytd-short-lockup-view-model' // Shorts din feed
};

// Funcție pentru a elimina elementele
function removeElements() {
  if (!isEnabled) return;

  Object.values(selectors).forEach(selector => {
    const elements = document.querySelectorAll(selector);
    elements.forEach(element => {
      element.style.display = 'none';
      element.classList.add('focus-mode-hidden');
    });
  });

  // Ascundere suplimentară pentru Shorts în homepage
  const shortsShelves = document.querySelectorAll('ytd-rich-section-renderer');
  shortsShelves.forEach(section => {
    if (section.querySelector('ytd-rich-grid-renderer')) {
      const header = section.querySelector('#header');
      if (header && (header.textContent.includes('Shorts') || header.textContent.includes('short'))) {
        section.style.display = 'none';
      }
    }
  });
}

// Observer pentru a detecta modificări în DOM (YouTube folosește SPA)
function setupObserver() {
  const observer = new MutationObserver(() => {
    removeElements();
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true
  });

  return observer;
}

// Mesaje de la popup sau background script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'toggleFocusMode') {
    isEnabled = request.enabled;
    
    if (isEnabled) {
      removeElements();
    } else {
      // Afișează din nou elementele ascunse
      document.querySelectorAll('.focus-mode-hidden').forEach(element => {
        element.style.display = '';
        element.classList.remove('focus-mode-hidden');
      });
    }
    
    sendResponse({ status: 'toggled' });
  }
  
  if (request.action === 'getStatus') {
    sendResponse({ enabled: isEnabled });
  }
  
  return true;
});

// Inițializare la încărcarea paginii
document.addEventListener('DOMContentLoaded', () => {
  // Obține starea din storage
  chrome.storage.sync.get(['focusModeEnabled'], (result) => {
    isEnabled = result.focusModeEnabled !== false; // Default true
    removeElements();
    setupObserver();
  });
});

// Execută imediat dacă DOM este deja încărcat
if (document.readyState === 'complete' || document.readyState === 'interactive') {
  chrome.storage.sync.get(['focusModeEnabled'], (result) => {
    isEnabled = result.focusModeEnabled !== false;
    removeElements();
    setupObserver();
  });
}
