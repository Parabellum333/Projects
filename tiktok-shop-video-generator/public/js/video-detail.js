// Video Detail Page JavaScript

const videoId = window.location.pathname.split('/').pop();

async function loadVideoDetails() {
    try {
        const response = await fetch(`/api/videos/${videoId}`);
        const data = await response.json();

        if (data.success) {
            renderVideoDetails(data.video);
        } else {
            alert('Videoclipul nu a fost găsit');
            window.location.href = '/';
        }
    } catch (error) {
        console.error('Eroare la încărcarea detaliilor:', error);
        alert('A apărut o eroare la încărcarea detaliilor');
    }
}

function renderVideoDetails(video) {
    // Setează titlul paginii
    document.title = `Video #${video.id} - TikTok Shop Video Generator`;

    // Informații produs
    document.getElementById('product-name').textContent = video.product_name || 'N/A';
    document.getElementById('product-price').textContent = video.product_price || '-';
    document.getElementById('product-description').textContent = video.product_description || 'N/A';
    document.getElementById('product-url').href = video.product_url;

    // Status
    const statusBadge = document.getElementById('video-status');
    statusBadge.textContent = getStatusLabel(video.status);
    statusBadge.className = `status-badge status-${video.status}`;

    document.getElementById('created-at').textContent = formatDate(video.created_at);
    document.getElementById('updated-at').textContent = formatDate(video.updated_at);

    // Script
    if (video.script) {
        const scriptContent = document.getElementById('script-content');
        scriptContent.innerHTML = `
            <p><strong>🎯 Hook:</strong> ${video.script.hook || '-'}</p>
            <p><strong>📝 Body:</strong> ${video.script.body || '-'}</p>
            <p><strong>📢 CTA:</strong> ${video.script.cta || '-'}</p>
        `;
    }

    // Video player
    if (video.video_path && video.status === 'completed') {
        const videoPlayer = document.getElementById('video-player');
        videoPlayer.querySelector('source').src = `/${video.video_path}`;
        videoPlayer.load();
    }

    // Imagini
    if (video.product_images && video.product_images.length > 0) {
        const gallery = document.getElementById('images-gallery');
        gallery.innerHTML = video.product_images.map(img => 
            `<img src="${img}" alt="Product image" loading="lazy">`
        ).join('');
    }

    // Stochează video pentru download
    window.currentVideo = video;
}

function getStatusLabel(status) {
    const labels = {
        'pending': 'În așteptare',
        'processing': 'În procesare',
        'completed': 'Completat',
        'failed': 'Eșuat'
    };
    return labels[status] || status;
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

function downloadVideo() {
    if (window.currentVideo && window.currentVideo.video_path) {
        const link = document.createElement('a');
        link.href = `/${window.currentVideo.video_path}`;
        link.download = `tiktok_video_${window.currentVideo.id}.mp4`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    } else {
        alert('Videoclipul nu este disponibil pentru descărcare');
    }
}

async function deleteVideo() {
    if (!confirm('Ești sigur că vrei să ștergi acest videoclip?')) {
        return;
    }

    try {
        const response = await fetch(`/api/videos/${videoId}`, {
            method: 'DELETE'
        });

        const data = await response.json();

        if (data.success) {
            alert('Videoclip șters cu succes');
            window.location.href = '/';
        } else {
            throw new Error(data.error);
        }
    } catch (error) {
        console.error('Eroare la ștergere:', error);
        alert('A apărut o eroare la ștergerea videoclipului');
    }
}

// Inițializare
document.addEventListener('DOMContentLoaded', () => {
    loadVideoDetails();
});
