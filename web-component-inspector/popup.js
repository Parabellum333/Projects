/**
 * Web Component Inspector - Popup Script
 * Handles UI interactions and communication with content script
 */

class PopupController {
  constructor() {
    this.currentComponentData = null;
    this.activeTab = null;
    this.init();
  }

  async init() {
    await this.getActiveTab();
    this.setupEventListeners();
    this.setupTabNavigation();
    this.loadSettings();
    this.loadHistory();
    
    // Listen for messages from content script
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      if (request.action === 'elementSelected') {
        this.displayComponentData(request.data);
      }
      return false;
    });
  }

  async getActiveTab() {
    return new Promise((resolve) => {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        this.activeTab = tabs[0];
        resolve(this.activeTab);
      });
    });
  }

  setupEventListeners() {
    // Select element button
    document.getElementById('select-element-btn').addEventListener('click', () => {
      this.selectElement();
    });

    // Refresh button
    document.getElementById('refresh-btn').addEventListener('click', () => {
      this.refreshData();
    });

    // Edit props button
    document.getElementById('edit-props-btn').addEventListener('click', () => {
      this.openPropsEditor();
    });

    // Modal close buttons
    document.getElementById('close-modal-btn').addEventListener('click', () => {
      this.closePropsEditor();
    });

    document.getElementById('cancel-props-btn').addEventListener('click', () => {
      this.closePropsEditor();
    });

    // Save props button
    document.getElementById('save-props-btn').addEventListener('click', () => {
      this.saveProps();
    });

    // Clear history button
    document.getElementById('clear-history-btn').addEventListener('click', () => {
      this.clearHistory();
    });

    // Settings inputs
    document.getElementById('auto-highlight').addEventListener('change', (e) => {
      this.saveSetting('autoHighlight', e.target.checked);
    });

    document.getElementById('max-history').addEventListener('change', (e) => {
      this.saveSetting('maxHistoryItems', parseInt(e.target.value));
    });
  }

  setupTabNavigation() {
    const tabButtons = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    tabButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const tabId = btn.dataset.tab;

        // Update active button
        tabButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        // Update active content
        tabContents.forEach(content => {
          content.classList.remove('active');
          if (content.id === `${tabId}-tab`) {
            content.classList.add('active');
          }
        });

        // Load history when switching to history tab
        if (tabId === 'history') {
          this.loadHistory();
        }
      });
    });
  }

  async selectElement() {
    if (!this.activeTab) {
      await this.getActiveTab();
    }

    try {
      // Send message to content script to enable selection mode
      chrome.tabs.sendMessage(this.activeTab.id, {
        action: 'enableSelectionMode'
      }, (response) => {
        if (chrome.runtime.lastError) {
          // Content script not loaded, reload page
          alert('Please refresh the page to use the inspector');
        } else {
          alert('Now click on any element with Alt+Shift+Click to inspect it');
        }
      });
    } catch (error) {
      console.error('[WCI] Error selecting element:', error);
      alert('Could not connect to the page. Please refresh and try again.');
    }
  }

  async refreshData() {
    if (!this.activeTab) {
      await this.getActiveTab();
    }

    try {
      chrome.tabs.sendMessage(this.activeTab.id, {
        action: 'getComponentData'
      }, (response) => {
        if (response) {
          this.displayComponentData(response);
        }
      });
    } catch (error) {
      console.error('[WCI] Error refreshing data:', error);
    }
  }

  displayComponentData(data) {
    if (!data) {
      return;
    }

    this.currentComponentData = data;

    // Show selection details
    document.getElementById('no-selection').style.display = 'none';
    document.getElementById('selection-details').style.display = 'block';

    // Update basic info
    document.getElementById('tag-name').textContent = data.tagName;
    document.getElementById('selector').textContent = data.selector;

    // Update framework badge
    const badge = document.getElementById('framework-badge');
    badge.textContent = data.framework || 'Unknown';
    badge.className = 'badge ' + (data.framework || 'unknown');

    // Display props
    this.renderDataContainer('props-container', data.props);

    // Display state
    this.renderDataContainer('state-container', data.state);

    // Display events
    this.renderEventsContainer(data.events);

    // Display attributes
    this.renderDataContainer('attributes-container', data.attributes);
  }

  renderDataContainer(containerId, data) {
    const container = document.getElementById(containerId);
    container.innerHTML = '';

    if (!data || Object.keys(data).length === 0) {
      container.innerHTML = '<div class="empty-state"><p>No data available</p></div>';
      return;
    }

    Object.entries(data).forEach(([key, value]) => {
      const item = document.createElement('div');
      item.className = 'data-item';

      const valueType = typeof value;
      let displayValue = value;

      if (valueType === 'object' && value !== null) {
        displayValue = JSON.stringify(value);
        item.querySelector('.data-value').classList.add('object');
      }

      item.innerHTML = `
        <span class="data-key">${this.escapeHtml(key)}</span>
        <span class="data-value ${valueType === 'object' ? 'object' : ''}">${this.escapeHtml(displayValue)}</span>
      `;

      container.appendChild(item);
    });
  }

  renderEventsContainer(events) {
    const container = document.getElementById('events-container');
    container.innerHTML = '';

    if (!events || events.length === 0) {
      container.innerHTML = '<div class="empty-state"><p>No events detected</p></div>';
      return;
    }

    events.forEach(event => {
      const item = document.createElement('div');
      item.className = 'data-item';
      item.innerHTML = `
        <span class="data-key">${event.type}</span>
        <span class="data-value">${event.hasHandler ? '✓ Handler attached' : 'No handler'}</span>
      `;
      container.appendChild(item);
    });
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  openPropsEditor() {
    if (!this.currentComponentData || !this.currentComponentData.props) {
      alert('No props to edit');
      return;
    }

    const form = document.getElementById('props-editor-form');
    form.innerHTML = '';

    Object.entries(this.currentComponentData.props).forEach(([key, value]) => {
      const group = document.createElement('div');
      group.className = 'prop-input-group';

      const label = document.createElement('label');
      label.textContent = key;
      label.htmlFor = `prop-${key}`;

      const input = document.createElement('textarea');
      input.id = `prop-${key}`;
      input.dataset.key = key;
      
      // Format value for editing
      if (typeof value === 'object') {
        input.value = JSON.stringify(value, null, 2);
      } else {
        input.value = String(value);
      }

      group.appendChild(label);
      group.appendChild(input);
      form.appendChild(group);
    });

    document.getElementById('props-editor-modal').style.display = 'flex';
  }

  closePropsEditor() {
    document.getElementById('props-editor-modal').style.display = 'none';
  }

  async saveProps() {
    const form = document.getElementById('props-editor-form');
    const inputs = form.querySelectorAll('textarea');
    const newProps = {};

    inputs.forEach(input => {
      const key = input.dataset.key;
      let value = input.value;

      // Try to parse as JSON
      try {
        value = JSON.parse(value);
      } catch (e) {
        // Keep as string if not valid JSON
      }

      newProps[key] = value;
    });

    try {
      chrome.tabs.sendMessage(this.activeTab.id, {
        action: 'updateProps',
        props: newProps
      }, (response) => {
        if (response && response.success) {
          alert('Props updated successfully!');
          this.closePropsEditor();
          this.refreshData();
        } else {
          alert('Failed to update props: ' + (response?.error || 'Unknown error'));
        }
      });
    } catch (error) {
      console.error('[WCI] Error saving props:', error);
      alert('Could not save props. Make sure the page is refreshed.');
    }
  }

  async loadHistory() {
    try {
      const result = await chrome.storage.local.get(['inspectionHistory']);
      const history = result.inspectionHistory || [];

      const container = document.getElementById('history-list');
      
      if (history.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>No inspection history yet</p></div>';
        return;
      }

      container.innerHTML = '';
      history.forEach(item => {
        const historyItem = document.createElement('div');
        historyItem.className = 'history-item';
        historyItem.innerHTML = `
          <div class="history-item-header">
            <span class="history-tag">${item.tagName}</span>
            <span class="history-time">${this.formatTime(item.timestamp)}</span>
          </div>
          <div class="history-selector">${this.escapeHtml(item.selector)}</div>
          <div class="history-meta">
            <span>${item.framework}</span>
            <span>${item.propsCount} props</span>
            <span>${item.stateCount} state</span>
          </div>
        `;

        historyItem.addEventListener('click', () => {
          this.loadHistoryItem(item);
        });

        container.appendChild(historyItem);
      });
    } catch (error) {
      console.error('[WCI] Error loading history:', error);
    }
  }

  formatTime(timestamp) {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now - date;

    if (diff < 60000) {
      return 'Just now';
    } else if (diff < 3600000) {
      return `${Math.floor(diff / 60000)}m ago`;
    } else if (diff < 86400000) {
      return `${Math.floor(diff / 3600000)}h ago`;
    } else {
      return date.toLocaleDateString();
    }
  }

  async loadHistoryItem(item) {
    try {
      chrome.tabs.sendMessage(this.activeTab.id, {
        action: 'inspectElement',
        selector: item.selector
      }, (response) => {
        // Switch to inspector tab
        document.querySelector('[data-tab="inspector"]').click();
      });
    } catch (error) {
      console.error('[WCI] Error loading history item:', error);
    }
  }

  async clearHistory() {
    if (!confirm('Are you sure you want to clear all inspection history?')) {
      return;
    }

    try {
      await chrome.storage.local.set({ inspectionHistory: [] });
      
      // Also clear in content script
      chrome.tabs.sendMessage(this.activeTab.id, {
        action: 'clearHistory'
      });

      this.loadHistory();
    } catch (error) {
      console.error('[WCI] Error clearing history:', error);
    }
  }

  async loadSettings() {
    try {
      const result = await chrome.storage.local.get(['settings']);
      const settings = result.settings || {};

      if (settings.autoHighlight !== undefined) {
        document.getElementById('auto-highlight').checked = settings.autoHighlight;
      }

      if (settings.maxHistoryItems !== undefined) {
        document.getElementById('max-history').value = settings.maxHistoryItems;
      }
    } catch (error) {
      console.error('[WCI] Error loading settings:', error);
    }
  }

  async saveSetting(key, value) {
    try {
      const result = await chrome.storage.local.get(['settings']);
      const settings = result.settings || {};
      settings[key] = value;

      await chrome.storage.local.set({ settings });
    } catch (error) {
      console.error('[WCI] Error saving setting:', error);
    }
  }
}

// Initialize popup controller
const popup = new PopupController();
