// Dashboard JavaScript for Instagram Lead Bot

let statusChart = null;
let keywordChart = null;

// Navigation
document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', (e) => {
        e.preventDefault();
        
        // Update active nav
        document.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active'));
        item.classList.add('active');
        
        // Show section
        const sectionId = item.dataset.section;
        document.querySelectorAll('.content-section').forEach(sec => sec.classList.remove('active'));
        document.getElementById(sectionId).classList.add('active');
        
        // Update title
        document.getElementById('page-title').textContent = item.querySelector('span:last-child').textContent;
        
        // Refresh data based on section
        if (sectionId === 'overview') loadOverview();
        if (sectionId === 'leads') loadLeads();
        if (sectionId === 'keywords') loadKeywords();
        if (sectionId === 'bot-control') loadBotStatus();
        if (sectionId === 'templates') loadTemplates();
    });
});

// Refresh button
document.getElementById('refresh-btn').addEventListener('click', () => {
    const activeSection = document.querySelector('.content-section.active');
    const sectionId = activeSection.id;
    
    if (sectionId === 'overview') loadOverview();
    if (sectionId === 'leads') loadLeads();
    if (sectionId === 'keywords') loadKeywords();
    if (sectionId === 'bot-control') loadBotStatus();
});

// Load Overview Statistics
async function loadOverview() {
    try {
        const [statsRes, logsRes] = await Promise.all([
            fetch('/api/leads/statistics'),
            fetch('/api/bot/logs?limit=10')
        ]);
        
        const statsData = await statsRes.json();
        const logsData = await logsRes.json();
        
        if (statsData.success) {
            const stats = statsData.data;
            document.getElementById('stat-total-leads').textContent = stats.totalLeads || 0;
            document.getElementById('stat-recent-leads').textContent = stats.recentLeads || 0;
            document.getElementById('stat-dm-today').textContent = stats.dmSentToday || 0;
            document.getElementById('stat-conversion-rate').textContent = `${stats.conversionRate || 0}%`;
            
            // Update charts
            updateCharts(stats);
        }
        
        if (logsData.success) {
            renderActivityLog(logsData.data);
        }
    } catch (error) {
        console.error('Error loading overview:', error);
    }
}

