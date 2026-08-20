// Editor functionality
let projectId = null;
let projectData = null;

// Get project ID from URL
const pathParts = window.location.pathname.split('/');
projectId = pathParts[pathParts.length - 1];

async function loadProject() {
    if (!projectId) return;
    
    try {
        const response = await fetch(`/api/projects/${projectId}`);
        const result = await response.json();
        
        if (result.success) {
            projectData = result.data;
            
            document.getElementById('projectTitle').textContent = projectData.title;
            document.getElementById('videoStatus').textContent = translateStatus(projectData.status);
            document.getElementById('videoStatus').className = `status-badge ${projectData.status}`;
            
            // Load video
            const videoPath = projectData.trimmed_video_path || projectData.original_video_path;
            const videoPreview = document.getElementById('videoPreview');
            videoPreview.querySelector('source').src = videoPath;
            videoPreview.load();
            
            videoPreview.addEventListener('loadedmetadata', () => {
                const duration = videoPreview.duration;
                document.getElementById('videoDuration').textContent = formatDuration(duration);
            });
            
            // Load music library
            loadMusicLibrary();
        } else {
            alert('Eroare la încărcarea proiectului: ' + result.error);
            window.location.href = '/dashboard';
        }
    } catch (error) {
        console.error('Eroare la încărcarea proiectului:', error);
        alert('Eroare la încărcarea proiectului');
        window.location.href = '/dashboard';
    }
}

async function loadMusicLibrary() {
    try {
        const response = await fetch('/api/music?popular=true');
        const result = await response.json();
        
        if (result.success) {
            const musicSelect = document.getElementById('musicSelect');
            musicSelect.innerHTML = '<option value="">Selectează melodie...</option>' + 
                result.data.map(music => `
                    <option value="${music.id}">${music.title} - ${music.artist} (${formatDuration(music.duration)})</option>
                `).join('');
        }
    } catch (error) {
        console.error('Eroare la încărcarea muzicii:', error);
    }
}

function showProcessingModal(message = 'Se procesează...') {
    document.getElementById('processingMessage').textContent = message;
    document.getElementById('processingModal').style.display = 'flex';
}

function hideProcessingModal() {
    document.getElementById('processingModal').style.display = 'none';
}

async function trimVideo() {
    showProcessingModal('Se taie video la 15 secunde...');
    
    try {
        const response = await fetch(`/api/trim/${projectId}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ duration: 15 })
        });
        
        const result = await response.json();
        
        if (result.success) {
            alert('Video tăiat cu succes!');
            loadProject();
        } else {
            alert('Eroare la tăiere: ' + result.error);
        }
    } catch (error) {
        alert('Eroare la tăiere: ' + error.message);
    } finally {
        hideProcessingModal();
    }
}

async function generateSubtitles() {
    showProcessingModal('Se generează subtitrările cu AI...');
    
    const translateTo = document.getElementById('translateLanguage').value;
    
    try {
        const response = await fetch(`/api/subtitles/${projectId}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ translateTo })
        });
        
        const result = await response.json();
        
        if (result.success) {
            alert('Subtitrări generate cu succes!');
            loadProject();
        } else {
            alert('Eroare la generarea subtitrărilor: ' + result.error);
        }
    } catch (error) {
        alert('Eroare la generarea subtitrărilor: ' + error.message);
    } finally {
        hideProcessingModal();
    }
}

async function applyFilters() {
    const checkboxes = document.querySelectorAll('.filter-option input[type="checkbox"]:checked');
    const filters = Array.from(checkboxes).map(cb => ({ name: cb.value }));
    
    if (filters.length === 0) {
        alert('Selectează cel puțin un filtru!');
        return;
    }
    
    showProcessingModal('Se aplică filtrele...');
    
    try {
        const response = await fetch(`/api/filters/${projectId}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ filters })
        });
        
        const result = await response.json();
        
        if (result.success) {
            alert('Filtre aplicate cu succes!');
            loadProject();
        } else {
            alert('Eroare la aplicarea filtrelor: ' + result.error);
        }
    } catch (error) {
        alert('Eroare la aplicarea filtrelor: ' + error.message);
    } finally {
        hideProcessingModal();
    }
}

async function addMusic() {
    const musicId = document.getElementById('musicSelect').value;
    const volume = parseInt(document.getElementById('musicVolume').value) / 100;
    
    if (!musicId) {
        alert('Selectează o melodie!');
        return;
    }
    
    showProcessingModal('Se adaugă muzica...');
    
    try {
        const response = await fetch(`/api/music/${projectId}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ musicId, volume })
        });
        
        const result = await response.json();
        
        if (result.success) {
            alert('Muzică adăugată cu succes!');
            loadProject();
        } else {
            alert('Eroare la adăugarea muzicii: ' + result.error);
        }
    } catch (error) {
        alert('Eroare la adăugarea muzicii: ' + error.message);
    } finally {
        hideProcessingModal();
    }
}

async function exportVideo() {
    const formatForReels = document.getElementById('formatForReels').checked;
    
    showProcessingModal('Se exportă video final...');
    
    try {
        const response = await fetch(`/api/export/${projectId}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ formatForReels })
        });
        
        const result = await response.json();
        
        if (result.success) {
            alert('Video exportat cu succes! Poți să-l descarci din dashboard.');
            window.location.href = '/dashboard';
        } else {
            alert('Eroare la export: ' + result.error);
        }
    } catch (error) {
        alert('Eroare la export: ' + error.message);
    } finally {
        hideProcessingModal();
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

function formatDuration(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
}

// Initialize on page load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadProject);
} else {
    loadProject();
}
