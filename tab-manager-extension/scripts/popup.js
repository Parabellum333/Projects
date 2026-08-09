// Popup script pentru Tab Manager Pro

document.addEventListener('DOMContentLoaded', () => {
  // Elemente DOM
  const saveSessionBtn = document.getElementById('saveSessionBtn');
  const addCurrentTabBtn = document.getElementById('addCurrentTabBtn');
  const sessionsList = document.getElementById('sessionsList');
  const projectsList = document.getElementById('projectsList');
  const projectNameInput = document.getElementById('projectNameInput');
  const createProjectBtn = document.getElementById('createProjectBtn');
  
  // Modale
  const sessionModal = document.getElementById('sessionModal');
  const sessionNameInput = document.getElementById('sessionNameInput');
  const confirmSaveSession = document.getElementById('confirmSaveSession');
  const cancelSaveSession = document.getElementById('cancelSaveSession');
  
  const addToProjectModal = document.getElementById('addToProjectModal');
  const projectSelect = document.getElementById('projectSelect');
  const confirmAddToProject = document.getElementById('confirmAddToProject');
  const cancelAddToProject = document.getElementById('cancelAddToProject');

  let currentTabs = [];
  let selectedTabForProject = null;

  // Încarcă sesiunile și proiectele la deschidere
  loadSessions();
  loadProjects();

  // Salvează sesiunea curentă
  saveSessionBtn.addEventListener('click', async () => {
    try {
      const tabs = await chrome.tabs.query({ currentWindow: true });
      currentTabs = tabs;
      
      if (tabs.length === 0) {
        alert('Nu există tab-uri deschise în această fereastră.');
        return;
      }
      
      sessionModal.classList.remove('hidden');
      sessionNameInput.focus();
    } catch (error) {
      console.error('Eroare la obținerea tab-urilor:', error);
    }
  });

  // Confirmă salvarea sesiunii
  confirmSaveSession.addEventListener('click', async () => {
    const sessionName = sessionNameInput.value.trim();
    
    if (!sessionName) {
      alert('Introdu un nume pentru sesiune.');
      return;
    }

    try {
      await chrome.runtime.sendMessage({
        action: 'saveSession',
        sessionName: sessionName,
        tabs: currentTabs
      });
      
      sessionModal.classList.add('hidden');
      sessionNameInput.value = '';
      loadSessions();
    } catch (error) {
      console.error('Eroare la salvarea sesiunii:', error);
    }
  });

  // Anulează salvarea sesiunii
  cancelSaveSession.addEventListener('click', () => {
    sessionModal.classList.add('hidden');
    sessionNameInput.value = '';
  });

  // Creează proiect nou
  createProjectBtn.addEventListener('click', async () => {
    const projectName = projectNameInput.value.trim();
    
    if (!projectName) {
      alert('Introdu un nume pentru proiect.');
      return;
    }

    try {
      await chrome.runtime.sendMessage({
        action: 'createProject',
        projectName: projectName
      });
      
      projectNameInput.value = '';
      loadProjects();
    } catch (error) {
      console.error('Eroare la crearea proiectului:', error);
    }
  });

  // Anulează adăugarea la proiect
  cancelAddToProject.addEventListener('click', () => {
    addToProjectModal.classList.add('hidden');
    selectedTabForProject = null;
  });

  // Adaugă tab-ul curent la un proiect
  addCurrentTabBtn.addEventListener('click', async () => {
    try {
      const [currentTab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      if (!currentTab) {
        alert('Nu s-a putut obține tab-ul curent.');
        return;
      }
      
      window.addTabToProject(currentTab);
    } catch (error) {
      console.error('Eroare la obținerea tab-ului curent:', error);
    }
  });

  // Confirmă adăugarea la proiect
  confirmAddToProject.addEventListener('click', async () => {
    if (!selectedTabForProject || !projectSelect.value) {
      alert('Selectează un proiect.');
      return;
    }

    try {
      await chrome.runtime.sendMessage({
        action: 'addTabToProject',
        projectId: projectSelect.value,
        tab: selectedTabForProject
      });
      
      addToProjectModal.classList.add('hidden');
      loadProjects();
    } catch (error) {
      console.error('Eroare la adăugarea tab-ului:', error);
    }
  });

  // Funcții de încărcare
  async function loadSessions() {
    try {
      const response = await chrome.runtime.sendMessage({ action: 'getSessions' });
      const sessions = response.sessions || [];
      
      if (sessions.length === 0) {
        sessionsList.innerHTML = '<p class="empty-message">Nu există sesiuni salvate.</p>';
        return;
      }

      sessionsList.innerHTML = sessions.map(session => `
        <div class="list-item">
          <h4>${escapeHtml(session.name)}</h4>
          <p>${session.tabs.length} tab-uri • ${formatDate(session.createdAt)}</p>
          <div class="list-item-actions">
            <button class="btn btn-small btn-primary" onclick="restoreSession('${session.id}')">🔄 Restaurează</button>
            <button class="btn btn-small btn-danger" onclick="deleteSession('${session.id}')">🗑️ Șterge</button>
          </div>
        </div>
      `).join('');
    } catch (error) {
      console.error('Eroare la încărcarea sesiunilor:', error);
      sessionsList.innerHTML = '<p class="empty-message">Eroare la încărcarea sesiunilor.</p>';
    }
  }

  async function loadProjects() {
    try {
      const response = await chrome.runtime.sendMessage({ action: 'getProjects' });
      const projects = response.projects || [];
      
      if (projects.length === 0) {
        projectsList.innerHTML = '<p class="empty-message">Nu există proiecte create.</p>';
        return;
      }

      projectsList.innerHTML = await Promise.all(projects.map(async project => {
        const tabs = await getProjectTabs(project.id);
        
        return `
          <div class="list-item">
            <h4>${escapeHtml(project.name)}</h4>
            <p>${tabs.length} tab-uri • ${formatDate(project.createdAt)}</p>
            <div class="tabs-preview">
              ${tabs.slice(0, 3).map(tab => `
                <div class="tab-item">
                  <span class="tab-title">${escapeHtml(tab.title)}</span>
                  <button class="btn btn-small btn-danger" onclick="removeTabFromProject('${project.id}', ${tabs.indexOf(tab)})">×</button>
                </div>
              `).join('')}
              ${tabs.length > 3 ? `<p class="empty-message">+${tabs.length - 3} mai multe...</p>` : ''}
            </div>
            <div class="list-item-actions">
              <button class="btn btn-small btn-primary" onclick="openProjectTabs('${project.id}')">📂 Deschide toate</button>
              <button class="btn btn-small btn-secondary" onclick="closeProjectTabs('${project.id}')">❌ Închide toate</button>
              <button class="btn btn-small btn-danger" onclick="deleteProject('${project.id}')">🗑️ Șterge proiect</button>
            </div>
          </div>
        `;
      })).then(html => html.join(''));
    } catch (error) {
      console.error('Eroare la încărcarea proiectelor:', error);
      projectsList.innerHTML = '<p class="empty-message">Eroare la încărcarea proiectelor.</p>';
    }
  }

  async function getProjectTabs(projectId) {
    const response = await chrome.runtime.sendMessage({ 
      action: 'getProjectTabs', 
      projectId: projectId 
    });
    return response.tabs || [];
  }

  // Funcții globale expuse pentru HTML
  window.deleteSession = async (sessionId) => {
    if (confirm('Ești sigur că vrei să ștergi această sesiune?')) {
      try {
        await chrome.runtime.sendMessage({ action: 'deleteSession', sessionId });
        loadSessions();
      } catch (error) {
        console.error('Eroare la ștergerea sesiunii:', error);
      }
    }
  };

  window.restoreSession = async (sessionId) => {
    try {
      await chrome.runtime.sendMessage({ action: 'restoreSession', sessionId });
      window.close(); // Închide popup-ul după restaurare
    } catch (error) {
      console.error('Eroare la restaurarea sesiunii:', error);
    }
  };

  window.deleteProject = async (projectId) => {
    if (confirm('Ești sigur că vrei să ștergi acest proiect?')) {
      try {
        await chrome.runtime.sendMessage({ action: 'deleteProject', projectId });
        loadProjects();
      } catch (error) {
        console.error('Eroare la ștergerea proiectului:', error);
      }
    }
  };

  window.openProjectTabs = async (projectId) => {
    try {
      const tabs = await getProjectTabs(projectId);
      
      if (tabs.length === 0) {
        alert('Acest proiect nu conține tab-uri.');
        return;
      }

      // Deschide fiecare tab
      for (let i = 0; i < tabs.length; i++) {
        await chrome.tabs.create({
          url: tabs[i].url,
          active: i === 0
        });
      }
      
      window.close();
    } catch (error) {
      console.error('Eroare la deschiderea tab-urilor:', error);
    }
  };

  window.closeProjectTabs = async (projectId) => {
    if (confirm('Ești sigur că vrei să închizi toate tab-urile din acest proiect?')) {
      try {
        await chrome.runtime.sendMessage({ action: 'closeProjectTabs', projectId });
      } catch (error) {
        console.error('Eroare la închiderea tab-urilor:', error);
      }
    }
  };

  window.removeTabFromProject = async (projectId, tabIndex) => {
    try {
      await chrome.runtime.sendMessage({ 
        action: 'removeTabFromProject', 
        projectId, 
        tabIndex 
      });
      loadProjects();
    } catch (error) {
      console.error('Eroare la eliminarea tab-ului:', error);
    }
  };

  window.addTabToProject = async (tab) => {
    selectedTabForProject = tab;
    
    try {
      const response = await chrome.runtime.sendMessage({ action: 'getProjects' });
      const projects = response.projects || [];
      
      if (projects.length === 0) {
        alert('Trebuie să creezi mai întâi un proiect.');
        return;
      }

      projectSelect.innerHTML = projects.map(p => 
        `<option value="${p.id}">${escapeHtml(p.name)}</option>`
      ).join('');
      
      addToProjectModal.classList.remove('hidden');
    } catch (error) {
      console.error('Eroare la încărcarea proiectelor:', error);
    }
  };

  // Utilitare
  function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  function formatDate(isoString) {
    const date = new Date(isoString);
    return date.toLocaleDateString('ro-RO', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }
});
