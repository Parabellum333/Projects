// AI Browser Companion - Sidebar with AI features

(function() {
  if (window.aiCompanionLoaded) return;
  window.aiCompanionLoaded = true;

  const SIDEBAR_ID = 'ai-companion-sidebar';
  
  function createSidebar() {
    if (document.getElementById(SIDEBAR_ID)) return;

    const sidebar = document.createElement('div');
    sidebar.id = SIDEBAR_ID;
    sidebar.innerHTML = `
      <div class="ai-sidebar-header">
        <h3>AI Companion</h3>
        <button class="ai-close-btn">&times;</button>
      </div>
      <div class="ai-sidebar-content">
        <div class="ai-tab-buttons">
          <button class="ai-tab active" data-tab="summary">Summary</button>
          <button class="ai-tab" data-tab="chat">Chat</button>
          <button class="ai-tab" data-tab="pdf">PDF Chat</button>
        </div>
        <div class="ai-tab-content" id="summary-tab">
          <button id="ai-summarize-btn">Summarize Page</button>
          <div id="ai-summary-result"></div>
        </div>
        <div class="ai-tab-content hidden" id="chat-tab">
          <div id="ai-chat-messages"></div>
          <div class="ai-chat-input-container">
            <input type="text" id="ai-chat-input" placeholder="Ask AI...">
            <button id="ai-chat-send">Send</button>
          </div>
        </div>
        <div class="ai-tab-content hidden" id="pdf-tab">
          <input type="file" id="ai-pdf-upload" accept=".pdf">
          <div id="ai-pdf-status"></div>
          <div id="ai-pdf-chat" class="hidden">
            <input type="text" id="ai-pdf-question" placeholder="Ask about PDF...">
            <button id="ai-pdf-ask">Ask</button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(sidebar);
    setupSidebarEvents();
  }

  function setupSidebarEvents() {
    const sidebar = document.getElementById(SIDEBAR_ID);
    
    // Close button
    sidebar.querySelector('.ai-close-btn').addEventListener('click', () => {
      sidebar.style.display = 'none';
    });

    // Tab switching
    sidebar.querySelectorAll('.ai-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        sidebar.querySelectorAll('.ai-tab').forEach(t => t.classList.remove('active'));
        sidebar.querySelectorAll('.ai-tab-content').forEach(c => c.classList.add('hidden'));
        
        tab.classList.add('active');
        document.getElementById(`${tab.dataset.tab}-tab`).classList.remove('hidden');
      });
    });

    // Summarize button
    sidebar.querySelector('#ai-summarize-btn').addEventListener('click', async () => {
      const resultDiv = sidebar.querySelector('#ai-summary-result');
      resultDiv.textContent = 'Generating summary...';
      
      const content = document.body.innerText;
      chrome.runtime.sendMessage({ action: 'summarizePage', text: content }, (response) => {
        if (response && response.success) {
          resultDiv.textContent = response.summary;
        } else {
          resultDiv.textContent = 'Error generating summary';
        }
      });
    });

    // Chat functionality
    const chatInput = sidebar.querySelector('#ai-chat-input');
    const chatSend = sidebar.querySelector('#ai-chat-send');
    const chatMessages = sidebar.querySelector('#ai-chat-messages');
    
    chatSend.addEventListener('click', () => sendChatMessage(chatInput.value, chatMessages));
    chatInput.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') sendChatMessage(chatInput.value, chatMessages);
    });

    // PDF upload
    sidebar.querySelector('#ai-pdf-upload').addEventListener('change', handlePdfUpload);
    
    sidebar.querySelector('#ai-pdf-ask').addEventListener('click', () => {
      const question = sidebar.querySelector('#ai-pdf-question').value;
      // Send question to backend
    });
  }

  function sendChatMessage(message, container) {
    if (!message.trim()) return;
    
    const userMsg = document.createElement('div');
    userMsg.className = 'ai-message user';
    userMsg.textContent = message;
    container.appendChild(userMsg);
    
    chrome.runtime.sendMessage({
      action: 'chatWithAI',
      messages: [{ role: 'user', content: message }]
    }, (response) => {
      const aiMsg = document.createElement('div');
      aiMsg.className = 'ai-message ai';
      aiMsg.textContent = response?.response || 'Error processing request';
      container.appendChild(aiMsg);
    });
  }

  function handlePdfUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const formData = new FormData();
    formData.append('pdf', file);
    
    // Upload to backend
    document.getElementById('ai-pdf-status').textContent = 'Uploading...';
  }

  // Add toggle button to page
  function addToggleButton() {
    const toggleBtn = document.createElement('button');
    toggleBtn.id = 'ai-companion-toggle';
    toggleBtn.textContent = '🤖';
    toggleBtn.style.cssText = `
      position: fixed;
      bottom: 20px;
      right: 20px;
      z-index: 999999;
      width: 50px;
      height: 50px;
      border-radius: 50%;
      border: none;
      background: #4A90D9;
      color: white;
      font-size: 24px;
      cursor: pointer;
      box-shadow: 0 2px 10px rgba(0,0,0,0.3);
    `;
    
    toggleBtn.addEventListener('click', () => {
      const sidebar = document.getElementById(SIDEBAR_ID);
      if (sidebar) {
        sidebar.style.display = sidebar.style.display === 'none' ? 'block' : 'flex';
      } else {
        createSidebar();
      }
    });
    
    document.body.appendChild(toggleBtn);
  }

  // Initialize when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      addToggleButton();
    });
  } else {
    addToggleButton();
  }
})();
