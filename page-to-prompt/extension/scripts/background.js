/**
 * Background service worker - Gestionează comunicarea cu backend-ul AI
 */

// URL-ul backend-ului (se va configura din settings)
const BACKEND_URL = 'http://localhost:3001';

// Cache pentru prompt-uri
let promptCache = new Map();

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  handleMessages(request, sender, sendResponse);
  return true;
});

async function handleMessages(request, sender, sendResponse) {
  switch (request.action) {
    case 'extractFromTab':
      await extractContentFromTab(request.tabId, request.options);
      sendResponse({ success: true });
      break;
      
    case 'processWithAI':
      await processContentWithAI(request.content, request.customInstructions);
      sendResponse({ success: true });
      break;
      
    case 'getAPIKey':
      getAPIKey().then(key => sendResponse({ apiKey: key }));
      break;
      
    case 'saveSettings':
      await saveSettings(request.settings);
      sendResponse({ success: true });
      break;
      
    case 'getSettings':
      const settings = await getSettings();
      sendResponse({ settings });
      break;
      
    default:
      sendResponse({ success: false, error: 'Acțiune necunoscută' });
  }
}

// Extrage conținutul dintr-un tab specific
async function extractContentFromTab(tabId, options = {}) {
  try {
    const response = await chrome.tabs.sendMessage(tabId, {
      action: 'extractContent',
      options
    });
    
    if (response.success) {
      // Salvează în storage pentru a fi accesat de popup
      await chrome.storage.local.set({
        lastExtractedContent: response.content
      });
      return response.content;
    } else {
      throw new Error(response.error);
    }
  } catch (error) {
    console.error('Eroare la extragerea conținutului:', error);
    throw error;
  }
}

// Procesează conținutul cu AI prin backend
async function processContentWithAI(content, customInstructions = '') {
  try {
    const settings = await getSettings();
    
    if (!settings.apiKey) {
      throw new Error('Cheia API OpenAI nu este configurată');
    }
    
    const response = await fetch(`${BACKEND_URL}/api/ai/process`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${settings.apiKey}`
      },
      body: JSON.stringify({
        content,
        customInstructions,
        model: settings.model || 'gpt-4o-mini'
      })
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Eroare la procesarea AI');
    }
    
    const result = await response.json();
    
    // Salvează rezultatul în cache
    const cacheKey = generateCacheKey(content, customInstructions);
    promptCache.set(cacheKey, {
      ...result,
      timestamp: Date.now()
    });
    
    // Păstrează doar ultimele 50 de rezultate în cache
    if (promptCache.size > 50) {
      const firstKey = promptCache.keys().next().value;
      promptCache.delete(firstKey);
    }
    
    return result;
  } catch (error) {
    console.error('Eroare la procesarea AI:', error);
    throw error;
  }
}

// Obține cheia API din storage
async function getAPIKey() {
  const result = await chrome.storage.sync.get(['apiKey']);
  return result.apiKey || '';
}

// Obține setările din storage
async function getSettings() {
  const result = await chrome.storage.sync.get([
    'apiKey',
    'model',
    'backendUrl',
    'autoFormat',
    'includeLinks',
    'includeImages'
  ]);
  
  return {
    apiKey: result.apiKey || '',
    model: result.model || 'gpt-4o-mini',
    backendUrl: result.backendUrl || BACKEND_URL,
    autoFormat: result.autoFormat ?? true,
    includeLinks: result.includeLinks ?? false,
    includeImages: result.includeImages ?? false
  };
}

// Salvează setările în storage
async function saveSettings(settings) {
  await chrome.storage.sync.set(settings);
}

// Generează o cheie unică pentru cache
function generateCacheKey(content, instructions) {
  const str = JSON.stringify({ content, instructions });
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return hash.toString(36);
}

// Curăță cache-ul vechi (mai vechi de 1 oră)
setInterval(() => {
  const oneHourAgo = Date.now() - (60 * 60 * 1000);
  for (const [key, value] of promptCache.entries()) {
    if (value.timestamp < oneHourAgo) {
      promptCache.delete(key);
    }
  }
}, 15 * 60 * 1000); // Rulează la fiecare 15 minute

console.log('Page to AI Prompt - Background service worker loaded');
