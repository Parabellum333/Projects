// Background service worker for Chrome extension
// Handles API calls and message routing

// Listen for messages from content script or popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'callOpenAI') {
    callOpenAI(request.messages, request.apiKey)
      .then(response => sendResponse({ success: true, data: response }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // Keep message channel open for async response
  }
  
  if (request.action === 'saveConversation') {
    saveConversation(request.conversation)
      .then(() => sendResponse({ success: true }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
  
  if (request.action === 'getConversations') {
    getConversations()
      .then(conversations => sendResponse({ success: true, data: conversations }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
  
  if (request.action === 'deleteConversation') {
    deleteConversation(request.id)
      .then(() => sendResponse({ success: true }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
  
  if (request.action === 'getApiKey') {
    getApiKey()
      .then(apiKey => sendResponse({ success: true, data: apiKey }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
  
  if (request.action === 'saveApiKey') {
    saveApiKey(request.apiKey)
      .then(() => sendResponse({ success: true }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
});

async function callOpenAI(messages, apiKey) {
  if (!apiKey) {
    throw new Error('API key not configured. Please set your OpenAI API key in the popup.');
  }

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: messages,
      max_tokens: 2000
    })
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error?.message || 'Failed to call OpenAI API');
  }

  const data = await response.json();
  return data.choices[0].message.content;
}

async function saveConversation(conversation) {
  return new Promise((resolve, reject) => {
    chrome.storage.local.get(['conversations'], (result) => {
      const conversations = result.conversations || [];
      
      if (conversation.id) {
        // Update existing conversation
        const index = conversations.findIndex(c => c.id === conversation.id);
        if (index !== -1) {
          conversations[index] = conversation;
        } else {
          conversations.unshift(conversation);
        }
      } else {
        // Create new conversation
        conversation.id = Date.now().toString();
        conversation.createdAt = new Date().toISOString();
        conversations.unshift(conversation);
      }
      
      chrome.storage.local.set({ conversations }, () => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve();
        }
      });
    });
  });
}

async function getConversations() {
  return new Promise((resolve, reject) => {
    chrome.storage.local.get(['conversations'], (result) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
      } else {
        resolve(result.conversations || []);
      }
    });
  });
}

async function deleteConversation(id) {
  return new Promise((resolve, reject) => {
    chrome.storage.local.get(['conversations'], (result) => {
      const conversations = (result.conversations || []).filter(c => c.id !== id);
      chrome.storage.local.set({ conversations }, () => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve();
        }
      });
    });
  });
}

async function getApiKey() {
  return new Promise((resolve, reject) => {
    chrome.storage.sync.get(['openaiApiKey'], (result) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
      } else {
        resolve(result.openaiApiKey || '');
      }
    });
  });
}

async function saveApiKey(apiKey) {
  return new Promise((resolve, reject) => {
    chrome.storage.sync.set({ openaiApiKey: apiKey }, () => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
      } else {
        resolve();
      }
    });
  });
}
