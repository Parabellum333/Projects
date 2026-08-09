// Content script - injects sidebar and handles page interaction

let sidebarInjected = false;
let sidebarElement = null;

// Listen for messages from popup or background
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'toggleSidebar') {
    toggleSidebar();
    sendResponse({ success: true });
  } else if (request.action === 'getPageContent') {
    const content = getPageContent();
    sendResponse({ success: true, data: content });
  } else if (request.action === 'getSelectedText') {
    const selectedText = getSelectedText();
    sendResponse({ success: true, data: selectedText });
  }
  return true;
});

function getPageContent() {
  // Extract main content from the page
  const title = document.title;
  const metaDescription = document.querySelector('meta[name="description"]')?.content || '';
  const headings = Array.from(document.querySelectorAll('h1, h2, h3')).map(h => h.textContent.trim()).filter(Boolean);
  const paragraphs = Array.from(document.querySelectorAll('p')).map(p => p.textContent.trim()).filter(Boolean);
  const mainContent = document.querySelector('main, article, .content, #content')?.textContent || '';
  
  return {
    url: window.location.href,
    title,
    metaDescription,
    headings,
    paragraphs: paragraphs.slice(0, 50), // Limit to first 50 paragraphs
    mainContent: mainContent.slice(0, 10000) // Limit content length
  };
}

function getSelectedText() {
  return window.getSelection()?.toString().trim() || '';
}

function toggleSidebar() {
  if (sidebarInjected) {
    closeSidebar();
  } else {
    injectSidebar();
  }
}

