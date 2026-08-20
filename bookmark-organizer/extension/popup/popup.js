// Bookmark Organizer Pro - Popup Script
// Gestionează interfața și interacțiunile cu utilizatorul

document.addEventListener('DOMContentLoaded', async () => {
  await loadBookmarks();
  await loadSettings();
  setupEventListeners();
});

// Încarcă și afișează bookmark-urile
async function loadBookmarks() {
  try {
    const response = await chrome.runtime.sendMessage({ action: 'getBookmarks' });
    
    if (response.success) {
      const bookmarks = response.data;
      displayBookmarks(bookmarks.slice(0, 10)); // Primele 10
      updateStats(bookmarks);
    }
  } catch (error) {
    console.error('Eroare la încărcarea bookmark-urilor:', error);
    document.getElementById('bookmarksList').innerHTML = 
      '<div class="loading">Eroare la încărcare</div>';
  }
}

// Afișează bookmark-urile în listă
async function displayBookmarks(bookmarks) {
  const container = document.getElementById('bookmarksList');
  
  if (bookmarks.length === 0) {
    container.innerHTML = '<div class="loading">Nu există bookmark-uri</div>';
    return;
  }
  
  let html = '';
  
  for (const bm of bookmarks) {
    // Obține etichetele pentru acest bookmark
    const tagsKey = `tags_${bm.id}`;
    const tagsResult = await chrome.storage.local.get(tagsKey);
    const tags = tagsResult[tagsKey] || [];
    
    html += `
      <div class="bookmark-item" data-id="${bm.id}">
        <div class="bookmark-title">${escapeHtml(bm.title)}</div>
        <div class="bookmark-url">${escapeHtml(bm.url)}</div>
        <div class="tags-container">
          ${tags.map(tag => `
            <span class="tag">
              ${escapeHtml(tag)}
              <span class="tag-remove" onclick="removeTag('${bm.id}', '${escapeHtml(tag)}')">×</span>
            </span>
          `).join('')}
        </div>
        <input type="text" class="add-tag-input" placeholder="+ Adaugă etichetă" 
               onkeypress="handleTagInput(event, '${bm.id}')">
      </div>
    `;
  }
  
  container.innerHTML = html;
}

// Actualizează statisticile
async function updateStats(bookmarks) {
  document.getElementById('totalBookmarks').textContent = bookmarks.length;
  
  // Numără etichetele totale
  const tagsResponse = await chrome.runtime.sendMessage({ action: 'getTags' });
  const totalTags = tagsResponse.success ? tagsResponse.data.length : 0;
  document.getElementById('totalTags').textContent = totalTags;
  
  // Ultima sincronizare
  const settingsResult = await chrome.storage.local.get('lastSync');
  const lastSync = settingsResult.lastSync;
  
  if (lastSync) {
    const date = new Date(lastSync);
    const now = new Date();
    const diffMinutes = Math.floor((now - date) / 60000);
    
    if (diffMinutes < 1) {
      document.getElementById('lastSyncTime').textContent = 'Acum';
    } else if (diffMinutes < 60) {
      document.getElementById('lastSyncTime').textContent = `${diffMinutes}m`;
    } else {
      const hours = Math.floor(diffMinutes / 60);
      document.getElementById('lastSyncTime').textContent = `${hours}h`;
    }
  } else {
    document.getElementById('lastSyncTime').textContent = '-';
  }
}

// Încarcă setările
async function loadSettings() {
  try {
    const response = await chrome.runtime.sendMessage({ action: 'getSettings' });
    
    if (response.success && response.data) {
      const settings = response.data;
      document.getElementById('syncEnabled').checked = settings.syncEnabled !== false;
      document.getElementById('smartFolders').checked = settings.smartFolders !== false;
      document.getElementById('autoOrganize').checked = settings.autoOrganize || false;
    }
  } catch (error) {
    console.error('Eroare la încărcarea setărilor:', error);
  }
}

