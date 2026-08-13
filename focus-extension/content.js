// Focus Mode - Content Script
// Ascunde elementele care distrag atenția pe site-uri populare

(function() {
  'use strict';

  // Selectori pentru fiecare site
  const selectors = {
    twitter: {
      trending: [
        '[data-testid="trend"]',
        '[aria-label="Timeline: Trending"]',
        'div[role="group"][aria-label*="Trending"]',
        'section[aria-label*="Trend"]'
      ],
      recommendations: [
        '[data-testid="cellInnerDiv"]',
        'article[data-testid="tweet"]',
        '[class*="WhoToFollow"]',
        '[data-testid="sidebarColumn"]',
        'div[aria-label*="recommended"]',
        'section[aria-label*="You might like"]',
        'section[aria-label*="Who to follow"]',
        'div[class*="RelatedTweetCarousel"]'
      ]
    },
    facebook: {
      feed: [
        '#stream_items_id',
        '[data-pagelet="MainFeed"]',
        '[data-testid="feed_story"]',
        'div[id^="topnews"]',
        'div[class*="feed"]'
      ],
      trending: [
        '[data-testid="rhc_root"]',
        '[data-testid="right_rail_container"]',
        'div[class*="Sponsored"]',
        '[aria-label*="trending"]',
        'div[id^="u_ps_"]'
      ]
    },
    youtube: {
      suggestedVideos: [
        '#secondary',
        '#related',
        'ytd-watch-next-secondary-results-renderer',
        'ytd-compact-video-renderer',
        '.ytd-watch-flexy #secondary',
        '#movie_player .ytp-chrome-bottom'
      ],
      comments: [
        '#comments',
        'ytd-comments',
        '#comment-section',
        'ytd-comment-thread-renderer'
      ]
    }
  };

  // Obține hostname-ul curent
  function getHostname() {
    const hostname = window.location.hostname;
    if (hostname.includes('twitter.com') || hostname.includes('x.com')) {
      return 'twitter';
    } else if (hostname.includes('facebook.com')) {
      return 'facebook';
    } else if (hostname.includes('youtube.com')) {
      return 'youtube';
    }
    return null;
  }

  // Ascunde elementele folosind selectorii
  function hideElements(site, categories) {
    const siteSelectors = selectors[site];
    if (!siteSelectors) return;

    categories.forEach(category => {
      const categorySelectors = siteSelectors[category];
      if (!categorySelectors) return;

      categorySelectors.forEach(selector => {
        try {
          const elements = document.querySelectorAll(selector);
          elements.forEach(el => {
            el.style.display = 'none';
            el.classList.add('focus-mode-hidden');
          });
        } catch (e) {
          console.warn(`Focus Mode: Selector invalid "${selector}":`, e);
        }
      });
    });
  }

  // Aplică ascunderea pentru site-ul curent
  function applyFocusMode(settings) {
    const site = getHostname();
    if (!site) return;

    // Verifică dacă site-ul este exclus
    if (settings.excludedSites && settings.excludedSites.includes(site)) {
      showAllElements();
      return;
    }

    // Verifică dacă focus mode este activ
    if (!settings.enabled) {
      showAllElements();
      return;
    }

    // Ascunde elementele în funcție de site
    if (site === 'twitter') {
      hideElements('twitter', ['trending', 'recommendations']);
    } else if (site === 'facebook') {
      hideElements('facebook', ['feed', 'trending']);
    } else if (site === 'youtube') {
      hideElements('youtube', ['suggestedVideos', 'comments']);
    }
  }

  // Afișează din nou toate elementele ascunse
  function showAllElements() {
    const hiddenElements = document.querySelectorAll('.focus-mode-hidden');
    hiddenElements.forEach(el => {
      el.style.display = '';
      el.classList.remove('focus-mode-hidden');
    });
  }

  // Inițializare și observare a modificărilor DOM
  function init() {
    // Încarcă setările din storage
    chrome.storage.sync.get(['enabled', 'excludedSites'], (settings) => {
      applyFocusMode({
        enabled: settings.enabled !== false, // default true
        excludedSites: settings.excludedSites || []
      });
    });

    // Observă modificările DOM pentru site-uri dinamice (SPA)
    const observer = new MutationObserver(() => {
      chrome.storage.sync.get(['enabled', 'excludedSites'], (settings) => {
        applyFocusMode({
          enabled: settings.enabled !== false,
          excludedSites: settings.excludedSites || []
        });
      });
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    // Ascultă mesajele de la popup
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      if (request.action === 'toggleFocusMode') {
        applyFocusMode({
          enabled: request.enabled,
          excludedSites: request.excludedSites || []
        });
      } else if (request.action === 'updateSettings') {
        applyFocusMode(request.settings);
      }
    });
  }

  // Pornește scriptul când DOM este gata
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