function injectSidebar() {
  if (sidebarInjected) return;

  // Create sidebar container
  sidebarElement = document.createElement('div');
  sidebarElement.id = 'ai-sidebar-container';
  sidebarElement.innerHTML = `
    <style>
      #ai-sidebar-container {
        position: fixed;
        top: 0;
        right: -450px;
        width: 450px;
        height: 100vh;
        background: white;
        box-shadow: -2px 0 10px rgba(0,0,0,0.2);
        z-index: 2147483647;
        transition: right 0.3s ease;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
        overflow: hidden;
      }
      
      #ai-sidebar-container.open {
        right: 0;
      }
      
      #ai-sidebar-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 15px;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
      }
      
      #ai-sidebar-title {
        font-size: 16px;
        font-weight: bold;
      }
      
      #ai-sidebar-close {
        background: none;
        border: none;
        color: white;
        font-size: 24px;
        cursor: pointer;
        padding: 0;
        width: 30px;
        height: 30px;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      
      #ai-sidebar-tabs {
        display: flex;
        border-bottom: 1px solid #e0e0e0;
      }
      
      .ai-sidebar-tab {
        flex: 1;
        padding: 12px 8px;
        text-align: center;
        cursor: pointer;
        border: none;
        background: #f5f5f5;
        font-size: 13px;
        transition: all 0.2s;
      }
      
      .ai-sidebar-tab.active {
        background: white;
        border-bottom: 2px solid #667eea;
        color: #667eea;
        font-weight: 600;
      }
      
      .ai-sidebar-tab:hover:not(.active) {
        background: #e8e8e8;
      }
      
      #ai-sidebar-content {
        height: calc(100vh - 110px);
        overflow-y: auto;
        padding: 15px;
      }
      
      .ai-sidebar-panel {
        display: none;
      }
      
      .ai-sidebar-panel.active {
        display: block;
      }
      
      .ai-btn {
        width: 100%;
        padding: 12px;
        margin: 8px 0;
        border: none;
        border-radius: 8px;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        font-size: 14px;
        font-weight: 600;
        cursor: pointer;
        transition: transform 0.2s, box-shadow 0.2s;
      }
      
      .ai-btn:hover {
        transform: translateY(-2px);
        box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
      }
      
      .ai-btn:disabled {
        opacity: 0.6;
        cursor: not-allowed;
        transform: none;
      }
      
      .ai-btn-secondary {
        background: #f0f0f0;
        color: #333;
      }
      
      .ai-input {
        width: 100%;
        padding: 10px;
        border: 1px solid #ddd;
        border-radius: 8px;
        font-size: 14px;
        margin: 8px 0;
        box-sizing: border-box;
      }
      
      .ai-input:focus {
        outline: none;
        border-color: #667eea;
      }
      
      .ai-chat-messages {
        height: calc(100% - 120px);
        overflow-y: auto;
        padding: 10px;
        background: #f9f9f9;
        border-radius: 8px;
        margin-bottom: 10px;
      }
      
      .ai-message {
        margin: 10px 0;
        padding: 12px;
        border-radius: 8px;
        max-width: 85%;
        word-wrap: break-word;
      }
      
      .ai-message.user {
        background: #667eea;
        color: white;
        margin-left: auto;
      }
      
      .ai-message.assistant {
        background: white;
        border: 1px solid #e0e0e0;
      }
      
      .ai-message.error {
        background: #ffebee;
        color: #c62828;
        border: 1px solid #ef9a9a;
      }
      
      .ai-chat-input-container {
        display: flex;
        gap: 8px;
      }
      
      .ai-chat-input {
        flex: 1;
        padding: 10px;
        border: 1px solid #ddd;
        border-radius: 20px;
        font-size: 14px;
      }
      
      .ai-send-btn {
        width: 40px;
        height: 40px;
        border: none;
        border-radius: 50%;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        cursor: pointer;
        font-size: 18px;
      }
      
      .ai-file-drop {
        border: 2px dashed #ddd;
        border-radius: 8px;
        padding: 30px;
        text-align: center;
        cursor: pointer;
        transition: all 0.2s;
      }
      
      .ai-file-drop:hover {
        border-color: #667eea;
        background: #f5f5ff;
      }
      
      .ai-file-drop.dragover {
        border-color: #667eea;
        background: #e8eaff;
      }
      
      .ai-loading {
        display: inline-block;
        width: 20px;
        height: 20px;
        border: 3px solid rgba(255,255,255,0.3);
        border-radius: 50%;
        border-top-color: white;
        animation: spin 1s ease-in-out infinite;
      }
      
      @keyframes spin {
        to { transform: rotate(360deg); }
      }
      
      .ai-history-item {
        padding: 12px;
        border: 1px solid #e0e0e0;
        border-radius: 8px;
        margin: 8px 0;
        cursor: pointer;
        transition: all 0.2s;
      }
      
      .ai-history-item:hover {
        border-color: #667eea;
        background: #f5f5ff;
      }
      
      .ai-history-title {
        font-weight: 600;
        margin-bottom: 4px;
      }
      
      .ai-history-date {
        font-size: 12px;
        color: #666;
      }
      
      .ai-delete-btn {
        float: right;
        background: none;
        border: none;
        color: #c62828;
        cursor: pointer;
        font-size: 16px;
      }
    </style>
    
    <div id="ai-sidebar-header">
      <span id="ai-sidebar-title">🤖 AI Assistant</span>
      <button id="ai-sidebar-close">×</button>
    </div>
    
    <div id="ai-sidebar-tabs">
      <button class="ai-sidebar-tab active" data-tab="summarize">Sumarizează</button>
      <button class="ai-sidebar-tab" data-tab="chat">Chat PDF</button>
      <button class="ai-sidebar-tab" data-tab="generate">Generează</button>
      <button class="ai-sidebar-tab" data-tab="history">Istoric</button>
    </div>
    
    <div id="ai-sidebar-content">
      <!-- Summarize Panel -->
      <div id="ai-panel-summarize" class="ai-sidebar-panel active">
        <h3 style="margin-top: 0;">Rezumat Pagină</h3>
        <p style="color: #666; font-size: 14px;">Obține un rezumat AI al paginii curente</p>
        <button class="ai-btn" id="ai-summarize-btn">📄 Rezumă Pagina Curentă</button>
        <div id="ai-summarize-result" style="margin-top: 15px; padding: 15px; background: #f5f5f5; border-radius: 8px; display: none;"></div>
      </div>
      
      <!-- Chat PDF Panel -->
      <div id="ai-panel-chat" class="ai-sidebar-panel">
        <h3 style="margin-top: 0;">Chat cu PDF</h3>
        <div class="ai-file-drop" id="ai-pdf-drop">
          📁 Trage PDF aici sau click pentru încărcare
          <input type="file" id="ai-pdf-input" accept=".pdf" style="display: none;">
        </div>
        <div id="ai-pdf-status" style="margin: 10px 0; font-size: 14px;"></div>
        <div class="ai-chat-messages" id="ai-pdf-chat-messages">
          <div class="ai-message assistant">Încarcă un PDF și întreabă orice despre conținutul său!</div>
        </div>
        <div class="ai-chat-input-container">
          <input type="text" class="ai-chat-input" id="ai-pdf-chat-input" placeholder="Întreabă ceva despre PDF...">
          <button class="ai-send-btn" id="ai-pdf-send-btn">➤</button>
        </div>
      </div>
      
      <!-- Generate Panel -->
      <div id="ai-panel-generate" class="ai-sidebar-panel">
        <h3 style="margin-top: 0;">Generează Conținut</h3>
        <p style="color: #666; font-size: 14px;">Selectează text pe pagină pentru a genera conținut bazat pe el</p>
        <button class="ai-btn ai-btn-secondary" id="ai-get-selection-btn">📝 Preia Text Selectat</button>
        <textarea class="ai-input" id="ai-generation-prompt" rows="4" placeholder="Descrie ce vrei să generezi..." style="resize: vertical;"></textarea>
        <button class="ai-btn" id="ai-generate-btn">✨ Generează</button>
        <div id="ai-generation-result" style="margin-top: 15px; padding: 15px; background: #f5f5f5; border-radius: 8px; display: none; max-height: 300px; overflow-y: auto;"></div>
      </div>
      
      <!-- History Panel -->
      <div id="ai-panel-history" class="ai-sidebar-panel">
        <h3 style="margin-top: 0;">Istoric Conversații</h3>
        <button class="ai-btn ai-btn-secondary" id="ai-refresh-history-btn">🔄 Reîmprospătează</button>
        <div id="ai-history-list" style="margin-top: 15px;"></div>
      </div>
    </div>
  `;

  document.body.appendChild(sidebarElement);

  // Add event listeners
  document.getElementById('ai-sidebar-close').addEventListener('click', closeSidebar);
  
  // Tab switching
  document.querySelectorAll('.ai-sidebar-tab').forEach(tab => {
    tab.addEventListener('click', () => switchTab(tab.dataset.tab));
  });
  
  // Summarize button
  document.getElementById('ai-summarize-btn').addEventListener('click', summarizePage);
  
  // PDF upload
  document.getElementById('ai-pdf-drop').addEventListener('click', () => {
    document.getElementById('ai-pdf-input').click();
  });
  document.getElementById('ai-pdf-input').addEventListener('change', handlePdfUpload);
  
  // PDF drag and drop
  const dropZone = document.getElementById('ai-pdf-drop');
  dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('dragover');
  });
  dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('dragover');
  });
  dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    const files = e.dataTransfer.files;
    if (files.length > 0 && files[0].type === 'application/pdf') {
      processPdf(files[0]);
    }
  });
  
  // PDF chat
  document.getElementById('ai-pdf-send-btn').addEventListener('click', sendPdfChat);
  document.getElementById('ai-pdf-chat-input').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendPdfChat();
  });
  
  // Generation
  document.getElementById('ai-get-selection-btn').addEventListener('click', getSelectedTextForGeneration);
  document.getElementById('ai-generate-btn').addEventListener('click', generateContent);
  
  // History
  document.getElementById('ai-refresh-history-btn').addEventListener('click', loadHistory);
  
  // Open sidebar
  setTimeout(() => {
    sidebarElement.classList.add('open');
  }, 10);
  
  sidebarInjected = true;
  
  // Load history initially
  loadHistory();
}