function updateCharts(stats) {
    // Status Chart
    const statusCtx = document.getElementById('status-chart').getContext('2d');
    const statusData = stats.byStatus || [];
    
    if (statusChart) statusChart.destroy();
    
    statusChart = new Chart(statusCtx, {
        type: 'doughnut',
        data: {
            labels: statusData.map(s => s.status),
            datasets: [{
                data: statusData.map(s => s.count),
                backgroundColor: ['#4f46e5', '#10b981', '#f59e0b', '#ef4444']
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: { position: 'bottom' }
            }
        }
    });
    
    // Keyword Chart
    const keywordCtx = document.getElementById('keyword-chart').getContext('2d');
    const keywordData = stats.byKeyword || [];
    
    if (keywordChart) keywordChart.destroy();
    
    keywordChart = new Chart(keywordCtx, {
        type: 'bar',
        data: {
            labels: keywordData.map(k => k.keyword_matched || 'N/A'),
            datasets: [{
                label: 'Lead-uri',
                data: keywordData.map(k => k.count),
                backgroundColor: '#6366f1'
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: { beginAtZero: true }
            }
        }
    });
}

function renderActivityLog(logs) {
    const container = document.getElementById('activity-log');
    container.innerHTML = logs.map(log => `
        <div class="activity-item">
            <strong>${log.action}</strong><br>
            <small>${log.details || ''}</small><br>
            <small style="color: #64748b;">${new Date(log.created_at).toLocaleString('ro-RO')}</small>
        </div>
    `).join('') || '<p>Nu există activitate recentă</p>';
}

// Load Leads
async function loadLeads() {
    try {
        const status = document.getElementById('filter-status').value;
        const keyword = document.getElementById('filter-keyword').value;
        
        let url = '/api/leads?limit=100';
        if (status) url += `&status=${status}`;
        if (keyword) url += `&keyword=${keyword}`;
        
        const res = await fetch(url);
        const data = await res.json();
        
        if (data.success) {
            renderLeadsTable(data.data);
        }
    } catch (error) {
        console.error('Error loading leads:', error);
    }
}

function renderLeadsTable(leads) {
    const tbody = document.getElementById('leads-body');
    tbody.innerHTML = leads.map(lead => `
        <tr>
            <td>${lead.id}</td>
            <td>@${lead.username}</td>
            <td>${lead.full_name || '-'}</td>
            <td>${truncateText(lead.comment_text, 50)}</td>
            <td>${lead.keyword_matched || '-'}</td>
            <td>${lead.dm_sent ? '✅' : '❌'}</td>
            <td><span class="status-badge ${lead.status}">${lead.status}</span></td>
            <td>${formatDate(lead.created_at)}</td>
            <td>
                <button onclick="updateLeadStatus(${lead.id}, 'qualified')" title="Calificat">✓</button>
                <button onclick="updateLeadStatus(${lead.id}, 'converted')" title="Convertit">★</button>
            </td>
        </tr>
    `).join('') || '<tr><td colspan="9" style="text-align: center;">Nu există lead-uri</td></tr>';
}

function truncateText(text, maxLength) {
    if (!text) return '';
    return text.length > maxLength ? text.substring(0, maxLength) + '...' : text;
}

function formatDate(dateStr) {
    return new Date(dateStr).toLocaleDateString('ro-RO');
}

async function updateLeadStatus(id, status) {
    try {
        const res = await fetch(`/api/leads/${id}/status`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status })
        });
        
        if (res.ok) {
            loadLeads();
        }
    } catch (error) {
        console.error('Error updating status:', error);
    }
}

// Filter events
document.getElementById('filter-status').addEventListener('change', loadLeads);
document.getElementById('filter-keyword').addEventListener('input', loadLeads);

// Export CSV
document.getElementById('export-csv').addEventListener('click', () => {
    window.location.href = '/api/leads/export/csv';
});

// Load Keywords
async function loadKeywords() {
    try {
        const res = await fetch('/api/keywords');
        const data = await res.json();
        
        if (data.success) {
            renderKeywords(data.data);
        }
    } catch (error) {
        console.error('Error loading keywords:', error);
    }
}

function renderKeywords(keywords) {
    const container = document.getElementById('keywords-list');
    container.innerHTML = keywords.map(kw => `
        <div class="keyword-tag ${kw.is_active ? '' : 'inactive'}">
            ${kw.keyword}
            <button onclick="deleteKeyword('${kw.keyword}')">×</button>
        </div>
    `).join('') || '<p>Nu există keywords configurate</p>';
}

document.getElementById('add-keyword-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const keyword = document.getElementById('new-keyword').value.trim();
    
    if (!keyword) return;
    
    try {
        const res = await fetch('/api/keywords', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ keyword })
        });
        
        if (res.ok) {
            document.getElementById('new-keyword').value = '';
            loadKeywords();
        }
    } catch (error) {
        console.error('Error adding keyword:', error);
    }
});

async function deleteKeyword(keyword) {
    if (!confirm(`Ștergi keyword-ul "${keyword}"?`)) return;
    
    try {
        const res = await fetch(`/api/keywords/${encodeURIComponent(keyword)}`, {
            method: 'DELETE'
        });
        
        if (res.ok) {
            loadKeywords();
        }
    } catch (error) {
        console.error('Error deleting keyword:', error);
    }
}

// Bot Control
async function loadBotStatus() {
    try {
        const res = await fetch('/api/bot/status');
        const data = await res.json();
        
        if (data.success) {
            const isRunning = data.data.isRunning;
            document.getElementById('bot-status-dot').className = `status-dot ${isRunning ? 'active' : ''}`;
            document.getElementById('bot-status-text').textContent = isRunning ? 'Running' : 'Stopped';
        }
        
        // Load logs
        const logsRes = await fetch('/api/bot/logs?limit=20');
        const logsData = await logsRes.json();
        
        if (logsData.success) {
            renderBotLogs(logsData.data);
        }
    } catch (error) {
        console.error('Error loading bot status:', error);
    }
}

