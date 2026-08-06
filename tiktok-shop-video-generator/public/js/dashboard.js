// Dashboard JavaScript

let currentVideos = [];

async function loadVideos() {
    try {
        const response = await fetch('/api/videos/list');
        const data = await response.json();

        if (data.success) {
            currentVideos = data.videos;
            renderVideos(data.videos);
            updateStats(data.videos);
        }
    } catch (error) {
        console.error('Eroare la încărcarea videoclipurilor:', error);
    }
}

function renderVideos(videos) {
    const tbody = document.getElementById('videos-list');
    
    if (videos.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align: center; padding: 40px;">
                    Nu există videoclipuri generate încă. 
                    <a href="/generate" class="btn btn-primary" style="margin-top: 10px;">Generează primul tău videoclip</a>
                </td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = videos.map(video => `
        <tr>
            <td>#${video.id}</td>
            <td>${video.product_name || 'N/A'}</td>
            <td>${video.product_price || '-'}</td>
            <td>${renderStatusBadge(video.status)}</td>
            <td>${formatDate(video.created_at)}</td>
            <td>
                <a href="/video/${video.id}" class="btn btn-secondary" style="padding: 5px 10px; font-size: 0.85rem;">
                    Vezi
                </a>
            </td>
        </tr>
    `).join('');
}

function renderStatusBadge(status) {
    const statusLabels = {
        'pending': 'În așteptare',
        'processing': 'În procesare',
        'completed': 'Completat',
        'failed': 'Eșuat'
    };

    return `<span class="status-badge status-${status}">${statusLabels[status] || status}</span>`;
}

function updateStats(videos) {
    const total = videos.length;
    const completed = videos.filter(v => v.status === 'completed').length;
    const processing = videos.filter(v => v.status === 'processing').length;
    const failed = videos.filter(v => v.status === 'failed').length;

    document.getElementById('total-videos').textContent = total;
    document.getElementById('completed-videos').textContent = completed;
    document.getElementById('processing-videos').textContent = processing;
    document.getElementById('failed-videos').textContent = failed;
}

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('ro-RO', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Polling pentru actualizare automată
function startPolling() {
    setInterval(() => {
        loadVideos();
    }, 5000); // Actualizează la fiecare 5 secunde
}

// Inițializare
document.addEventListener('DOMContentLoaded', () => {
    loadVideos();
    startPolling();
});
