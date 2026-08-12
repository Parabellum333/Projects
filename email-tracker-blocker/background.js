// Email Tracker Blocker - Background Service Worker

// Lista extinsă de domenii de tracking
const TRACKING_DOMAINS = [
  'trackingpixel.com',
  'track.hubspot.com',
  'mail-tracking.com',
  'email-pixel.com',
  'pixels.yahoomail.com',
  'outlook.office365.com',
  'sendgrid.net',
  'mailchimp.com',
  'constantcontact.com',
  'salesforce.com',
  'marketo.com',
  'pardot.com',
  'mixpanel.com',
  'segment.com',
  'amplitude.com',
  'appsflyer.com',
  'branch.io',
  'adjust.com',
  'kochava.com',
  'facebook.com/tr',
  'google-analytics.com',
  'doubleclick.net',
  'adservice.google.com',
  'statcounter.com',
  'clicky.com',
  'hotjar.com',
  'crazyegg.com',
  'fullstory.com',
  'logrocket.com',
  'sentry.io',
  'newrelic.com',
  'bugsnag.com',
  'rollbar.com',
  'intercom.io',
  'drift.com',
  'zendesk.com',
  'freshdesk.com',
  'helpscout.net',
  'olark.com',
  'livechatinc.com',
  'tawk.to',
  'crisp.chat',
  'usabilla.com',
  'qualtrics.com',
  'surveymonkey.com',
  'typeform.com',
  'mailgun.com',
  'mandrill.com',
  'postmark.com',
  'sparkpost.com',
  'elasticemail.com',
  'campaignmonitor.com',
  'aweber.com',
  'getresponse.com',
  'activecampaign.com',
  'convertkit.com',
  'drip.com',
  'klaviyo.com',
  'omnisend.com',
  'sendinblue.com',
  'moosend.com',
  'mailerlite.com',
  'benchmark.com',
  'icontact.com',
  'verticalresponse.com',
  'emma.com',
  'bronto.com',
  'silverpop.com',
  'exacttarget.com',
  'responsys.com',
  'eloqua.com',
  'act-on.com',
  'infusionsoft.com',
  'ontraport.com',
  'keap.com',
  'sharpspring.com',
  'autopilothq.com',
  'customer.io',
  'iterable.com',
  'braze.com',
  'leanplum.com',
  'airship.com',
  'urbanairship.com',
  'countly.com',
  'localytics.com',
  'taplytics.com',
  'apsalar.com',
  'tapstream.com',
  'hasoffers.com',
  'cakeplatform.com',
  'affstrack.com',
  'voluum.com',
  'binom.org',
  'redtrack.io',
  'clickmagick.com',
  'clickmeter.com',
  'bit.ly',
  'goo.gl',
  'tinyurl.com',
  'ow.ly',
  't.co'
];

// Stare implicită
const DEFAULT_STATE = {
  enabled: true,
  blockedCount: 0,
  blockedTrackers: [],
  whitelist: []
};

// Inițializare la instalare
chrome.runtime.onInstalled.addListener((details) => {
  console.log('Email Tracker Blocker installed:', details.reason);
  
  // Setează starea implicită
  chrome.storage.sync.get(['enabled', 'blockedCount', 'blockedTrackers', 'whitelist'], (result) => {
    if (result.enabled === undefined) {
      chrome.storage.sync.set({ enabled: true });
    }
    if (result.blockedCount === undefined) {
      chrome.storage.sync.set({ blockedCount: 0 });
    }
    if (result.blockedTrackers === undefined) {
      chrome.storage.sync.set({ blockedTrackers: [] });
    }
    if (result.whitelist === undefined) {
      chrome.storage.sync.set({ whitelist: [] });
    }
  });
});

