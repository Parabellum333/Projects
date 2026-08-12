// Content script pentru extragerea conținutului din paginile de întâlniri

(function() {
  'use strict';

  // Detectează tipul de pagină
  const pageType = detectPageType();
  
  console.log('Meeting Summarizer: Detected page type:', pageType);

  // Extrage conținut specific în funcție de platformă
  function extractContent() {
    switch (pageType) {
      case 'google_meet':
        return extractGoogleMeetContent();
      case 'zoom':
        return extractZoomContent();
      case 'google_docs':
        return extractGoogleDocsContent();
      case 'google_chat':
        return extractGoogleChatContent();
      case 'teams':
        return extractTeamsContent();
      default:
        return extractGenericContent();
    }
  }

  function detectPageType() {
    const url = window.location.href;
    
    if (url.includes('meet.google.com')) return 'google_meet';
    if (url.includes('zoom.us')) return 'zoom';
    if (url.includes('docs.google.com')) return 'google_docs';
    if (url.includes('chat.google.com')) return 'google_chat';
    if (url.includes('teams.microsoft.com')) return 'teams';
    
    return 'other';
  }

  function extractGoogleMeetContent() {
    return {
      title: document.title,
      meetingName: document.querySelector('[data-meeting-title]')?.textContent || 
                   document.querySelector('h1')?.textContent || '',
      participants: extractParticipants(),
      chatMessages: extractChatMessages(),
      duration: getMeetingDuration(),
      fullText: document.body.innerText
    };
  }

  function extractZoomContent() {
    return {
      title: document.title,
      meetingName: document.querySelector('.meeting-name')?.textContent || 
                   document.querySelector('h1')?.textContent || '',
      participants: extractParticipants(),
      chatMessages: extractChatMessages(),
      fullText: document.body.innerText
    };
  }

  function extractGoogleDocsContent() {
    return {
      title: document.title,
      docName: document.querySelector('.kix-appview-editor')?.getAttribute('aria-label') || '',
      content: document.querySelector('.kix-appview-editor')?.innerText || '',
      comments: extractComments(),
      fullText: document.body.innerText
    };
  }

  function extractGoogleChatContent() {
    return {
      title: document.title,
      roomName: document.querySelector('[aria-label="Room name"]')?.textContent || '',
      messages: extractChatMessages(),
      fullText: document.body.innerText
    };
  }

  function extractTeamsContent() {
    return {
      title: document.title,
      meetingName: document.querySelector('[data-tid="meeting-info-title"]')?.textContent || '',
      participants: extractParticipants(),
      chatMessages: extractChatMessages(),
      fullText: document.body.innerText
    };
  }

  function extractGenericContent() {
    return {
      title: document.title,
      url: window.location.href,
      headings: Array.from(document.querySelectorAll('h1, h2, h3')).map(h => h.textContent.trim()),
      paragraphs: Array.from(document.querySelectorAll('p')).map(p => p.textContent.trim()).slice(0, 50),
      fullText: document.body.innerText
    };
  }

  function extractParticipants() {
    const participantSelectors = [
      '[data-participant]',
      '.participant',
      '[aria-label*="participant"]',
      '.video-tile'
    ];
    
    const participants = [];
    for (const selector of participantSelectors) {
      const elements = document.querySelectorAll(selector);
      if (elements.length > 0) {
        elements.forEach(el => {
          const name = el.getAttribute('aria-label') || 
                       el.querySelector('[data-name]')?.getAttribute('data-name') ||
                       el.textContent.trim();
          if (name && !participants.includes(name)) {
            participants.push(name);
          }
        });
        break;
      }
    }
    
    return participants.slice(0, 50);
  }

  function extractChatMessages() {
    const chatSelectors = [
      '[class*="chat-message"]',
      '[class*="message-bubble"]',
      '.chat-item',
      '[role="listitem"]'
    ];
    
    const messages = [];
    for (const selector of chatSelectors) {
      const elements = document.querySelectorAll(selector);
      if (elements.length > 0) {
        elements.forEach(el => {
          const author = el.querySelector('[class*="author"]')?.textContent || 
                         el.querySelector('[data-sender]')?.getAttribute('data-sender') || '';
          const text = el.querySelector('[class*="text"]')?.textContent || 
                       el.querySelector('.message-text')?.textContent || 
                       el.textContent.trim();
          
          if (text && text.length > 0) {
            messages.push({
              author: author || 'Unknown',
              text: text.trim(),
              timestamp: new Date().toISOString()
            });
          }
        });
        break;
      }
    }
    
    return messages.slice(0, 100);
  }

  function extractComments() {
    const commentSelectors = [
      '[class*="comment"]',
      '[class*="annotation"]'
    ];
    
    const comments = [];
    for (const selector of commentSelectors) {
      const elements = document.querySelectorAll(selector);
      if (elements.length > 0) {
        elements.forEach(el => {
          comments.push({
            author: el.querySelector('[class*="author"]')?.textContent || '',
            text: el.querySelector('[class*="content"]')?.textContent || el.textContent.trim(),
            resolved: el.classList.contains('resolved') || false
          });
        });
        break;
      }
    }
    
    return comments;
  }

  function getMeetingDuration() {
    const durationEl = document.querySelector('[data-elapsed-time]') || 
                       document.querySelector('.duration') ||
                       document.querySelector('[class*="timer"]');
    return durationEl?.textContent || null;
  }

  // Expune funcția global pentru a fi accesată din background.js
  window.extractMeetingContent = extractContent;

  // Ascultă mesajele de la background script
  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'extractContent') {
      try {
        const content = extractContent();
        sendResponse({ success: true, content });
      } catch (error) {
        sendResponse({ success: false, error: error.message });
      }
    }
    return true;
  });

  // Notifică background script că content script este încărcat
  chrome.runtime.sendMessage({
    type: 'CONTENT_SCRIPT_LOADED',
    pageType: pageType,
    url: window.location.href
  }).catch(() => {
    // Ignoră erorile dacă background script nu este disponibil
  });

})();
