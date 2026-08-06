// Content script that runs on YouTube pages

const API_BASE = 'http://localhost:3000/api';

// Inject anonymous recommendations into YouTube page
class AnonymousRecommender {
  constructor() {
    this.recommendationsContainer = null;
    this.init();
  }

  init() {
    // Wait for YouTube to load
    setTimeout(() => {
      this.createRecommendationPanel();
      this.loadRecommendations();
    }, 2000);

    // Observe DOM changes for dynamic content
    this.observeDOM();
  }

  createRecommendationPanel() {
    // Create floating panel for recommendations
    const panel = document.createElement('div');
    panel.id = 'anon-recommendations-panel';
    panel.innerHTML = `
      <div class="anon-header">
        <h3>🎬 Anonymous Recommendations</h3>
        <button id="anon-close-panel">×</button>
      </div>
      <div class="anon-tabs">
        <button class="anon-tab active" data-type="random">Random</button>
        <button class="anon-tab" data-type="top">Top Rated</button>
      </div>
      <div id="anon-recommendations-list" class="anon-list"></div>
      <div class="anon-submit-section">
        <button id="anon-submit-btn">📤 Submit This Video</button>
      </div>
    `;

    document.body.appendChild(panel);

    // Add styles
    this.addStyles();

    // Event listeners
    document.getElementById('anon-close-panel').addEventListener('click', () => {
      panel.style.display = 'none';
    });

    document.querySelectorAll('.anon-tab').forEach(tab => {
      tab.addEventListener('click', (e) => {
        document.querySelectorAll('.anon-tab').forEach(t => t.classList.remove('active'));
        e.target.classList.add('active');
        this.loadRecommendations(e.target.dataset.type);
      });
    });

    document.getElementById('anon-submit-btn').addEventListener('click', () => {
      this.submitCurrentVideo();
    });

    // Show button to open panel
    this.createOpenButton();
  }

  createOpenButton() {
    const openBtn = document.createElement('button');
    openBtn.id = 'anon-open-btn';
    openBtn.textContent = '🎲 Anonymous Recs';
    openBtn.addEventListener('click', () => {
      document.getElementById('anon-recommendations-panel').style.display = 'block';
      this.loadRecommendations();
    });
    document.body.appendChild(openBtn);
  }

  addStyles() {
    const style = document.createElement('style');
    style.textContent = `
      #anon-open-btn {
        position: fixed;
        bottom: 80px;
        right: 20px;
        z-index: 9998;
        padding: 12px 20px;
        background: #ff0000;
        color: white;
        border: none;
        border-radius: 25px;
        cursor: pointer;
        font-weight: bold;
        box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      }
      #anon-open-btn:hover {
        background: #cc0000;
      }
      #anon-recommendations-panel {
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        width: 400px;
        max-height: 80vh;
        background: white;
        border-radius: 12px;
        box-shadow: 0 8px 32px rgba(0,0,0,0.3);
        z-index: 9999;
        overflow: hidden;
        display: none;
      }
      .anon-header {
        background: #ff0000;
        color: white;
        padding: 15px 20px;
        display: flex;
        justify-content: space-between;
        align-items: center;
      }
      .anon-header h3 {
        margin: 0;
        font-size: 16px;
      }
      #anon-close-panel {
        background: none;
        border: none;
        color: white;
        font-size: 24px;
        cursor: pointer;
      }
      .anon-tabs {
        display: flex;
        border-bottom: 1px solid #ddd;
      }
      .anon-tab {
        flex: 1;
        padding: 12px;
        background: none;
        border: none;
        cursor: pointer;
        font-weight: bold;
        color: #666;
      }
      .anon-tab.active {
        color: #ff0000;
        border-bottom: 2px solid #ff0000;
      }
      .anon-list {
        max-height: 400px;
        overflow-y: auto;
        padding: 15px;
      }
      .anon-rec-card {
        background: #f9f9f9;
        padding: 12px;
        margin-bottom: 12px;
        border-radius: 8px;
        border: 1px solid #eee;
      }
      .anon-rec-card img {
        width: 100%;
        height: 120px;
        object-fit: cover;
        border-radius: 4px;
      }
      .anon-rec-card h4 {
        margin: 8px 0;
        font-size: 14px;
        line-height: 1.3;
      }
      .anon-rec-card p {
        font-size: 12px;
        color: #666;
        margin-bottom: 8px;
      }
      .anon-vote-buttons {
        display: flex;
        gap: 8px;
      }
      .anon-vote-btn {
        padding: 6px 12px;
        border: none;
        border-radius: 4px;
        cursor: pointer;
        font-size: 12px;
        font-weight: bold;
      }
      .anon-upvote {
        background: #4CAF50;
        color: white;
      }
      .anon-downvote {
        background: #f44336;
        color: white;
      }
      .anon-submit-section {
        padding: 15px;
        border-top: 1px solid #ddd;
        text-align: center;
      }
      #anon-submit-btn {
        background: #ff0000;
        color: white;
        border: none;
        padding: 10px 20px;
        border-radius: 6px;
        cursor: pointer;
        font-weight: bold;
      }
      .anon-loading {
        text-align: center;
        padding: 20px;
        color: #666;
      }
    `;
    document.head.appendChild(style);
  }

