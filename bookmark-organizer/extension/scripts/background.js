// Bookmark Organizer Pro - Background Service Worker
// Gestionează sincronizarea bookmark-urilor și comunicarea cu backend-ul

const BACKEND_URL = 'http://localhost:3000';

// Inițializare extensie
chrome.runtime.onInstalled.addListener(async () => {
  console.log('Bookmark Organizer Pro instalat');
  await initializeStorage();
});

// Inițializează storage-ul local
async function initializeStorage() {
  const defaultSettings = {
    syncEnabled: true,
    autoOrganize: false,
    smartFolders: true,
    lastSync: null,
    userId: generateUserId()
  };
  
  await chrome.storage.local.set({ settings: defaultSettings });
  console.log('Storage inițializat', defaultSettings);
}

// Generează ID utilizator unic
function generateUserId() {
  return 'user_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now();
}

// Mesaje de la popup sau alte părți ale extensiei
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  handleMessage(request, sender, sendResponse);
  return true; // Pentru răspunsuri asincrone
});

async function handleMessage(request, sender, sendResponse) {
  try {
    switch (request.action) {
      case 'getBookmarks':
        const bookmarks = await getAllBookmarks();
        sendResponse({ success: true, data: bookmarks });
        break;
        
      case 'syncBookmarks':
        await syncBookmarksWithBackend();
        sendResponse({ success: true, message: 'Sincronizare completă' });
        break;
        
      case 'addTag':
        await addTagToBookmark(request.bookmarkId, request.tag);
        sendResponse({ success: true, message: 'Etichetă adăugată' });
        break;
        
      case 'removeTag':
        await removeTagFromBookmark(request.bookmarkId, request.tag);
        sendResponse({ success: true, message: 'Etichetă eliminată' });
        break;
        
      case 'searchBookmarks':
        const results = await searchBookmarks(request.query);
        sendResponse({ success: true, data: results });
        break;
        
      case 'organizeBookmarks':
        await organizeBookmarksSmart();
        sendResponse({ success: true, message: 'Organizare completă' });
        break;
        
      case 'getSettings':
        const result = await chrome.storage.local.get('settings');
        sendResponse({ success: true, data: result.settings });
        break;
        
      case 'saveSettings':
        await chrome.storage.local.set({ settings: request.settings });
        sendResponse({ success: true, message: 'Setări salvate' });
        break;
        
      case 'getTags':
        const tags = await getAllTags();
        sendResponse({ success: true, data: tags });
        break;
        
      default:
        sendResponse({ success: false, error: 'Acțiune necunoscută' });
    }
  } catch (error) {
    console.error('Eroare în handleMessage:', error);
    sendResponse({ success: false, error: error.message });
  }
}

// Obține toate bookmark-urile
async function getAllBookmarks() {
  const tree = await chrome.bookmarks.getTree();
  return flattenBookmarks(tree[0]);
}

// Transformă arborele de bookmark-uri într-o listă plată
function flattenBookmarks(node, bookmarks = []) {
  if (node.children) {
    for (const child of node.children) {
      if (child.url) {
        bookmarks.push({
          id: child.id,
          title: child.title,
          url: child.url,
          dateAdded: child.dateAdded,
          dateGroupModified: child.dateGroupModified,
          parentId: child.parentId
        });
      }
      flattenBookmarks(child, bookmarks);
    }
  }
  return bookmarks;
}

