// Cookie Cleaner - Background Service Worker
// Gestionează ștergerea automată a cookie-urilor

let isEnabled = true;
let excludedDomains = [];
let stats = { totalDeleted: 0, lastCleanup: null };

// Încarcă setările la pornire
chrome.storage.sync.get(['isEnabled', 'excludedDomains', 'stats'], (result) => {
  if (result.isEnabled !== undefined) {
    isEnabled = result.isEnabled;
  }
  if (result.excludedDomains !== undefined) {
    excludedDomains = result.excludedDomains;
  }
  if (result.stats !== undefined) {
    stats = result.stats;
  }
});

// Ascultă schimbările din storage
chrome.storage.onChanged.addListener((changes, namespace) => {
  if (namespace === 'sync') {
    if (changes.isEnabled) {
      isEnabled = changes.isEnabled.newValue;
    }
    if (changes.excludedDomains) {
      excludedDomains = changes.excludedDomains.newValue;
    }
    if (changes.stats) {
      stats = changes.stats.newValue;
    }
  }
});

// Verifică dacă un domeniu este în lista de excluderi
function isExcluded(url) {
  if (!url) return false;
  try {
    const urlObj = new URL(url);
    const domain = urlObj.hostname.replace('www.', '');
    return excludedDomains.some(excluded => 
      domain === excluded || domain.endsWith('.' + excluded)
    );
  } catch (e) {
    return false;
  }
}

// Șterge cookie-urile pentru un tab specific
async function deleteCookiesForTab(tabId, url) {
  if (!isEnabled || isExcluded(url)) {
    return;
  }

  try {
    const urlObj = new URL(url);
    const cookies = await chrome.cookies.getAll({ domain: urlObj.hostname });
    
    let deletedCount = 0;
    for (const cookie of cookies) {
      try {
        const removeUrl = `https://${cookie.domain.startsWith('.') ? cookie.domain.substring(1) : cookie.domain}${cookie.path}`;
        await chrome.cookies.remove({
          url: `https://${cookie.domain.startsWith('.') ? cookie.domain.substring(1) : cookie.domain}`,
          name: cookie.name
        });
        deletedCount++;
      } catch (e) {
        // Încearcă și cu http
        try {
          await chrome.cookies.remove({
            url: `http://${cookie.domain.startsWith('.') ? cookie.domain.substring(1) : cookie.domain}`,
            name: cookie.name
          });
          deletedCount++;
        } catch (e2) {
          console.error('Nu s-a putut șterge cookie:', cookie.name, e2);
        }
      }
    }

    if (deletedCount > 0) {
      stats.totalDeleted += deletedCount;
      stats.lastCleanup = new Date().toISOString();
      
      // Salvează statistici actualizate
      chrome.storage.sync.set({ stats });
      
      // Trimite mesaj către popup pentru actualizare
      chrome.runtime.sendMessage({ 
        action: 'cookiesDeleted', 
        count: deletedCount,
        stats: stats 
      }).catch(() => {}); // Ignoră eroarea dacă popup nu e deschis
    }
  } catch (e) {
    console.error('Eroare la ștergerea cookie-urilor:', e);
  }
}

// Șterge cookie-urile când se închide un tab
chrome.tabs.onRemoved.addListener((tabId, removeInfo) => {
  chrome.tabs.get(tabId).then((tab) => {
    if (tab && tab.url) {
      deleteCookiesForTab(tabId, tab.url);
    }
  }).catch(() => {
    // Tab-ul nu mai există, încercăm să obținem URL din alte surse
  });
});

// Curățare la închiderea browserului (prin sesiune)
chrome.runtime.onSuspend.addListener(() => {
  // Șterge toate cookie-urile care nu sunt pe domenii excluse
  cleanupAllCookies();
});

// Funcție pentru curățarea tuturor cookie-urilor
async function cleanupAllCookies() {
  if (!isEnabled) return;

  try {
    const allCookies = await chrome.cookies.getAll({});
    const processedDomains = new Set();
    let deletedCount = 0;

    for (const cookie of allCookies) {
      const domain = cookie.domain.startsWith('.') ? cookie.domain.substring(1) : cookie.domain;
      
      // Verifică dacă domeniul este exclus
      if (excludedDomains.some(excluded => 
        domain === excluded || domain.endsWith('.' + excluded)
      )) {
        continue;
      }

      // Evită procesarea multiplă a aceluiași domeniu
      if (!processedDomains.has(domain)) {
        processedDomains.add(domain);
      }

      try {
        await chrome.cookies.remove({
          url: `https://${domain}`,
          name: cookie.name
        });
        deletedCount++;
      } catch (e) {
        try {
          await chrome.cookies.remove({
            url: `http://${domain}`,
            name: cookie.name
          });
          deletedCount++;
        } catch (e2) {
          // Cookie-ul nu a putut fi șters
        }
      }
    }

    if (deletedCount > 0) {
      stats.totalDeleted += deletedCount;
      stats.lastCleanup = new Date().toISOString();
      chrome.storage.sync.set({ stats });
    }
  } catch (e) {
    console.error('Eroare la curățarea tuturor cookie-urilor:', e);
  }
}

// Mesaje de la popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'getStats') {
    sendResponse(stats);
  } else if (message.action === 'getSettings') {
    sendResponse({ isEnabled, excludedDomains });
  } else if (message.action === 'toggleEnabled') {
    isEnabled = message.value;
    chrome.storage.sync.set({ isEnabled });
    sendResponse({ success: true });
  } else if (message.action === 'addExcludedDomain') {
    const domain = message.domain.replace('www.', '').toLowerCase();
    if (!excludedDomains.includes(domain)) {
      excludedDomains.push(domain);
      chrome.storage.sync.set({ excludedDomains });
    }
    sendResponse({ success: true, excludedDomains });
  } else if (message.action === 'removeExcludedDomain') {
    excludedDomains = excludedDomains.filter(d => d !== message.domain);
    chrome.storage.sync.set({ excludedDomains });
    sendResponse({ success: true, excludedDomains });
  } else if (message.action === 'cleanupNow') {
    cleanupAllCookies().then(() => {
      sendResponse({ success: true, stats });
    });
    return true; // Răspuns asincron
  } else if (message.action === 'resetStats') {
    stats = { totalDeleted: 0, lastCleanup: null };
    chrome.storage.sync.set({ stats });
    sendResponse({ success: true, stats });
  }
});

// Alarmă pentru curățare periodică (opțional, la fiecare oră)
chrome.alarms.create('cleanup', { periodInMinutes: 60 });
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'cleanup' && isEnabled) {
    cleanupAllCookies();
  }
});
