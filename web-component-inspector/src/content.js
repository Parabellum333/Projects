/**
 * Web Component Inspector - Content Script
 * Injects inspection capabilities into web pages
 */

class WebComponentInspector {
  constructor() {
    this.selectedElement = null;
    this.componentData = null;
    this.frameworkDetected = null;
    this.inspectionHistory = [];
    this.init();
  }

  init() {
    this.detectFramework();
    this.setupMessageListener();
    this.setupHighlightOverlay();
    console.log('[WCI] Web Component Inspector initialized');
  }

  // Detect framework type
  detectFramework() {
    if (window.__REACT_DEVTOOLS_GLOBAL_HOOK__) {
      this.frameworkDetected = 'react';
    } else if (window.__VUE_DEVTOOLS_GLOBAL_HOOK__) {
      this.frameworkDetected = 'vue';
    } else if (window.customElements) {
      this.frameworkDetected = 'web-components';
    } else {
      this.frameworkDetected = 'unknown';
    }
  }

  setupMessageListener() {
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      switch (request.action) {
        case 'inspectElement':
          this.inspectElement(request.selector);
          break;
        case 'getComponentData':
          this.getComponentData().then(sendResponse);
          return true;
        case 'updateProps':
          this.updateProps(request.props).then(sendResponse);
          return true;
        case 'getInspectionHistory':
          sendResponse(this.inspectionHistory);
          break;
        case 'clearHistory':
          this.inspectionHistory = [];
          sendResponse({ success: true });
          break;
      }
      return false;
    });
  }

  setupHighlightOverlay() {
    // Create highlight overlay for selected elements
    const overlay = document.createElement('div');
    overlay.id = 'wci-highlight-overlay';
    overlay.style.cssText = `
      position: fixed;
      border: 2px solid #00ff00;
      background: rgba(0, 255, 0, 0.1);
      pointer-events: none;
      z-index: 999999;
      display: none;
    `;
    document.body.appendChild(overlay);

    // Add click handler for element selection
    document.addEventListener('click', (e) => {
      if (e.altKey && e.shiftKey) {
        e.preventDefault();
        e.stopPropagation();
        this.selectElement(e.target);
      }
    }, true);
  }

  selectElement(element) {
    this.selectedElement = element;
    const overlay = document.getElementById('wci-highlight-overlay');
    const rect = element.getBoundingClientRect();
    
    overlay.style.display = 'block';
    overlay.style.left = rect.left + 'px';
    overlay.style.top = rect.top + 'px';
    overlay.style.width = rect.width + 'px';
    overlay.style.height = rect.height + 'px';

    // Get component data
    this.extractComponentData(element);
    
    // Notify popup
    chrome.runtime.sendMessage({
      action: 'elementSelected',
      data: this.componentData
    });

    // Save to history
    this.saveToHistory();
  }

  async inspectElement(selector) {
    const element = document.querySelector(selector);
    if (element) {
      this.selectElement(element);
    }
  }

  extractComponentData(element) {
    const data = {
      tagName: element.tagName,
      selector: this.getCSSSelector(element),
      attributes: {},
      props: {},
      state: {},
      events: [],
      framework: this.frameworkDetected,
      timestamp: Date.now()
    };

    // Extract attributes
    Array.from(element.attributes).forEach(attr => {
      data.attributes[attr.name] = attr.value;
    });

    // Try to extract React component data
    if (this.frameworkDetected === 'react') {
      this.extractReactData(element, data);
    }

    // Try to extract Vue component data
    if (this.frameworkDetected === 'vue') {
      this.extractVueData(element, data);
    }

    // Try to extract Web Component data
    if (this.frameworkDetected === 'web-components' || element.shadowRoot) {
      this.extractWebComponentData(element, data);
    }

    // Extract event listeners
    data.events = this.extractEventListeners(element);

    this.componentData = data;
  }

  getCSSSelector(element) {
    if (element.id) {
      return `#${element.id}`;
    }
    if (element.className && typeof element.className === 'string') {
      const classes = element.className.split(' ').filter(c => c).join('.');
      if (classes) {
        return `${element.tagName.toLowerCase()}.${classes}`;
      }
    }
    // Fallback to tag name
    return element.tagName.toLowerCase();
  }

  extractReactData(element, data) {
    try {
      // Try to find React fiber node
      const fiberKey = Object.keys(element).find(key => 
        key.startsWith('__reactFiber$') || key.startsWith('__reactInternalInstance$')
      );
      
      if (fiberKey) {
        const fiber = element[fiberKey];
        let current = fiber;
        
        // Traverse up to find component instance
        while (current) {
          if (current.memoizedProps) {
            data.props = { ...data.props, ...current.memoizedProps };
          }
          if (current.memoizedState) {
            data.state = { ...data.state, ...current.memoizedState };
          }
          current = current.return;
        }
      }
    } catch (e) {
      console.warn('[WCI] Could not extract React data:', e);
    }
  }

  extractVueData(element, data) {
    try {
      // Try to find Vue instance
      const vueKey = Object.keys(element).find(key => 
        key.startsWith('__vue__')
      );
      
      if (vueKey) {
        const vueInstance = element[vueKey];
        if (vueInstance.$data) {
          data.state = { ...vueInstance.$data };
        }
        if (vueInstance.$props) {
          data.props = { ...vueInstance.$props };
        }
      }
    } catch (e) {
      console.warn('[WCI] Could not extract Vue data:', e);
    }
  }

  extractWebComponentData(element, data) {
    try {
      // Get properties from the custom element
      const proto = Object.getPrototypeOf(element);
      const observedAttributes = element.constructor.observedAttributes || [];
      
      // Get all enumerable properties
      const props = Object.getOwnPropertyNames(element);
      props.forEach(prop => {
        if (!prop.startsWith('_') && !prop.startsWith('$') && prop !== 'tagName') {
          try {
            const value = element[prop];
            if (typeof value !== 'function') {
              data.props[prop] = value;
            }
          } catch (e) {
            // Skip getters that might throw
          }
        }
      });

      // Check shadow DOM
      if (element.shadowRoot) {
        data.shadowRoot = true;
        data.shadowChildren = element.shadowRoot.children.length;
      }
    } catch (e) {
      console.warn('[WCI] Could not extract Web Component data:', e);
    }
  }

  extractEventListeners(element) {
    const events = [];
    const eventTypes = ['click', 'change', 'input', 'submit', 'mouseover', 'mouseout', 'keydown', 'keyup'];
    
    eventTypes.forEach(eventType => {
      const handlerName = `on${eventType}`;
      if (element[handlerName]) {
        events.push({
          type: eventType,
          hasHandler: true
        });
      }
    });

    return events;
  }

  async getComponentData() {
    return this.componentData;
  }

  async updateProps(newProps) {
    if (!this.selectedElement) {
      return { success: false, error: 'No element selected' };
    }

    try {
      Object.entries(newProps).forEach(([key, value]) => {
        // Try to set as property first
        if (key in this.selectedElement) {
          this.selectedElement[key] = value;
        }
        // Also try as attribute
        if (typeof value === 'string') {
          this.selectedElement.setAttribute(key, value);
        }
      });

      // Trigger re-render for React/Vue if needed
      this.triggerReRender();

      return { success: true };
    } catch (e) {
      return { success: false, error: e.message };
    }
  }

  triggerReRender() {
    try {
      // Dispatch events to trigger re-renders
      this.selectedElement.dispatchEvent(new Event('input', { bubbles: true }));
      this.selectedElement.dispatchEvent(new Event('change', { bubbles: true }));
    } catch (e) {
      console.warn('[WCI] Could not trigger re-render:', e);
    }
  }

  saveToHistory() {
    if (!this.componentData) return;

    const historyItem = {
      id: Date.now(),
      selector: this.componentData.selector,
      tagName: this.componentData.tagName,
      framework: this.componentData.framework,
      timestamp: this.componentData.timestamp,
      propsCount: Object.keys(this.componentData.props).length,
      stateCount: Object.keys(this.componentData.state).length
    };

    this.inspectionHistory.unshift(historyItem);
    
    // Keep only last 50 items
    if (this.inspectionHistory.length > 50) {
      this.inspectionHistory.pop();
    }

    // Sync with storage
    this.syncHistory();
  }

  async syncHistory() {
    try {
      await chrome.storage.local.set({ inspectionHistory: this.inspectionHistory });
    } catch (e) {
      console.warn('[WCI] Could not sync history:', e);
    }
  }

  async loadHistory() {
    try {
      const result = await chrome.storage.local.get(['inspectionHistory']);
      if (result.inspectionHistory) {
        this.inspectionHistory = result.inspectionHistory;
      }
    } catch (e) {
      console.warn('[WCI] Could not load history:', e);
    }
  }
}

// Initialize inspector
const inspector = new WebComponentInspector();

// Listen for element selection via keyboard shortcut
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const overlay = document.getElementById('wci-highlight-overlay');
    if (overlay) {
      overlay.style.display = 'none';
    }
  }
});
