/**
 * Web Component Inspector - DevTools Panel Script
 * Provides advanced inspection capabilities in Chrome DevTools
 */

class DevToolsPanel {
  constructor() {
    this.components = [];
    this.init();
  }

  init() {
    document.getElementById('scan-components').addEventListener('click', () => {
      this.scanForComponents();
    });

    // Connect to devtools
    if (chrome.devtools) {
      chrome.devtools.panels.create(
        'Web Components',
        'icons/icon48.png',
        'devtools.html',
        (panel) => {
          console.log('[WCI] DevTools panel created');
        }
      );
    }
  }

  async scanForComponents() {
    const treeContainer = document.getElementById('component-tree');
    treeContainer.innerHTML = '<p>Scanning...</p>';

    try {
      // Execute script in the page context
      const results = await chrome.tabs.executeScript({
        code: `
          (function() {
            const components = [];
            
            // Find all custom elements
            document.querySelectorAll('*').forEach(el => {
              if (el.tagName.includes('-') || el.shadowRoot) {
                components.push({
                  tagName: el.tagName,
                  id: el.id || null,
                  className: el.className || null,
                  hasShadowRoot: !!el.shadowRoot,
                  attributes: Array.from(el.attributes).map(a => ({ name: a.name, value: a.value }))
                });
              }
            });
            
            return components;
          })()
        `
      });

      this.components = results[0];
      this.renderComponentTree(this.components);
    } catch (error) {
      treeContainer.innerHTML = `<p>Error: ${error.message}</p>`;
    }
  }

  renderComponentTree(components) {
    const container = document.getElementById('component-tree');
    
    if (components.length === 0) {
      container.innerHTML = '<p>No web components found on this page</p>';
      return;
    }

    container.innerHTML = '';
    
    components.forEach((comp, index) => {
      const item = document.createElement('div');
      item.className = 'tree-item';
      item.innerHTML = `
        <strong>&lt;${comp.tagName.toLowerCase()}&gt;</strong>
        ${comp.id ? `<span style="color: #9b59b6;">#${comp.id}</span>` : ''}
        ${comp.hasShadowRoot ? '<span style="color: #27ae60;">🌑 Shadow DOM</span>' : ''}
      `;
      
      item.addEventListener('click', () => {
        this.selectComponent(index);
      });
      
      container.appendChild(item);
    });
  }

  selectComponent(index) {
    const component = this.components[index];
    
    // Highlight the component in the page
    chrome.tabs.executeScript({
      code: `
        (function() {
          const selector = '${component.id ? '#' + component.id : component.tagName.toLowerCase()}';
          const element = document.querySelector(selector);
          if (element) {
            element.style.outline = '3px solid #3498db';
            setTimeout(() => {
              element.style.outline = '';
            }, 2000);
          }
        })()
      `
    });
  }
}

// Initialize devtools panel
const devtools = new DevToolsPanel();