// Ascultă pentru cereri blocate
chrome.declarativeNetRequest.onRuleMatchedDebug.addListener((details) => {
  chrome.storage.sync.get(['enabled'], (result) => {
    if (result.enabled !== false) {
      const url = new URL(details.request.url);
      const domain = url.hostname;
      
      // Extrage domeniul principal
      const parts = domain.split('.');
      const mainDomain = parts.slice(-2).join('.');
      
      // Actualizează contorul și lista de trackere
      chrome.storage.sync.get(['blockedCount', 'blockedTrackers'], (storageResult) => {
        const newCount = (storageResult.blockedCount || 0) + 1;
        const blockedTrackers = storageResult.blockedTrackers || [];
        
        // Adaugă tracker-ul dacă nu există deja
        const trackerInfo = {
          domain: mainDomain,
          fullUrl: details.request.url,
          timestamp: Date.now(),
          type: details.request.type
        };
        
        // Verifică dacă acest domeniu a fost deja blocat astăzi
        const today = new Date().toDateString();
        const existingIndex = blockedTrackers.findIndex(t => 
          t.domain === mainDomain && new Date(t.timestamp).toDateString() === today
        );
        
        if (existingIndex === -1) {
          blockedTrackers.unshift(trackerInfo);
          // Păstrează doar ultimele 100 de intrări
          if (blockedTrackers.length > 100) {
            blockedTrackers.pop();
          }
        } else {
          // Actualizează contorul pentru domeniul existent
          blockedTrackers[existingIndex].count = (blockedTrackers[existingIndex].count || 1) + 1;
          blockedTrackers[existingIndex].timestamp = Date.now();
        }
        
        chrome.storage.sync.set({
          blockedCount: newCount,
          blockedTrackers: blockedTrackers
        }, () => {
          // Trimite actualizare către popup
          chrome.runtime.sendMessage({
            type: 'TRACKER_BLOCKED',
            data: {
              count: newCount,
              tracker: trackerInfo
            }
          }).catch(() => {}); // Ignorează erorile dacă popup-ul nu este deschis
        });
      });
    }
  });
});

// Mesaje de la popup sau alte părți ale extensiei
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.type) {
    case 'GET_STATUS':
      chrome.storage.sync.get(['enabled', 'blockedCount', 'blockedTrackers'], (result) => {
        sendResponse({
          enabled: result.enabled !== false,
          blockedCount: result.blockedCount || 0,
          blockedTrackers: result.blockedTrackers || []
        });
      });
      return true; // Indică că vom răspunde asincron
    
    case 'TOGGLE_ENABLED':
      chrome.storage.sync.get(['enabled'], (result) => {
        const newValue = !(result.enabled !== false);
        chrome.storage.sync.set({ enabled: newValue }, () => {
          // Actualizează regulile declarative net request
          updateRulesEnabled(newValue);
          sendResponse({ enabled: newValue });
        });
      });
      return true;
    
    case 'RESET_COUNT':
      chrome.storage.sync.set({ blockedCount: 0, blockedTrackers: [] }, () => {
        sendResponse({ success: true });
      });
      return true;
    
    case 'CLEAR_HISTORY':
      chrome.storage.sync.set({ blockedTrackers: [] }, () => {
        sendResponse({ success: true });
      });
      return true;
    
    case 'ADD_TO_WHITELIST':
      chrome.storage.sync.get(['whitelist'], (result) => {
        const whitelist = result.whitelist || [];
        if (!whitelist.includes(message.domain)) {
          whitelist.push(message.domain);
          chrome.storage.sync.set({ whitelist: whitelist }, () => {
            sendResponse({ success: true });
          });
        } else {
          sendResponse({ success: false, error: 'Domeniul este deja în whitelist' });
        }
      });
      return true;
    
    case 'REMOVE_FROM_WHITELIST':
      chrome.storage.sync.get(['whitelist'], (result) => {
        const whitelist = (result.whitelist || []).filter(d => d !== message.domain);
        chrome.storage.sync.set({ whitelist: whitelist }, () => {
          sendResponse({ success: true });
        });
      });
      return true;
    
    case 'GET_WHITELIST':
      chrome.storage.sync.get(['whitelist'], (result) => {
        sendResponse({ whitelist: result.whitelist || [] });
      });
      return true;
  }
});

// Actualizează starea regulilor
function updateRulesEnabled(enabled) {
  chrome.declarativeNetRequest.updateSessionRules({
    removeRuleIds: [9999],
    addRules: enabled ? [] : [{
      id: 9999,
      priority: 100,
      action: { type: 'allow' },
      condition: {
        urlFilter: '*',
        resourceTypes: ['image', 'xmlhttprequest', 'script']
      }
    }]
  });
}

// Curăță istoricul vechi (opțional, rulează periodic)
function cleanupOldEntries() {
  chrome.storage.sync.get(['blockedTrackers'], (result) => {
    const trackers = result.blockedTrackers || [];
    const sevenDaysAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
    const filtered = trackers.filter(t => t.timestamp > sevenDaysAgo);
    
    if (filtered.length !== trackers.length) {
      chrome.storage.sync.set({ blockedTrackers: filtered });
    }
  });
}

// Rulează curățarea la fiecare 24 de ore
setInterval(cleanupOldEntries, 24 * 60 * 60 * 1000);

console.log('Email Tracker Blocker background service started');
