// Content script pentru înlocuirea titlurilor clickbait pe YouTube

const API_BASE_URL = 'http://localhost:3000/api';
let processedVideos = new Set();

// Funcție pentru extragerea video ID din URL sau element
function extractVideoId(element) {
  // Încearcă să găsească video ID din href
  const link = element.querySelector('a#video-title');
  if (link && link.href) {
    const urlParams = new URLSearchParams(new URL(link.href).search);
    return urlParams.get('v');
  }
  
  // Încearcă din data attributes
  if (element.dataset.videoId) {
    return element.dataset.videoId;
  }
  
  // Încearcă din thumbnail URL
  const thumbnail = element.querySelector('img');
  if (thumbnail && thumbnail.src) {
    const match = thumbnail.src.match(/vi\/([^/]+)/);
    if (match) return match[1];
  }
  
  return null;
}

// Funcție pentru înlocuirea titlului
async function replaceTitle(videoElement, videoId) {
  if (processedVideos.has(videoId)) return;
  
  try {
    const response = await fetch(`${API_BASE_URL}/videos/${videoId}`);
    
    if (!response.ok) {
      console.log(`Nu există titlu alternativ pentru ${videoId}`);
      return;
    }
    
    const data = await response.json();
    
    if (data.bestTitle && data.bestTitle.title) {
      // Găsește elementul cu titlul
      const titleElement = videoElement.querySelector('#video-title');
      const titleLink = videoElement.querySelector('a#video-title');
      
      if (titleElement) {
        // Salvează titlul original
        const originalTitle = titleElement.textContent;
        
        // Înlocuiește cu titlul alternativ
        titleElement.textContent = data.bestTitle.title;
        titleElement.classList.add('clickbait-replaced');
        titleElement.title = `Original: ${originalTitle}\nAlternativ: ${data.bestTitle.title}`;
        
        // Adaugă badge
        const badge = document.createElement('span');
        badge.className = 'cr-badge';
        badge.textContent = '✨';
        badge.title = 'Titlu înlocuit de comunitate';
        titleElement.appendChild(badge);
        
        // Actualizează și linkul
        if (titleLink) {
          titleLink.title = data.bestTitle.title;
        }
        
        // Increment counter
        chrome.storage.local.get(['replacedCount'], (result) => {
          chrome.storage.local.set({ 
            replacedCount: (result.replacedCount || 0) + 1 
          });
        });
        
        processedVideos.add(videoId);
        console.log(`Clickbait Replacer: Titlu înlocuit pentru ${videoId}`);
      }
    }
  } catch (error) {
    console.error('Eroare la înlocuirea titlului:', error);
  }
}

// Observator pentru elemente noi (YouTube este SPA)
function observeVideos() {
  const observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      mutation.addedNodes.forEach((node) => {
        if (node.nodeType === 1) { // Element node
          // Verifică dacă nodul este un video element
          const videoElements = node.matches?.('ytd-video-renderer') 
            ? [node] 
            : node.querySelectorAll?.('ytd-video-renderer') || [];
          
          videoElements.forEach(videoEl => {
            const videoId = extractVideoId(videoEl);
            if (videoId && !processedVideos.has(videoId)) {
              setTimeout(() => replaceTitle(videoEl, videoId), 500);
            }
          });
          
          // Pentru video player page
          if (node.matches?.('ytd-watch-flexy') || node.id === 'player') {
            checkCurrentVideo();
          }
        }
      });
    });
  });
  
  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
}

// Verifică videoclipul curent pe pagina de watch
async function checkCurrentVideo() {
  const currentUrl = window.location.href;
  const urlParams = new URLSearchParams(new URL(currentUrl).search);
  const videoId = urlParams.get('v');
  
  if (videoId && !processedVideos.has(videoId)) {
    const titleElement = document.querySelector('h1.ytd-video-primary-info-renderer');
    if (titleElement) {
      await replaceTitleOnWatchPage(videoId, titleElement);
    }
  }
}

async function replaceTitleOnWatchPage(videoId, titleElement) {
  try {
    const response = await fetch(`${API_BASE_URL}/videos/${videoId}`);
    
    if (!response.ok) return;
    
    const data = await response.json();
    
    if (data.bestTitle && data.bestTitle.title) {
      const titleContainer = titleElement.querySelector('#title h1');
      if (titleContainer) {
        const originalTitle = titleContainer.textContent;
        titleContainer.textContent = data.bestTitle.title;
        titleContainer.classList.add('clickbait-replaced');
        
        const badge = document.createElement('span');
        badge.className = 'cr-badge';
        badge.textContent = '✨';
        badge.title = 'Titlu înlocuit de comunitate';
        titleContainer.appendChild(badge);
        
        processedVideos.add(videoId);
      }
    }
  } catch (error) {
    console.error('Eroare:', error);
  }
}

// Injectează CSS pentru badge
function injectStyles() {
  const style = document.createElement('style');
  style.textContent = `
    .clickbait-replaced {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
      font-weight: bold;
    }
    
    .cr-badge {
      display: inline-block;
      margin-left: 8px;
      font-size: 14px;
      cursor: help;
    }
    
    ytd-video-renderer:hover .cr-badge {
      animation: pulse 1s infinite;
    }
    
    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.7; }
    }
  `;
  document.head.appendChild(style);
}

// Inițializare
console.log('Clickbait Replacer content script încărcat');
injectStyles();

// Procesează videourile existente
setTimeout(() => {
  const videoElements = document.querySelectorAll('ytd-video-renderer');
  videoElements.forEach(videoEl => {
    const videoId = extractVideoId(videoEl);
    if (videoId) {
      setTimeout(() => replaceTitle(videoEl, videoId), 500);
    }
  });
  
  checkCurrentVideo();
}, 1000);

// Pornește observatorul
observeVideos();

// Ascultă mesaje de la popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getStatus') {
    sendResponse({
      processedCount: processedVideos.size,
      enabled: true
    });
  }
  return true;
});
