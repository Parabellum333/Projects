// Content script pentru Grammar Checker Extension

let enabled = true;
let currentProvider = 'languagetool';
let currentLanguage = 'ro';
let debounceTimer = null;
let activeElement = null;
let errorMarkers = [];

// Inițializare la încărcarea paginii
document.addEventListener('DOMContentLoaded', () => {
  init();
});

// Inițializare imediată dacă DOM este deja încărcat
if (document.readyState === 'complete' || document.readyState === 'interactive') {
  init();
}

// Observer pentru elemente adăugate dinamic
const observer = new MutationObserver(() => {
  if (enabled) {
    attachToNewInputs();
  }
});

function init() {
  // Obține setările din storage
  chrome.runtime.sendMessage({ action: 'getSettings' }, (settings) => {
    if (settings) {
      currentProvider = settings.apiProvider || 'languagetool';
      currentLanguage = settings.language || 'ro';
    }
    attachToInputs();
  });
  
  // Observă modificări în DOM
  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
}

// Găsește și atașează event listeners la toate input-urile și textarea
function attachToInputs() {
  const inputs = document.querySelectorAll('textarea, input[type="text"], input[type="search"]');
  inputs.forEach(input => {
    if (!input.hasAttribute('data-grammar-checker')) {
      attachToInput(input);
    }
  });
}

// Atașează event listener la un input specific
function attachToInput(input) {
  input.setAttribute('data-grammar-checker', 'true');
  
  // Event listener pentru focus
  input.addEventListener('focus', () => {
    activeElement = input;
  });
  
  // Event listener pentru blur
  input.addEventListener('blur', () => {
    if (activeElement === input) {
      activeElement = null;
    }
  });
  
  // Event listener pentru input change cu debounce
  input.addEventListener('input', () => {
    if (!enabled) return;
    
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      checkGrammar(input);
    }, 1000); // Debounce de 1 secundă
  });
  
  // Verifică la click dreapta pentru a afișa sugestii
  input.addEventListener('contextmenu', (e) => {
    if (!enabled) return;
    
    const errors = getErrorsAtPosition(input, e.clientX, e.clientY);
    if (errors.length > 0) {
      e.preventDefault();
      showContextMenu(e, errors, input);
    }
  });
}

// Atașează la noi input-uri adăugate dinamic
function attachToNewInputs() {
  const inputs = document.querySelectorAll('textarea, input[type="text"], input[type="search"]');
  inputs.forEach(input => {
    if (!input.hasAttribute('data-grammar-checker')) {
      attachToInput(input);
    }
  });
}

// Verifică gramatica pentru un element
async function checkGrammar(element) {
  const text = element.value;
  if (!text || text.trim().length === 0) {
    clearMarkers(element);
    return;
  }
  
  try {
    const action = currentProvider === 'openai' ? 'checkGrammarOpenAI' : 'checkGrammar';
    const result = await chrome.runtime.sendMessage({
      action: action,
      text: text,
      language: currentLanguage
    });
    
    if (result.error) {
      console.error('Grammar check error:', result.error);
      showErrorNotification(result.error);
      return;
    }
    
    displayErrors(element, result.matches);
  } catch (error) {
    console.error('Error checking grammar:', error);
    showErrorNotification('Eroare la verificarea gramaticii');
  }
}