function closeSidebar() {
  if (sidebarElement) {
    sidebarElement.classList.remove('open');
    setTimeout(() => {
      if (sidebarElement && !sidebarElement.classList.contains('open')) {
        sidebarElement.remove();
        sidebarElement = null;
        sidebarInjected = false;
      }
    }, 300);
  }
}

function switchTab(tabName) {
  document.querySelectorAll('.ai-sidebar-tab').forEach(tab => tab.classList.remove('active'));
  document.querySelectorAll('.ai-sidebar-panel').forEach(panel => panel.classList.remove('active'));
  
  document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
  document.getElementById(`ai-panel-${tabName}`).classList.add('active');
  
  if (tabName === 'history') {
    loadHistory();
  }
}

async function summarizePage() {
  const btn = document.getElementById('ai-summarize-btn');
  const resultDiv = document.getElementById('ai-summarize-result');
  
  btn.disabled = true;
  btn.innerHTML = '<span class="ai-loading"></span> Se rezumă...';
  resultDiv.style.display = 'none';
  
  try {
    const pageContent = getPageContent();
    const apiKey = await getApiKeyFromBackground();
    
    const messages = [
      { role: 'system', content: 'Ești un asistent util care rezumă conținutul paginilor web în limba română. Fă rezumate concise și informative.' },
      { role: 'user', content: `Te rog să rezumi această pagină web:\n\nTitlu: ${pageContent.title}\nURL: ${pageContent.url}\n\nConținut:\n${pageContent.mainContent || pageContent.paragraphs.join('\n')}` }
    ];
    
    const response = await callOpenAI(messages, apiKey);
    
    resultDiv.innerHTML = `<strong>Rezumat:</strong><br><br>${formatMarkdown(response)}`;
    resultDiv.style.display = 'block';
    
    // Save to history
    await saveConversationToHistory({
      title: `Rezumat: ${pageContent.title}`,
      type: 'summarize',
      messages: messages,
      response: response
    });
    
  } catch (error) {
    resultDiv.innerHTML = `<span style="color: red;">Eroare: ${error.message}</span>`;
    resultDiv.style.display = 'block';
  } finally {
    btn.disabled = false;
    btn.innerHTML = '📄 Rezumă Pagina Curentă';
  }
}

