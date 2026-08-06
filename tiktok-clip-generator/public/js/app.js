// API Base URL
const API_BASE = '/api';

// State
let currentVideoId = null;
let musicTracks = [];

// DOM Elements
const uploadForm = document.getElementById('upload-form');
const youtubeForm = document.getElementById('youtube-form');
const configForm = document.getElementById('config-form');
const tabs = document.querySelectorAll('.tab');
const tabContents = document.querySelectorAll('.tab-content');
const toastContainer = document.getElementById('toast-container');
const clipsContainer = document.getElementById('clips-container');
const videosList = document.getElementById('videos-list');
const musicSelect = document.getElementById('music-track');
const addMusicCheckbox = document.getElementById('add-music');
const musicSelectGroup = document.getElementById('music-select-group');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    initTabs();
    loadVideos();
    loadMusicTracks();
    setupEventListeners();
});

// Tab Functionality
function initTabs() {
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const tabName = tab.dataset.tab;
            
            tabs.forEach(t => t.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));
            
            tab.classList.add('active');
            document.getElementById(`${tabName}-tab`).classList.add('active');
        });
    });
}

// Event Listeners
function setupEventListeners() {
    // Upload form
    uploadForm.addEventListener('submit', handleUpload);
    
    // YouTube form
    youtubeForm.addEventListener('submit', handleYouTubeDownload);
    
    // Config form
    configForm.addEventListener('submit', handleGenerateClips);
    
    // Music checkbox toggle
    addMusicCheckbox.addEventListener('change', (e) => {
        musicSelectGroup.style.display = e.target.checked ? 'block' : 'none';
    });
}

// Toast Notifications
function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    
    toastContainer.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'slideIn 0.3s ease reverse';
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}

// API Helper
async function apiRequest(endpoint, options = {}) {
    try {
        const response = await fetch(`${API_BASE}${endpoint}`, {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            }
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || data.message || 'Request failed');
        }
        
        return data;
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
}

// Load Videos
async function loadVideos() {
    try {
        const data = await apiRequest('/video');
        renderVideos(data.videos);
    } catch (error) {
        console.error('Failed to load videos:', error);
    }
}

// Render Videos List
function renderVideos(videos) {
    if (videos.length === 0) {
        videosList.innerHTML = '<p class="text-center" style="color: var(--text-muted);">No videos yet. Upload one to get started!</p>';
        return;
    }
    
    videosList.innerHTML = videos.map(video => `
        <div class="video-item">
            <div class="video-info">
                <div class="video-title">${escapeHtml(video.title)}</div>
                <div class="video-meta">
                    ${video.duration ? formatDuration(video.duration) : ''} • 
                    ${video.source_type === 'youtube' ? 'YouTube' : 'Upload'} • 
                    ${new Date(video.created_at).toLocaleDateString()}
                </div>
            </div>
            <div>
                <span class="video-status status-${video.status}">${video.status}</span>
                ${video.status === 'ready' || video.status === 'completed' ? `
                    <button class="btn btn-secondary" onclick="selectVideo('${video.id}')" style="margin-left: 0.5rem; padding: 0.5rem 1rem; font-size: 0.875rem;">
                        Generate Clips
                    </button>
                ` : ''}
            </div>
        </div>
    `).join('');
}

// Select Video for Processing
function selectVideo(videoId) {
    currentVideoId = videoId;
    document.querySelector('.config-section').classList.remove('hidden');
    document.querySelector('.results-section').classList.add('hidden');
    
    // Scroll to config section
    document.querySelector('.config-section').scrollIntoView({ behavior: 'smooth' });
    
    showToast('Video selected! Configure your clips below.', 'success');
}

// Handle File Upload
async function handleUpload(e) {
    e.preventDefault();
    
    const formData = new FormData(uploadForm);
    const fileInput = document.getElementById('video-file');
    const titleInput = document.getElementById('video-title');
    
    if (!fileInput.files[0]) {
        showToast('Please select a video file', 'error');
        return;
    }
    
    const submitBtn = uploadForm.querySelector('button[type="submit"]');
    submitBtn.classList.add('loading');
    
    try {
        const response = await fetch(`${API_BASE}/video/upload`, {
            method: 'POST',
            body: formData
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || 'Upload failed');
        }
        
        showToast('Video uploaded successfully!', 'success');
        uploadForm.reset();
        
        // Load updated videos list
        await loadVideos();
        
        // Auto-select the uploaded video
        selectVideo(data.video.id);
        
    } catch (error) {
        showToast(error.message, 'error');
    } finally {
        submitBtn.classList.remove('loading');
    }
}

// Handle YouTube Download
async function handleYouTubeDownload(e) {
    e.preventDefault();
    
    const urlInput = document.getElementById('youtube-url');
    const titleInput = document.getElementById('youtube-title');
    
    if (!urlInput.value) {
        showToast('Please enter a YouTube URL', 'error');
        return;
    }
    
    const submitBtn = youtubeForm.querySelector('button[type="submit"]');
    submitBtn.classList.add('loading');
    
    try {
        const data = await apiRequest('/video/youtube', {
            method: 'POST',
            body: JSON.stringify({
                url: urlInput.value,
                title: titleInput.value
            })
        });
        
        showToast('YouTube video downloaded successfully!', 'success');
        youtubeForm.reset();
        
        // Load updated videos list
        await loadVideos();
        
        // Auto-select the downloaded video
        selectVideo(data.video.id);
        
    } catch (error) {
        showToast(error.message, 'error');
    } finally {
        submitBtn.classList.remove('loading');
    }
}