// Afișează erorile subliniate în input/textarea
function displayErrors(element, matches) {
  clearMarkers(element);
  
  if (!matches || matches.length === 0) {
    return;
  }
  
  // Pentru textarea și input-uri, folosim un overlay sau markeri vizuali
  const rect = element.getBoundingClientRect();
  
  matches.forEach((match, index) => {
    // Creează un marker pentru eroare
    const marker = document.createElement('div');
    marker.className = 'grammar-error-marker';
    marker.style.position = 'absolute';
    marker.style.pointerEvents = 'auto';
    marker.style.cursor = 'pointer';
    marker.style.backgroundColor = 'rgba(255, 0, 0, 0.3)';
    marker.style.borderBottom = '2px solid red';
    marker.title = match.message || 'Eroare gramaticală';
    marker.dataset.errorIndex = index;
    
    // Stochează informațiile despre eroare
    marker.dataset.offset = match.offset;
    marker.dataset.length = match.length;
    marker.dataset.replacements = JSON.stringify(match.replacements || []);
    marker.dataset.message = match.message || 'Eroare gramaticală';
    
    // Adaugă event listener pentru click
    marker.addEventListener('click', (e) => {
      e.stopPropagation();
      showCorrectionOptions(marker, element, match);
    });
    
    // Adaugă marker-ul într-un container special
    let container = document.getElementById('grammar-checker-overlay');
    if (!container) {
      container = document.createElement('div');
      container.id = 'grammar-checker-overlay';
      container.style.position = 'fixed';
      container.style.top = '0';
      container.style.left = '0';
      container.style.width = '100%';
      container.style.height = '100%';
      container.style.pointerEvents = 'none';
      container.style.zIndex = '999998';
      document.body.appendChild(container);
    }
    
    // Calculează poziția markerului
    const position = calculateMarkerPosition(element, match.offset, match.length);
    if (position) {
      marker.style.left = position.left + 'px';
      marker.style.top = position.top + 'px';
      marker.style.width = position.width + 'px';
      marker.style.height = position.height + 'px';
      container.appendChild(marker);
      errorMarkers.push(marker);
    }
  });
}

// Calculează poziția unui marker bazat pe offset-ul în text
function calculateMarkerPosition(element, offset, length) {
  const rect = element.getBoundingClientRect();
  const style = window.getComputedStyle(element);
  
  // Pentru input-uri simple
  if (element.tagName === 'INPUT') {
    const textBefore = element.value.substring(0, offset);
    const textError = element.value.substring(offset, offset + length);
    
    // Creează un element temporar pentru a măsura lățimea
    const measureSpan = document.createElement('span');
    measureSpan.style.cssText = `
      position: absolute;
      visibility: hidden;
      white-space: pre;
      font: ${style.font};
      padding: ${style.padding};
    `;
    measureSpan.textContent = textBefore;
    document.body.appendChild(measureSpan);
    
    const beforeWidth = measureSpan.offsetWidth;
    measureSpan.textContent = textError;
    const errorWidth = measureSpan.offsetWidth;
    document.body.removeChild(measureSpan);
    
    return {
      left: rect.left + parseInt(style.paddingLeft) + beforeWidth,
      top: rect.top,
      width: errorWidth,
      height: rect.height - parseInt(style.paddingTop) - parseInt(style.paddingBottom)
    };
  }
  
  // Pentru textarea (mai complex, necesită măsurarea liniilor)
  if (element.tagName === 'TEXTAREA') {
    return calculateTextareaPosition(element, offset, length);
  }
  
  return null;
}

// Calculează poziția pentru textarea
function calculateTextareaPosition(textarea, offset, length) {
  const style = window.getComputedStyle(textarea);
  const rect = textarea.getBoundingClientRect();
  const fontSize = parseInt(style.fontSize);
  const lineHeight = fontSize * 1.2;
  const paddingLeft = parseInt(style.paddingLeft);
  const paddingTop = parseInt(style.paddingTop);
  
  // Creează un canvas pentru a măsura textul
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  context.font = style.font;
  
  const text = textarea.value;
  const lines = text.split('\n');
  let currentOffset = 0;
  let startLine = 0;
  let endLine = 0;
  let startCol = 0;
  let endCol = 0;
  
  for (let i = 0; i < lines.length; i++) {
    const lineLength = lines[i].length + 1; // +1 pentru newline
    if (currentOffset + lineLength > offset) {
      startLine = i;
      startCol = offset - currentOffset;
      break;
    }
    currentOffset += lineLength;
  }
  
  currentOffset = 0;
  for (let i = 0; i < lines.length; i++) {
    const lineLength = lines[i].length + 1;
    if (currentOffset + lineLength >= offset + length) {
      endLine = i;
      endCol = offset + length - currentOffset;
      break;
    }
    currentOffset += lineLength;
  }
  
  // Măsoară lățimea coloanelor
  const startMeasure = context.measureText(lines[startLine].substring(0, startCol)).width;
  const errorText = lines[startLine].substring(startCol, endCol);
  const errorWidth = context.measureText(errorText).width;
  
  return {
    left: rect.left + paddingLeft + startMeasure,
    top: rect.top + paddingTop + (startLine * lineHeight),
    width: Math.max(errorWidth, 10),
    height: lineHeight
  };
}

