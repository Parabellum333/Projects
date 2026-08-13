// Focus Mode - Popup Script
// Gestionează interacțiunea cu utilizatorul și salvează preferințele

document.addEventListener('DOMContentLoaded', () => {
  const focusToggle = document.getElementById('focusToggle');
  const excludeSelect = document.getElementById('excludeSelect');
  const addExcludeBtn = document.getElementById('addExcludeBtn');
  const excludedListEl = document.getElementById('excludedList');
  
  const twitterStatus = document.getElementById('twitterStatus');
  const facebookStatus = document.getElementById('facebookStatus');
  const youtubeStatus = document.getElementById('youtubeStatus');

  const sites = {
    twitter: { name: 'Twitter / X', el: twitterStatus },
    facebook: { name: 'Facebook', el: facebookStatus },
    youtube: { name: 'YouTube', el: youtubeStatus }
  };

  // Încarcă setările din chrome.storage
  function loadSettings() {
    chrome.storage.sync.get(['enabled', 'excludedSites'], (settings) => {
      // Setează starea toggle-ului
      focusToggle.checked = settings.enabled !== false;

      // Setează excluderile
      const excludedSites = settings.excludedSites || [];
      
      // Actualizează statusul fiecărui site
      Object.keys(sites).forEach(siteKey => {
        const site = sites[siteKey];
        if (excludedSites.includes(siteKey)) {
          site.el.textContent = 'Exclus';
          site.el.classList.add('excluded');
        } else {
          site.el.textContent = 'Activ';
          site.el.classList.remove('excluded');
        }
      });

      // Afișează lista de excluderi
      renderExcludedList(excludedSites);
    });
  }

  // Randelizează lista de site-uri excluse
  function renderExcludedList(excludedSites) {
    if (excludedSites.length === 0) {
      excludedListEl.innerHTML = '<p style="font-size: 12px; color: #95a5a6; margin-top: 10px;">Niciun site exclus</p>';
      return;
    }

    let html = '<div style="margin-top: 10px;">';
    excludedSites.forEach(siteKey => {
      const site = sites[siteKey];
      if (site) {
        html += `
          <div style="display: flex; justify-content: space-between; align-items: center; padding: 8px 0; border-bottom: 1px solid #f5f5f5;">
            <span style="font-size: 12px; color: #555;">${site.name}</span>
            <button class="remove-exclude" data-site="${siteKey}" style="background: none; border: none; color: #e74c3c; cursor: pointer; font-size: 18px; line-height: 1;">&times;</button>
          </div>
        `;
      }
    });
    html += '</div>';
    excludedListEl.innerHTML = html;

    // Adaugă event listeners pentru butoanele de ștergere
    document.querySelectorAll('.remove-exclude').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const siteKey = e.target.getAttribute('data-site');
        removeExclusion(siteKey);
      });
    });
  }

  // Salvează setarea enabled
  function saveEnabledState(enabled) {
    chrome.storage.sync.set({ enabled }, () => {
      // Trimite mesaj la content script pentru toate tab-urile active
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]) {
          chrome.tabs.sendMessage(tabs[0].id, {
            action: 'toggleFocusMode',
            enabled: enabled,
            excludedSites: getCurrentExcludedSites()
          });
        }
      });
    });
  }

  // Obține lista curentă de excluderi
  function getCurrentExcludedSites() {
    return new Promise((resolve) => {
      chrome.storage.sync.get(['excludedSites'], (settings) => {
        resolve(settings.excludedSites || []);
      });
    });
  }

  // Adaugă un site la excluderi
  async function addExclusion(siteKey) {
    const excludedSites = await getCurrentExcludedSites();
    if (!excludedSites.includes(siteKey)) {
      excludedSites.push(siteKey);
      chrome.storage.sync.set({ excludedSites }, () => {
        loadSettings();
        notifyContentScripts();
      });
    }
  }

  // Elimină un site din excluderi
  function removeExclusion(siteKey) {
    chrome.storage.sync.get(['excludedSites'], (settings) => {
      let excludedSites = settings.excludedSites || [];
      excludedSites = excludedSites.filter(s => s !== siteKey);
      chrome.storage.sync.set({ excludedSites }, () => {
        loadSettings();
        notifyContentScripts();
      });
    });
  }

  // Notifică content scripts despre schimbări
  function notifyContentScripts() {
    chrome.storage.sync.get(['enabled', 'excludedSites'], (settings) => {
      chrome.tabs.query({}, (tabs) => {
        tabs.forEach(tab => {
          try {
            chrome.tabs.sendMessage(tab.id, {
              action: 'updateSettings',
              settings: {
                enabled: settings.enabled !== false,
                excludedSites: settings.excludedSites || []
              }
            });
          } catch (e) {
            // Tab-ul nu are content script activ, ignorăm
          }
        });
      });
    });
  }

  // Event listener pentru toggle
  focusToggle.addEventListener('change', (e) => {
    saveEnabledState(e.target.checked);
  });

  // Event listener pentru adăugare excludere
  addExcludeBtn.addEventListener('click', () => {
    const siteKey = excludeSelect.value;
    if (siteKey) {
      addExclusion(siteKey);
      excludeSelect.value = '';
    }
  });

  // Încarcă setările inițiale
  loadSettings();
});