// Load Music Tracks
async function loadMusicTracks() {
    try {
        const data = await apiRequest('/music');
        musicTracks = data.tracks || [];
        
        musicSelect.innerHTML = '<option value="">No music</option>' + 
            musicTracks.map(track => `
                <option value="${track.id}">${track.title} (${formatDuration(track.duration)})</option>
            `).join('');
    } catch (error) {
        console.error('Failed to load music tracks:', error);
    }
}

// Handle Clip Generation
async function handleGenerateClips(e) {
    e.preventDefault();
    
    if (!currentVideoId) {
        showToast('Please select a video first', 'error');
        return;
    }
    
    const formData = new FormData(configForm);
    const effects = Array.from(document.querySelectorAll('input[name="effects"]:checked'))
        .map(cb => ({ type: cb.value }));
    
    const options = {
        clipCount: parseInt(formData.get('clipCount')),
        minDuration: parseInt(formData.get('minDuration')),
        maxDuration: parseInt(formData.get('maxDuration')),
        addMusic: formData.get('addMusic') === 'on',
        musicTrack: formData.get('musicTrack') || null,
        effects: effects,
        transition: formData.get('transition')
    };
    
    const submitBtn = configForm.querySelector('button[type="submit"]');
    submitBtn.classList.add('loading');
    
    try {
        showToast('Starting clip generation...', 'info');
        
        const data = await apiRequest(`/clip/generate/${currentVideoId}`, {
            method: 'POST',
            body: JSON.stringify(options)
        });
        
        showToast('Clip generation started! This may take a few minutes.', 'info');
        
        // Poll for results
        await pollForClips(currentVideoId);
        
    } catch (error) {
        showToast(error.message, 'error');
    } finally {
        submitBtn.classList.remove('loading');
    }
}

// Poll for Generated Clips
async function pollForClips(videoId, maxAttempts = 30) {
    let attempts = 0;
    
    const pollInterval = setInterval(async () => {
        attempts++;
        
        try {
            const data = await apiRequest(`/clip/video/${videoId}`);
            
            if (data.clips && data.clips.length > 0) {
                clearInterval(pollInterval);
                renderClips(data.clips);
                document.querySelector('.results-section').classList.remove('hidden');
                
                // Scroll to results
                document.querySelector('.results-section').scrollIntoView({ behavior: 'smooth' });
                
                showToast(`Generated ${data.clips.length} clips!`, 'success');
            } else if (attempts >= maxAttempts) {
                clearInterval(pollInterval);
                showToast('Clip generation is taking longer than expected. Refresh to check status.', 'warning');
            }
        } catch (error) {
            console.error('Polling error:', error);
        }
    }, 3000); // Poll every 3 seconds
}

// Render Clips
function renderClips(clips) {
    if (clips.length === 0) {
        clipsContainer.innerHTML = '<p class="text-center" style="color: var(--text-muted);">No clips generated yet.</p>';
        return;
    }
    
    clipsContainer.innerHTML = clips.map(clip => `
        <div class="clip-card">
            ${clip.thumbnail_path ? `
                <img src="${clip.thumbnail_path}" alt="${escapeHtml(clip.title)}" class="clip-thumbnail" onerror="this.style.background='#333'">
            ` : `
                <div class="clip-thumbnail" style="display: flex; align-items: center; justify-content: center; background: #333;">
                    <span style="font-size: 3rem;">🎬</span>
                </div>
            `}
            <div class="clip-info">
                <div class="clip-title">${escapeHtml(clip.title)}</div>
                <div class="clip-meta">
                    <span>${formatDuration(clip.duration)}</span>
                    <span>${clip.status}</span>
                </div>
                ${clip.transcription ? `
                    <p style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 0.75rem; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">
                        "${escapeHtml(clip.transcription.substring(0, 100))}${clip.transcription.length > 100 ? '...' : ''}"
                    </p>
                ` : ''}
                <div class="clip-actions">
                    ${clip.file_path ? `
                        <a href="${clip.file_path}" download class="btn btn-primary" style="flex: 1; padding: 0.5rem; font-size: 0.875rem; min-width: auto; text-decoration: none; text-align: center;">
                            Download
                        </a>
                    ` : ''}
                    <button class="btn btn-secondary" onclick="deleteClip('${clip.id}')" style="padding: 0.5rem; font-size: 0.875rem; min-width: auto;">
                        Delete
                    </button>
                </div>
            </div>
        </div>
    `).join('');
}

// Delete Clip
async function deleteClip(clipId) {
    if (!confirm('Are you sure you want to delete this clip?')) {
        return;
    }
    
    try {
        await apiRequest(`/clip/${clipId}`, { method: 'DELETE' });
        showToast('Clip deleted successfully', 'success');
        
        // Reload clips
        if (currentVideoId) {
            const data = await apiRequest(`/clip/video/${currentVideoId}`);
            renderClips(data.clips);
        }
    } catch (error) {
        showToast(error.message, 'error');
    }
}

// Utility Functions
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function formatDuration(seconds) {
    if (!seconds) return '';
    
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    
    if (mins > 0) {
        return `${mins}:${secs.toString().padStart(2, '0')} min`;
    }
    return `${secs} sec`;
}

// Make selectVideo available globally
window.selectVideo = selectVideo;
window.deleteClip = deleteClip;