let pdfTextContent = '';
let pdfMessages = [];

async function handlePdfUpload(e) {
  const file = e.target.files[0];
  if (file) {
    await processPdf(file);
  }
}

async function processPdf(file) {
  const statusDiv = document.getElementById('ai-pdf-status');
  statusDiv.innerHTML = '⏳ Se procesează PDF...';
  
  try {
    // Load PDF.js from CDN
    if (typeof pdfjsLib === 'undefined') {
      await loadPdfJs();
    }
    
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    
    let fullText = '';
    statusDiv.innerHTML = `⏳ Se extrage text din ${pdf.numPages} pagini...`;
    
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items.map(item => item.str).join(' ');
      fullText += pageText + '\n\n';
    }
    
    pdfTextContent = fullText;
    statusDiv.innerHTML = `✅ PDF încărcat (${Math.round(file.size / 1024)} KB, ${pdf.numPages} pagini)`;
    
    pdfMessages = [
      { role: 'system', content: `Ești un asistent util care răspunde la întrebări despre documente PDF. Răspunde în limba română.\n\nConținut PDF:\n${fullText.slice(0, 50000)}` }
    ];
    
    // Clear chat
    document.getElementById('ai-pdf-chat-messages').innerHTML = '<div class="ai-message assistant">PDF încărcat! Întreabă-mă orice despre acest document.</div>';
    
  } catch (error) {
    statusDiv.innerHTML = `❌ Eroare: ${error.message}`;
  }
}

