// Settings page JavaScript

document.addEventListener('DOMContentLoaded', () => {
    loadCurrentSettings();
    setupEventListeners();
});

async function loadCurrentSettings() {
    // In a real implementation, you would fetch current settings from the server
    // For now, we'll just populate with placeholder values
    const form = document.getElementById('settings-form');
    
    // These would normally come from an API call
    // form.videoId.value = '';
    // form.keywords.value = '';
    // form.dmMessage.value = '';
    // form.dmLink.value = '';
    // form.rateLimit.value = '';
    // form.checkInterval.value = '';
}

function setupEventListeners() {
    document.getElementById('settings-form')?.addEventListener('submit', handleSettingsSubmit);
}

async function handleSettingsSubmit(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const settings = {
        videoId: formData.get('videoId'),
        keywords: formData.get('keywords'),
        dmMessage: formData.get('dmMessage'),
        dmLink: formData.get('dmLink'),
        rateLimit: parseInt(formData.get('rateLimit')),
        checkInterval: parseInt(formData.get('checkInterval')) * 1000, // Convert to ms
    };
    
    try {
        // In a real implementation, you would save these settings to the server
        // const response = await fetch('/api/settings', {
        //     method: 'POST',
        //     headers: { 'Content-Type': 'application/json' },
        //     body: JSON.stringify(settings),
        // });
        
        // For demo purposes, show success message
        showNotification('Setările au fost salvate cu succes!', 'success');
        console.log('Settings saved:', settings);
        
        // Note: In production, you would need to restart the bot or reload config
    } catch (error) {
        showNotification('Eroare la salvarea setărilor', 'error');
        console.error('Error saving settings:', error);
    }
}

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
