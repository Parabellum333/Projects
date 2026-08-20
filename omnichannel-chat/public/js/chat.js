// Chat functionality
document.addEventListener('DOMContentLoaded', function() {
  const chatForm = document.getElementById('chatForm');
  const messageInput = document.getElementById('messageInput');
  const chatMessages = document.getElementById('chatMessages');

  // WebSocket connection for real-time updates
  let ws = null;
  
  function connectWebSocket() {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    ws = new WebSocket(`${protocol}//${window.location.host}`);

    ws.onopen = function() {
      console.log('Connected to WebSocket server');
    };

    ws.onmessage = function(event) {
      try {
        const data = JSON.parse(event.data);
        console.log('WebSocket message received:', data);
        
        if (data.type === 'command_executed') {
          // Update UI with new command execution
          console.log('Command executed:', data.data);
        }
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    };

    ws.onclose = function() {
      console.log('Disconnected from WebSocket server');
      // Attempt to reconnect after 3 seconds
      setTimeout(connectWebSocket, 3000);
    };

    ws.onerror = function(error) {
      console.error('WebSocket error:', error);
    };
  }

  // Initialize WebSocket connection
  connectWebSocket();

  // Handle form submission
  chatForm.addEventListener('submit', async function(e) {
    e.preventDefault();

    const message = messageInput.value.trim();
    if (!message) return;

    // Add user message to chat
    addMessageToChat('user', message);

    // Clear input and disable button
    messageInput.value = '';
    const sendButton = chatForm.querySelector('.send-button');
    sendButton.disabled = true;
    sendButton.textContent = 'Se trimite...';

    try {
      // Send message to server
      const response = await fetch('/chat/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ message })
      });

      const result = await response.json();

      if (result.success) {
        // Add assistant response to chat
        addMessageToChat('assistant', result.response);
        
        // Show interpretation details if available
        if (result.interpretation && result.interpretation.platform !== 'general') {
          addInterpretationInfo(result.interpretation);
        }
      } else {
        addMessageToChat('assistant', `Eroare: ${result.error || 'Mesajul nu a putut fi procesat'}`);
      }
    } catch (error) {
      console.error('Error sending message:', error);
      addMessageToChat('assistant', 'Eroare de conexiune. Te rog încearcă din nou.');
    } finally {
      // Re-enable button
      sendButton.disabled = false;
      sendButton.textContent = 'Trimite';
      messageInput.focus();
    }
  });

  // Add message to chat UI
  function addMessageToChat(sender, content) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}`;
    
    const time = new Date().toLocaleTimeString();
    
    messageDiv.innerHTML = `
      <div class="message-header">
        <span class="sender-name">${sender === 'user' ? 'Tu' : 'Asistent'}</span>
        <span class="message-time">${time}</span>
      </div>
      <div class="message-content">${escapeHtml(content)}</div>
    `;
    
    chatMessages.appendChild(messageDiv);
    scrollToBottom();
  }

  // Add interpretation info
  function addInterpretationInfo(interpretation) {
    const infoDiv = document.createElement('div');
    infoDiv.className = 'message assistant';
    infoDiv.style.fontSize = '0.85rem';
    infoDiv.style.opacity = '0.8';
    
    const platformNames = {
      'google_ads': 'Google Ads',
      'meta_ads': 'Meta Ads',
      'tiktok_ads': 'TikTok Ads'
    };

    const actionNames = {
      'create_campaign': 'Creare campanie',
      'update_budget': 'Actualizare buget',
      'pause_campaign': 'Pauză campanie',
      'get_analytics': 'Analitici'
    };

    infoDiv.innerHTML = `
      <div class="message-content">
        <strong>Acțiune detectată:</strong><br>
        Platformă: ${platformNames[interpretation.platform] || interpretation.platform}<br>
        Acțiune: ${actionNames[interpretation.action_type] || interpretation.action_type}<br>
        Încredere: ${(interpretation.confidence * 100).toFixed(0)}%
      </div>
    `;
    
    chatMessages.appendChild(infoDiv);
    scrollToBottom();
  }

  // Scroll to bottom of chat
  function scrollToBottom() {
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  // Escape HTML to prevent XSS
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // Allow Enter key to send messages
  messageInput.addEventListener('keypress', function(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      chatForm.dispatchEvent(new Event('submit'));
    }
  });
});