async function loadPdfJs() {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
    script.onload = () => {
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      resolve();
    };
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

async function sendPdfChat() {
  const input = document.getElementById('ai-pdf-chat-input');
  const messagesDiv = document.getElementById('ai-pdf-chat-messages');
  const question = input.value.trim();
  
  if (!question) return;
  if (!pdfTextContent) {
    addMessage(messagesDiv, 'Te rog să încarci mai întâi un PDF!', 'error');
    return;
  }
  
  addMessage(messagesDiv, question, 'user');
  input.value = '';
  
  try {
    const apiKey = await getApiKeyFromBackground();
    const messages = [...pdfMessages, { role: 'user', content: question }];
    
    const response = await callOpenAI(messages, apiKey);
    addMessage(messagesDiv, response, 'assistant');
    
    // Update PDF messages (keep system message)
    pdfMessages = [pdfMessages[0], ...messages.filter(m => m.role !== 'system')];
    
  } catch (error) {
    addMessage(messagesDiv, `Eroare: ${error.message}`, 'error');
  }
}

function addMessage(container, text, type) {
  const messageDiv = document.createElement('div');
  messageDiv.className = `ai-message ${type}`;
  messageDiv.innerHTML = formatMarkdown(text);
  container.appendChild(messageDiv);
  container.scrollTop = container.scrollHeight;
}

function getSelectedTextForGeneration() {
  const selectedText = getSelectedText();
  const promptArea = document.getElementById('ai-generation-prompt');
  
  if (selectedText) {
    promptArea.value = `Bazat pe acest text selectat:\n"${selectedText}"\n\n`;
  } else {
    alert('Te rog să selectezi mai întâi un text pe pagină!');
  }
}

async function generateContent() {
  const btn = document.getElementById('ai-generate-btn');
  const promptArea = document.getElementById('ai-generation-prompt');
  const resultDiv = document.getElementById('ai-generation-result');
  
  const prompt = promptArea.value.trim();
  if (!prompt) {
    alert('Te rog să introduci un prompt!');
    return;
  }
  
  btn.disabled = true;
  btn.innerHTML = '<span class="ai-loading"></span> Se generează...';
  resultDiv.style.display = 'none';
  
  try {
    const apiKey = await getApiKeyFromBackground();
    
    const messages = [
      { role: 'system', content: 'Ești un asistent creativ care generează conținut de calitate în limba română.' },
      { role: 'user', content: prompt }
    ];
    
    const response = await callOpenAI(messages, apiKey);
    
    resultDiv.innerHTML = `<strong>Conținut generat:</strong><br><br>${formatMarkdown(response)}`;
    resultDiv.style.display = 'block';
    
    // Save to history
    await saveConversationToHistory({
      title: `Generare: ${prompt.slice(0, 50)}...`,
      type: 'generate',
      messages: messages,
      response: response
    });
    
  } catch (error) {
    resultDiv.innerHTML = `<span style="color: red;">Eroare: ${error.message}</span>`;
    resultDiv.style.display = 'block';
  } finally {
    btn.disabled = false;
    btn.innerHTML = '✨ Generează';
  }
}

async function loadHistory() {
  const historyList = document.getElementById('ai-history-list');
  historyList.innerHTML = '<p style="text-align: center; color: #666;">Se încarcă istoricul...</p>';
  
  try {
    const conversations = await getConversationsFromBackground();
    
    if (conversations.length === 0) {
      historyList.innerHTML = '<p style="text-align: center; color: #666;">Nu există conversații salvate.</p>';
      return;
    }
    
    historyList.innerHTML = '';
    conversations.forEach(conv => {
      const item = document.createElement('div');
      item.className = 'ai-history-item';
      item.innerHTML = `
        <button class="ai-delete-btn" data-id="${conv.id}">🗑️</button>
        <div class="ai-history-title">${escapeHtml(conv.title)}</div>
        <div class="ai-history-date">${new Date(conv.createdAt).toLocaleString('ro-RO')}</div>
      `;
      
      item.addEventListener('click', (e) => {
        if (!e.target.classList.contains('ai-delete-btn')) {
          // Could expand to show full conversation
          alert('Funcționalitate de vizualizare în dezvoltare...');
        }
      });
      
      item.querySelector('.ai-delete-btn').addEventListener('click', async (e) => {
        e.stopPropagation();
        await deleteConversationFromBackground(conv.id);
        loadHistory();
      });
      
      historyList.appendChild(item);
    });
    
  } catch (error) {
    historyList.innerHTML = `<p style="color: red;">Eroare la încărcare: ${error.message}</p>`;
  }
}

function formatMarkdown(text) {
  // Simple markdown formatting
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/`(.*?)`/g, '<code>$1</code>')
    .replace(/\n/g, '<br>');
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

async function getApiKeyFromBackground() {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage({ action: 'getApiKey' }, (response) => {
      if (response && response.success) {
        resolve(response.data);
      } else {
        reject(new Error('API key not configured'));
      }
    });
  });
}

async function callOpenAI(messages, apiKey) {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage({ action: 'callOpenAI', messages, apiKey }, (response) => {
      if (response && response.success) {
        resolve(response.data);
      } else {
        reject(new Error(response?.error || 'Failed to call OpenAI'));
      }
    });
  });
}

async function saveConversationToHistory(conversation) {
  chrome.runtime.sendMessage({ action: 'saveConversation', conversation });
}

async function getConversationsFromBackground() {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage({ action: 'getConversations' }, (response) => {
      if (response && response.success) {
        resolve(response.data);
      } else {
        reject(new Error(response?.error || 'Failed to get conversations'));
      }
    });
  });
}

async function deleteConversationFromBackground(id) {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage({ action: 'deleteConversation', id }, (response) => {
      if (response && response.success) {
        resolve();
      } else {
        reject(new Error(response?.error || 'Failed to delete conversation'));
      }
    });
  });
}

// Auto-inject toggle button on pages (optional)
// Uncomment if you want a floating button on every page
/*
const floatingBtn = document.createElement('button');
floatingBtn.innerHTML = '🤖';
floatingBtn.style.cssText = `
  position: fixed;
  bottom: 20px;
  right: 20px;
  width: 60px;
  height: 60px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  font-size: 28px;
  cursor: pointer;
  z-index: 2147483646;
  box-shadow: 0 4px 12px rgba(0,0,0,0.3);
`;
floatingBtn.onclick = toggleSidebar;
document.body.appendChild(floatingBtn);
*/
