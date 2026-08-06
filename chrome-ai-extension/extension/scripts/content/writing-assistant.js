// AI Writing Assistant

(function() {
  if (window.writingAssistantLoaded) return;
  window.writingAssistantLoaded = true;

  let selectedText = '';
  let assistantPanel = null;

  // Add context menu listener for text selection
  document.addEventListener('mouseup', () => {
    const selection = window.getSelection();
    selectedText = selection.toString().trim();
    
    if (selectedText.length > 0 && selectedText.length < 5000) {
      showWritingAssistant(selection);
    } else {
      hideWritingAssistant();
    }
  });

  function showWritingAssistant(selection) {
    if (!assistantPanel) {
      createAssistantPanel();
    }

    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();
    
    assistantPanel.style.display = 'block';
    assistantPanel.style.top = `${rect.bottom + window.scrollY + 10}px`;
    assistantPanel.style.left = `${rect.left + window.scrollX}px`;
  }

  function hideWritingAssistant() {
    if (assistantPanel) {
      assistantPanel.style.display = 'none';
    }
  }

  function createAssistantPanel() {
    assistantPanel = document.createElement('div');
    assistantPanel.id = 'writing-assistant-panel';
    assistantPanel.innerHTML = `
      <div class="wa-actions">
        <button data-action="rewrite-pro" title="Make Professional">Professional</button>
        <button data-action="rewrite-casual" title="Make Casual">Casual</button>
        <button data-action="rewrite-concise" title="Make Concise">Concise</button>
        <button data-action="expand" title="Expand">Expand</button>
        <button data-action="copy" title="Copy">Copy</button>
        <button data-action="close" title="Close">&times;</button>
      </div>
      <div class="wa-result"></div>
    `;
    
    assistantPanel.style.cssText = `
      position: absolute;
      background: white;
      border: 1px solid #ddd;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      z-index: 999999;
      display: none;
      min-width: 250px;
      font-family: system-ui, -apple-system, sans-serif;
    `;

    // Add event listeners
    assistantPanel.querySelectorAll('[data-action]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        handleAction(e.target.dataset.action);
      });
    });

    document.body.appendChild(assistantPanel);
  }

  async function handleAction(action) {
    const resultDiv = assistantPanel.querySelector('.wa-result');
    
    if (action === 'close') {
      hideWritingAssistant();
      return;
    }

    if (action === 'copy') {
      navigator.clipboard.writeText(resultDiv.textContent || selectedText);
      return;
    }

    resultDiv.textContent = 'Processing...';

    try {
      let style = 'professional';
      if (action === 'rewrite-casual') style = 'casual';
      if (action === 'rewrite-concise') style = 'concise';
      
      const response = await chrome.runtime.sendMessage({
        action: action.startsWith('rewrite') ? 'rewriteText' : 'expandText',
        text: selectedText,
        style: style
      });

      if (response && response.success) {
        resultDiv.textContent = response.rewritten || response.expanded;
      }
    } catch (error) {
      resultDiv.textContent = 'Error processing text';
    }
  }
})();
