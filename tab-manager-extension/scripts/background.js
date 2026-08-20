// Background service worker pentru Tab Manager Pro

// Mesaje primite de la popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  switch (request.action) {
    case 'saveSession':
      saveSession(request.sessionName, request.tabs)
        .then(() => sendResponse({ success: true }))
        .catch(err => sendResponse({ success: false, error: err.message }));
      return true; // Pentru răspuns asincron

    case 'getSessions':
      getSessions()
        .then(sessions => sendResponse({ sessions }))
        .catch(err => sendResponse({ error: err.message }));
      return true;

    case 'deleteSession':
      deleteSession(request.sessionId)
        .then(() => sendResponse({ success: true }))
        .catch(err => sendResponse({ success: false, error: err.message }));
      return true;

    case 'restoreSession':
      restoreSession(request.sessionId)
        .then(() => sendResponse({ success: true }))
        .catch(err => sendResponse({ success: false, error: err.message }));
      return true;

    case 'createProject':
      createProject(request.projectName)
        .then(() => sendResponse({ success: true }))
        .catch(err => sendResponse({ success: false, error: err.message }));
      return true;

    case 'getProjects':
      getProjects()
        .then(projects => sendResponse({ projects }))
        .catch(err => sendResponse({ error: err.message }));
      return true;

    case 'addTabToProject':
      addTabToProject(request.projectId, request.tab)
        .then(() => sendResponse({ success: true }))
        .catch(err => sendResponse({ success: false, error: err.message }));
      return true;

    case 'getProjectTabs':
      getProjectTabs(request.projectId)
        .then(tabs => sendResponse({ tabs }))
        .catch(err => sendResponse({ error: err.message }));
      return true;

    case 'closeProjectTabs':
      closeProjectTabs(request.projectId)
        .then(() => sendResponse({ success: true }))
        .catch(err => sendResponse({ success: false, error: err.message }));
      return true;

    case 'deleteProject':
      deleteProject(request.projectId)
        .then(() => sendResponse({ success: true }))
        .catch(err => sendResponse({ success: false, error: err.message }));
      return true;

    case 'removeTabFromProject':
      removeTabFromProject(request.projectId, request.tabIndex)
        .then(() => sendResponse({ success: true }))
        .catch(err => sendResponse({ success: false, error: err.message }));
      return true;
  }
});

// Funcții pentru gestionarea sesiunilor
async function saveSession(name, tabs) {
  return new Promise((resolve, reject) => {
    const session = {
      id: Date.now().toString(),
      name: name,
      createdAt: new Date().toISOString(),
      tabs: tabs.map(tab => ({
        url: tab.url,
        title: tab.title,
        favicon: tab.favIconUrl
      }))
    };

    chrome.storage.local.get(['sessions'], (result) => {
      const sessions = result.sessions || [];
      sessions.push(session);
      
      chrome.storage.local.set({ sessions }, () => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve();
        }
      });
    });
  });
}

async function getSessions() {
  return new Promise((resolve, reject) => {
    chrome.storage.local.get(['sessions'], (result) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
      } else {
        resolve(result.sessions || []);
      }
    });
  });
}

async function deleteSession(sessionId) {
  return new Promise((resolve, reject) => {
    chrome.storage.local.get(['sessions'], (result) => {
      const sessions = (result.sessions || []).filter(s => s.id !== sessionId);
      
      chrome.storage.local.set({ sessions }, () => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve();
        }
      });
    });
  });
}

async function restoreSession(sessionId) {
  return new Promise((resolve, reject) => {
    chrome.storage.local.get(['sessions'], (result) => {
      const session = (result.sessions || []).find(s => s.id === sessionId);
      
      if (!session) {
        reject(new Error('Sesiunea nu a fost găsită'));
        return;
      }

      // Deschide fiecare tab din sesiune
      session.tabs.forEach((tab, index) => {
        chrome.tabs.create({
          url: tab.url,
          active: index === 0 // Primul tab este activ
        });
      });

      resolve();
    });
  });
}

