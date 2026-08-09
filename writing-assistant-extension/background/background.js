// OpenAI API configuration
const OPENAI_API_URL = 'https://api.openai.com/v1/chat/completions';

// Get API key from storage
async function getApiKey() {
  return new Promise((resolve) => {
    chrome.storage.sync.get(['openaiApiKey'], (result) => {
      resolve(result.openaiApiKey || '');
    });
  });
}

// Get preferred language from storage
async function getLanguage() {
  return new Promise((resolve) => {
    chrome.storage.sync.get(['language'], (result) => {
      resolve(result.language || 'auto');
    });
  });
}

// Save history to storage
async function saveHistory(originalText, modifiedText, action, language) {
  return new Promise((resolve) => {
    chrome.storage.local.get(['history'], (result) => {
      const history = result.history || [];
      const newEntry = {
        id: Date.now(),
        timestamp: new Date().toISOString(),
        originalText,
        modifiedText,
        action,
        language
      };
      // Keep only last 50 entries
      history.unshift(newEntry);
      if (history.length > 50) {
        history.pop();
      }
      chrome.storage.local.set({ history }, () => {
        resolve(history);
      });
    });
  });
}

// Call OpenAI API
async function callOpenAI(prompt, text, language) {
  const apiKey = await getApiKey();
  
  if (!apiKey) {
    throw new Error('API key not configured. Please set your OpenAI API key in the extension popup.');
  }

  let systemPrompt = '';
  let userPrompt = '';

  if (language === 'auto') {
    // Auto-detect language based on input
    systemPrompt = 'You are a helpful writing assistant. Detect the language of the input text and respond in the same language.';
  } else {
    systemPrompt = `You are a helpful writing assistant. Always respond in ${language}.`;
  }

  switch (prompt) {
    case 'reformulate':
      userPrompt = `Reformulate the following text while keeping the same meaning. Make it more engaging and natural:\n\n${text}`;
      break;
    case 'correct':
      userPrompt = `Correct any grammar, spelling, and punctuation errors in the following text:\n\n${text}`;
      break;
    case 'clarify':
      userPrompt = `Make the following text clearer and more concise while preserving its meaning:\n\n${text}`;
      break;
    default:
      userPrompt = text;
  }

  const response = await fetch(OPENAI_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: 'gpt-3.5-turbo',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.7,
      max_tokens: 1000
    })
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error?.message || 'Failed to call OpenAI API');
  }

  const data = await response.json();
  return data.choices[0].message.content.trim();
}

// Listen for messages from content script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'processText') {
    callOpenAI(request.prompt, request.text, request.language)
      .then(async (result) => {
        // Save to history
        await saveHistory(request.text, result, request.prompt, request.language);
        sendResponse({ success: true, result });
      })
      .catch((error) => {
        sendResponse({ success: false, error: error.message });
      });
    return true; // Keep channel open for async response
  }

  if (request.action === 'getHistory') {
    chrome.storage.local.get(['history'], (result) => {
      sendResponse({ history: result.history || [] });
    });
    return true;
  }

  if (request.action === 'clearHistory') {
    chrome.storage.local.remove(['history'], () => {
      sendResponse({ success: true });
    });
    return true;
  }
});

// Create context menu items
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: 'reformulate',
    title: 'Reformulate with AI',
    contexts: ['selection']
  });
  
  chrome.contextMenus.create({
    id: 'correct',
    title: 'Correct with AI',
    contexts: ['selection']
  });
  
  chrome.contextMenus.create({
    id: 'clarify',
    title: 'Clarify with AI',
    contexts: ['selection']
  });
});

// Handle context menu clicks
chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.selectionText) {
    chrome.tabs.sendMessage(tab.id, {
      action: 'contextMenuAction',
      prompt: info.menuItemId,
      text: info.selectionText
    });
  }
});