// Obține erorile la o poziție specifică
function getErrorsAtPosition(element, x, y) {
  const errors = [];
  errorMarkers.forEach(marker => {
    const rect = marker.getBoundingClientRect();
    if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
      errors.push({
        offset: parseInt(marker.dataset.offset),
        length: parseInt(marker.dataset.length),
        replacements: JSON.parse(marker.dataset.replacements || '[]'),
        message: marker.dataset.message
      });
    }
  });
  return errors;
}

// Afișează meniul contextual cu sugestii
function showContextMenu(event, errors, element) {
  removeContextMenu();
  
  const menu = document.createElement('div');
  menu.className = 'grammar-context-menu';
  menu.style.cssText = `
    position: fixed;
    background: white;
    border: 1px solid #ccc;
    border-radius: 4px;
    box-shadow: 0 2px 10px rgba(0,0,0,0.2);
    padding: 8px 0;
    min-width: 200px;
    max-width: 300px;
    z-index: 999999;
    font-family: Arial, sans-serif;
    font-size: 14px;
  `;
  menu.style.left = event.clientX + 'px';
  menu.style.top = event.clientY + 'px';
  
  errors.forEach(error => {
    const errorDiv = document.createElement('div');
    errorDiv.style.cssText = `
      padding: 8px 12px;
      border-bottom: 1px solid #eee;
      cursor: pointer;
    `;
    errorDiv.innerHTML = `
      <div style="color: #d32f2f; font-weight: bold; margin-bottom: 4px;">${escapeHtml(error.message)}</div>
      <div style="color: #666; font-size: 12px;">${error.replacements.length > 0 ? 'Sugestii: ' + error.replacements.join(', ') : 'Fără sugestii'}</div>
    `;
    
    errorDiv.addEventListener('click', () => {
      applyCorrection(element, error);
      removeContextMenu();
    });
    
    menu.appendChild(errorDiv);
    
    // Adaugă opțiuni de corecție
    if (error.replacements && error.replacements.length > 0) {
      error.replacements.forEach(replacement => {
        const option = document.createElement('div');
        option.style.cssText = `
          padding: 8px 12px 8px 24px;
          color: #1976d2;
          cursor: pointer;
        `;
        option.textContent = '→ ' + replacement;
        option.addEventListener('click', () => {
          applyCorrection(element, error, replacement);
          removeContextMenu();
        });
        menu.appendChild(option);
      });
    }
  });
  
  // Opțiunea de ignorare
  const ignoreOption = document.createElement('div');
  ignoreOption.style.cssText = `
    padding: 8px 12px;
    color: #666;
    cursor: pointer;
    border-top: 1px solid #eee;
  `;
  ignoreOption.textContent = 'Ignoră eroarea';
  ignoreOption.addEventListener('click', () => {
    removeContextMenu();
  });
  menu.appendChild(ignoreOption);
  
  document.body.appendChild(menu);
  
  // Închide meniul la click în altă parte
  setTimeout(() => {
    document.addEventListener('click', closeMenuHandler);
  }, 100);
}

let closeMenuHandler = null;
closeMenuHandler = function(e) {
  if (!e.target.closest('.grammar-context-menu')) {
    removeContextMenu();
    document.removeEventListener('click', closeMenuHandler);
  }
};

// Elimină meniul contextual
function removeContextMenu() {
  const menu = document.querySelector('.grammar-context-menu');
  if (menu) {
    menu.remove();
  }
}

