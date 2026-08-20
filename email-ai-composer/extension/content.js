// Content script for Email AI Composer - Injects button and handles email composition

(function() {
  'use strict';

  const API_BASE_URL = 'http://localhost:3000/api';
  let modalContainer = null;

  // Detect email provider
  function detectProvider() {
    const url = window.location.href;
    if (url.includes('mail.google.com')) return 'gmail';
    if (url.includes('outlook.live.com') || url.includes('outlook.office.com')) return 'outlook';
    if (url.includes('mail.yahoo.com')) return 'yahoo';
    return null;
  }

  // Create modal UI
  function createModal() {
    if (modalContainer) return modalContainer;

    modalContainer = document.createElement('div');
    modalContainer.id = 'email-ai-composer-modal';
    modalContainer.innerHTML = `
      <div class="email-ai-modal">
        <div class="email-ai-modal-header">
          <h3>✉️ Scrie cu AI</h3>
          <button class="email-ai-close-btn">&times;</button>
        </div>
        <div class="email-ai-modal-body">
          <div class="email-ai-form-group">
            <label for="email-subject">Subiect:</label>
            <input type="text" id="email-subject" placeholder="Introduceți subiectul emailului...">
          </div>
          <div class="email-ai-form-group">
            <label for="email-points">Puncte cheie:</label>
            <textarea id="email-points" placeholder="Listați punctele principale pe care doriți să le includeți în email..."></textarea>
          </div>
          <div class="email-ai-form-group">
            <label for="email-recipient">Destinatar (opțional):</label>
            <input type="text" id="email-recipient" placeholder="Numele sau funcția destinatarului...">
          </div>
          <button id="email-generate-btn" class="email-ai-generate-btn">
            🤖 Generează variante
          </button>
          <div id="email-loading" class="email-ai-loading" style="display: none;">
            <div class="email-ai-spinner"></div>
            <span>Se generează variantele...</span>
          </div>
          <div id="email-results" class="email-ai-results"></div>
        </div>
      </div>
    `;

    document.body.appendChild(modalContainer);

    // Add event listeners
    modalContainer.querySelector('.email-ai-close-btn').addEventListener('click', closeModal);
    modalContainer.querySelector('#email-generate-btn').addEventListener('click', handleGenerate);
    
    // Close on outside click
    modalContainer.addEventListener('click', (e) => {
      if (e.target === modalContainer) {
        closeModal();
      }
    });

    return modalContainer;
  }

  function openModal() {
    const modal = createModal();
    modal.style.display = 'flex';
    document.getElementById('email-subject').focus();
  }

  function closeModal() {
    if (modalContainer) {
      modalContainer.style.display = 'none';
    }
  }

  async function handleGenerate() {
    const subject = document.getElementById('email-subject').value.trim();
    const points = document.getElementById('email-points').value.trim();
    const recipient = document.getElementById('email-recipient').value.trim();

    if (!subject || !points) {
      alert('Vă rugăm să completați subiectul și punctele cheie!');
      return;
    }

    const loadingEl = document.getElementById('email-loading');
    const resultsEl = document.getElementById('email-results');
    const generateBtn = document.getElementById('email-generate-btn');

    loadingEl.style.display = 'flex';
    resultsEl.innerHTML = '';
    generateBtn.disabled = true;

    try {
      const response = await fetch(`${API_BASE_URL}/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          subject,
          points,
          recipient: recipient || undefined
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Eroare la generarea emailului');
      }

      const data = await response.json();
      displayResults(data.variants, subject, points);

      // Save to history
      chrome.runtime.sendMessage({
        action: 'saveToHistory',
        data: {
          subject,
          points,
          recipient,
          variants: data.variants
        }
      });

    } catch (error) {
      resultsEl.innerHTML = `<div class="email-ai-error">Eroare: ${error.message}</div>`;
    } finally {
      loadingEl.style.display = 'none';
      generateBtn.disabled = false;
    }
  }

  function displayResults(variants, subject, points) {
    const resultsEl = document.getElementById('email-results');
    
    const tones = {
      formal: 'Formal',
      casual: 'Casual',
      persuasive: 'Persuasiv'
    };

    let html = '<h4>Variante generate:</h4>';
    
    variants.forEach((variant, index) => {
      const toneName = tones[variant.tone] || variant.tone;
      html += `
        <div class="email-ai-variant" data-tone="${variant.tone}">
          <div class="email-ai-variant-header">
            <span class="email-ai-tone-badge">${toneName}</span>
            <button class="email-ai-insert-btn" data-index="${index}">
              Inserează
            </button>
          </div>
          <div class="email-ai-variant-content">${escapeHtml(variant.content)}</div>
        </div>
      `;
    });

    resultsEl.innerHTML = html;

    // Add insert button listeners
    resultsEl.querySelectorAll('.email-ai-insert-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const index = parseInt(btn.getAttribute('data-index'));
        insertEmail(variants[index].content);
      });
    });
  }

  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML.replace(/\n/g, '<br>');
  }

  function insertEmail(content) {
    const provider = detectProvider();
    
    switch (provider) {
      case 'gmail':
        insertGmail(content);
        break;
      case 'outlook':
        insertOutlook(content);
        break;
      case 'yahoo':
        insertYahoo(content);
        break;
      default:
        // Try generic approach
        insertGeneric(content);
    }

    closeModal();
  }

  function insertGmail(content) {
    // Find Gmail compose body
    const composeBody = document.querySelector('div[aria-label="Corpul mesajului"]') ||
                       document.querySelector('div[role="textbox"][aria-label="Corpul mesajului"]') ||
                       document.querySelector('.Am.Al.editable') ||
                       document.querySelector('[contenteditable="true"]');
    
    if (composeBody) {
      composeBody.focus();
      document.execCommand('insertText', false, content);
      
      // Alternative method for newer Gmail
      const event = new InputEvent('textInput', {
        bubbles: true,
        cancelable: true,
        data: content,
        inputType: 'insertText'
      });
      composeBody.dispatchEvent(event);
    } else {
      alert('Nu s-a putut detecta corpul emailului. Vă rugăm să deschideți fereastra de compunere.');
    }
  }

  function insertOutlook(content) {
    const outlookBody = document.querySelector('[role="textbox"]') ||
                       document.querySelector('[contenteditable="true"]') ||
                       document.querySelector('.ms-editor-content');
    
    if (outlookBody) {
      outlookBody.focus();
      document.execCommand('insertText', false, content);
    } else {
      alert('Nu s-a putut detecta corpul emailului Outlook.');
    }
  }

  function insertYahoo(content) {
    const yahooBody = document.querySelector('[role="textbox"]') ||
                     document.querySelector('[contenteditable="true"]') ||
                     document.querySelector('.composer-body');
    
    if (yahooBody) {
      yahooBody.focus();
      document.execCommand('insertText', false, content);
    } else {
      alert('Nu s-a putut detecta corpul emailului Yahoo.');
    }
  }

  function insertGeneric(content) {
    // Try to find any editable area
    const editableElements = document.querySelectorAll('[contenteditable="true"], textarea, [role="textbox"]');
    
    if (editableElements.length > 0) {
      const target = editableElements[editableElements.length - 1];
      target.focus();
      
      if (target.tagName === 'TEXTAREA') {
        target.value += content;
        target.dispatchEvent(new Event('input', { bubbles: true }));
      } else {
        document.execCommand('insertText', false, content);
      }
    } else {
      alert('Nu s-a putut detecta niciun câmp editabil.');
    }
  }

  function createToolbarButton() {
    const existingBtn = document.getElementById('email-ai-toolbar-btn');
    if (existingBtn) return;

    const btn = document.createElement('button');
    btn.id = 'email-ai-toolbar-btn';
    btn.className = 'email-ai-toolbar-btn';
    btn.innerHTML = '🤖 Scrie cu AI';
    btn.addEventListener('click', openModal);

    // Inject button based on provider
    const provider = detectProvider();
    
    switch (provider) {
      case 'gmail':
        injectGmailButton(btn);
        break;
      case 'outlook':
        injectOutlookButton(btn);
        break;
      case 'yahoo':
        injectYahooButton(btn);
        break;
    }
  }

  function injectGmailButton(btn) {
    // Try different Gmail toolbar locations
    const toolbars = document.querySelectorAll('.btC, .T-I.J-J5-Ji, [aria-label="Bara de instrumente"]');
    
    if (toolbars.length > 0) {
      const toolbar = toolbars[toolbars.length - 1];
      btn.className = 'T-I J-J5-Ji aoO v7 T-I-atl L3';
      toolbar.appendChild(btn);
    } else {
      // Fallback: add to compose window
      const composeWindow = document.querySelector('.M9');
      if (composeWindow) {
        composeWindow.insertBefore(btn, composeWindow.firstChild);
      }
    }
  }

  function injectOutlookButton(btn) {
    const toolbar = document.querySelector('.ms-command-bar') ||
                   document.querySelector('[role="toolbar"]') ||
                   document.querySelector('.rE0Bf');
    
    if (toolbar) {
      btn.className = 'email-ai-outlook-btn';
      toolbar.appendChild(btn);
    }
  }

  function injectYahooButton(btn) {
    const toolbar = document.querySelector('.composer-toolbar') ||
                   document.querySelector('[data-test="toolbar"]');
    
    if (toolbar) {
      btn.className = 'email-ai-yahoo-btn';
      toolbar.appendChild(btn);
    }
  }

  // Initialize when DOM is ready
  function init() {
    createModal();
    
    // Wait for email interface to load
    setTimeout(() => {
      createToolbarButton();
    }, 1000);

    // Re-inject button on navigation (for SPAs like Gmail)
    let lastUrl = location.href;
    new MutationObserver(() => {
      const url = location.href;
      if (url !== lastUrl) {
        lastUrl = url;
        setTimeout(createToolbarButton, 500);
      }
    }).observe(document, { subtree: true, childList: true });
  }

  // Start initialization
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
