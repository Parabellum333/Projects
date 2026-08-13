/**
 * Popup script - Gestionează interfața și interacțiunile utilizatorului
 */

// Preset-uri pentru instrucțiuni
const INSTRUCTION_PRESETS = {
  summarize: 'Fă un rezumat concis al acestui conținut, evidențiind punctele principale.',
  extract: 'Extrage punctele cheie și informațiile importante din acest conținut.',
  analyze: 'Analizează acest conținut și oferă insights despre ton, structură și mesaj principal.',
  translate: 'Tradu acest conținut în engleză, păstrând sensul și tonul original.'
};

// Referințe DOM
const elements = {
  status: document.getElementById('status'),
  pageTitle: document.getElementById('pageTitle'),
  pageUrl: document.getElementById('pageUrl'),
  customInstructions: document.getElementById('customInstructions'),
  useAI: document.getElementById('useAI'),
  includeLinks: document.getElementById('includeLinks'),
  includeImages: document.getElementById('includeImages'),
  promptPreview: document.getElementById('promptPreview'),
  extractBtn: document.getElementById('extractBtn'),
  copyBtn: document.getElementById('copyBtn'),
  saveBtn: document.getElementById('saveBtn'),
  presetBtns: document.querySelectorAll('.preset-btn')
};

// State
let currentContent = null;
let currentPrompt = '';
let currentTabId = null;

// Inițializare
async function init() {
  await loadSettings();
  await getCurrentTabInfo();
  setupEventListeners();
  updateStatus('idle', 'Gata de extragere');
}

// Încarcă setările din storage
async function loadSettings() {
  try {
    const response = await chrome.runtime.sendMessage({ action: 'getSettings' });
    const settings = response.settings;
    
    if (settings.includeLinks) {
      elements.includeLinks.checked = true;
    }
    if (settings.includeImages) {
      elements.includeImages.checked = true;
    }
  } catch (error) {
    console.error('Eroare la încărcarea setărilor:', error);
  }
}

// Obține informații despre tab-ul curent
async function getCurrentTabInfo() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    currentTabId = tab.id;
    
    elements.pageTitle.textContent = tab.title || 'Necunoscut';
    elements.pageUrl.textContent = tab.url || 'Necunoscut';
  } catch (error) {
    console.error('Eroare la obținerea informațiilor tab:', error);
    elements.pageTitle.textContent = 'Eroare';
    elements.pageUrl.textContent = 'Necunoscut';
  }
}

// Setup event listeners
function setupEventListeners() {
  elements.extractBtn.addEventListener('click', handleExtract);
  elements.copyBtn.addEventListener('click', handleCopy);
  elements.saveBtn.addEventListener('click', handleSave);
  
  elements.presetBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const preset = btn.dataset.preset;
      if (INSTRUCTION_PRESETS[preset]) {
        elements.customInstructions.value = INSTRUCTION_PRESETS[preset];
      }
    });
  });
}

// Handler pentru extragere conținut
async function handleExtract() {
  try {
    updateStatus('loading', 'Se extrage conținutul...');
    disableButtons(true);
    
    const options = {
      includeLinks: elements.includeLinks.checked,
      includeImages: elements.includeImages.checked
    };
    
    // Trimite mesaj către content script
    const response = await chrome.tabs.sendMessage(currentTabId, {
      action: 'extractContent',
      options
    });
    
    if (response.success) {
      currentContent = response.content;
      
      // Formatează ca prompt
      const customInstructions = elements.customInstructions.value.trim();
      const formatResponse = await chrome.tabs.sendMessage(currentTabId, {
        action: 'formatPrompt',
        content: currentContent,
        customInstructions
      });
      
      if (formatResponse.success) {
        currentPrompt = formatResponse.prompt;
        displayPrompt(currentPrompt);
        enableActionButtons(true);
        updateStatus('success', 'Conținut extras cu succes!');
        
        // Dacă AI este activat, procesează cu backend-ul
        if (elements.useAI.checked) {
          await processWithAI(currentContent, customInstructions);
        }
      } else {
        throw new Error('Eroare la formatarea promptului');
      }
    } else {
      throw new Error(response.error || 'Eroare la extragerea conținutului');
    }
  } catch (error) {
    console.error('Eroare la extragere:', error);
    updateStatus('error', `Eroare: ${error.message}`);
  } finally {
    disableButtons(false);
  }
}

// Procesează conținutul cu AI
async function processWithAI(content, customInstructions) {
  try {
    updateStatus('loading', 'Se procesează cu AI...');
    
    const result = await chrome.runtime.sendMessage({
      action: 'processWithAI',
      content,
      customInstructions
    });
    
    if (result.success) {
      // Afișează rezultatul îmbunătățit de AI
      if (result.enhancedPrompt) {
        currentPrompt = result.enhancedPrompt;
        displayPrompt(currentPrompt);
      }
      updateStatus('success', 'Procesat cu AI cu succes!');
    }
  } catch (error) {
    console.error('Eroare la procesarea AI:', error);
    // Nu afișa eroare critică, doar loghează
    updateStatus('success', 'Conținut extras (AI indisponibil)');
  }
}

// Handler pentru copiere în clipboard
async function handleCopy() {
  try {
    if (!currentPrompt) return;
    
    await navigator.clipboard.writeText(currentPrompt);
    
    // Feedback vizual
    const originalText = elements.copyBtn.innerHTML;
    elements.copyBtn.innerHTML = '<span class="icon">✅</span> Copiat!';
    setTimeout(() => {
      elements.copyBtn.innerHTML = originalText;
    }, 2000);
    
    updateStatus('success', 'Copiat în clipboard!');
  } catch (error) {
    console.error('Eroare la copiere:', error);
    updateStatus('error', 'Eroare la copiere');
  }
}

// Handler pentru salvare locală
async function handleSave() {
  try {
    if (!currentPrompt) return;
    
    const blob = new Blob([currentPrompt], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `prompt-${new Date().toISOString().slice(0, 19)}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    updateStatus('success', 'Fișier salvat!');
  } catch (error) {
    console.error('Eroare la salvare:', error);
    updateStatus('error', 'Eroare la salvare');
  }
}

// Afișează promptul în preview
function displayPrompt(prompt) {
  elements.promptPreview.innerHTML = `<pre>${escapeHtml(prompt)}</pre>`;
}

// Actualizează statusul
function updateStatus(type, message) {
  elements.status.className = `status ${type}`;
  elements.status.textContent = message;
}

// Activează/dezactivează butoanele
function disableButtons(disabled) {
  elements.extractBtn.disabled = disabled;
}

function enableActionButtons(enabled) {
  elements.copyBtn.disabled = !enabled;
  elements.saveBtn.disabled = !enabled;
}

// Escape HTML pentru siguranță
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Inițializează la încărcare
init();
