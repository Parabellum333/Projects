// Main JavaScript for YouTube SEO Optimizer

document.addEventListener('DOMContentLoaded', () => {
    const optimizeForm = document.getElementById('optimizeForm');
    const resultsContainer = document.getElementById('results');
    const errorContainer = document.getElementById('error');
    const optimizeBtn = document.getElementById('optimizeBtn');
    const btnText = optimizeBtn?.querySelector('.btn-text');
    const loadingSpinner = optimizeBtn?.querySelector('.loading-spinner');
    const historyList = document.getElementById('historyList');

    // Load search history on page load
    loadHistory();

    if (optimizeForm) {
        optimizeForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const videoUrl = document.getElementById('videoUrl').value.trim();
            
            if (!videoUrl) {
                showError('Please enter a YouTube video URL');
                return;
            }

            // Show loading state
            setLoading(true);
            hideError();
            resultsContainer.style.display = 'none';

            try {
                const response = await fetch('/api/optimize', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ videoUrl })
                });

                const data = await response.json();

                if (!response.ok) {
                    throw new Error(data.error || 'Failed to optimize video');
                }

                displayResults(data);
                loadHistory(); // Refresh history
            } catch (error) {
                showError(error.message);
            } finally {
                setLoading(false);
            }
        });
    }

    function setLoading(loading) {
        if (optimizeBtn) {
            optimizeBtn.disabled = loading;
            if (loading) {
                btnText.textContent = 'Optimizing...';
                loadingSpinner.style.display = 'inline';
            } else {
                btnText.textContent = 'Optimize Video';
                loadingSpinner.style.display = 'none';
            }
        }
    }

    function showError(message) {
        if (errorContainer) {
            errorContainer.textContent = message;
            errorContainer.style.display = 'block';
            setTimeout(() => {
                errorContainer.style.display = 'none';
            }, 10000);
        }
    }

    function hideError() {
        if (errorContainer) {
            errorContainer.style.display = 'none';
        }
    }

    function displayResults(data) {
        if (!resultsContainer) return;

        const { videoData, optimizations, competitors } = data;

        let html = `
            <div class="result-section">
                <h3>📹 Video Information</h3>
                <div class="video-preview">
                    <img src="${videoData.thumbnail}" alt="Thumbnail" class="video-thumbnail">
                    <div class="video-info">
                        <h4>${escapeHtml(videoData.title)}</h4>
                        <div class="video-stats">
                            <span>👁️ ${formatNumber(videoData.statistics.viewCount)} views</span>
                            <span>👍 ${formatNumber(videoData.statistics.likeCount)} likes</span>
                            <span>💬 ${formatNumber(videoData.statistics.commentCount)} comments</span>
                        </div>
                    </div>
                </div>
            </div>

            <div class="result-section">
                <h3>📝 AI Analysis</h3>
                <p>${optimizations.analysis || 'No analysis available'}</p>
            </div>

            <div class="result-section">
                <h3>✨ Optimized Titles (3 Variants)</h3>
                ${optimizations.optimized_titles.map((title, index) => `
                    <div class="option-card">
                        <h4>Option ${index + 1}</h4>
                        <p>${escapeHtml(title)}</p>
                    </div>
                `).join('')}
            </div>

            <div class="result-section">
                <h3>📄 Optimized Descriptions (2 Variants)</h3>
                ${optimizations.optimized_descriptions.map((desc, index) => `
                    <div class="option-card">
                        <h4>Option ${index + 1}</h4>
                        <p style="white-space: pre-wrap;">${escapeHtml(desc)}</p>
                    </div>
                `).join('')}
            </div>

            <div class="result-section">
                <h3>🏷️ Suggested Tags (${optimizations.suggested_tags.length}+)</h3>
                <div class="tags-container">
                    ${optimizations.suggested_tags.map(tag => `
                        <span class="tag">${escapeHtml(tag)}</span>
                    `).join('')}
                </div>
            </div>

            <div class="result-section">
                <h3>📊 Competitor Analysis (Top 3)</h3>
                ${competitors.map(comp => `
                    <div class="competitor-card">
                        <img src="${comp.thumbnail}" alt="${escapeHtml(comp.title)}" class="competitor-thumbnail">
                        <div class="competitor-info">
                            <h4><a href="https://www.youtube.com/watch?v=${comp.id}" target="_blank">${escapeHtml(comp.title)}</a></h4>
                            <p>Channel: ${escapeHtml(comp.channelTitle)}</p>
                            <p>Published: ${new Date(comp.publishedAt).toLocaleDateString()}</p>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;

        resultsContainer.innerHTML = html;
        resultsContainer.style.display = 'block';
        resultsContainer.scrollIntoView({ behavior: 'smooth' });
    }

    async function loadHistory() {
        if (!historyList) return;

        try {
            const response = await fetch('/api/history');
            const data = await response.json();

            if (data.success && data.history.length > 0) {
                historyList.innerHTML = data.history.map(item => `
                    <div class="history-item">
                        <div>
                            <strong>${escapeHtml(item.video_title || 'Unknown')}</strong>
                            <br>
                            <small>${new Date(item.created_at).toLocaleDateString()}</small>
                        </div>
                        <a href="${item.video_url}" target="_blank">View Video →</a>
                    </div>
                `).join('');
            } else {
                historyList.innerHTML = '<p>No recent searches found</p>';
            }
        } catch (error) {
            console.error('Failed to load history:', error);
        }
    }

    function escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    function formatNumber(num) {
        if (!num) return '0';
        if (num >= 1000000) {
            return (num / 1000000).toFixed(1) + 'M';
        }
        if (num >= 1000) {
            return (num / 1000).toFixed(1) + 'K';
        }
        return num.toString();
    }
});
