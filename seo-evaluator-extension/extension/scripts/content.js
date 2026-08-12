// Content script for SEO Evaluator Extension

let sidebarVisible = false;
let currentAnalysis = null;
let analysisInterval = null;

// Create sidebar toggle button
function createToggleButton() {
  const toggleBtn = document.createElement('button');
  toggleBtn.id = 'seo-evaluator-toggle';
  toggleBtn.innerHTML = '🔍 SEO';
  toggleBtn.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    z-index: 999999;
    padding: 10px 15px;
    background: #4CAF50;
    color: white;
    border: none;
    border-radius: 25px;
    cursor: pointer;
    font-size: 14px;
    font-weight: bold;
    box-shadow: 0 2px 10px rgba(0,0,0,0.2);
    transition: all 0.3s ease;
  `;
  
  toggleBtn.addEventListener('mouseenter', () => {
    toggleBtn.style.transform = 'scale(1.05)';
  });
  
  toggleBtn.addEventListener('mouseleave', () => {
    toggleBtn.style.transform = 'scale(1)';
  });
  
  toggleBtn.addEventListener('click', toggleSidebar);
  
  document.body.appendChild(toggleBtn);
}

// Create sidebar
function createSidebar() {
  const sidebar = document.createElement('div');
  sidebar.id = 'seo-evaluator-sidebar';
  sidebar.innerHTML = `
    <div class="sidebar-header">
      <h3>SEO Evaluator Pro</h3>
      <button id="seo-close-sidebar" class="close-btn">&times;</button>
    </div>
    <div class="sidebar-content">
      <div class="input-section">
        <label>Cuvinte cheie (separate prin virgulă):</label>
        <input type="text" id="seo-keywords" placeholder="ex: seo, marketing, content">
      </div>
      
      <div class="metrics-grid">
        <div class="metric-card">
          <div class="metric-value" id="metric-word-count">0</div>
          <div class="metric-label">Cuvinte</div>
        </div>
        <div class="metric-card">
          <div class="metric-value" id="metric-readability">0</div>
          <div class="metric-label">Readability</div>
        </div>
        <div class="metric-card">
          <div class="metric-value" id="metric-sentences">0</div>
          <div class="metric-label">Propoziții</div>
        </div>
        <div class="metric-card">
          <div class="metric-value" id="metric-paragraphs">0</div>
          <div class="metric-label">Paragrafe</div>
        </div>
      </div>
      
      <div class="keyword-density-section">
        <h4>Densitate Cuvinte Cheie</h4>
        <div id="keyword-density-list"></div>
      </div>
      
      <div class="suggestions-section">
        <h4>Sugestii de Îmbunătățire</h4>
        <div id="suggestions-list"></div>
      </div>
      
      <div class="action-buttons">
        <button id="seo-analyze-now" class="btn-primary">Analizează Acum</button>
        <button id="seo-save-evaluation" class="btn-secondary">Salvează Evaluarea</button>
      </div>
      
      <div class="history-section">
        <h4>Istoric Evaluări</h4>
        <button id="seo-view-history" class="btn-link">Vezi Istoricul</button>
      </div>
    </div>
  `;
  
  sidebar.style.cssText = `
    position: fixed;
    top: 0;
    right: -400px;
    width: 380px;
    height: 100vh;
    background: white;
    box-shadow: -5px 0 25px rgba(0,0,0,0.15);
    z-index: 999998;
    transition: right 0.3s ease;
    overflow-y: auto;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  `;
  
  document.body.appendChild(sidebar);
  
  // Add event listeners
  document.getElementById('seo-close-sidebar').addEventListener('click', hideSidebar);
  document.getElementById('seo-analyze-now').addEventListener('click', performAnalysis);
  document.getElementById('seo-save-evaluation').addEventListener('click', saveCurrentEvaluation);
  document.getElementById('seo-view-history').addEventListener('click', viewHistory);
  document.getElementById('seo-keywords').addEventListener('input', debounce(performAnalysis, 1000));
  
  // Add CSS styles
  addSidebarStyles();
}

function addSidebarStyles() {
  const style = document.createElement('style');
  style.textContent = `
    #seo-evaluator-sidebar .sidebar-header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    
    #seo-evaluator-sidebar .sidebar-header h3 {
      margin: 0;
      font-size: 18px;
    }
    
    #seo-evaluator-sidebar .close-btn {
      background: none;
      border: none;
      color: white;
      font-size: 28px;
      cursor: pointer;
      padding: 0;
      line-height: 1;
    }
    
    #seo-evaluator-sidebar .sidebar-content {
      padding: 20px;
    }
    
    #seo-evaluator-sidebar .input-section {
      margin-bottom: 20px;
    }
    
    #seo-evaluator-sidebar .input-section label {
      display: block;
      margin-bottom: 8px;
      font-weight: 600;
      color: #333;
    }
    
    #seo-evaluator-sidebar .input-section input {
      width: 100%;
      padding: 10px;
      border: 2px solid #e0e0e0;
      border-radius: 8px;
      font-size: 14px;
      box-sizing: border-box;
    }
    
    #seo-evaluator-sidebar .input-section input:focus {
      outline: none;
      border-color: #667eea;
    }
    
    #seo-evaluator-sidebar .metrics-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 15px;
      margin-bottom: 25px;
    }
    
    #seo-evaluator-sidebar .metric-card {
      background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
      padding: 15px;
      border-radius: 10px;
      text-align: center;
    }
    
    #seo-evaluator-sidebar .metric-value {
      font-size: 28px;
      font-weight: bold;
      color: #667eea;
    }
    
    #seo-evaluator-sidebar .metric-label {
      font-size: 12px;
      color: #666;
      margin-top: 5px;
    }
    
    #seo-evaluator-sidebar h4 {
      color: #333;
      margin: 20px 0 10px 0;
      font-size: 16px;
    }
    
    #seo-evaluator-sidebar .keyword-density-section,
    #seo-evaluator-sidebar .suggestions-section {
      background: #f9f9f9;
      padding: 15px;
      border-radius: 8px;
      margin-bottom: 15px;
    }
    
    #seo-evaluator-sidebar .suggestion-item {
      padding: 10px;
      margin-bottom: 8px;
      border-radius: 6px;
      font-size: 13px;
      border-left: 4px solid;
    }
    
    #seo-evaluator-sidebar .suggestion-item.warning {
      background: #fff3cd;
      border-color: #ffc107;
      color: #856404;
    }
    
    #seo-evaluator-sidebar .suggestion-item.info {
      background: #d1ecf1;
      border-color: #17a2b8;
      color: #0c5460;
    }
    
    #seo-evaluator-sidebar .suggestion-item.success {
      background: #d4edda;
      border-color: #28a745;
      color: #155724;
    }
    
    #seo-evaluator-sidebar .btn-primary {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      border: none;
      padding: 12px 20px;
      border-radius: 8px;
      cursor: pointer;
      font-size: 14px;
      font-weight: 600;
      width: 100%;
      margin-bottom: 10px;
    }
    
    #seo-evaluator-sidebar .btn-primary:hover {
      opacity: 0.9;
    }
    
    #seo-evaluator-sidebar .btn-secondary {
      background: white;
      color: #667eea;
      border: 2px solid #667eea;
      padding: 12px 20px;
      border-radius: 8px;
      cursor: pointer;
      font-size: 14px;
      font-weight: 600;
      width: 100%;
    }
    
    #seo-evaluator-sidebar .btn-link {
      background: none;
      border: none;
      color: #667eea;
      cursor: pointer;
      font-size: 14px;
      text-decoration: underline;
    }
    
    #seo-evaluator-sidebar .keyword-item {
      display: flex;
      justify-content: space-between;
      padding: 8px;
      background: white;
      border-radius: 4px;
      margin-bottom: 5px;
      font-size: 13px;
    }
    
    #seo-evaluator-sidebar .loading {
      text-align: center;
      padding: 20px;
      color: #666;
    }
  `;
  
  document.head.appendChild(style);
}

function toggleSidebar() {
  if (sidebarVisible) {
    hideSidebar();
  } else {
    showSidebar();
  }
}

function showSidebar() {
  const sidebar = document.getElementById('seo-evaluator-sidebar');
  if (sidebar) {
    sidebar.style.right = '0';
    sidebarVisible = true;
    performAnalysis();
  }
}

function hideSidebar() {
  const sidebar = document.getElementById('seo-evaluator-sidebar');
  if (sidebar) {
    sidebar.style.right = '-400px';
    sidebarVisible = false;
  }
}

function findEditableElements() {
  const selectors = [
    'textarea',
    '[contenteditable="true"]',
    '.wp-block-post-title',
    '.editor-post-title__input',
    '#title',
    '#content',
    '.product-description',
    '[name="description"]',
    '[data-name="description"]',
    '.cke_wysiwyg_div',
    '.tox-edit-area__iframe',
    '#productDescription',
    '.post-content',
    '.article-content'
  ];
  
  const elements = [];
  selectors.forEach(selector => {
    const found = document.querySelectorAll(selector);
    found.forEach(el => {
      if (isElementVisible(el)) {
        elements.push(el);
      }
    });
  });
  
  return elements;
}

function isElementVisible(el) {
  const style = window.getComputedStyle(el);
  return style.display !== 'none' && style.visibility !== 'hidden' && el.offsetParent !== null;
}

function getContentFromElements(elements) {
  let content = '';
  
  elements.forEach(el => {
    if (el.tagName === 'TEXTAREA' || el.tagName === 'INPUT') {
      content += el.value + '\n\n';
    } else if (el.isContentEditable) {
      content += el.innerText + '\n\n';
    } else {
      content += el.textContent + '\n\n';
    }
  });
  
  return content.trim();
}

function performAnalysis() {
  const keywords = document.getElementById('seo-keywords').value;
  const editableElements = findEditableElements();
  const text = getContentFromElements(editableElements);
  
  if (!text) {
    updateUI({
      metrics: { wordCount: 0, readability: 0, sentenceCount: 0, paragraphCount: 0 },
      suggestions: [{ type: 'info', message: 'Nu am găsit conținut de analizat. Începeți să scrieți!' }],
      keywordDensity: {}
    });
    return;
  }
  
  // Show loading state
  document.getElementById('suggestions-list').innerHTML = '<div class="loading">Se analizează...</div>';
  
  chrome.runtime.sendMessage(
    { 
      action: 'analyzeContent', 
      data: { text, keywords } 
    },
    (response) => {
      if (response && response.success) {
        currentAnalysis = response.data;
        updateUI(response.data);
      } else {
        console.error('Analysis failed:', response?.error);
        document.getElementById('suggestions-list').innerHTML = 
          '<div class="suggestion-item warning">Eroare la analizare. Încercați din nou.</div>';
      }
    }
  );
}

function updateUI(data) {
  const { metrics, suggestions, keywordDensity } = data;
  
  // Update metrics
  document.getElementById('metric-word-count').textContent = metrics.wordCount;
  document.getElementById('metric-readability').textContent = metrics.readabilityScore;
  document.getElementById('metric-sentences').textContent = metrics.sentenceCount;
  document.getElementById('metric-paragraphs').textContent = metrics.paragraphCount;
  
  // Update keyword density
  const densityList = document.getElementById('keyword-density-list');
  if (Object.keys(keywordDensity).length > 0) {
    densityList.innerHTML = Object.entries(keywordDensity)
      .map(([keyword, data]) => `
        <div class="keyword-item">
          <span>${keyword}</span>
          <span>${data.count}x (${data.density}%)</span>
        </div>
      `).join('');
  } else {
    densityList.innerHTML = '<div style="color: #999; font-size: 13px;">Nu au fost specificate cuvinte cheie</div>';
  }
  
  // Update suggestions
  const suggestionsList = document.getElementById('suggestions-list');
  if (suggestions && suggestions.length > 0) {
    suggestionsList.innerHTML = suggestions
      .map(s => `<div class="suggestion-item ${s.type}">${s.message}</div>`)
      .join('');
  } else {
    suggestionsList.innerHTML = '<div style="color: #999; font-size: 13px;">Nu există sugestii momentan</div>';
  }
}

function saveCurrentEvaluation() {
  if (!currentAnalysis) {
    alert('Mai întâi trebuie să efectuați o analiză!');
    return;
  }
  
  const keywords = document.getElementById('seo-keywords').value;
  const url = window.location.href;
  const title = document.title;
  
  chrome.runtime.sendMessage(
    {
      action: 'saveEvaluation',
      data: {
        ...currentAnalysis,
        url,
        title,
        keywords
      }
    },
    (response) => {
      if (response && response.success) {
        alert('Evaluarea a fost salvată cu succes!');
      } else {
        alert('Eroare la salvarea evaluării.');
      }
    }
  );
}

function viewHistory() {
  chrome.runtime.sendMessage({ action: 'getHistory' }, (response) => {
    if (response && response.success) {
      const history = response.data;
      if (history.length === 0) {
        alert('Nu există evaluări în istoric.');
      } else {
        const historyText = history.map((item, index) => {
          const date = new Date(item.timestamp).toLocaleString('ro-RO');
          return `${index + 1}. ${date}\n   URL: ${item.url || 'N/A'}\n   Cuvinte: ${item.metrics?.wordCount || 0}\n   Readability: ${item.metrics?.readabilityScore || 0}`;
        }).join('\n\n');
        
        alert(`ISTORIC EVALUĂRI (${history.length})\n\n${historyText}`);
      }
    }
  });
}

function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

// Auto-detect and monitor content changes
function setupContentMonitoring() {
  const editableElements = findEditableElements();
  
  editableElements.forEach(element => {
    element.addEventListener('input', debounce(() => {
      if (sidebarVisible) {
        performAnalysis();
      }
    }, 1500));
  });
  
  // Monitor for dynamically added elements (SPA support)
  const observer = new MutationObserver(debounce(() => {
    setupContentMonitoring();
    if (sidebarVisible) {
      performAnalysis();
    }
  }, 1000));
  
  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  createToggleButton();
  createSidebar();
  setupContentMonitoring();
});

// Handle case where DOM is already loaded
if (document.readyState !== 'loading') {
  createToggleButton();
  createSidebar();
  setupContentMonitoring();
}
