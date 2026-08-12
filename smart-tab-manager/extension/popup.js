// Smart Tab Manager - Popup Script

document.addEventListener('DOMContentLoaded', async () => {
  // Încarcă setările și statisticile
  await loadSettings();
  await loadStats();
  await loadExcludedSites();
  
  // Event listeners
  document.getElementById('saveSettings').addEventListener('click', saveSettings);
  document.getElementById('addExcluded').addEventListener('click', addExcludedSite);
  document.getElementById('wakeAll').addEventListener('click', wakeAllTabs);
  document.getElementById('suspendAll').addEventListener('click', suspendAllTabs);
  document.getElementById('resetStats').addEventListener('click', resetStats);
  
  // Enter key pentru adăugare site exclus
  document.getElementById('newExcludedSite').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      addExcludedSite();
    }
  });
});

// Încarcă setările din storage
async function loadSettings() {
  const result = await chrome.storage.local.get(['suspendTime']);
  document.getElementById('suspendTime').value = result.suspendTime || 10;
}

// Salvează setările
async function saveSettings() {
  const suspendTime = parseInt(document.getElementById('suspendTime').value);
  
  if (suspendTime < 1 || suspendTime > 60) {
    alert('Timpul de suspendare trebuie să fie între 1 și 60 de minute');
    return;
  }
  
  await chrome.storage.local.set({ suspendTime });
  
  const btn = document.getElementById('saveSettings');
  const originalText = btn.textContent;
  btn.textContent = '✓ Salvat!';
  btn.style.background = '#27ae60';
  
  setTimeout(() => {
    btn.textContent = originalText;
    btn.style.background = '';
  }, 2000);
}

// Încarcă statisticile
async function loadStats() {
  try {
    const [stats, tabs] = await Promise.all([
      chrome.storage.local.get(['stats']),
      chrome.tabs.query({})
    ]);
    
    const s = stats.stats || { totalSuspended: 0, memorySaved: 0 };
    const total = tabs.length;
    const suspended = s.totalSuspended || 0;
    const active = total - suspended;
    
    document.getElementById('totalTabs').textContent = total;
    document.getElementById('suspendedTabs').textContent = suspended;
    document.getElementById('activeTabs').textContent = active;
    document.getElementById('memorySaved').textContent = s.memorySaved || 0;
  } catch (error) {
    console.error('Error loading stats:', error);
  }
}

// Încarcă lista de site-uri excluse
async function loadExcludedSites() {
  const result = await chrome.storage.local.get(['excludedSites']);
  const excludedSites = result.excludedSites || [];
  
  const listContainer = document.getElementById('excludedList');
  listContainer.innerHTML = '';
  
  if (excludedSites.length === 0) {
    listContainer.innerHTML = '<p style="color: #999; font-size: 13px;">Nu există site-uri excluse</p>';
    return;
  }
  
  excludedSites.forEach(site => {
    const item = document.createElement('div');
    item.className = 'excluded-item';
    item.innerHTML = `
      <span>${site}</span>
      <button onclick="removeExcludedSite('${site}')">✕</button>
    `;
    listContainer.appendChild(item);
  });
}

// Adaugă un site exclus
async function addExcludedSite() {
  const input = document.getElementById('newExcludedSite');
  const site = input.value.trim().toLowerCase();
  
  if (!site) {
    alert('Introdu un nume de site valid');
    return;
  }
  
  const result = await chrome.storage.local.get(['excludedSites']);
  const excludedSites = result.excludedSites || [];
  
  if (excludedSites.includes(site)) {
    alert('Acest site este deja în lista de excluderi');
    return;
  }
  
  excludedSites.push(site);
  await chrome.storage.local.set({ excludedSites });
  
  input.value = '';
  await loadExcludedSites();
}

// Elimină un site exclus (funcție globală)
window.removeExcludedSite = async function(site) {
  const result = await chrome.storage.local.get(['excludedSites']);
  const excludedSites = result.excludedSites || [];
  
  const updated = excludedSites.filter(s => s !== site);
  await chrome.storage.local.set({ excludedSites: updated });
  
  await loadExcludedSites();
};

// Reactivează toate tab-urile
async function wakeAllTabs() {
  const btn = document.getElementById('wakeAll');
  btn.textContent = 'Se reactivează...';
  
  await chrome.runtime.sendMessage({ action: 'wakeAllTabs' });
  
  btn.textContent = '✓ Reactivate!';
  setTimeout(() => {
    btn.textContent = 'Reactivează Toate Tab-urile';
    loadStats();
  }, 1000);
}

// Suspendă toate tab-urile (manual)
async function suspendAllTabs() {
  if (!confirm('Ești sigur că vrei să suspendezi toate tab-urile inactive?')) {
    return;
  }
  
  const btn = document.getElementById('suspendAll');
  btn.textContent = 'Se suspendă...';
  
  await chrome.runtime.sendMessage({ action: 'suspendAll' });
  
  btn.textContent = '✓ Suspendate!';
  setTimeout(() => {
    btn.textContent = 'Suspendă Toate (Manual)';
    loadStats();
  }, 1000);
}

// Resetează statisticile
async function resetStats() {
  if (!confirm('Ești sigur că vrei să resetezi statisticile?')) {
    return;
  }
  
  await chrome.storage.local.set({
    stats: {
      totalSuspended: 0,
      totalActive: 0,
      memorySaved: 0,
      lastReset: Date.now()
    }
  });
  
  await loadStats();
  alert('Statisticile au fost resetate!');
}
