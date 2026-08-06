// Comments page JavaScript

document.addEventListener('DOMContentLoaded', () => {
    loadComments();
    setupEventListeners();
});

async function loadComments() {
    try {
        const response = await fetch('/api/comments?limit=50');
        const result = await response.json();
        
        if (result.success) {
            updateCommentsStats(result.data.pagination);
            renderCommentsTable(result.data.unprocessed);
        }
    } catch (error) {
        console.error('Error loading comments:', error);
    }
}

function updateCommentsStats(stats) {
    document.getElementById('total-comments').textContent = stats.total || 0;
    document.getElementById('processed-comments').textContent = stats.processed || 0;
    document.getElementById('pending-comments').textContent = stats.unprocessed || 0;
}

function renderCommentsTable(comments) {
    const tbody = document.querySelector('#comments-table tbody');
    
    if (!comments || comments.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="loading">Nu există comentarii neprocesate</td></tr>';
        return;
    }
    
    tbody.innerHTML = comments.map(comment => `
        <tr>
            <td>@${escapeHtml(comment.username)}</td>
            <td class="comment-text">${truncateText(escapeHtml(comment.text || 'N/A'), 80)}</td>
            <td>
                ${comment.matched_keywords ? 
                    JSON.parse(comment.matched_keywords).map(k => `<span class="keyword-badge">${escapeHtml(k)}</span>`).join('') :
                    '<span class="text-muted">-</span>'
                }
            </td>
            <td>
                <span class="badge ${comment.processed ? 'success' : 'warning'}">
                    ${comment.processed ? 'Procesat' : 'În așteptare'}
                </span>
            </td>
            <td>${formatDate(comment.created_at)}</td>
        </tr>
    `).join('');
}

function setupEventListeners() {
    document.getElementById('refresh-comments')?.addEventListener('click', () => {
        loadComments();
    });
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