// Funcții pentru gestionarea proiectelor
async function createProject(name) {
  return new Promise((resolve, reject) => {
    if (!name || name.trim() === '') {
      reject(new Error('Numele proiectului nu poate fi gol'));
      return;
    }

    const project = {
      id: Date.now().toString(),
      name: name.trim(),
      createdAt: new Date().toISOString(),
      tabs: []
    };

    chrome.storage.local.get(['projects'], (result) => {
      const projects = result.projects || [];
      projects.push(project);
      
      chrome.storage.local.set({ projects }, () => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve();
        }
      });
    });
  });
}

async function getProjects() {
  return new Promise((resolve, reject) => {
    chrome.storage.local.get(['projects'], (result) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
      } else {
        resolve(result.projects || []);
      }
    });
  });
}

async function addTabToProject(projectId, tab) {
  return new Promise((resolve, reject) => {
    chrome.storage.local.get(['projects'], (result) => {
      const projects = result.projects || [];
      const project = projects.find(p => p.id === projectId);

      if (!project) {
        reject(new Error('Proiectul nu a fost găsit'));
        return;
      }

      // Verifică dacă tab-ul există deja în proiect
      const exists = project.tabs.some(t => t.url === tab.url);
      if (exists) {
        reject(new Error('Tab-ul există deja în acest proiect'));
        return;
      }

      project.tabs.push({
        url: tab.url,
        title: tab.title,
        favicon: tab.favIconUrl,
        addedAt: new Date().toISOString()
      });

      chrome.storage.local.set({ projects }, () => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve();
        }
      });
    });
  });
}

async function getProjectTabs(projectId) {
  return new Promise((resolve, reject) => {
    chrome.storage.local.get(['projects'], (result) => {
      const projects = result.projects || [];
      const project = projects.find(p => p.id === projectId);

      if (!project) {
        reject(new Error('Proiectul nu a fost găsit'));
        return;
      }

      resolve(project.tabs || []);
    });
  });
}

async function closeProjectTabs(projectId) {
  return new Promise((resolve, reject) => {
    chrome.storage.local.get(['projects'], (result) => {
      const projects = result.projects || [];
      const project = projects.find(p => p.id === projectId);

      if (!project || !project.tabs || project.tabs.length === 0) {
        reject(new Error('Nu există tab-uri de închis în acest proiect'));
        return;
      }

      // Obține toate URL-urile tab-urilor din proiect
      const urls = project.tabs.map(t => t.url);

      // Găsește și închide tab-urile deschise care corespund
      chrome.tabs.query({}, (allTabs) => {
        const tabsToClose = allTabs.filter(tab => urls.includes(tab.url));
        
        if (tabsToClose.length > 0) {
          const tabIds = tabsToClose.map(t => t.id);
          chrome.tabs.remove(tabIds);
        }

        resolve();
      });
    });
  });
}

async function deleteProject(projectId) {
  return new Promise((resolve, reject) => {
    chrome.storage.local.get(['projects'], (result) => {
      const projects = (result.projects || []).filter(p => p.id !== projectId);
      
      chrome.storage.local.set({ projects }, () => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve();
        }
      });
    });
  });
}

async function removeTabFromProject(projectId, tabIndex) {
  return new Promise((resolve, reject) => {
    chrome.storage.local.get(['projects'], (result) => {
      const projects = result.projects || [];
      const project = projects.find(p => p.id === projectId);

      if (!project) {
        reject(new Error('Proiectul nu a fost găsit'));
        return;
      }

      if (project.tabs && project.tabs[tabIndex]) {
        project.tabs.splice(tabIndex, 1);
        
        chrome.storage.local.set({ projects }, () => {
          if (chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
          } else {
            resolve();
          }
        });
      } else {
        reject(new Error('Tab-ul nu a fost găsit'));
      }
    });
  });
}
