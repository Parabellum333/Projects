// Smart Tab Manager - Background Service Worker

const DEFAULT_SUSPEND_TIME = 10; // minute
const CHECK_INTERVAL = 2; // minute
const BACKEND_URL = 'http://localhost:3001';

// Inițializare la instalare
chrome.runtime.onInstalled.addListener(() => {
  console.log('Smart Tab Manager installed');
  
  // Setări implicite
  chrome.storage.local.set({
    suspendTime: DEFAULT_SUSPEND_TIME,
    excludedSites: [],
    tabActivity: {},
    stats: {
      totalSuspended: 0,
      totalActive: 0,
      memorySaved: 0,
      lastReset: Date.now()
    }
  });
  
  // Setează alarma pentru verificarea periodică
  chrome.alarms.create('checkTabs', { periodInMinutes: CHECK_INTERVAL });
});

// Verificare periodică a tab-urilor
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'checkTabs') {
    checkAndSuspendTabs();
  }
});

// Monitorizare activitate tab-uri
chrome.tabs.onActivated.addListener((activeInfo) => {
  recordTabActivity(activeInfo.tabId);
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete') {
    recordTabActivity(tabId);
  }
});

chrome.tabs.onRemoved.addListener((tabId) => {
  removeTabActivity(tabId);
});

// Funcția principală de verificare și suspendare
async function checkAndSuspendTabs() {
  try {
    const [settings, tabs] = await Promise.all([
      chrome.storage.local.get(['suspendTime', 'excludedSites', 'tabActivity']),
      chrome.tabs.query({})
    ]);
    
    const suspendTime = settings.suspendTime || DEFAULT_SUSPEND_TIME;
    const excludedSites = settings.excludedSites || [];
    const tabActivity = settings.tabActivity || {};
    const now = Date.now();
    const suspendThreshold = suspendTime * 60 * 1000;
    
    // Obține tab-ul activ curent
    const activeTabs = await chrome.tabs.query({ active: true });
    const activeTabIds = activeTabs.map(t => t.id);
    
    for (const tab of tabs) {
      // Skip tab-uri pinned, active sau cu audio
      if (tab.pinned || tab.active || tab.audible) {
        continue;
      }
      
      // Verifică dacă site-ul este exclus
      const url = new URL(tab.url);
      const domain = url.hostname.replace('www.', '');
      
      if (excludedSites.some(site => domain.includes(site))) {
        continue;
      }
      
      // Verifică ultima activitate
      const lastActivity = tabActivity[tab.id] || tab.lastAccessed || now;
      const inactiveTime = now - lastActivity;
      
      if (inactiveTime > suspendThreshold) {
        // Verifică cu backend-ul AI dacă tab-ul ar trebui menținut activ
        const shouldKeepActive = await checkWithAI(tab);
        
        if (!shouldKeepActive) {
          await suspendTab(tab);
        }
      }
    }
    
    updateBadge(tabs.length);
  } catch (error) {
    console.error('Error checking tabs:', error);
  }
}

// Înregistrează activitatea unui tab
function recordTabActivity(tabId) {
  chrome.storage.local.get(['tabActivity'], (result) => {
    const tabActivity = result.tabActivity || {};
    tabActivity[tabId] = Date.now();
    chrome.storage.local.set({ tabActivity });
  });
}

// Elimină activitatea unui tab șters
function removeTabActivity(tabId) {
  chrome.storage.local.get(['tabActivity'], (result) => {
    const tabActivity = result.tabActivity || {};
    delete tabActivity[tabId];
    chrome.storage.local.set({ tabActivity });
  });
}

// Verifică cu backend-ul AI dacă un tab ar trebui menținut activ
async function checkWithAI(tab) {
  try {
    const response = await fetch(`${BACKEND_URL}/api/recommend`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        url: tab.url,
        title: tab.title,
        timestamp: Date.now()
      })
    });
    
    if (response.ok) {
      const data = await response.json();
      return data.keepActive || false;
    }
  } catch (error) {
    console.error('AI recommendation error:', error);
  }
  
  return false;
}

// Suspendă un tab
async function suspendTab(tab) {
  try {
    // Salvează informațiile despre tab înainte de suspendare
    const tabInfo = {
      id: tab.id,
      url: tab.url,
      title: tab.title,
      favicon: tab.favIconUrl,
      suspendedAt: Date.now()
    };
    
    // Trimite informații la backend pentru statistici
    try {
      await fetch(`${BACKEND_URL}/api/suspend`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tabInfo)
      });
    } catch (e) {
      console.error('Failed to send suspend info to backend:', e);
    }
    
    // Actualizează statisticile
    chrome.storage.local.get(['stats'], (result) => {
      const stats = result.stats || { totalSuspended: 0, memorySaved: 0 };
      stats.totalSuspended = (stats.totalSuspended || 0) + 1;
      // Estimare memorie economisită (aproximativ 50MB per tab)
      stats.memorySaved = (stats.memorySaved || 0) + 50;
      chrome.storage.local.set({ stats });
    });
    
    // Înlocuiește conținutul tab-ului cu o pagină de suspendare
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        document.body.innerHTML = `
          <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; background: #f5f5f5; font-family: Arial, sans-serif;">
            <h2>Tab Suspendat</h2>
            <p>Acest tab a fost suspendat pentru a economisi memorie.</p>
            <button onclick="location.reload()" style="padding: 10px 20px; background: #4CAF50; color: white; border: none; border-radius: 5px; cursor: pointer;">Reactivează</button>
          </div>
        `;
      }
    });
    
    console.log(`Tab suspended: ${tab.title}`);
  } catch (error) {
    console.error('Error suspending tab:', error);
  }
}

// Actualizează badge-ul cu statistici
async function updateBadge(totalTabs) {
  try {
    const result = await chrome.storage.local.get(['stats']);
    const stats = result.stats || {};
    const suspended = stats.totalSuspended || 0;
    const active = totalTabs - suspended;
    
    chrome.action.setBadgeText({ text: `${active}/${suspended}` });
    chrome.action.setBadgeBackgroundColor({ color: '#4CAF50' });
  } catch (error) {
    console.error('Error updating badge:', error);
  }
}

// Mesaje de la popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getStats') {
    chrome.storage.local.get(['stats', 'suspendTime', 'excludedSites'], (result) => {
      sendResponse(result);
    });
    return true;
  }
  
  if (request.action === 'updateSettings') {
    chrome.storage.local.set(request.settings, () => {
      sendResponse({ success: true });
    });
    return true;
  }
  
  if (request.action === 'wakeAllTabs') {
    chrome.tabs.query({}).then((tabs) => {
      tabs.forEach(tab => {
        chrome.tabs.reload(tab.id);
      });
      sendResponse({ success: true });
    });
    return true;
  }
  
  if (request.action === 'suspendAll') {
    checkAndSuspendTabs();
    sendResponse({ success: true });
    return true;
  }
});
