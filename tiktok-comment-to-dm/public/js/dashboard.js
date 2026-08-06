// Dashboard JavaScript for TikTok Comment to DM Bot

let leadsChart = null;

// API endpoints
const API_ENDPOINTS = {
    stats: '/api/stats',
    botStatus: '/api/bot/status',
    botStart: '/api/bot/start',
    botStop: '/api/bot/stop',
    botProcess: '/api/bot/process',
    leads: '/api/leads',
    dmLogs: '/api/dm-logs',
};

// Initialize dashboard
document.addEventListener('DOMContentLoaded', () => {
    loadDashboard();
    setupEventListeners();
    updateBotStatus();
    
    // Auto-refresh every 30 seconds
    setInterval(() => {
        loadDashboard();
        updateBotStatus();
    }, 30000);
});

// Load dashboard data
async function loadDashboard() {
    try {
        const response = await fetch(API_ENDPOINTS.stats);
        const result = await response.json();
        
        if (result.success) {
            updateStats(result.data);
            loadRecentActivity();
            loadChartData();
        }
    } catch (error) {
        console.error('Error loading dashboard:', error);
    }
}

// Update statistics cards
function updateStats(data) {
    document.getElementById('total-leads').textContent = data.leads.totalLeads || 0;
    document.getElementById('dm-sent').textContent = data.leads.dmSent || 0;
    document.getElementById('dm-pending').textContent = data.leads.dmPending || 0;
    document.getElementById('conversion-rate').textContent = `${data.leads.conversionRate || 0}%`;
}

// Load recent activity
async function loadRecentActivity() {
    try {
        const response = await fetch(`${API_ENDPOINTS.dmLogs}?limit=10`);
        const result = await response.json();
        
        if (result.success) {
            renderRecentActivity(result.data);
        }
    } catch (error) {
        console.error('Error loading recent activity:', error);
    }
}

// Render recent activity list
function renderRecentActivity(logs) {
    const container = document.getElementById('recent-activity');
    
    if (!logs || logs.length === 0) {
        container.innerHTML = '<p class="loading">Nu există activitate recentă</p>';
        return;
    }
    
    const html = `
        <div class="activity-list">
            ${logs.map(log => `
                <div class="activity-item">
                    <div class="activity-icon ${log.status === 'success' ? 'success' : 'error'}">
                        ${log.status === 'success' ? '✓' : '✗'}
                    </div>
                    <div class="activity-info">
                        <p class="activity-user">@${escapeHtml(log.tiktok_user_id.substring(0, 12))}...</p>
                        <p class="activity-time">${formatTime(log.sent_at)}</p>
                    </div>
                    <div class="activity-status">
                        <span class="badge ${log.status}">${log.status}</span>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
    
    container.innerHTML = html;
}

// Load chart data
async function loadChartData() {
    try {
        const response = await fetch('/api/stats/leads');
        const result = await response.json();
        
        if (result.success) {
            renderChart(result.data.dailyBreakdown);
        }
    } catch (error) {
        console.error('Error loading chart data:', error);
    }
}

// Render Chart.js chart
function renderChart(dailyData) {
    const ctx = document.getElementById('leads-chart').getContext('2d');
    
    if (leadsChart) {
        leadsChart.destroy();
    }
    
    leadsChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: dailyData.map(d => d.date),
            datasets: [{
                label: 'Leads Noi',
                data: dailyData.map(d => d.count),
                borderColor: '#fe2c55',
                backgroundColor: 'rgba(254, 44, 85, 0.1)',
                tension: 0.4,
                fill: true,
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    grid: {
                        color: '#333'
                    },
                    ticks: {
                        color: '#a0a0a0'
                    }
                },
                x: {
                    grid: {
                        display: false
                    },
                    ticks: {
                        color: '#a0a0a0'
                    }
                }
            }
        }
    });
}

// Update bot status
async function updateBotStatus() {
    try {
        const response = await fetch(API_ENDPOINTS.botStatus);
        const result = await response.json();
        
        if (result.success) {
            updateBotStatusUI(result.data);
        }
    } catch (error) {
        console.error('Error fetching bot status:', error);
    }
}

// Update bot status UI
function updateBotStatusUI(status) {
    const statusIndicator = document.getElementById('bot-status');
    const statusText = statusIndicator.querySelector('.status-text');
    
    if (status.isRunning) {
        statusIndicator.classList.add('online');
        statusText.textContent = 'Online';
    } else {
        statusIndicator.classList.remove('online');
        statusText.textContent = 'Offline';
    }
    
    // Update rate limit info
    const remainingEl = document.getElementById('remaining-dms');
    const resetEl = document.getElementById('rate-limit-reset');
    
    if (remainingEl) {
        remainingEl.textContent = status.remainingDms || 5;
    }
    
    if (resetEl && status.rateLimitResetIn) {
        const minutes = Math.floor(status.rateLimitResetIn / 60);
        const seconds = status.rateLimitResetIn % 60;
        resetEl.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
    }
}

// Setup event listeners
function setupEventListeners() {
    // Refresh button
    document.getElementById('refresh-btn')?.addEventListener('click', () => {
        loadDashboard();
        updateBotStatus();
    });
    
    // Start bot button
    document.getElementById('start-bot')?.addEventListener('click', async () => {
        try {
            const response = await fetch(API_ENDPOINTS.botStart, { method: 'POST' });
            const result = await response.json();
            
            if (result.success) {
                showNotification('Bot pornit cu succes!', 'success');
                updateBotStatus();
            } else {
                showNotification('Eroare la pornirea botului', 'error');
            }
        } catch (error) {
            showNotification('Eroare de conexiune', 'error');
        }
    });
    
    // Stop bot button
    document.getElementById('stop-bot')?.addEventListener('click', async () => {
        try {
            const response = await fetch(API_ENDPOINTS.botStop, { method: 'POST' });
            const result = await response.json();
            
            if (result.success) {
                showNotification('Bot oprit cu succes', 'success');
                updateBotStatus();
            } else {
                showNotification('Eroare la oprirea botului', 'error');
            }
        } catch (error) {
            showNotification('Eroare de conexiune', 'error');
        }
    });
    
    // Process now button
    document.getElementById('process-now')?.addEventListener('click', async () => {
        try {
            const btn = document.getElementById('process-now');
            btn.disabled = true;
            btn.textContent = '⏳ Se procesează...';
            
            const response = await fetch(API_ENDPOINTS.botProcess, { method: 'POST' });
            const result = await response.json();
            
            if (result.success) {
                showNotification(
                    `Procesare completă! ${result.data.dmsSent} DM-uri trimise`,
                    'success'
                );
                loadDashboard();
            } else {
                showNotification('Eroare la procesare', 'error');
            }
            
            btn.disabled = false;
            btn.textContent = '🔄 Procesează Acum';
        } catch (error) {
            showNotification('Eroare de conexiune', 'error');
            btn.disabled = false;
            btn.textContent = '🔄 Procesează Acum';
        }
    });
}

// Show notification
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 16px 24px;
        background-color: ${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#3b82f6'};
        color: white;
        border-radius: 8px;
        z-index: 1000;
        animation: slideIn 0.3s ease;
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Utility functions
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function formatTime(dateString) {
    const date = new Date(dateString);
    return date.toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit' });
}