// Sincronizează bookmark-urile cu backend-ul
async function syncBookmarksWithBackend() {
  const settings = await chrome.storage.local.get('settings');
  if (!settings.settings?.syncEnabled) {
    console.log('Sincronizarea este dezactivată');
    return;
  }
  
  const bookmarks = await getAllBookmarks();
  const tags = await getAllTags();
  
  try {
    const response = await fetch(`${BACKEND_URL}/api/bookmarks/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: settings.settings.userId,
        bookmarks: bookmarks,
        tags: tags,
        timestamp: Date.now()
      })
    });
    
    if (response.ok) {
      await chrome.storage.local.set({ 
        lastSync: new Date().toISOString() 
      });
      console.log('Sincronizare reușită');
    }
  } catch (error) {
    console.error('Eroare la sincronizare:', error);
  }
}

// Adaugă etichetă unui bookmark
async function addTagToBookmark(bookmarkId, tag) {
  const key = `tags_${bookmarkId}`;
  const result = await chrome.storage.local.get(key);
  const tags = result[key] || [];
  
  if (!tags.includes(tag)) {
    tags.push(tag);
    await chrome.storage.local.set({ [key]: tags });
  }
  
  // Salvează și în backend
  await saveTagToBackend(bookmarkId, tag);
}

// Elimină etichetă de la un bookmark
async function removeTagFromBookmark(bookmarkId, tag) {
  const key = `tags_${bookmarkId}`;
  const result = await chrome.storage.local.get(key);
  const tags = result[key] || [];
  
  const index = tags.indexOf(tag);
  if (index > -1) {
    tags.splice(index, 1);
    await chrome.storage.local.set({ [key]: tags });
  }
  
  // Elimină și din backend
  await removeTagFromBackend(bookmarkId, tag);
}

// Obține toate etichetele
async function getAllTags() {
  const all = await chrome.storage.local.get(null);
  const tags = new Set();
  
  for (const [key, value] of Object.entries(all)) {
    if (key.startsWith('tags_') && Array.isArray(value)) {
      value.forEach(tag => tags.add(tag));
    }
  }
  
  return Array.from(tags);
}

// Caută în bookmark-uri
async function searchBookmarks(query) {
  const bookmarks = await getAllBookmarks();
  const lowerQuery = query.toLowerCase();
  
  const results = bookmarks.filter(bm => {
    const titleMatch = bm.title.toLowerCase().includes(lowerQuery);
    const urlMatch = bm.url.toLowerCase().includes(lowerQuery);
    return titleMatch || urlMatch;
  });
  
  // Adaugă etichetele la rezultate
  const enrichedResults = await Promise.all(
    results.map(async (bm) => {
      const key = `tags_${bm.id}`;
      const result = await chrome.storage.local.get(key);
      return { ...bm, tags: result[key] || [] };
    })
  );
  
  return enrichedResults;
}

// Organizează bookmark-urile în foldere inteligente
async function organizeBookmarksSmart() {
  const bookmarks = await getAllBookmarks();
  
  // Creează foldere inteligente pe baza subiectelor
  const categories = {
    'Social Media': ['facebook', 'twitter', 'instagram', 'linkedin', 'tiktok'],
    'Știri': ['news', 'stiri', 'media', 'blog'],
    'Shopping': ['shop', 'store', 'amazon', 'ebay', 'olx'],
    'Video': ['youtube', 'vimeo', 'netflix', 'twitch'],
    'Muzică': ['spotify', 'soundcloud', 'music'],
    'Dezvoltare': ['github', 'stackoverflow', 'dev', 'code'],
    'Documente': ['docs', 'drive', 'pdf', 'notion']
  };
  
  // Obține folderul root pentru bookmark-uri
  const roots = await chrome.bookmarks.getTree();
  const bookmarksBar = roots[0].children.find(c => c.id === '1') || roots[0];
  
  // Creează sau obține folderul principal "Smart Folders"
  let smartFolder = await findOrCreateFolder(bookmarksBar.id, '📁 Smart Folders');
  
  for (const [category, keywords] of Object.entries(categories)) {
    const categoryFolder = await findOrCreateFolder(smartFolder.id, category);
    
    // Mută bookmark-urile relevante în folderul categoriei
    for (const bm of bookmarks) {
      const shouldMove = keywords.some(kw => 
        bm.url.toLowerCase().includes(kw) || bm.title.toLowerCase().includes(kw)
      );
      
      if (shouldMove && bm.parentId !== categoryFolder.id) {
        try {
          await chrome.bookmarks.move(bm.id, { parentId: categoryFolder.id });
        } catch (e) {
          console.log(`Nu s-a putut muta ${bm.title}:`, e.message);
        }
      }
    }
  }
  
  // Organizează după dată (foldere lunare)
  const dateFolder = await findOrCreateFolder(smartFolder.id, '📅 DupData');
  await organizeByDate(bookmarks, dateFolder.id);
}

// Găsește sau creează un folder
async function findOrCreateFolder(parentId, title) {
  const children = await chrome.bookmarks.getChildren(parentId);
  const existing = children.find(c => c.title === title && !c.url);
  
  if (existing) {
    return existing;
  }
  
  return await chrome.bookmarks.create({
    parentId: parentId,
    title: title
  });
}

// Organizează bookmark-urile după dată
async function organizeByDate(bookmarks, parentFolderId) {
  const dateGroups = {};
  
  bookmarks.forEach(bm => {
    const date = new Date(bm.dateAdded);
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    
    if (!dateGroups[monthKey]) {
      dateGroups[monthKey] = [];
    }
    dateGroups[monthKey].push(bm);
  });
  
  for (const [monthKey, bms] of Object.entries(dateGroups)) {
    const [year, month] = monthKey.split('-');
    const folderTitle = `${year}.${month}`;
    const folder = await findOrCreateFolder(parentFolderId, folderTitle);
    
    for (const bm of bms) {
      try {
        await chrome.bookmarks.move(bm.id, { parentId: folder.id });
      } catch (e) {
        console.log(`Nu s-a putut muta ${bm.title}:`, e.message);
      }
    }
  }
}

// Funcții helper pentru comunicare cu backend-ul
async function saveTagToBackend(bookmarkId, tag) {
  try {
    const settings = await chrome.storage.local.get('settings');
    await fetch(`${BACKEND_URL}/api/bookmarks/tags`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: settings.settings.userId,
        bookmarkId,
        tag
      })
    });
  } catch (error) {
    console.error('Eroare la salvarea etichetei în backend:', error);
  }
}

async function removeTagFromBackend(bookmarkId, tag) {
  try {
    const settings = await chrome.storage.local.get('settings');
    await fetch(`${BACKEND_URL}/api/bookmarks/tags`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: settings.settings.userId,
        bookmarkId,
        tag
      })
    });
  } catch (error) {
    console.error('Eroare la eliminarea etichetei din backend:', error);
  }
}

// Sincronizare periodică (la fiecare 5 minute)
chrome.alarms?.create('syncBookmarks', { periodInMinutes: 5 });

chrome.alarms?.onAlarm.addListener(async (alarm) => {
  if (alarm.name === 'syncBookmarks') {
    await syncBookmarksWithBackend();
  }
});

console.log('Background service worker încărcat');
