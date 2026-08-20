// Sidebar component for displaying AI summaries on YouTube video pages

class SummarySidebar {
  constructor() {
    this.sidebarElement = null;
    this.isOpen = false;
    this.currentVideoId = null;
    this.init();
  }

  init() {
    // Listen for URL changes
    let lastUrl = location.href;
    new MutationObserver(() => {
      const url = location.href;
      if (url !== lastUrl) {
        lastUrl = url;
        this.checkAndShowSidebar();
      }
    }).observe(document, { subtree: true, childList: true });

    // Initial check
    setTimeout(() => this.checkAndShowSidebar(), 1000);
  }

  checkAndShowSidebar() {
    const videoId = this.getVideoId();
    if (videoId && videoId !== this.currentVideoId) {
      this.currentVideoId = videoId;
      this.createSidebar();
      this.loadSummary(videoId);
    }
  }

  getVideoId() {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('v');
  }

  createSidebar() {
    // Remove existing sidebar if any
    if (this.sidebarElement) {
      this.sidebarElement.remove();
    }

    // Create sidebar container
    this.sidebarElement = document.createElement('div');
    this.sidebarElement.id = 'ai-summary-sidebar';
    this.sidebarElement.innerHTML = `
      <div class="sidebar-header">
        <h3>🤖 AI Video Summary</h3>
        <button class="toggle-btn" id="toggleSidebar">−</button>
      </div>
      <div class="sidebar-content" id="sidebarContent">
        <div class="loading">Loading summary...</div>
      </div>
      <div class="sidebar-footer">
        <button class="action-btn" id="refreshSummary">🔄 Refresh</button>
        <button class="action-btn" id="saveSummary">💾 Save</button>
      </div>
    `;

    // Add styles
    this.addStyles();

    // Append to page
    document.body.appendChild(this.sidebarElement);

    // Add event listeners
    this.addEventListeners();
  }

  addStyles() {
    const style = document.createElement('style');
    style.textContent = `
      #ai-summary-sidebar {
        position: fixed;
        top: 80px;
        right: 20px;
        width: 350px;
        max-height: calc(100vh - 100px);
        background: white;
        border-radius: 12px;
        box-shadow: 0 4px 20px rgba(0,0,0,0.2);
        z-index: 9999;
        overflow: hidden;
        font-family: 'Roboto', Arial, sans-serif;
        transition: all 0.3s ease;
      }

      #ai-summary-sidebar.minimized {
        width: 60px;
        height: 60px;
        max-height: 60px;
      }

      .sidebar-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 1rem;
        background: linear-gradient(135deg, #ff0000, #cc0000);
        color: white;
      }

      .sidebar-header h3 {
        margin: 0;
        font-size: 1rem;
        font-weight: 600;
      }

      .toggle-btn {
        background: rgba(255,255,255,0.2);
        border: none;
        color: white;
        width: 30px;
        height: 30px;
        border-radius: 50%;
        cursor: pointer;
        font-size: 1.2rem;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .toggle-btn:hover {
        background: rgba(255,255,255,0.3);
      }

      .sidebar-content {
        padding: 1rem;
        max-height: calc(100vh - 180px);
        overflow-y: auto;
      }

      .sidebar-content::-webkit-scrollbar {
        width: 6px;
      }

      .sidebar-content::-webkit-scrollbar-thumb {
        background: #ccc;
        border-radius: 3px;
      }

      .summary-text {
        font-size: 0.9rem;
        line-height: 1.5;
        margin-bottom: 1rem;
        color: #333;
      }

      .key-points {
        list-style: none;
        padding: 0;
      }

      .key-points li {
        position: relative;
        padding-left: 1.5rem;
        margin-bottom: 0.75rem;
        font-size: 0.85rem;
        color: #444;
      }

      .key-points li::before {
        content: '✓';
        position: absolute;
        left: 0;
        color: #ff0000;
        font-weight: bold;
      }

      .sidebar-footer {
        display: flex;
        gap: 0.5rem;
        padding: 1rem;
        border-top: 1px solid #eee;
      }

      .action-btn {
        flex: 1;
        padding: 0.5rem;
        border: 1px solid #ddd;
        background: white;
        border-radius: 6px;
        cursor: pointer;
        font-size: 0.85rem;
        transition: all 0.2s;
      }

      .action-btn:hover {
        background: #f5f5f5;
        border-color: #ff0000;
      }

      .loading {
        text-align: center;
        padding: 2rem;
        color: #666;
      }

      .error {
        color: #ff0000;
        padding: 1rem;
        text-align: center;
      }

      .cached-notice {
        background: #e8f5e9;
        color: #2e7d32;
        padding: 0.5rem;
        border-radius: 4px;
        font-size: 0.75rem;
        margin-bottom: 1rem;
        text-align: center;
      }
    `;
    document.head.appendChild(style);
  }

  async loadSummary(videoId) {
    const contentDiv = document.getElementById('sidebarContent');
    if (!contentDiv) return;

    contentDiv.innerHTML = '<div class="loading">🤖 Generating AI summary...</div>';

    try {
      const response = await fetch('http://localhost:3000/api/summary/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ videoId })
      });

      const data = await response.json();

      if (response.ok) {
        contentDiv.innerHTML = `
          ${data.cached ? '<div class="cached-notice">✓ Summary from cache</div>' : ''}
          <div class="summary-text">${data.summary}</div>
          <h4 style="font-size: 0.9rem; margin-bottom: 0.5rem;">Key Points:</h4>
          <ul class="key-points">
            ${data.keyPoints.map(point => `<li>${point}</li>`).join('')}
          </ul>
        `;
      } else {
        contentDiv.innerHTML = `<div class="error">❌ ${data.error || 'Failed to generate summary'}</div>`;
      }
    } catch (error) {
      contentDiv.innerHTML = `<div class="error">❌ Error: ${error.message}</div>`;
    }
  }

  addEventListeners() {
    const toggleBtn = document.getElementById('toggleSidebar');
    const refreshBtn = document.getElementById('refreshSummary');
    const saveBtn = document.getElementById('saveSummary');

    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        this.sidebarElement.classList.toggle('minimized');
        toggleBtn.textContent = this.sidebarElement.classList.contains('minimized') ? '+' : '−';
      });
    }

    if (refreshBtn) {
      refreshBtn.addEventListener('click', () => {
        if (this.currentVideoId) {
          this.loadSummary(this.currentVideoId);
        }
      });
    }

    if (saveBtn) {
      saveBtn.addEventListener('click', () => {
        this.saveToHistory();
      });
    }
  }

  async saveToHistory() {
    const saveBtn = document.getElementById('saveSummary');
    if (!saveBtn) return;

    const originalText = saveBtn.textContent;
    saveBtn.textContent = '⏳ Saving...';

    try {
      // Summary is already saved in database when generated
      // This could be extended to save to user's personal history
      saveBtn.textContent = '✓ Saved!';
      setTimeout(() => {
        saveBtn.textContent = originalText;
      }, 2000);
    } catch (error) {
      saveBtn.textContent = '❌ Error';
      setTimeout(() => {
        saveBtn.textContent = originalText;
      }, 2000);
    }
  }
}

// Initialize sidebar
const summarySidebar = new SummarySidebar();
