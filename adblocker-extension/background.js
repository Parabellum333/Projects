let isEnabled = true;
let blockedCount = 0;
let customDomains = [];

// Încarcă starea la pornire
chrome.storage.local.get(['isEnabled', 'blockedCount', 'customDomains'], (result) => {
  isEnabled = result.isEnabled !== false; // default true
  blockedCount = result.blockedCount || 0;
  customDomains = result.customDomains || [];
  
  updateBadge();
  updateDynamicRules();
});

// Listener pentru request-uri blocate
chrome.declarativeNetRequest.onRuleMatchedDebug.addListener((details) => {
  if (isEnabled) {
    blockedCount++;
    chrome.storage.local.set({ blockedCount });
    updateBadge();
  }
});

// Mesaje de la popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'toggle') {
    isEnabled = message.enabled;
    chrome.storage.local.set({ isEnabled });
    updateDynamicRules();
    updateBadge();
    sendResponse({ success: true });
  } else if (message.action === 'getBlockedCount') {
    sendResponse({ count: blockedCount });
  } else if (message.action === 'resetCount') {
    blockedCount = 0;
    chrome.storage.local.set({ blockedCount });
    updateBadge();
    sendResponse({ success: true });
  } else if (message.action === 'addCustomDomain') {
    const domain = message.domain.trim();
    if (domain && !customDomains.includes(domain)) {
      customDomains.push(domain);
      chrome.storage.local.set({ customDomains }, () => {
        updateDynamicRules();
        sendResponse({ success: true, domains: customDomains });
      });
      return true; // async response
    }
    sendResponse({ success: false, error: 'Domeniu invalid sau deja existent' });
  } else if (message.action === 'removeCustomDomain') {
    const index = customDomains.indexOf(message.domain);
    if (index > -1) {
      customDomains.splice(index, 1);
      chrome.storage.local.set({ customDomains }, () => {
        updateDynamicRules();
        sendResponse({ success: true, domains: customDomains });
      });
      return true;
    }
    sendResponse({ success: false, error: 'Domeniu nu a fost găsit' });
  } else if (message.action === 'getCustomDomains') {
    sendResponse({ domains: customDomains });
  } else if (message.action === 'getStatus') {
    sendResponse({ isEnabled, blockedCount, customDomains });
  }
});

// Actualizează badge-ul
function updateBadge() {
  if (!isEnabled) {
    chrome.action.setBadgeText({ text: 'OFF' });
    chrome.action.setBadgeBackgroundColor({ color: '#999999' });
  } else {
    chrome.action.setBadgeText({ text: blockedCount.toString() });
    chrome.action.setBadgeBackgroundColor({ color: '#cc0000' });
  }
}

// Actualizează regulile dinamice cu domenii custom
function updateDynamicRules() {
  // Dezactivează toate regulile dacă este oprit
  if (!isEnabled) {
    chrome.declarativeNetRequest.updateEnabledRulesets({
      disableRulesetIds: ['ads_ruleset', 'trackers_ruleset', 'custom_ruleset']
    });
    return;
  }
  
  // Activează ruleseturile
  chrome.declarativeNetRequest.updateEnabledRulesets({
    enableRulesetIds: ['ads_ruleset', 'trackers_ruleset', 'custom_ruleset']
  });
  
  // Generează reguli pentru domenii custom
  if (customDomains.length > 0) {
    const customRules = customDomains.map((domain, index) => ({
      id: 1000 + index,
      priority: 1,
      action: { type: 'block' },
      condition: {
        urlFilter: domain,
        resourceTypes: ['script', 'image', 'xmlhttprequest', 'sub_frame', 'stylesheet', 'font']
      }
    }));
    
    chrome.declarativeNetRequest.updateDynamicRules({
      removeRuleIds: [],
      addRules: customRules
    });
  } else {
    // Șterge toate regulile dinamice dacă nu sunt domenii custom
    chrome.declarativeNetRequest.getDynamicRules((rules) => {
      const ruleIds = rules.map(r => r.id);
      if (ruleIds.length > 0) {
        chrome.declarativeNetRequest.updateDynamicRules({
          removeRuleIds: ruleIds,
          addRules: []
        });
      }
    });
  }
}

// Inițializare la instalare
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({
    isEnabled: true,
    blockedCount: 0,
    customDomains: []
  });
  updateBadge();
  updateDynamicRules();
});
