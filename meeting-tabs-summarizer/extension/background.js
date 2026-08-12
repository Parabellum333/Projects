// Background service worker pentru Meeting Tabs Summarizer

const API_BASE_URL = 'http://localhost:3001/api';

// Ascultă mesajele de la content script și popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  handleMessage(message, sender, sendResponse);
  return true; // Pentru răspunsuri asincrone
});

async function handleMessage(message, sender, sendResponse) {
  switch (message.type) {
    case 'GET_MEETING_TABS':
      const meetingTabs = await getMeetingTabs();
      sendResponse({ tabs: meetingTabs });
      break;

    case 'EXTRACT_PAGE_CONTENT':
      try {
        const content = await extractPageContent(message.tabId);
        sendResponse({ success: true, content });
      } catch (error) {
        sendResponse({ success: false, error: error.message });
      }
      break;

    case 'GENERATE_SUMMARY':
      try {
        const summary = await generateSummary(message.content);
        sendResponse({ success: true, summary });
      } catch (error) {
        sendResponse({ success: false, error: error.message });
      }
      break;

    case 'SAVE_ACTION_ITEMS':
      try {
        const result = await saveActionItems(message.actionItems);
        sendResponse({ success: true, result });
      } catch (error) {
        sendResponse({ success: false, error: error.message });
      }
      break;

    case 'OPEN_SIDEBAR':
      chrome.sidePanel.open({ windowId: sender.tab.windowId });
      sendResponse({ success: true });
      break;

    default:
      sendResponse({ success: false, error: 'Unknown message type' });
  }
}

// Detectează tab-urile legate de întâlniri
async function getMeetingTabs() {
  const meetingPatterns = [
    'meet.google.com',
    'zoom.us',
    'docs.google.com',
    'chat.google.com',
    'teams.microsoft.com',
    'meetings.zoom.us',
    'app.slack.com'
  ];

  const tabs = await chrome.tabs.query({});
  const meetingTabs = tabs.filter(tab => 
    meetingPatterns.some(pattern => tab.url && tab.url.includes(pattern))
  );

  return meetingTabs.map(tab => ({
    id: tab.id,
    title: tab.title,
    url: tab.url,
    type: detectMeetingType(tab.url)
  }));
}

// Detectă tipul de întâlnire
function detectMeetingType(url) {
  if (!url) return 'unknown';
  
  if (url.includes('meet.google.com')) return 'google_meet';
  if (url.includes('zoom.us')) return 'zoom';
  if (url.includes('docs.google.com')) return 'google_docs';
  if (url.includes('chat.google.com')) return 'google_chat';
  if (url.includes('teams.microsoft.com')) return 'teams';
  if (url.includes('slack.com')) return 'slack';
  
  return 'other';
}

// Extrage conținutul din pagină
async function extractPageContent(tabId) {
  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId },
      func: () => {
        return {
          title: document.title,
          bodyText: document.body.innerText,
          url: window.location.href,
          metadata: {
            h1: Array.from(document.querySelectorAll('h1')).map(el => el.textContent),
            h2: Array.from(document.querySelectorAll('h2')).map(el => el.textContent),
            links: Array.from(document.querySelectorAll('a')).slice(0, 20).map(el => ({
              text: el.textContent,
              href: el.href
            }))
          }
        };
      }
    });
    
    return results[0]?.result || null;
  } catch (error) {
    console.error('Error extracting page content:', error);
    throw error;
  }
}

// Generează rezumat folosind OpenAI API prin backend
async function generateSummary(content) {
  const response = await fetch(`${API_BASE_URL}/summarize`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ content })
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || 'Failed to generate summary');
  }

  return await response.json();
}

// Salvează sarcinile de acțiune
async function saveActionItems(actionItems) {
  const response = await fetch(`${API_BASE_URL}/action-items`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ actionItems })
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error || 'Failed to save action items');
  }

  return await response.json();
}

// Deschide sidebar-ul când extensia este instalată
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    chrome.tabs.create({
      url: 'chrome://extensions?options=' + chrome.runtime.id
    });
  }
});

// Setează click handler pentru iconiță
chrome.action.onClicked.addListener(async (tab) => {
  chrome.sidePanel.open({ windowId: tab.windowId });
});
