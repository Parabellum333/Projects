// Popup script pentru interacțiunea cu utilizatorul
const API_BASE_URL = 'http://localhost:3000';

document.addEventListener('DOMContentLoaded', () => {
  const scanBtn = document.getElementById('scanBtn');
  const refreshBtn = document.getElementById('refreshBtn');
  const exportBtn = document.getElementById('exportBtn');
  const extensionsList = document.getElementById('extensionsList');
  const totalExtensionsEl = document.getElementById('totalExtensions');
  const totalRevenueEl = document.getElementById('totalRevenue');
  const alertEl = document.getElementById('alert');

  // Încarcă datele la deschidere
  loadDashboardData();

  // Buton Scanare
  scanBtn.addEventListener('click', async () => {
    showLoading();
    showAlert('Se scanează Chrome Web Store...', 'success');
    
    try {
      const response = await chrome.runtime.sendMessage({ action: 'scanExtensions' });
      
      if (response.success) {
        showAlert(`Scanare completă! ${response.data.length} extensii găsite.`, 'success');
        loadDashboardData();
      } else {
        showAlert('Eroare la scanare: ' + response.error, 'error');
      }
    } catch (error) {
      showAlert('Eroare: Asigură-te că backend-ul rulează pe localhost:3000', 'error');
      console.error(error);
    }
  });

  // Buton Reîmprospătare
  refreshBtn.addEventListener('click', () => {
    loadDashboardData();
    showAlert('Date reîmprospătate!', 'success');
  });

  // Buton Export CSV
  exportBtn.addEventListener('click', async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/dashboard`);
      const data = await response.json();
      
      if (data.extensions && data.extensions.length > 0) {
        await chrome.runtime.sendMessage({ 
          action: 'exportCSV', 
          data: data.extensions 
        });
        showAlert('CSV exportat cu succes!', 'success');
      } else {
        showAlert('Nu există date de exportat', 'error');
      }
    } catch (error) {
      showAlert('Eroare la export: ' + error.message, 'error');
    }
  });

  // Funcție pentru încărcarea datelor din dashboard
  async function loadDashboardData() {
    showLoading();
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/dashboard`);
      const data = await response.json();
      
      if (data.extensions) {
        displayExtensions(data.extensions);
        updateStats(data.extensions);
      }
    } catch (error) {
      console.error('Eroare la încărcarea datelor:', error);
      extensionsList.innerHTML = '<div class="loading">Conectează-te la backend pentru a vedea datele</div>';
    }
  }

  // Afișează extensiile în listă
  function displayExtensions(extensions) {
    if (extensions.length === 0) {
      extensionsList.innerHTML = '<div class="loading">Nu s-au găsit extensii. Apasă "Scanează" pentru a începe.</div>';
      return;
    }

    extensionsList.innerHTML = extensions.map(ext => `
      <div class="extension-item">
        <div class="extension-name">${ext.name}</div>
        <div class="extension-meta">
          👥 ${formatNumber(ext.users)} utilizatori | 
          ⭐ ${ext.rating} | 
          📅 ${ext.lastUpdated}
        </div>
        <div class="extension-revenue">
          💰 $${ext.estimatedRevenue}/lună estimat
        </div>
      </div>
    `).join('');
  }

  // Actualizează statisticile
  function updateStats(extensions) {
    totalExtensionsEl.textContent = extensions.length;
    const totalRevenue = extensions.reduce((sum, ext) => sum + ext.estimatedRevenue, 0);
    totalRevenueEl.textContent = `$${totalRevenue.toLocaleString()}`;
  }

  // Formatează numerele mari
  function formatNumber(num) {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  }

  // Afișează loading
  function showLoading() {
    extensionsList.innerHTML = `
      <div class="loading">
        <div class="spinner"></div>
        Se încarcă...
      </div>
    `;
  }

  // Afișează alerte
  function showAlert(message, type) {
    alertEl.textContent = message;
    alertEl.className = `alert alert-${type}`;
    alertEl.classList.remove('hidden');
    
    setTimeout(() => {
      alertEl.classList.add('hidden');
    }, 5000);
  }
});