// Configurează event listeners
function setupEventListeners() {
  // Buton sincronizare
  document.getElementById('syncBtn').addEventListener('click', async () => {
    const btn = document.getElementById('syncBtn');
    btn.textContent = '⏳ Se sincronizează...';
    btn.disabled = true;
    
    try {
      const response = await chrome.runtime.sendMessage({ action: 'syncBookmarks' });
      
      if (response.success) {
        btn.textContent = '✅ Sincronizat!';
        document.getElementById('lastSyncMessage').textContent = 
          'Ultima sincronizare: ' + new Date().toLocaleTimeString('ro-RO');
        
        setTimeout(() => {
          btn.textContent = '🔄 Sincronizează acum';
          btn.disabled = false;
        }, 2000);
        
        await loadBookmarks();
      }
    } catch (error) {
      btn.textContent = '❌ Eroare sync';
      btn.disabled = false;
    }
  });
  
  // Buton organizare
  document.getElementById('organizeBtn').addEventListener('click', async () => {
    const btn = document.getElementById('organizeBtn');
    btn.textContent = '⏳ Se organizează...';
    btn.disabled = true;
    
    try {
      const response = await chrome.runtime.sendMessage({ action: 'organizeBookmarks' });
      
      if (response.success) {
        btn.textContent = '✅ Organizat!';
        setTimeout(() => {
          btn.textContent = '📁 Organizează inteligent';
          btn.disabled = false;
        }, 2000);
      }
    } catch (error) {
      btn.textContent = '❌ Eroare';
      btn.disabled = false;
    }
  });
  
  // Căutare
  let searchTimeout;
  document.getElementById('searchInput').addEventListener('input', (e) => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(async () => {
      const query = e.target.value.trim();
      
      if (query.length >= 2) {
        try {
          const response = await chrome.runtime.sendMessage({ 
            action: 'searchBookmarks', 
            query: query 
          });
          
          if (response.success) {
            displayBookmarks(response.data);
          }
        } catch (error) {
          console.error('Eroare la căutare:', error);
        }
      } else if (query.length === 0) {
        await loadBookmarks();
      }
    }, 300);
  });
  
  // Toggle setări
  document.getElementById('settingsToggle').addEventListener('click', () => {
    const panel = document.getElementById('settingsPanel');
    panel.style.display = panel.style.display === 'block' ? 'none' : 'block';
  });
  
  // Salvare setări
  ['syncEnabled', 'smartFolders', 'autoOrganize'].forEach(setting => {
    document.getElementById(setting).addEventListener('change', async () => {
      const settings = {
        syncEnabled: document.getElementById('syncEnabled').checked,
        smartFolders: document.getElementById('smartFolders').checked,
        autoOrganize: document.getElementById('autoOrganize').checked
      };
      
      await chrome.runtime.sendMessage({ 
        action: 'saveSettings', 
        settings: settings 
      });
    });
  });
}

// Adaugă etichetă unui bookmark
async function handleTagInput(event, bookmarkId) {
  if (event.key === 'Enter') {
    const input = event.target;
    const tag = input.value.trim();
    
    if (tag) {
      try {
        await chrome.runtime.sendMessage({ 
          action: 'addTag', 
          bookmarkId: bookmarkId, 
          tag: tag 
        });
        
        input.value = '';
        await loadBookmarks();
      } catch (error) {
        console.error('Eroare la adăugarea etichetei:', error);
      }
    }
  }
}

// Elimină etichetă de la un bookmark
async function removeTag(bookmarkId, tag) {
  try {
    await chrome.runtime.sendMessage({ 
      action: 'removeTag', 
      bookmarkId: bookmarkId, 
      tag: tag 
    });
    
    await loadBookmarks();
  } catch (error) {
    console.error('Eroare la eliminarea etichetei:', error);
  }
}

// Funcție helper pentru escaparea HTML
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Expune funcțiile global pentru a fi accesibile din HTML
window.removeTag = removeTag;
window.handleTagInput = handleTagInput;