  async loadRecommendations(type = 'random') {
    const listEl = document.getElementById('anon-recommendations-list');
    listEl.innerHTML = '<div class="anon-loading">Loading recommendations...</div>';

    try {
      const response = await fetch(`${API_BASE}/recommendations/${type}?limit=5`);
      const recommendations = await response.json();

      if (!recommendations || recommendations.length === 0) {
        listEl.innerHTML = '<div class="anon-loading">No recommendations yet.<br>Be the first to submit one!</div>';
        return;
      }

      listEl.innerHTML = recommendations.map(rec => `
        <div class="anon-rec-card">
          <img src="${rec.thumbnail_url || 'https://via.placeholder.com/300x180'}" alt="${this.escapeHtml(rec.video_title)}">
          <h4>${this.escapeHtml(rec.video_title)}</h4>
          ${rec.description ? `<p>${this.escapeHtml(rec.description)}</p>` : ''}
          <div class="anon-vote-buttons">
            <button class="anon-vote-btn anon-upvote" onclick="window.anonRecommender.vote(${rec.id}, 1)">👍 ${rec.votes}</button>
            <button class="anon-vote-btn anon-downvote" onclick="window.anonRecommender.vote(${rec.id}, -1)">👎</button>
          </div>
        </div>
      `).join('');

      chrome.runtime.sendMessage({ action: 'logEvent', eventType: `view_${type}` });
    } catch (error) {
      listEl.innerHTML = '<div class="anon-loading">Failed to load recommendations.<br>Make sure the server is running.</div>';
      console.error('Error loading recommendations:', error);
    }
  }

  async submitCurrentVideo() {
    const videoElement = document.querySelector('video');
    if (!videoElement) {
      alert('No video found on this page');
      return;
    }

    const videoId = this.extractVideoId(window.location.href);
    const title = document.title.replace(' - YouTube', '');
    const thumbnail = `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;

    if (!videoId) {
      alert('Could not extract video ID');
      return;
    }

    try {
      const response = await fetch(`${API_BASE}/recommendations/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          videoId,
          title,
          url: window.location.href,
          thumbnail,
          description: 'Submitted from Chrome Extension'
        })
      });

      if (response.ok) {
        alert('✅ Video submitted successfully!');
        chrome.runtime.sendMessage({ 
          action: 'logEvent', 
          eventType: 'submit_recommendation',
          recommendationId: null,
          metadata: { videoId }
        });
        this.loadRecommendations();
      } else {
        const error = await response.json();
        alert(`❌ Error: ${error.error}`);
      }
    } catch (error) {
      alert('❌ Failed to submit video. Make sure the server is running.');
      console.error('Submit error:', error);
    }
  }

  async vote(id, voteType) {
    try {
      const response = await fetch(`${API_BASE}/recommendations/${id}/vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ voteType })
      });

      if (response.ok) {
        chrome.runtime.sendMessage({ 
          action: 'logEvent', 
          eventType: 'vote',
          recommendationId: id,
          metadata: { voteType }
        });
        this.loadRecommendations(document.querySelector('.anon-tab.active').dataset.type);
      } else {
        const error = await response.json();
        alert(error.error || 'Failed to vote');
      }
    } catch (error) {
      alert('Failed to vote');
      console.error('Vote error:', error);
    }
  }

  extractVideoId(url) {
    const match = url.match(/[?&]v=([^&]+)/);
    return match ? match[1] : null;
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  observeDOM() {
    const observer = new MutationObserver(() => {
      // Re-add open button if removed by YouTube's navigation
      if (!document.getElementById('anon-open-btn')) {
        this.createOpenButton();
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });
  }
}

// Initialize when page loads
window.anonRecommender = new AnonymousRecommender();

console.log('Anonymous Recommender content script loaded');