// Aplică corecția
function applyCorrection(element, error, replacement = null) {
  const text = element.value;
  const before = text.substring(0, error.offset);
  const after = text.substring(error.offset + error.length);
  
  const newText = replacement 
    ? before + replacement + after
    : before + after;
  
  element.value = newText;
  
  // Trigger input event pentru a actualiza state-ul (pentru React, Vue, etc.)
  const inputEvent = new Event('input', { bubbles: true });
  element.dispatchEvent(inputEvent);
  
  // Re-verifică gramatica
  checkGrammar(element);
}

// Afișează opțiuni de corecție la click pe marker
function showCorrectionOptions(marker, element, match) {
  removeContextMenu();
  
  const rect = marker.getBoundingClientRect();
  const menu = document.createElement('div');
  menu.className = 'grammar-context-menu';
  menu.style.cssText = `
    position: fixed;
    background: white;
    border: 1px solid #ccc;
    border-radius: 4px;
    box-shadow: 0 2px 10px rgba(0,0,0,0.2);
    padding: 8px 0;
    min-width: 200px;
    max-width: 300px;
    z-index: 999999;
    font-family: Arial, sans-serif;
    font-size: 14px;
  `;
  menu.style.left = rect.left + 'px';
  menu.style.top = (rect.bottom + 5) + 'px';
  
  // Mesajul de eroare
  const messageDiv = document.createElement('div');
  messageDiv.style.cssText = `
    padding: 8px 12px;
    color: #d32f2f;
    font-weight: bold;
    border-bottom: 1px solid #eee;
  `;
  messageDiv.textContent = match.message || 'Eroare gramaticală';
  menu.appendChild(messageDiv);
  
  // Sugestii de corecție
  if (match.replacements && match.replacements.length > 0) {
    match.replacements.forEach(replacement => {
      const option = document.createElement('div');
      option.style.cssText = `
        padding: 8px 12px;
        color: #1976d2;
        cursor: pointer;
      `;
      option.textContent = replacement;
      option.addEventListener('click', () => {
        applyCorrection(element, match, replacement);
        removeContextMenu();
        clearMarkers(element);
      });
      menu.appendChild(option);
    });
  } else {
    const noSuggestions = document.createElement('div');
    noSuggestions.style.cssText = `
      padding: 8px 12px;
      color: #666;
    `;
    noSuggestions.textContent = 'Fără sugestii disponibile';
    menu.appendChild(noSuggestions);
  }
  
  // Opțiunea de ignorare
  const ignoreOption = document.createElement('div');
  ignoreOption.style.cssText = `
    padding: 8px 12px;
    color: #666;
    cursor: pointer;
    border-top: 1px solid #eee;
  `;
  ignoreOption.textContent = 'Ignoră';
  ignoreOption.addEventListener('click', () => {
    removeContextMenu();
    marker.remove();
  });
  menu.appendChild(ignoreOption);
  
  document.body.appendChild(menu);
}

// Elimină toți markerii
function clearMarkers(element) {
  errorMarkers.forEach(marker => marker.remove());
  errorMarkers = [];
  
  const overlay = document.getElementById('grammar-checker-overlay');
  if (overlay) {
    overlay.remove();
  }
}

// Afișează notificare de eroare
function showErrorNotification(message) {
  // Implementare opțională pentru notificări toast
  console.warn('Grammar Checker:', message);
}

// Escape HTML pentru securitate
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Ascultă mesajele de la popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'toggleChecker') {
    enabled = request.enabled;
    if (!enabled) {
      clearMarkers(activeElement);
    }
    sendResponse({ success: true });
  }
  
  if (request.action === 'checkCurrentField') {
    if (activeElement) {
      checkGrammar(activeElement);
    }
    sendResponse({ success: true });
  }
  
  if (request.action === 'updateSettings') {
    currentProvider = request.provider || 'languagetool';
    currentLanguage = request.language || 'ro';
    sendResponse({ success: true });
  }
});
