// Content script pentru ascunderea elementelor Shorts

let shortsBlocked = true;

// Funcție pentru a verifica stocarea și a aplica blocarea
function initBlocker() {
  chrome.storage.sync.get(['shortsBlocked'], (result) => {
    shortsBlocked = result.shortsBlocked !== false;
    applyShortsBlocker();
  });
}

// Aplică regulile de blocare
function applyShortsBlocker() {
  if (!shortsBlocked) return;
  
  // Ascunde butonul Shorts din bara de navigare
  hideNavigationShorts();
  
  // Ascunde Shorts din feed
  hideFeedShorts();
  
  // Ascunde Shorts din secțiunea "Pentru tine"
  hideForYouShorts();
  
  // Monitorizează modificările DOM (YouTube este o aplicație SPA)
  observeDOM();
}

// Ascunde butonul Shorts din bara de navigare
function hideNavigationShorts() {
  // Selector pentru butonul Shorts din meniul lateral
  const navShortsButtons = document.querySelectorAll('a[href="/shorts"], ytd-mini-guide-entry-renderer:has(a[href="/shorts"]), ytd-guide-entry-renderer:has(a[href="/shorts"])');
  navShortsButtons.forEach(button => {
    button.style.display = 'none !important';
    button.hidden = true;
  });
  
  // De asemenea, ascundem întregul entry dacă conține link către shorts
  const guideEntries = document.querySelectorAll('ytd-guide-entry-renderer, ytd-mini-guide-entry-renderer');
  guideEntries.forEach(entry => {
    const shortsLink = entry.querySelector('a[href="/shorts"]');
    if (shortsLink) {
      entry.style.display = 'none !important';
      entry.hidden = true;
    }
  });
}

// Ascunde Shorts din feed-ul principal
function hideFeedShorts() {
  // Selector pentru videoclipurile Shorts din feed
  const shortsInFeed = document.querySelectorAll(
    'ytd-rich-item-renderer:has(ytd-thumbnail-overlay-time-status-renderer[overlay-style="SHORTS"]), ' +
    'ytd-reel-shelf-renderer, ' +
    'ytd-grid-video-renderer:has(a[href*="/shorts/"]), ' +
    'ytd-video-renderer:has(a[href*="/shorts/"])'
  );
  
  shortsInFeed.forEach(item => {
    item.style.display = 'none !important';
    item.hidden = true;
  });
  
  // Ascunde și containerele de Shorts
  const shortsShelves = document.querySelectorAll('ytd-reel-shelf-renderer');
  shortsShelves.forEach(shelf => {
    shelf.style.display = 'none !important';
    shelf.hidden = true;
  });
}

// Ascunde Shorts din secțiunea "Pentru tine" / recomandări
function hideForYouShorts() {
  // Selector pentru Shorts în recomandări și secțiuni similare
  const recommendedShorts = document.querySelectorAll(
    'ytd-compact-video-renderer:has(a[href*="/shorts/"]), ' +
    'ytd-video-renderer:has(a[href*="/shorts/"]), ' +
    '.shorts-lockup-view-model, ' +
    '[data-short="true"]'
  );
  
  recommendedShorts.forEach(item => {
    item.style.display = 'none !important';
    item.hidden = true;
  });
}

// Observă modificările DOM pentru YouTube SPA
function observeDOM() {
  const observer = new MutationObserver((mutations) => {
    if (!shortsBlocked) return;
    
    let shouldApply = false;
    for (const mutation of mutations) {
      if (mutation.addedNodes.length > 0) {
        shouldApply = true;
        break;
      }
    }
    
    if (shouldApply) {
      hideNavigationShorts();
      hideFeedShorts();
      hideForYouShorts();
    }
  });
  
  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
}

// Ascultă mesajele de la popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'toggleShorts') {
    shortsBlocked = request.blocked;
    if (shortsBlocked) {
      applyShortsBlocker();
    } else {
      // Dacă este dezactivat, arătăm toate elementele Shorts
      const allShortsElements = document.querySelectorAll(
        'a[href="/shorts"], ' +
        'ytd-mini-guide-entry-renderer, ' +
        'ytd-guide-entry-renderer, ' +
        'ytd-rich-item-renderer, ' +
        'ytd-reel-shelf-renderer, ' +
        'ytd-grid-video-renderer, ' +
        'ytd-video-renderer, ' +
        'ytd-compact-video-renderer, ' +
        '.shorts-lockup-view-model'
      );
      allShortsElements.forEach(el => {
        el.style.display = '';
        el.hidden = false;
      });
    }
    sendResponse({ success: true });
  }
  
  if (request.action === 'getStatus') {
    sendResponse({ blocked: shortsBlocked });
  }
  
  return true; // Pentru răspuns asincron
});

// Inițializare la încărcarea paginii
initBlocker();

// Reaplică la navigare (pentru YouTube SPA)
window.addEventListener('yt-navigate-finish', () => {
  initBlocker();
});
