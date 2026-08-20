// Popup script pentru gestionarea toggle-ului

document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.getElementById('toggleShorts');
  const status = document.getElementById('status');
  
  // Încarcă starea curentă din storage
  chrome.storage.sync.get(['shortsBlocked'], (result) => {
    const isBlocked = result.shortsBlocked !== false;
    toggle.checked = isBlocked;
    updateStatus(isBlocked);
  });
  
  // Gestionează schimbarea toggle-ului
  toggle.addEventListener('change', () => {
    const isBlocked = toggle.checked;
    
    // Salvează în storage
    chrome.storage.sync.set({ shortsBlocked: isBlocked }, () => {
      updateStatus(isBlocked);
      
      // Trimite mesaj la content script pentru toate tab-urile YouTube active
      chrome.tabs.query({ url: '*://*.youtube.com/*' }, (tabs) => {
        tabs.forEach(tab => {
          chrome.tabs.sendMessage(tab.id, {
            action: 'toggleShorts',
            blocked: isBlocked
          }).catch(() => {
            // Ignoră erorile dacă tab-ul nu are content script încărcat
          });
        });
      });
    });
  });
  
  function updateStatus(isBlocked) {
    if (isBlocked) {
      status.textContent = 'Shorts sunt blocate';
      status.style.color = '#4CAF50';
    } else {
      status.textContent = 'Shorts sunt vizibile';
      status.style.color = '#FFC107';
    }
  }
});
