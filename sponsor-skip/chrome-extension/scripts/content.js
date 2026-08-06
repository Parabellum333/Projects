// Content script for Sponsor Skip extension

class SponsorSkipper {
  constructor() {
    this.videoId = null;
    this.segments = [];
    this.player = null;
    this.checkInterval = null;
    this.userId = null;
    
    this.init();
  }

  async init() {
    // Get user ID from storage
    const result = await chrome.storage.local.get(['userId']);
    this.userId = result.userId || 'anonymous';

    // Wait for YouTube player to be available
    this.waitForPlayer();
    
    // Listen for URL changes (for SPA navigation)
    this.observeUrlChanges();
  }

  waitForPlayer() {
    const checkPlayer = () => {
      const videoElement = document.querySelector('video');
      if (videoElement) {
        this.player = videoElement;
        this.extractVideoId();
        this.loadSegments();
        this.setupTimeUpdateListener();
      } else {
        setTimeout(checkPlayer, 500);
      }
    };
    checkPlayer();
  }

  extractVideoId() {
    const urlParams = new URLSearchParams(window.location.search);
    this.videoId = urlParams.get('v');
    
    if (!this.videoId) {
      const match = window.location.pathname.match(/\/(?:embed|shorts)\/([^?&]+)/);
      if (match) {
        this.videoId = match[1];
      }
    }
    
    return this.videoId;
  }

  async loadSegments() {
    if (!this.videoId) return;

    try {
      const response = await chrome.runtime.sendMessage({
        action: 'getSegments',
        data: { videoId: this.videoId }
      });

      if (response.success) {
        this.segments = response.segments || [];
        console.log('[SponsorSkip] Loaded segments:', this.segments);
        this.showSegmentNotification();
      } else {
        console.error('[SponsorSkip] Failed to load segments:', response.error);
      }
    } catch (error) {
      console.error('[SponsorSkip] Error loading segments:', error);
    }
  }

  setupTimeUpdateListener() {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
    }

    this.checkInterval = setInterval(() => {
      if (!this.player || this.segments.length === 0) return;

      const currentTime = this.player.currentTime;
      
      for (const segment of this.segments) {
        if (currentTime >= segment.startTime && currentTime < segment.endTime) {
          console.log('[SponsorSkip] Skipping segment:', segment.category);
          this.player.currentTime = segment.endTime;
          break;
        }
      }
    }, 250);
  }

  showSegmentNotification() {
    if (this.segments.length === 0) return;

    // Remove existing notification
    const existing = document.getElementById('sponsor-skip-notification');
    if (existing) existing.remove();

    const notification = document.createElement('div');
    notification.id = 'sponsor-skip-notification';
    notification.className = 'sponsor-skip-notification';
    notification.innerHTML = `
      <span>🎬 Sponsor Skip: ${this.segments.length} segment(s) will be skipped</span>
      <button id="sponsor-skip-close">×</button>
    `;

    document.body.appendChild(notification);

    setTimeout(() => {
      notification.classList.add('show');
    }, 100);

    document.getElementById('sponsor-skip-close').addEventListener('click', () => {
      notification.classList.remove('show');
      setTimeout(() => notification.remove(), 300);
    });
  }

  observeUrlChanges() {
    let lastUrl = location.href;
    
    new MutationObserver(() => {
      const url = location.href;
      if (url !== lastUrl) {
        lastUrl = url;
        this.extractVideoId();
        setTimeout(() => this.loadSegments(), 1000);
      }
    }).observe(document, { subtree: true, childList: true });
  }

  // Method to submit a segment from the content script
  async submitSegment(startTime, endTime, category) {
    try {
      const response = await chrome.runtime.sendMessage({
        action: 'submitSegment',
        data: {
          videoId: this.videoId,
          startTime,
          endTime,
          category
        }
      });

      if (response.success) {
        this.segments.push(response.segment);
        this.loadSegments();
        return { success: true };
      } else {
        return { success: false, error: response.error };
      }
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // Method to vote on a segment
  async voteSegment(segmentId, voteType) {
    try {
      const response = await chrome.runtime.sendMessage({
        action: 'voteSegment',
        data: {
          segmentId,
          userId: this.userId,
          voteType
        }
      });

      return response;
    } catch (error) {
      return { success: false, error: error.message };
    }
  }
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => new SponsorSkipper());
} else {
  new SponsorSkipper();
}

// Expose to window for popup communication
window.sponsorSkipper = null;
setTimeout(() => {
  window.sponsorSkipper = new SponsorSkipper();
}, 1000);
