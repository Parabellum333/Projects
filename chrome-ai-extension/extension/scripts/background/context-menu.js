// Context Menu Management

export function initializeContextMenu() {
  // Remove existing menus
  chrome.contextMenus.removeAll();

  // Create context menu items
  chrome.contextMenus.create({
    id: 'ai-summarize',
    title: 'Summarize with AI',
    contexts: ['selection', 'page']
  });

  chrome.contextMenus.create({
    id: 'ai-rewrite',
    title: 'Rewrite with AI',
    contexts: ['selection']
  });

  chrome.contextMenus.create({
    id: 'ai-check-grammar',
    title: 'Check Grammar',
    contexts: ['selection']
  });

  chrome.contextMenus.create({
    id: 'ai-explain',
    title: 'Explain this',
    contexts: ['selection']
  });

  chrome.contextMenus.create({
    id: 'price-track',
    title: 'Track Price',
    contexts: ['link', 'page']
  });

  chrome.contextMenus.create({
    id: 'save-tab-session',
    title: 'Save to Session',
    contexts: ['page']
  });

  // Handle clicks
  chrome.contextMenus.onClicked.addListener(handleContextMenuClick);
}

export async function handleContextMenuClick(info, tab) {
  console.log('Context menu clicked:', info.menuItemId);

  switch (info.menuItemId) {
    case 'ai-summarize':
      await handleSummarize(info, tab);
      break;
    case 'ai-rewrite':
      await handleRewrite(info, tab);
      break;
    case 'ai-check-grammar':
      await handleCheckGrammar(info, tab);
      break;
    case 'ai-explain':
      await handleExplain(info, tab);
      break;
    case 'price-track':
      await handlePriceTrack(info, tab);
      break;
    case 'save-tab-session':
      await handleSaveSession(tab);
      break;
  }
}

async function handleSummarize(info, tab) {
  const text = info.selectionText || await getPageContent(tab.id);
  
  chrome.notifications.create({
    type: 'basic',
    iconUrl: 'icons/icon128.png',
    title: 'AI Summarization',
    message: 'Generating summary...'
  });

  chrome.runtime.sendMessage({
    action: 'summarizePage',
    text: text
  }, (response) => {
    if (response && response.success) {
      showNotification('Summary', response.summary.substring(0, 100) + '...');
    }
  });
}

async function handleRewrite(info, tab) {
  chrome.runtime.sendMessage({
    action: 'rewriteText',
    text: info.selectionText,
    style: 'professional'
  }, (response) => {
    if (response && response.success) {
      copyToClipboard(response.rewritten);
      showNotification('Text Rewritten', 'Rewritten text copied to clipboard');
    }
  });
}

async function handleCheckGrammar(info, tab) {
  chrome.runtime.sendMessage({
    action: 'checkGrammar',
    text: info.selectionText
  }, (response) => {
    if (response && response.corrections && response.corrections.length > 0) {
      showNotification(
        'Grammar Check', 
        `Found ${response.corrections.length} issues. Score: ${response.score}/100`
      );
    } else {
      showNotification('Grammar Check', 'No issues found!');
    }
  });
}

async function handleExplain(info, tab) {
  chrome.runtime.sendMessage({
    action: 'chatWithAI',
    messages: [{ role: 'user', content: `Explain this: ${info.selectionText}` }]
  }, (response) => {
    if (response && response.response) {
      showNotification('Explanation', response.response.substring(0, 100) + '...');
    }
  });
}

async function handlePriceTrack(info, tab) {
  const url = info.linkUrl || info.pageUrl;
  
  chrome.runtime.sendMessage({
    action: 'addToPriceTracker',
    product: {
      productUrl: url,
      productName: document.title
    }
  }, (response) => {
    if (response && response.id) {
      showNotification('Price Tracker', 'Product added to tracking list');
    }
  });
}

async function handleSaveSession(tab) {
  const tabs = await chrome.tabs.query({ windowId: tab.windowId });
  
  chrome.runtime.sendMessage({
    action: 'saveSession',
    name: `Session ${new Date().toLocaleDateString()}`,
    tabs: tabs.map(t => ({ url: t.url, title: t.title }))
  }, (response) => {
    if (response && response.id) {
      showNotification('Session Saved', 'Current tabs saved successfully');
    }
  });
}

function showNotification(title, message) {
  chrome.notifications.create({
    type: 'basic',
    iconUrl: 'icons/icon128.png',
    title: title,
    message: message
  });
}

function copyToClipboard(text) {
  navigator.clipboard.writeText(text).catch(err => {
    console.error('Failed to copy:', err);
  });
}

async function getPageContent(tabId) {
  const results = await chrome.scripting.executeScript({
    target: { tabId },
    func: () => document.body.innerText
  });
  return results[0]?.result || '';
}
