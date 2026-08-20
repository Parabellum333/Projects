// Content script - gestionează interacțiunea cu pagina web

class TextRewriter {
  constructor() {
    this.popup = null;
    this.selectedText = '';
    this.selectionRange = null;
    this.variants = [];
    this.init();
  }

  init() {
    // Ascultă mesajele de la background script
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      if (request.action === 'rewriteSelectedText') {
        this.selectedText = request.selectedText;
        this.saveSelection();
        this.showPopup();
        this.requestRewrite();
      }
      sendResponse({});
    });

    // Detectează selecția de text
    document.addEventListener('mouseup', () => {
      setTimeout(() => this.handleSelection(), 100);
    });

    // Închide popup-ul la click în afara lui
    document.addEventListener('click', (e) => {
      if (this.popup && !this.popup.contains(e.target)) {
        this.hidePopup();
      }
    });
  }

  handleSelection() {
    const selection = window.getSelection();
    this.selectedText = selection.toString().trim();
    
    if (this.selectedText.length > 0 && this.selectedText.length < 5000) {
      this.saveSelection();
      this.showFloatingButton();
    } else {
      this.hideFloatingButton();
    }
  }

  saveSelection() {
    const selection = window.getSelection();
    if (selection.rangeCount > 0) {
      this.selectionRange = selection.getRangeAt(0);
    }
  }

  restoreSelection() {
    if (this.selectionRange) {
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(this.selectionRange);
    }
  }

  showFloatingButton() {
    this.hideFloatingButton();
    
    const selection = window.getSelection();
    if (!selection.rangeCount) return;

    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();

    const button = document.createElement('div');
    button.id = 'rewriter-floating-btn';
    button.innerHTML = `
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M12 20h9"></path>
        <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
      </svg>
      Rescrie
    `;
    
    button.style.cssText = `
      position: fixed;
      top: ${rect.top + window.scrollY - 40}px;
      left: ${rect.left + window.scrollX + (rect.width / 2) - 50}px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 8px 16px;
      border-radius: 20px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      z-index: 10000;
      display: flex;
      align-items: center;
      gap: 6px;
      box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
      transition: transform 0.2s, box-shadow 0.2s;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    `;

    button.addEventListener('mouseenter', () => {
      button.style.transform = 'scale(1.05)';
      button.style.boxShadow = '0 6px 20px rgba(102, 126, 234, 0.6)';
    });

    button.addEventListener('mouseleave', () => {
      button.style.transform = 'scale(1)';
      button.style.boxShadow = '0 4px 15px rgba(102, 126, 234, 0.4)';
    });

    button.addEventListener('click', () => {
      this.showPopup();
      this.requestRewrite();
    });

    document.body.appendChild(button);
  }

  hideFloatingButton() {
    const existingBtn = document.getElementById('rewriter-floating-btn');
    if (existingBtn) {
      existingBtn.remove();
    }
  }

  showPopup() {
    this.hidePopup();

    const selection = window.getSelection();
    if (!selection.rangeCount) return;

    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();

    this.popup = document.createElement('div');
    this.popup.id = 'rewriter-popup';
    this.popup.innerHTML = `
      <div class="rewriter-popup-content">
        <div class="rewriter-header">
          <h3>✨ Variante Rescrise</h3>
          <button class="rewriter-close">&times;</button>
        </div>
        <div class="rewriter-loading">
          <div class="spinner"></div>
          <p>Se generează variantele...</p>
        </div>
        <div class="rewriter-variants" style="display: none;"></div>
        <div class="rewriter-error" style="display: none;"></div>
      </div>
    `;

    this.popup.style.cssText = `
      position: fixed;
      top: ${rect.bottom + window.scrollY + 10}px;
      left: ${Math.max(20, Math.min(rect.left + window.scrollX, window.innerWidth - 400))}px;
      background: white;
      border-radius: 12px;
      box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
      z-index: 10001;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      min-width: 350px;
      max-width: 450px;
    `;

    document.body.appendChild(this.popup);

    // Evenimente
    this.popup.querySelector('.rewriter-close').addEventListener('click', () => this.hidePopup());
  }

  hidePopup() {
    if (this.popup) {
      this.popup.remove();
      this.popup = null;
    }
    this.hideFloatingButton();
  }

  async requestRewrite() {
    if (!this.popup || !this.selectedText) return;

    const loadingEl = this.popup.querySelector('.rewriter-loading');
    const variantsEl = this.popup.querySelector('.rewriter-variants');
    const errorEl = this.popup.querySelector('.rewriter-error');

    loadingEl.style.display = 'block';
    variantsEl.style.display = 'none';
    errorEl.style.display = 'none';

    try {
      // Obține configurația din storage
      const config = await this.getConfig();
      
      if (!config.apiKey) {
        throw new Error('Te rugăm să configurezi cheia API în setările extensiei');
      }

      // Trimite cererea către backend
      const response = await fetch(config.backendUrl + '/api/rewrite', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${config.apiKey}`
        },
        body: JSON.stringify({
          text: this.selectedText,
          styles: ['shorter', 'formal', 'persuasive']
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Eroare la rescrierea textului');
      }

      const result = await response.json();
      this.displayVariants(result.variants);

    } catch (error) {
      loadingEl.style.display = 'none';
      errorEl.style.display = 'block';
      errorEl.textContent = `❌ ${error.message}`;
    }
  }

  async getConfig() {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage({ action: 'getAPIKey' }, (response) => {
        resolve(response || { apiKey: '', backendUrl: 'http://localhost:3000' });
      });
    });
  }

  displayVariants(variants) {
    const loadingEl = this.popup.querySelector('.rewriter-loading');
    const variantsEl = this.popup.querySelector('.rewriter-variants');

    loadingEl.style.display = 'none';
    variantsEl.style.display = 'block';

    const styleLabels = {
      shorter: '📝 Mai Scurt',
      formal: '💼 Mai Formal',
      persuasive: '🎯 Mai Persuasiv'
    };

    variantsEl.innerHTML = variants.map((variant, index) => `
      <div class="variant-card" data-style="${variant.style}">
        <div class="variant-label">${styleLabels[variant.style] || variant.style}</div>
        <div class="variant-text">${this.escapeHtml(variant.text)}</div>
        <button class="variant-apply" data-index="${index}">
          Aplică această variantă
        </button>
      </div>
    `).join('');

    // Adaugă CSS pentru popup
    this.addPopupStyles();

    // Evenimente pentru butoanele de aplicare
    variantsEl.querySelectorAll('.variant-apply').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const index = parseInt(e.target.dataset.index);
        this.applyVariant(variants[index].text);
      });
    });
  }

  addPopupStyles() {
    if (document.getElementById('rewriter-styles')) return;

    const style = document.createElement('style');
    style.id = 'rewriter-styles';
    style.textContent = `
      .rewriter-popup-content {
        padding: 20px;
      }
      .rewriter-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 15px;
        padding-bottom: 15px;
        border-bottom: 1px solid #eee;
      }
      .rewriter-header h3 {
        margin: 0;
        font-size: 18px;
        color: #333;
      }
      .rewriter-close {
        background: none;
        border: none;
        font-size: 24px;
        cursor: pointer;
        color: #999;
        padding: 0;
        line-height: 1;
      }
      .rewriter-close:hover {
        color: #333;
      }
      .rewriter-loading {
        text-align: center;
        padding: 30px;
      }
      .spinner {
        width: 40px;
        height: 40px;
        border: 4px solid #f3f3f3;
        border-top: 4px solid #667eea;
        border-radius: 50%;
        animation: spin 1s linear infinite;
        margin: 0 auto 15px;
      }
      @keyframes spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
      }
      .rewriter-variants {
        max-height: 400px;
        overflow-y: auto;
      }
      .variant-card {
        background: #f8f9fa;
        border-radius: 8px;
        padding: 15px;
        margin-bottom: 12px;
        transition: all 0.2s;
      }
      .variant-card:hover {
        background: #f0f0f0;
        transform: translateX(5px);
      }
      .variant-label {
        font-weight: 600;
        color: #667eea;
        margin-bottom: 8px;
        font-size: 14px;
      }
      .variant-text {
        color: #333;
        line-height: 1.5;
        margin-bottom: 12px;
        font-size: 14px;
      }
      .variant-apply {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        border: none;
        padding: 8px 16px;
        border-radius: 6px;
        cursor: pointer;
        font-size: 13px;
        font-weight: 600;
        transition: transform 0.2s;
      }
      .variant-apply:hover {
        transform: scale(1.02);
      }
      .rewriter-error {
        background: #fee;
        color: #c00;
        padding: 15px;
        border-radius: 8px;
        text-align: center;
      }
    `;
    document.head.appendChild(style);
  }

  applyVariant(newText) {
    this.restoreSelection();
    
    const selection = window.getSelection();
    if (!selection.rangeCount) return;

    const range = selection.getRangeAt(0);
    range.deleteContents();
    range.insertNode(document.createTextNode(newText));

    // Dacă suntem într-un input sau textarea
    const activeElement = document.activeElement;
    if (activeElement && (activeElement.tagName === 'INPUT' || activeElement.tagName === 'TEXTAREA')) {
      activeElement.value = activeElement.value.replace(
        this.selectedText,
        newText
      );
      // Trigger events pentru framework-uri JS
      activeElement.dispatchEvent(new Event('input', { bubbles: true }));
      activeElement.dispatchEvent(new Event('change', { bubbles: true }));
    }

    this.hidePopup();
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}

// Inițializează extensia
const rewriter = new TextRewriter();
