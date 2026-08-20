// Leads page JavaScript

let currentPage = 1;
const limit = 20;

document.addEventListener('DOMContentLoaded', () => {
    loadLeads();
    setupEventListeners();
});

async function loadLeads() {
    try {
        const response = await fetch(`/api/leads?limit=${limit}&offset=${(currentPage - 1) * limit}`);
        const result = await response.json();
        
        if (result.success) {
            renderLeadsTable(result.data.leads);
            renderPagination(result.data.pagination);
        }
    } catch (error) {
        console.error('Error loading leads:', error);
    }
}

function renderLeadsTable(leads) {
    const tbody = document.querySelector('#leads-table tbody');
    
    if (!leads || leads.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="loading">Nu există leads-uri</td></tr>';
        return;
    }
    
    tbody.innerHTML = leads.map(lead => `
        <tr>
            <td>${lead.id}</td>
            <td>@${escapeHtml(lead.username)}</td>
            <td><code>${escapeHtml(lead.tiktok_user_id.substring(0, 12))}...</code></td>
            <td class="comment-text">${truncateText(escapeHtml(lead.comment_text || ''), 50)}</td>
            <td>
                <span class="badge ${lead.dm_sent ? 'success' : 'warning'}">
                    ${lead.dm_sent ? 'Da' : 'Nu'}
                </span>
            </td>
            <td>${formatDate(lead.created_at)}</td>
            <td>
                <button class="btn btn-sm btn-secondary" onclick="viewLead(${lead.id})">
                    👁️
                </button>
            </td>
        </tr>
    `).join('');
}

function renderPagination(pagination) {
    const container = document.getElementById('pagination');
    
    if (!pagination.hasMore && currentPage === 1) {
        container.innerHTML = '';
        return;
    }
    
    let html = '';
    
    if (currentPage > 1) {
        html += `<button class="btn btn-secondary" onclick="changePage(${currentPage - 1})">← Anterior</button>`;
    }
    
    if (pagination.hasMore) {
        html += `<button class="btn btn-secondary" onclick="changePage(${currentPage + 1})">Următor →</button>`;
    }
    
    container.innerHTML = html;
}

function changePage(page) {
    currentPage = page;
    loadLeads();
}

async function viewLead(id) {
    try {
        const response = await fetch(`/api/leads/${id}`);
        const result = await response.json();
        
        if (result.success) {
            alert(`Lead Details:\n\nUsername: ${result.data.lead.username}\nTikTok ID: ${result.data.lead.tiktok_user_id}\nComment: ${result.data.lead.comment_text || 'N/A'}\nDM Sent: ${result.data.lead.dm_sent ? 'Yes' : 'No'}`);
        }
    } catch (error) {
        console.error('Error loading lead:', error);
    }
}

function setupEventListeners() {
    document.getElementById('export-leads')?.addEventListener('click', exportLeadsToCSV);
}

async function exportLeadsToCSV() {
    try {
        const response = await fetch('/api/leads?limit=1000');
        const result = await response.json();
        
        if (result.success) {
            const csv = convertToCSV(result.data.leads);
            downloadCSV(csv, 'leads.csv');
        }
    } catch (error) {
        console.error('Error exporting leads:', error);
    }
}

function convertToCSV(leads) {
    const headers = ['ID', 'Username', 'TikTok ID', 'Comment', 'DM Sent', 'Created At'];
    const rows = leads.map(lead => [
        lead.id,
        `"${lead.username}"`,
        `"${lead.tiktok_user_id}"`,
        `"${(lead.comment_text || '').replace(/"/g, '""')}"`,
        lead.dm_sent ? 'Yes' : 'No',
        lead.created_at
    ]);
    
    return [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
}

function downloadCSV(csv, filename) {
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    window.URL.revokeObjectURL(url);
}

// Utility functions
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function truncateText(text, length) {
    if (text.length <= length) return text;
    return text.substring(0, length) + '...';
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
