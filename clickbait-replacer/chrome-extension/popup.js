// Popup logic pentru Clickbait Replacer

document.addEventListener('DOMContentLoaded', async () => {
  // Încarcă statistici din storage
  const result = await chrome.storage.local.get(['replacedCount', 'enabled']);
  
  if (result.replacedCount !== undefined) {
    document.getElementById('replacedCount').textContent = result.replacedCount;
  }
  
  if (result.enabled === false) {
    document.getElementById('status').textContent = 'Dezactivat';
    document.getElementById('statusBar').className = 'status';
    document.getElementById('statusBar').textContent = '⚠️ Extensia este dezactivată';
  }
  
  // Refresh button
  document.getElementById('refreshBtn').addEventListener('click', () => {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.tabs.reload(tabs[0].id);
      }
    });
  });
  
  // Quick submit
  document.getElementById('quickSubmitBtn').addEventListener('click', async () => {
    const videoId = document.getElementById('videoIdInput').value.trim();
    const title = document.getElementById('titleInput').value.trim();
    const messageDiv = document.getElementById('message');
    
    if (!videoId || !title) {
      showMessage('Completează Video ID și Titlul', 'error');
      return;
    }
    
    try {
      const response = await fetch(`http://localhost:3000/api/videos/${videoId}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          title,
          submittedBy: 'Chrome Extension User'
        })
      });
      
      const data = await response.json();
      
      if (response.ok) {
        showMessage('Titlu submit-uit cu succes!', 'success');
        document.getElementById('videoIdInput').value = '';
        document.getElementById('titleInput').value = '';
      } else {
        showMessage(data.error || 'Eroare la submit', 'error');
      }
    } catch (error) {
      showMessage('Eroare de conexiune la server', 'error');
    }
  });
  
  function showMessage(text, type) {
    const messageDiv = document.getElementById('message');
    messageDiv.textContent = text;
    messageDiv.className = `message ${type}`;
    messageDiv.style.display = 'block';
    
    setTimeout(() => {
      messageDiv.style.display = 'none';
    }, 3000);
  }
});
