// Background service worker pentru Frontend Environment Switcher

// Detectează dacă un URL este de dezvoltare
function isDevUrl(url) {
  if (!url) return false;
  const devPatterns = [
    /^https?:\/\/localhost(:\d+)?/,
    /^https?:\/\/127\.0\.0\.1(:\d+)?/,
    /^https?:\/\/[\w-]+\.ngrok\.free/,
    /^https?:\/\/[\w-]+\.ngrok\.io/,
    /^https?:\/\/[\w-]+\.local(:\d+)?/
  ];
  return devPatterns.some(pattern => pattern.test(url));
}

// Extrage numele proiectului din URL
function extractProjectName(url) {
  if (!url) return null;
  try {
    const urlObj = new URL(url);
    const hostname = urlObj.hostname;
    
    // Pentru localhost sau IP, folosește portul ca identificator
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      const port = urlObj.port || '80';
      return `localhost:${port}`;
    }
    
    // Pentru ngrok, extrage subdomeniul
    const ngrokMatch = hostname.match(/^([\w-]+)\.(ngrok|ngrok-free)\./);
    if (ngrokMatch) {
      return ngrokMatch[1];
    }
    
    // Pentru domenii .local
    if (hostname.endsWith('.local')) {
      return hostname.replace('.local', '');
    }
    
    // Pentru alte domenii, extrage subdomeniul și domeniul principal
    const parts = hostname.split('.');
    if (parts.length >= 2) {
      return parts.slice(-2).join('.');
    }
    
    return hostname;
  } catch (e) {
    return null;
  }
}

// Obține URL-ul corespunzător pentru mediu
function getEnvironmentUrl(currentUrl, environments, targetEnv) {
  if (!currentUrl || !environments || !targetEnv) return currentUrl;
  
  try {
    const currentUrlObj = new URL(currentUrl);
    const projectName = extractProjectName(currentUrl);
    
    if (!projectName) return currentUrl;
    
    // Caută configurația pentru acest proiect
    const projectConfig = environments[projectName];
    if (!projectConfig || !projectConfig[targetEnv]) {
      return currentUrl;
    }
    
    const targetUrl = projectConfig[targetEnv];
    
    // Păstrează path-ul și query params din URL-ul curent
    try {
      const targetUrlObj = new URL(targetUrl);
      targetUrlObj.pathname = currentUrlObj.pathname;
      targetUrlObj.search = currentUrlObj.search;
      targetUrlObj.hash = currentUrlObj.hash;
      return targetUrlObj.toString();
    } catch (e) {
      return targetUrl;
    }
  } catch (e) {
    return currentUrl;
  }
}

// Mesaje de la popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getCurrentTab') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        const isDev = isDevUrl(tabs[0].url);
        const projectName = extractProjectName(tabs[0].url);
        sendResponse({ 
          url: tabs[0].url, 
          isDev, 
          projectName,
          title: tabs[0].title 
        });
      } else {
        sendResponse({ url: null, isDev: false, projectName: null });
      }
    });
    return true;
  }
  
  if (request.action === 'switchEnvironment') {
    const { url, targetEnv, environments } = request;
    const newUrl = getEnvironmentUrl(url, environments, targetEnv);
    
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0] && tabs[0].id) {
        chrome.tabs.update(tabs[0].id, { url: newUrl });
      }
    });
    
    sendResponse({ success: true, newUrl });
    return true;
  }
  
  if (request.action === 'getEnvironments') {
    chrome.storage.sync.get(['environments'], (result) => {
      sendResponse({ environments: result.environments || {} });
    });
    return true;
  }
  
  if (request.action === 'saveEnvironments') {
    chrome.storage.sync.set({ environments: request.environments }, () => {
      sendResponse({ success: true });
    });
    return true;
  }
});

// Actualizează badge-ul când se schimbă tab-ul activ
chrome.tabs.onActivated.addListener(() => {
  updateBadge();
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.url) {
    updateBadge();
  }
});

function updateBadge() {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs[0] && tabs[0].url) {
      const isDev = isDevUrl(tabs[0].url);
      if (isDev) {
        chrome.action.setBadgeText({ text: 'DEV' });
        chrome.action.setBadgeBackgroundColor({ color: '#ff6b6b' });
      } else {
        chrome.action.setBadgeText({ text: '' });
      }
    }
  });
}

// Inițializare la instalare
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.sync.get(['environments'], (result) => {
    if (!result.environments) {
      // Setări implicite
      chrome.storage.sync.set({
        environments: {}
      });
    }
  });
});
