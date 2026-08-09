// Content script pentru injectarea modului întunecat

let darkModeEnabled = false;
let excludedSites = [];
let styleElement = null;

// CSS pentru modul întunecat
const darkModeCSS = `
  html.dark-mode-enabled {
    filter: invert(1) hue-rotate(180deg);
  }
  
  html.dark-mode-enabled img,
  html.dark-mode-enabled video,
  html.dark-mode-enabled picture,
  html.dark-mode-enabled canvas,
  html.dark-mode-enabled svg,
  html.dark-mode-enabled iframe,
  html.dark-mode-enabled [class*="image"],
  html.dark-mode-enabled [id*="image"],
  html.dark-mode-enabled [class*="img"],
  html.dark-mode-enabled [id*="img"],
  html.dark-mode-enabled [class*="video"],
  html.dark-mode-enabled [id*="video"],
  html.dark-mode-enabled embed,
  html.dark-mode-enabled object {
    filter: invert(1) hue-rotate(180deg);
  }
`;

// Verifică dacă site-ul curent este în lista de excepții
function isSiteExcluded(hostname) {
  return excludedSites.some(site => {
    const cleanSite = site.replace(/^https?:\/\//, '').replace(/\/.*$/, '');
    return hostname === cleanSite || hostname.endsWith('.' + cleanSite);
  });
}

// Aplică modul întunecat
function applyDarkMode() {
  if (!darkModeEnabled) {
    removeDarkMode();
    return;
  }
  
  const hostname = window.location.hostname;
  if (isSiteExcluded(hostname)) {
    removeDarkMode();
    return;
  }
  
  // Adaugă clasa pe html
  document.documentElement.classList.add('dark-mode-enabled');
  
  // Injectează CSS dacă nu există deja
  if (!styleElement) {
    styleElement = document.createElement('style');
    styleElement.id = 'dark-mode-style';
    styleElement.textContent = darkModeCSS;
    document.head.appendChild(styleElement);
  }
}

// Elimină modul întunecat
function removeDarkMode() {
  document.documentElement.classList.remove('dark-mode-enabled');
  if (styleElement) {
    styleElement.remove();
    styleElement = null;
  }
}

// Ascultă mesajele de la popup sau background
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'toggleDarkMode') {
    darkModeEnabled = request.enabled;
    applyDarkMode();
    sendResponse({ status: 'success' });
  } else if (request.action === 'updateSettings') {
    darkModeEnabled = request.enabled;
    excludedSites = request.excludedSites || [];
    applyDarkMode();
    sendResponse({ status: 'success' });
  } else if (request.action === 'getDarkModeStatus') {
    sendResponse({ enabled: darkModeEnabled, excludedSites });
  } else if (request.action === 'addExclusion') {
    const hostname = window.location.hostname;
    if (!excludedSites.includes(hostname)) {
      excludedSites.push(hostname);
      chrome.storage.local.set({ excludedSites }, () => {
        applyDarkMode();
        sendResponse({ status: 'success', excludedSites });
      });
      return true; // Indică că vom răspunde asincron
    }
    sendResponse({ status: 'already_excluded', excludedSites });
  } else if (request.action === 'removeExclusion') {
    const index = excludedSites.indexOf(request.site);
    if (index > -1) {
      excludedSites.splice(index, 1);
      chrome.storage.local.set({ excludedSites }, () => {
        applyDarkMode();
        sendResponse({ status: 'success', excludedSites });
      });
      return true;
    }
    sendResponse({ status: 'not_found', excludedSites });
  }
});

// Inițializare la încărcarea paginii
async function init() {
  try {
    const result = await chrome.storage.local.get(['darkModeEnabled', 'excludedSites']);
    darkModeEnabled = result.darkModeEnabled !== undefined ? result.darkModeEnabled : false;
    excludedSites = result.excludedSites || [];
    applyDarkMode();
  } catch (error) {
    console.error('Eroare la inițializarea dark mode:', error);
  }
}

init();
