// Grammar & Spell Checker

(function() {
  if (window.grammarCheckerLoaded) return;
  window.grammarCheckerLoaded = true;

  let enabled = true;
  let checkDelay = 1000;
  let timeoutId = null;

  // Monitor text inputs
  function monitorInputs() {
    document.addEventListener('input', (e) => {
      if (!enabled) return;
      
      const target = e.target;
      if (isTextInput(target)) {
        scheduleGrammarCheck(target);
      }
    });
  }

  function isTextInput(element) {
    return element.tagName === 'TEXTAREA' || 
           (element.tagName === 'INPUT' && ['text', 'email', 'search'].includes(element.type)) ||
           element.isContentEditable;
  }

  function scheduleGrammarCheck(element) {
    if (timeoutId) clearTimeout(timeoutId);
    
    timeoutId = setTimeout(() => {
      checkGrammar(element);
    }, checkDelay);
  }

  async function checkGrammar(element) {
    const text = element.value || element.innerText;
    if (!text || text.length < 10) return;

    try {
      const response = await chrome.runtime.sendMessage({
        action: 'checkGrammar',
        text: text
      });

      if (response && response.corrections) {
        showGrammarIndicator(element, response);
      }
    } catch (error) {
      console.error('Grammar check failed:', error);
    }
  }

  function showGrammarIndicator(element, result) {
    // Remove existing indicator
    removeExistingIndicator();

    if (result.score < 100 && result.corrections.length > 0) {
      const indicator = document.createElement('div');
      indicator.id = 'grammar-indicator';
      indicator.innerHTML = `
        <span class="grammar-score">Score: ${result.score}/100</span>
        <span class="grammar-issues">${result.corrections.length} issues</span>
      `;
      indicator.style.cssText = `
        position: fixed;
        bottom: 80px;
        right: 20px;
        background: white;
        border: 1px solid #ddd;
        border-radius: 8px;
        padding: 10px 15px;
        box-shadow: 0 2px 10px rgba(0,0,0,0.2);
        z-index: 999998;
        font-size: 14px;
      `;
      
      document.body.appendChild(indicator);
    }
  }

  function removeExistingIndicator() {
    const existing = document.getElementById('grammar-indicator');
    if (existing) existing.remove();
  }

  // Listen for messages from background
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'toggleGrammarCheck') {
      enabled = message.enabled;
      if (!enabled) {
        removeExistingIndicator();
      }
    }
  });

  // Initialize
  monitorInputs();
})();
