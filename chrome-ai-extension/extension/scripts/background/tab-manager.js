// Tab Manager Module

export function setupTabManager() {
  console.log('Tab manager initialized');
}

export async function saveCurrentSession(name) {
  const tabs = await chrome.tabs.query({ currentWindow: true });
  return tabs.map(tab => ({
    url: tab.url,
    title: tab.title,
    favIconUrl: tab.favIconUrl
  }));
}

export async function restoreSession(tabs) {
  for (const tab of tabs) {
    await chrome.tabs.create({ url: tab.url, active: false });
  }
}

export async function closeDuplicateTabs() {
  const tabs = await chrome.tabs.query({ currentWindow: true });
  const urlMap = new Map();
  
  for (const tab of tabs) {
    if (urlMap.has(tab.url)) {
      await chrome.tabs.remove(tab.id);
    } else {
      urlMap.set(tab.url, tab);
    }
  }
  
  return { closed: tabs.length - urlMap.size };
}