function renderBotLogs(logs) {
    const container = document.getElementById('bot-logs');
    container.innerHTML = logs.map(log => `
        <div class="log-entry">
            <span class="log-time">${new Date(log.created_at).toLocaleString('ro-RO')}</span>
            <span class="log-action">${log.action}</span>
            <span>${log.details || ''}</span>
        </div>
    `).join('') || '<p>Nu există log-uri</p>';
}

document.getElementById('start-bot').addEventListener('click', async () => {
    const postId = document.getElementById('post-id-input').value || process.env.INSTAGRAM_POST_ID;
    const pollInterval = parseInt(document.getElementById('poll-interval').value) || 5;
    
    if (!postId) {
        alert('Te rog introdu Post ID-ul!');
        return;
    }
    
    try {
        const res = await fetch('/api/bot/start', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ postId, pollInterval })
        });
        
        const data = await res.json();
        if (data.success) {
            alert('Bot pornit cu succes!');
            loadBotStatus();
        } else {
            alert(data.error || 'Eroare la pornirea botului');
        }
    } catch (error) {
        console.error('Error starting bot:', error);
        alert('Eroare la pornirea botului');
    }
});

document.getElementById('stop-bot').addEventListener('click', async () => {
    try {
        const res = await fetch('/api/bot/stop', { method: 'POST' });
        const data = await res.json();
        
        if (data.success) {
            alert('Bot oprit!');
            loadBotStatus();
        }
    } catch (error) {
        console.error('Error stopping bot:', error);
    }
});

document.getElementById('check-now').addEventListener('click', async () => {
    try {
        const res = await fetch('/api/bot/check-now', { method: 'POST' });
        const data = await res.json();
        
        if (data.success) {
            alert('Verificare completă!');
        } else {
            alert(data.error || 'Eroare la verificare');
        }
    } catch (error) {
        console.error('Error checking comments:', error);
    }
});

document.getElementById('clear-cache').addEventListener('click', async () => {
    if (!confirm('Clear cache va permite re-procesarea comentariilor. Continui?')) return;
    
    try {
        const res = await fetch('/api/bot/clear-cache', { method: 'POST' });
        const data = await res.json();
        
        if (data.success) {
            alert('Cache golit!');
        }
    } catch (error) {
        console.error('Error clearing cache:', error);
    }
});

// Templates
async function loadTemplates() {
    try {
        const res = await fetch('/api/templates');
        const data = await res.json();
        
        if (data.success && data.data.length > 0) {
            const template = data.data[0]; // Load first/default template
            document.getElementById('template-id').value = template.id;
            document.getElementById('template-name').value = template.name;
            document.getElementById('template-message').value = template.template;
            document.getElementById('template-default').checked = template.is_default === 1;
        }
    } catch (error) {
        console.error('Error loading templates:', error);
    }
}

document.getElementById('template-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const id = document.getElementById('template-id').value;
    const name = document.getElementById('template-name').value;
    const template = document.getElementById('template-message').value;
    const isDefault = document.getElementById('template-default').checked;
    
    try {
        const res = await fetch(`/api/templates/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, template, isDefault })
        });
        
        const data = await res.json();
        if (data.success) {
            alert('Template salvat!');
        } else {
            alert(data.error || 'Eroare la salvare');
        }
    } catch (error) {
        console.error('Error saving template:', error);
    }
});

// Initial load
loadOverview();

// Auto-refresh every 30 seconds
setInterval(() => {
    const activeSection = document.querySelector('.content-section.active');
    if (activeSection.id === 'overview') loadOverview();
    if (activeSection.id === 'leads') loadLeads();
    if (activeSection.id === 'bot-control') loadBotStatus();
}, 30000);
