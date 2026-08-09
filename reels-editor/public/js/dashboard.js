// Dashboard functionality
async function loadDashboard() {
    try {
        const response = await fetch('/api/dashboard');
        const result = await response.json();
        
        if (result.success) {
            document.getElementById('totalProjects').textContent = result.data.stats.totalProjects;
            document.getElementById('completedProjects').textContent = result.data.stats.completedProjects;
            document.getElementById('pendingProjects').textContent = result.data.stats.pendingProjects;
            document.getElementById('failedProjects').textContent = result.data.stats.failedProjects;
        }
    } catch (error) {
        console.error('Eroare la încărcarea dashboard:', error);
    }
}

async function loadProjects() {
    const statusFilter = document.getElementById('statusFilter').value;
    const tbody = document.getElementById('projectsTableBody');
    
    try {
        let url = '/api/projects';
        if (statusFilter) {
            url += `?status=${statusFilter}`;
        }
        
        const response = await fetch(url);
        const result = await response.json();
        
        if (result.success) {
            if (result.data.projects.length === 0) {
                tbody.innerHTML = '<tr><td colspan="4" style="text-align: center;">Nu există proiecte</td></tr>';
                return;
            }
            
            tbody.innerHTML = result.data.projects.map(project => `
                <tr>
                    <td>${project.title}</td>
                    <td><span class="status-badge ${project.status}">${translateStatus(project.status)}</span></td>
                    <td>${new Date(project.created_at).toLocaleDateString('ro-RO')}</td>
                    <td>
                        <a href="/editor/${project.id}" class="btn btn-primary" style="padding: 0.5rem 1rem; font-size: 0.85rem;">Editează</a>
                        ${project.status === 'completed' ? `<a href="/api/downloads/${project.id}" class="btn btn-success" style="padding: 0.5rem 1rem; font-size: 0.85rem;">Descarcă</a>` : ''}
                        <button onclick="deleteProject('${project.id}')" class="btn" style="padding: 0.5rem 1rem; font-size: 0.85rem; background: #ff6b6b; color: white;">Șterge</button>
                    </td>
                </tr>
            `).join('');
        }
    } catch (error) {
        console.error('Eroare la încărcarea proiectelor:', error);
    }
}

function translateStatus(status) {
    const translations = {
        'uploaded': 'Încărcat',
        'trimmed': 'Tăiat',
        'subtitled': 'Subtitrat',
        'filtered': 'Filtrat',
        'music_added': 'Cu Muzică',
        'completed': 'Finalizat',
        'failed': 'Eșuat',
        'pending': 'În așteptare'
    };
    return translations[status] || status;
}

async function deleteProject(projectId) {
    if (!confirm('Ești sigur că vrei să ștergi acest proiect?')) return;
    
    try {
        const response = await fetch(`/api/projects/${projectId}`, {
            method: 'DELETE'
        });
        
        const result = await response.json();
        
        if (result.success) {
            alert('Proiect șters cu succes!');
            loadProjects();
            loadDashboard();
        } else {
            alert('Eroare la ștergere: ' + result.error);
        }
    } catch (error) {
        alert('Eroare la ștergere: ' + error.message);
    }
}

// Initialize on page load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        loadDashboard();
        loadProjects();
    });
} else {
    loadDashboard();
    loadProjects();
}
