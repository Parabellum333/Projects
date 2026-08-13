/**
 * Content script - Extrage conținutul paginii web
 */

// Funcție pentru extragerea textului relevant din pagină
function extractPageContent(options = {}) {
  const { includeLinks = false, includeImages = false } = options;
  
  // Extragere titlu
  const title = document.title?.trim() || 'Fără titlu';
  
  // Extragere meta descriere
  const metaDescription = document.querySelector('meta[name="description"]')?.content || '';
  
  // Extragere conținut principal
  const mainContent = extractMainContent();
  
  // Extragere headere
  const headers = extractHeaders();
  
  // Extragere link-uri (opțional)
  const links = includeLinks ? extractImportantLinks() : [];
  
  // Extragere imagini (opțional)
  const images = includeImages ? extractImageDescriptions() : [];
  
  return {
    title,
    url: window.location.href,
    metaDescription,
    mainContent,
    headers,
    links,
    images,
    timestamp: new Date().toISOString()
  };
}

// Extrage conținutul principal folosind euristici
function extractMainContent() {
  // Încearcă să găsească elementul main sau article
  let mainElement = document.querySelector('main') || 
                    document.querySelector('article') ||
                    document.querySelector('.content') ||
                    document.querySelector('#content');
  
  // Dacă nu există, folosește body
  if (!mainElement) {
    mainElement = document.body;
  }
  
  // Elimină elementele nedorite
  const clone = mainElement.cloneNode(true);
  const elementsToRemove = clone.querySelectorAll(
    'script, style, nav, footer, header:not(article header), aside, ' +
    '.ads, .advertisement, .cookie-banner, .popup, .modal, ' +
    '[class*="ad-"], [id*="ad-"], [class*="banner"], [id*="banner"]'
  );
  
  elementsToRemove.forEach(el => el.remove());
  
  // Extrage textul curat
  const text = clone.textContent
    .replace(/\s+/g, ' ')
    .replace(/\n\s*\n/g, '\n\n')
    .trim();
  
  // Limitează la primele 10000 caractere pentru a evita depășirea limitelor
  return text.substring(0, 10000);
}

// Extrage headerele (h1-h6)
function extractHeaders() {
  const headers = [];
  document.querySelectorAll('h1, h2, h3, h4, h5, h6').forEach(header => {
    headers.push({
      level: parseInt(header.tagName.charAt(1)),
      text: header.textContent.trim()
    });
  });
  return headers.sort((a, b) => a.level - b.level);
}

// Extrage link-uri importante
function extractImportantLinks() {
  const links = [];
  document.querySelectorAll('a[href]').forEach(link => {
    const href = link.getAttribute('href');
    const text = link.textContent.trim();
    
    // Filtrează link-uri relevante (nu anchori goi sau javascript)
    if (text && href && !href.startsWith('javascript:') && !href.startsWith('#')) {
      links.push({ text, href });
    }
  });
  
  // Returnează primele 50 link-uri
  return links.slice(0, 50);
}

// Extrage descrieri de imagini
function extractImageDescriptions() {
  const images = [];
  document.querySelectorAll('img').forEach(img => {
    const alt = img.getAttribute('alt');
    const src = img.getAttribute('src');
    const caption = img.closest('figure')?.querySelector('figcaption')?.textContent.trim();
    
    if (alt || caption) {
      images.push({
        src: src || '',
        alt: alt || '',
        caption: caption || ''
      });
    }
  });
  
  return images.slice(0, 20);
}

// Formatează conținutul ca prompt AI
function formatAsAIPrompt(content, customInstructions = '') {
  let prompt = `# CONTEXT PAGINĂ WEB\n\n`;
  prompt += `**Titlu:** ${content.title}\n`;
  prompt += `**URL:** ${content.url}\n`;
  prompt += `**Data extragerii:** ${new Date(content.timestamp).toLocaleString('ro-RO')}\n\n`;
  
  if (content.metaDescription) {
    prompt += `**Descriere:** ${content.metaDescription}\n\n`;
  }
  
  if (content.headers.length > 0) {
    prompt += `## STRUCTURĂ\n\n`;
    content.headers.forEach(h => {
      const prefix = '#'.repeat(h.level);
      prompt += `${prefix} ${h.text}\n`;
    });
    prompt += `\n`;
  }
  
  prompt += `## CONȚINUT PRINCIPAL\n\n`;
  prompt += `${content.mainContent}\n\n`;
  
  if (content.links && content.links.length > 0) {
    prompt += `## LINK-URI RELEVANTE\n\n`;
    content.links.slice(0, 20).forEach((link, i) => {
      prompt += `${i + 1}. [${link.text}](${link.href})\n`;
    });
    prompt += `\n`;
  }
  
  if (content.images && content.images.length > 0) {
    prompt += `## IMAGINI\n\n`;
    content.images.slice(0, 10).forEach((img, i) => {
      prompt += `${i + 1}. ${img.alt || img.caption}\n`;
    });
    prompt += `\n`;
  }
  
  if (customInstructions) {
    prompt += `## INSTRUCȚIUNI PERSONALIZATE\n\n`;
    prompt += `${customInstructions}\n\n`;
  }
  
  prompt += `---\n\n`;
  prompt += `Folosește acest conținut pentru a răspunde la întrebările mele sau pentru a executa sarcinile solicitate.`;
  
  return prompt;
}

// Listener pentru mesaje de la popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'extractContent') {
    try {
      const content = extractPageContent(request.options);
      sendResponse({ success: true, content });
    } catch (error) {
      sendResponse({ success: false, error: error.message });
    }
  }
  
  if (request.action === 'formatPrompt') {
    try {
      const content = request.content;
      const customInstructions = request.customInstructions || '';
      const prompt = formatAsAIPrompt(content, customInstructions);
      sendResponse({ success: true, prompt });
    } catch (error) {
      sendResponse({ success: false, error: error.message });
    }
  }
  
  return true;
});

console.log('Page to AI Prompt - Content script loaded');
