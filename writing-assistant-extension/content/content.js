// Writing Assistant Content Script
(function() {
  'use strict';

  let currentTextarea = null;
  let currentInput = null;
  let language = 'auto';

  // Load language preference
  chrome.storage.sync.get(['language'], (result) => {
    language = result.language || 'auto';
  });

  // Listen for language changes
  chrome.storage.onChanged.addListener((changes, namespace) => {
    if (namespace === 'sync' && changes.language) {
      language = changes.language.newValue || 'auto';
    }
  });

  // Create button container
  function createButtonContainer() {
    const container = document.createElement('div');
    container.className = 'writing-assistant-buttons';
    container.style.display = 'none';
    return container;
  }

  // Create action button
  function createActionButton(label, action) {
    const button = document.createElement('button');
    button.className = `wa-btn wa-btn-${action}`;
    button.textContent = label;
    button.setAttribute('data-action', action);
    
    button.addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      
      const targetElement = button.closest('.writing-assistant-container')?.querySelector('textarea, input');
      if (!targetElement || !targetElement.value.trim()) {
        showNotification('Please enter some text first', 'error');
        return;
      }

      await processText(targetElement, action);
    });

    return button;
  }

  // Process text with AI
  async function processText(element, action) {
    const originalText = element.value;
    const container = element.parentElement.querySelector('.writing-assistant-container');
    
    // Show loading state
    showLoading(container, true);

    try {
      const response = await chrome.runtime.sendMessage({
        action: 'processText',
        prompt: action,
        text: originalText,
        language: language
      });

      if (response.success) {
        // Show diff view
        showDiffView(element, originalText, response.result, action);
        showNotification('Text processed successfully!', 'success');
      } else {
        throw new Error(response.error || 'Failed to process text');
      }
    } catch (error) {
      console.error('Writing Assistant Error:', error);
      showNotification(error.message, 'error');
    } finally {
      showLoading(container, false);
    }
  }

  // Show loading indicator
  function showLoading(container, isLoading) {
    const loader = container.querySelector('.wa-loader');
    const buttons = container.querySelectorAll('.wa-btn');
    
    if (isLoading) {
      loader.style.display = 'flex';
      buttons.forEach(btn => btn.disabled = true);
    } else {
      loader.style.display = 'none';
      buttons.forEach(btn => btn.disabled = false);
    }
  }

  // Show diff view with accept/reject options
  function showDiffView(element, originalText, newText, action) {
    const container = element.parentElement.querySelector('.writing-assistant-container');
    
    // Remove existing diff view if any
    const existingDiff = container.querySelector('.wa-diff-view');
    if (existingDiff) {
      existingDiff.remove();
    }

    const diffView = document.createElement('div');
    diffView.className = 'wa-diff-view';
    
    diffView.innerHTML = `
      <div class="wa-diff-content">
        <div class="wa-diff-original">
          <strong>Original:</strong>
          <p>${escapeHtml(originalText)}</p>
        </div>
        <div class="wa-diff-arrow">→</div>
        <div class="wa-diff-new">
          <strong>${getActionLabel(action)}:</strong>
          <p>${escapeHtml(newText)}</p>
        </div>
      </div>
      <div class="wa-diff-actions">
        <button class="wa-btn wa-btn-accept">Accept</button>
        <button class="wa-btn wa-btn-reject">Reject</button>
      </div>
    `;

    // Accept button
    diffView.querySelector('.wa-btn-accept').addEventListener('click', () => {
      element.value = newText;
      element.dispatchEvent(new Event('input', { bubbles: true }));
      element.dispatchEvent(new Event('change', { bubbles: true }));
      diffView.remove();
    });

    // Reject button
    diffView.querySelector('.wa-btn-reject').addEventListener('click', () => {
      diffView.remove();
    });

    container.appendChild(diffView);
  }

  // Get action label in current language
  function getActionLabel(action) {
    const labels = {
      reformulate: { ro: 'Reformulat', en: 'Reformulated' },
      correct: { ro: 'Corectat', en: 'Corrected' },
      clarify: { ro: 'Clarificat', en: 'Clarified' }
    };
    
    if (language === 'ro') {
      return labels[action]?.ro || action;
    }
    return labels[action]?.en || action;
  }

  // Escape HTML
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // Show notification
  function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `wa-notification wa-notification-${type}`;
    notification.textContent = message;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
      notification.classList.add('wa-notification-show');
    }, 10);

    setTimeout(() => {
      notification.classList.remove('wa-notification-show');
      setTimeout(() => notification.remove(), 300);
    }, 3000);
  }

  // Inject buttons into textarea/input
  function injectButtons(element) {
    if (element.dataset.waInjected) {
      return;
    }

    element.dataset.waInjected = 'true';
    
    const container = document.createElement('div');
    container.className = 'writing-assistant-container';
    
    const buttonContainer = createButtonContainer();
    
    // Create buttons with labels based on language
    const labels = language === 'ro' 
      ? { reformulate: 'Reformulează', correct: 'Corectează', clarify: 'Clarifică' }
      : { reformulate: 'Reformulate', correct: 'Correct', clarify: 'Clarify' };

    buttonContainer.appendChild(createActionButton(labels.reformulate, 'reformulate'));
    buttonContainer.appendChild(createActionButton(labels.correct, 'correct'));
    buttonContainer.appendChild(createActionButton(labels.clarify, 'clarify'));

    // Add loader
    const loader = document.createElement('div');
    loader.className = 'wa-loader';
    loader.innerHTML = '<div class="wa-spinner"></div>';
    loader.style.display = 'none';

    container.appendChild(buttonContainer);
    container.appendChild(loader);

    // Position container relative to textarea
    element.parentNode.insertBefore(container, element.nextSibling);
    
    // Move textarea inside container
    container.insertBefore(element, container.firstChild);
    
    // Show buttons on focus
    element.addEventListener('focus', () => {
      buttonContainer.style.display = 'flex';
    });

    element.addEventListener('blur', () => {
      // Hide buttons after a delay to allow button clicks
      setTimeout(() => {
        if (!container.matches(':hover')) {
          buttonContainer.style.display = 'none';
        }
      }, 200);
    });

    container.addEventListener('mouseenter', () => {
      buttonContainer.style.display = 'flex';
    });

    container.addEventListener('mouseleave', () => {
      if (document.activeElement !== element) {
        buttonContainer.style.display = 'none';
      }
    });
  }

  // Handle context menu actions
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'contextMenuAction') {
      const activeElement = document.activeElement;
      if (activeElement && (activeElement.tagName === 'TEXTAREA' || activeElement.tagName === 'INPUT')) {
        // Replace selected text with the result
        processText(activeElement, request.prompt);
      } else {
        // Find the textarea/input that contains the selection
        const selection = window.getSelection();
        if (selection.rangeCount > 0) {
          const range = selection.getRangeAt(0);
          const container = range.commonAncestorContainer;
          const textarea = container.parentElement?.closest('textarea, input') 
            || document.querySelector('textarea, input');
          
          if (textarea) {
            textarea.focus();
            textarea.value = request.text;
            processText(textarea, request.prompt);
          }
        }
      }
    }
    sendResponse({});
  });

  // Initialize on page load
  function initialize() {
    // Find all textareas and inputs
    const textareas = document.querySelectorAll('textarea');
    const inputs = document.querySelectorAll('input[type="text"], input[type="search"]');
    
    textareas.forEach(injectButtons);
    inputs.forEach(injectButtons);

    // Observe for dynamically added elements
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType === Node.ELEMENT_NODE) {
            if (node.tagName === 'TEXTAREA' || 
                (node.tagName === 'INPUT' && ['text', 'search'].includes(node.type))) {
              injectButtons(node);
            }
            
            // Check for textareas/inputs inside added nodes
            const nestedTextareas = node.querySelectorAll?.('textarea') || [];
            const nestedInputs = node.querySelectorAll?.('input[type="text"], input[type="search"]') || [];
            nestedTextareas.forEach(injectButtons);
            nestedInputs.forEach(injectButtons);
          }
        });
      });
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  // Wait for DOM to be ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize);
  } else {
    initialize();
  }
})();
