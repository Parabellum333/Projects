// Popup script for Email AI Composer

const API_BASE_URL = 'http://localhost:3000/api';

document.addEventListener('DOMContentLoaded', () => {
  checkBackendStatus();
  loadHistory();

  document.getElementById('refresh-history-btn').addEventListener('click', () => {
    loadHistory();
  });

  document.getElementById('clear-history-btn').addEventListener('click', () => {
    if (confirm('Ești sigur că vrei să ștergi tot istoricul?')) {
      clearHistory();
    }
  });
});

async function checkBackendStatus() {
  const statusIndicator = document.getElementById('status-indicator');
  const statusText = document.getElementById('status-text');

  try {
    const response = await fetch(`${API_BASE_URL}/health`, {
      method: 'GET'
    });

    if (response.ok) {
      statusIndicator.className = 'status-indicator status-online';
      statusText.textContent = 'Conectat la backend';
    } else {
      throw new Error('Backend unavailable');
    }
  } catch (error) {
    statusIndicator.className = 'status-indicator status-offline';
    statusText.textContent = 'Backend indisponibil. Asigură-te că serverul rulează.';
  }
}

async function loadHistory() {
  const historyList = document.getElementById('history-list');

  try {
    const result = await chrome.storage.local.get(['history']);
    const history = result.history || [];

    if (history.length === 0) {
      historyList.innerHTML = '<div class="no-history">Nu există istoric</div>';
      return;
    }

    let html = '';
    history.forEach(item => {
      const date = new Date(item.timestamp);
      const formattedDate = date.toLocaleDateString('ro-RO', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
      });

      html += `
        <div class="history-item" data-id="${item.id}">
          <div class="history-item-subject">${escapeHtml(item.subject)}</div>
          <div class="history-item-time">${formattedDate}</div>
        </div>
      `;
    });

    historyList.innerHTML = html;

    // Add click handlers
    historyList.querySelectorAll('.history-item').forEach(item => {
      item.addEventListener('click', () => {
        const id = parseInt(item.getAttribute('data-id'));
        showHistoryDetails(id);
      });
    });

  } catch (error) {
    historyList.innerHTML = `<div class="no-history">Eroare la încărcarea istoricul: ${error.message}</div>`;
  }
}

function showHistoryDetails(id) {
  chrome.storage.local.get(['history'], (result) => {
    const history = result.history || [];
    const item = history.find(h => h.id === id);

    if (item) {
      alert(`Subiect: ${item.subject}\n\nPuncte cheie:\n${item.points}\n\nVariante generate: ${item.variants ? item.variants.length : 0}`);
    }
  });
}

async function clearHistory() {
  try {
    await chrome.storage.local.remove(['history']);
    loadHistory();
    alert('Istoricul a fost șters!');
  } catch (error) {
    alert(`Eroare: ${error.message}`);
  }
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
