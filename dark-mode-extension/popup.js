// Popup script pentru interfața utilizatorului

let darkModeEnabled = false;
let excludedSites = [];

// Elemente DOM
const darkModeToggle = document.getElementById('darkModeToggle');
const exclusionsList = document.getElementById('exclusionsList');
const newExclusionInput = document.getElementById('newExclusion');
const addExclusionBtn = document.getElementById('addExclusionBtn');
const addCurrentSiteBtn = document.getElementById('addCurrentSite');
const statusMessage = document.getElementById('statusMessage');

// Inițializare
async function init() {
  try {
    // Obține setările din storage
    const response = await chrome.runtime.sendMessage({ action: 'getSettings' });
    darkModeEnabled = response.darkModeEnabled;
    excludedSites = response.excludedSites || [];
    
    // Actualizează UI
    darkModeToggle.checked = darkModeEnabled;
    renderExclusionsList();
    
    // Verifică dacă suntem pe un site valid
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab && tab.url && (tab.url.startsWith('http://') || tab.url.startsWith('https://'))) {
      addCurrentSiteBtn.disabled = false;
    } else {
      addCurrentSiteBtn.disabled = true;
    }
  } catch (error) {
    console.error('Eroare la inițializare:', error);
    showStatus('Eroare la încărcarea setărilor', 'error');
  }
}

// Renderizează lista de excepții
function renderExclusionsList() {
  if (excludedSites.length === 0) {
    exclusionsList.innerHTML = '<div class="empty-message">Nu există site-uri în lista de excepții</div>';
    return;
  }
  
  exclusionsList.innerHTML = excludedSites.map(site => `
    <div class="exclusion-item" data-site="${site}">
      <span class="exclusion-site">${site}</span>
      <button class="remove-btn" onclick="removeExclusion('${site}')">Elimină</button>
    </div>
  `).join('');
}

// Toggle dark mode
darkModeToggle.addEventListener('change', async (e) => {
  const newStatus = e.target.checked;
  
  try {
    await chrome.storage.local.set({ darkModeEnabled: newStatus });
    
    // Trimite mesaj la toate tab-urile active
    const tabs = await chrome.tabs.query({});
    for (const tab of tabs) {
      try {
        await chrome.tabs.sendMessage(tab.id, {
          action: 'toggleDarkMode',
          enabled: newStatus
        });
      } catch (error) {
        // Ignoră tab-urile care nu au content script
      }
    }
    
    showStatus(newStatus ? 'Modul întunecat activat' : 'Modul întunecat dezactivat', 'success');
  } catch (error) {
    console.error('Eroare la toggle:', error);
    showStatus('Eroare la schimbarea setării', 'error');
    darkModeToggle.checked = !newStatus;
  }
});

// Adaugă site-ul curent la excepții
addCurrentSiteBtn.addEventListener('click', async () => {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    if (!tab || !tab.url) {
      showStatus('Nu se poate obține URL-ul site-ului curent', 'error');
      return;
    }
    
    const url = new URL(tab.url);
    const hostname = url.hostname;
    
    if (!hostname) {
      showStatus('URL invalid', 'error');
      return;
    }
    
    // Trimite mesaj la content script pentru a adăuga excluderea
    const response = await chrome.tabs.sendMessage(tab.id, {
      action: 'addExclusion'
    });
    
    if (response.status === 'success') {
      excludedSites = response.excludedSites;
      renderExclusionsList();
      showStatus(`${hostname} adăugat la excepții`, 'success');
    } else if (response.status === 'already_excluded') {
      showStatus(`${hostname} este deja în lista de excepții`, 'error');
    } else {
      // Dacă nu putem comunica cu content script, adăugăm direct
      if (!excludedSites.includes(hostname)) {
        excludedSites.push(hostname);
        await chrome.storage.local.set({ excludedSites });
        renderExclusionsList();
        
        // Notifică background să actualizeze toate tab-urile
        await chrome.runtime.sendMessage({
          action: 'broadcastToTabs',
          message: {
            action: 'updateSettings',
            enabled: darkModeEnabled,
            excludedSites
          }
        });
        
        showStatus(`${hostname} adăugat la excepții`, 'success');
      }
    }
  } catch (error) {
    console.error('Eroare la adăugarea site-ului curent:', error);
    showStatus('Eroare la adăugarea site-ului', 'error');
  }
});

// Adaugă o nouă excludere manuală
addExclusionBtn.addEventListener('click', async () => {
  const site = newExclusionInput.value.trim();
  
  if (!site) {
    showStatus('Introdu un nume de site valid', 'error');
    return;
  }
  
  // Normalizează input-ul (elimină http/https și path)
  const cleanSite = site.replace(/^https?:\/\//, '').replace(/\/.*$/, '');
  
  if (excludedSites.includes(cleanSite)) {
    showStatus(`${cleanSite} este deja în lista de excepții`, 'error');
    return;
  }
  
  try {
    excludedSites.push(cleanSite);
    await chrome.storage.local.set({ excludedSites });
    
    renderExclusionsList();
    newExclusionInput.value = '';
    
    // Notifică background să actualizeze toate tab-urile
    await chrome.runtime.sendMessage({
      action: 'broadcastToTabs',
      message: {
        action: 'updateSettings',
        enabled: darkModeEnabled,
        excludedSites
      }
    });
    
    showStatus(`${cleanSite} adăugat la excepții`, 'success');
  } catch (error) {
    console.error('Eroare la adăugarea excluderii:', error);
    showStatus('Eroare la adăugarea excluderii', 'error');
  }
});

// Elimină o excludere (funcție globală pentru a fi accesibilă din HTML)
window.removeExclusion = async (site) => {
  try {
    const index = excludedSites.indexOf(site);
    if (index > -1) {
      excludedSites.splice(index, 1);
      await chrome.storage.local.set({ excludedSites });
      
      renderExclusionsList();
      
      // Notifică background să actualizeze toate tab-urile
      await chrome.runtime.sendMessage({
        action: 'broadcastToTabs',
        message: {
          action: 'updateSettings',
          enabled: darkModeEnabled,
          excludedSites
        }
      });
      
      showStatus(`${site} eliminat din excepții`, 'success');
    }
  } catch (error) {
    console.error('Eroare la eliminarea excluderii:', error);
    showStatus('Eroare la eliminarea excluderii', 'error');
  }
};

// Afișează un mesaj de status
function showStatus(message, type) {
  statusMessage.textContent = message;
  statusMessage.className = `status-message ${type}`;
  
  setTimeout(() => {
    statusMessage.className = 'status-message';
  }, 3000);
}

// Permite apăsarea Enter pentru a adăuga o excludere
newExclusionInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    addExclusionBtn.click();
  }
});

// Inițializează la încărcare
init();
