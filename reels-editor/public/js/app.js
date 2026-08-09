// Upload video functionality
const dropZone = document.getElementById('dropZone');
const videoUpload = document.getElementById('videoUpload');

if (dropZone) {
    dropZone.addEventListener('click', () => videoUpload.click());
    
    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.style.background = '#f8f9ff';
        dropZone.style.borderColor = '#764ba2';
    });
    
    dropZone.addEventListener('dragleave', () => {
        dropZone.style.background = '';
        dropZone.style.borderColor = '#667eea';
    });
    
    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.style.background = '';
        dropZone.style.borderColor = '#667eea';
        
        const files = e.dataTransfer.files;
        if (files.length > 0 && files[0].type.startsWith('video/')) {
            uploadVideo(files[0]);
        }
    });
}

if (videoUpload) {
    videoUpload.addEventListener('change', (e) => {
        if (e.target.files.length > 0) {
            uploadVideo(e.target.files[0]);
        }
    });
}

async function uploadVideo(file) {
    const formData = new FormData();
    formData.append('video', file);
    
    const progressContainer = document.getElementById('uploadProgress');
    const progressBar = progressContainer.querySelector('.progress-bar');
    const progressText = document.getElementById('progressText');
    
    progressContainer.style.display = 'block';
    
    try {
        const response = await fetch('/api/upload', {
            method: 'POST',
            body: formData
        });
        
        const result = await response.json();
        
        if (result.success) {
            progressText.textContent = 'Upload completat! Se redirecționează...';
            progressBar.style.width = '100%';
            
            setTimeout(() => {
                window.location.href = `/editor/${result.data.projectId}`;
            }, 1000);
        } else {
            alert('Eroare la upload: ' + result.error);
            progressContainer.style.display = 'none';
        }
    } catch (error) {
        alert('Eroare la upload: ' + error.message);
        progressContainer.style.display = 'none';
    }
}

// Load recent projects
async function loadRecentProjects() {
    const projectsGrid = document.getElementById('projectsGrid');
    if (!projectsGrid) return;
    
    try {
        const response = await fetch('/api/dashboard');
        const result = await response.json();
        
        if (result.success && result.data.recentProjects.length > 0) {
            projectsGrid.innerHTML = result.data.recentProjects.map(project => `
                <div class="project-card">
                    <h4>${project.title}</h4>
                    <p>Status: <span class="status-badge ${project.status}">${project.status}</span></p>
                    <p>Data: ${new Date(project.createdAt).toLocaleDateString('ro-RO')}</p>
                    <a href="/editor/${project.id}" class="btn btn-primary">Deschide</a>
                </div>
            `).join('');
        } else {
            projectsGrid.innerHTML = '<p>Nu există proiecte recente.</p>';
        }
    } catch (error) {
        console.error('Eroare la încărcarea proiectelor:', error);
    }
}

// Initialize on page load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadRecentProjects);
} else {
    loadRecentProjects();
}
