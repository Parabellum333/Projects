// Popup script pentru Frontend Environment Switcher

let currentTab = null;
let environments = {};

// Inițializare la deschiderea popup-ului
document.addEventListener('DOMContentLoaded', async () => {
  await loadCurrentTab();
  await loadEnvironments();
  setupEventListeners();
});

// Încarcă informațiile despre tab-ul curent
async function loadCurrentTab() {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ action: 'getCurrentTab' }, (response) => {
      currentTab = response;
      updateCurrentEnvDisplay();
      resolve(response);
    });
  });
}

// Încarcă mediile salvate
async function loadEnvironments() {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ action: 'getEnvironments' }, (response) => {
      environments = response.environments || {};
      renderEnvironmentList();
      resolve(response);
    });
  });
}

// Actualizează afișajul mediului curent
function updateCurrentEnvDisplay() {
  const envBadge = document.getElementById('envBadge');
  const projectNameEl = document.getElementById('projectName');
  const urlDisplay = document.getElementById('currentUrl');
  
  if (!currentTab || !currentTab.url) {
    envBadge.textContent = '-';
    envBadge.className = 'env-badge default';
    projectNameEl.textContent = '-';
    urlDisplay.textContent = '-';
    return;
  }
  
  // Determină tipul mediului
  let envType = 'default';
  if (currentTab.isDev) {
    envType = 'dev';
  } else if (currentTab.url.includes('localhost') || currentTab.url.includes('127.0.0.1')) {
    envType = 'dev';
  } else if (currentTab.url.includes('staging')) {
    envType = 'staging';
  } else if (currentTab.url.includes('preview')) {
    envType = 'preview';
  } else {
    envType = 'prod';
  }
  
  envBadge.textContent = envType.toUpperCase();
  envBadge.className = `env-badge ${envType}`;
  projectNameEl.textContent = currentTab.projectName || 'Unknown';
  urlDisplay.textContent = currentTab.url;
  urlDisplay.title = currentTab.url;
}

// Randomizează lista de medii
function renderEnvironmentList() {
  const envList = document.getElementById('envList');
  
  if (Object.keys(environments).length === 0) {
    envList.innerHTML = '<div class="empty-state">Nu există medii configurate</div>';
    return;
  }
  
  envList.innerHTML = '';
  
  Object.entries(environments).forEach(([projectName, projectEnvs]) => {
    Object.entries(projectEnvs).forEach(([envName, url]) => {
      const envItem = document.createElement('div');
      envItem.className = 'env-item';
      envItem.innerHTML = `
        <div class="env-item-info">
          <div class="env-item-project">${escapeHtml(projectName)}</div>
          <div class="env-item-env">${escapeHtml(envName)}</div>
          <div class="env-item-url">${escapeHtml(url)}</div>
        </div>
        <div class="env-item-actions">
          <button class="btn-delete" data-project="${escapeHtml(projectName)}" data-env="${escapeHtml(envName)}">Șterge</button>
        </div>
      `;
      envList.appendChild(envItem);
    });
  });
  
  // Adaugă event listeners pentru butoanele de ștergere
  document.querySelectorAll('.btn-delete').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const project = e.target.dataset.project;
      const env = e.target.dataset.env;
      deleteEnvironment(project, env);
    });
  });
}

// Setup event listeners
function setupEventListeners() {
  // Butoane de comutare rapidă
  document.querySelectorAll('#quickSwitchButtons .btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const targetEnv = e.target.dataset.env;
      switchEnvironment(targetEnv);
    });
  });
  
  // Buton de adăugare mediu
  document.getElementById('addEnvBtn').addEventListener('click', addEnvironment);
  
  // Buton de ștergere toate
  document.getElementById('clearAllBtn').addEventListener('click', clearAllEnvironments);
}

// Comută la un alt mediu
async function switchEnvironment(targetEnv) {
  if (!currentTab || !currentTab.url) {
    showNotification('Niciun tab activ detectat');
    return;
  }
  
  const projectName = currentTab.projectName;
  if (!projectName) {
    showNotification('Nu se poate determina proiectul');
    return;
  }
  
  // Verifică dacă există o configurație pentru acest mediu
  if (!environments[projectName] || !environments[projectName][targetEnv]) {
    showNotification(`Nu există configurație pentru ${projectName} → ${targetEnv}`);
    return;
  }
  
  chrome.runtime.sendMessage({
    action: 'switchEnvironment',
    url: currentTab.url,
    targetEnv: targetEnv,
    environments: environments
  }, (response) => {
    if (response && response.success) {
      showNotification(`Comutat la ${targetEnv}`);
      window.close();
    } else {
      showNotification('Eroare la comutarea mediului');
    }
  });
}

// Adaugă un nou mediu
function addEnvironment() {
  const projectNameInput = document.getElementById('projectNameInput');
  const envNameInput = document.getElementById('envNameInput');
  const urlInput = document.getElementById('urlInput');
  
  const projectName = projectNameInput.value.trim();
  const envName = envNameInput.value.trim();
  const url = urlInput.value.trim();
  
  if (!projectName || !envName || !url) {
    showNotification('Completează toate câmpurile');
    return;
  }
  
  // Validează URL-ul
  try {
    new URL(url);
  } catch (e) {
    showNotification('URL invalid');
    return;
  }
  
  // Adaugă în obiectul environments
  if (!environments[projectName]) {
    environments[projectName] = {};
  }
  environments[projectName][envName] = url;
  
  // Salvează în storage
  chrome.runtime.sendMessage({
    action: 'saveEnvironments',
    environments: environments
  }, (response) => {
    if (response && response.success) {
      showNotification('Mediu adăugat cu succes');
      projectNameInput.value = '';
      envNameInput.value = '';
      urlInput.value = '';
      renderEnvironmentList();
    } else {
      showNotification('Eroare la salvare');
    }
  });
}

// Șterge un mediu
function deleteEnvironment(projectName, envName) {
  if (!confirm(`Ștergi configurația pentru ${projectName} → ${envName}?`)) {
    return;
  }
  
  if (environments[projectName] && environments[projectName][envName]) {
    delete environments[projectName][envName];
    
    // Șterge proiectul dacă nu mai are medii
    if (Object.keys(environments[projectName]).length === 0) {
      delete environments[projectName];
    }
    
    chrome.runtime.sendMessage({
      action: 'saveEnvironments',
      environments: environments
    }, () => {
      renderEnvironmentList();
      showNotification('Configurație ștearsă');
    });
  }
}

// Șterge toate configurațiile
function clearAllEnvironments() {
  if (!confirm('Ești sigur că vrei să ștergi toate configurațiile?')) {
    return;
  }
  
  environments = {};
  
  chrome.runtime.sendMessage({
    action: 'saveEnvironments',
    environments: environments
  }, () => {
    renderEnvironmentList();
    showNotification('Toate configurațiile au fost șterse');
  });
}

// Afișează o notificare
function showNotification(message) {
  const existingNotification = document.querySelector('.success-message');
  if (existingNotification) {
    existingNotification.remove();
  }
  
  const notification = document.createElement('div');
  notification.className = 'success-message';
  notification.textContent = message;
  document.body.appendChild(notification);
  
  setTimeout(() => {
    notification.remove();
  }, 2000);
}

// Escape HTML pentru securitate
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
