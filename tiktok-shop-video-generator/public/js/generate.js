// Generate Page JavaScript

document.getElementById('generate-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const productUrl = document.getElementById('productUrl').value;
    
    if (!productUrl) {
        alert('Te rog introdu un URL valid');
        return;
    }

    // Ascunde formularul și arată progress
    document.getElementById('generate-form').classList.add('hidden');
    document.getElementById('progress-section').classList.remove('hidden');

    try {
        const response = await fetch('/api/videos/generate', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ productUrl })
        });

        const data = await response.json();

        if (data.success) {
            // Începe polling pentru status
            pollVideoStatus(data.videoId);
        } else {
            throw new Error(data.error || 'Eroare necunoscută');
        }
    } catch (error) {
        console.error('Eroare:', error);
        alert('A apărut o eroare: ' + error.message);
        document.getElementById('generate-form').classList.remove('hidden');
        document.getElementById('progress-section').classList.add('hidden');
    }
});

async function pollVideoStatus(videoId) {
    let attempts = 0;
    const maxAttempts = 60; // 60 de încercări * 2 secunde = 120 secunde
    const steps = ['step-1', 'step-2', 'step-3', 'step-4'];
    const progressTexts = [
        'Se extrag detaliile produsului...',
        'Se generează scriptul cu AI...',
        'Se generează audio-ul TTS...',
        'Se creează videoclipul...'
    ];

    const pollInterval = setInterval(async () => {
        attempts++;
        
        try {
            const response = await fetch(`/api/videos/${videoId}`);
            const data = await response.json();

            if (data.success) {
                const video = data.video;
                const currentStep = getCurrentStep(video.status);
                
                // Actualizează UI
                updateProgress(currentStep);
                
                if (video.status === 'completed') {
                    clearInterval(pollInterval);
                    showSuccess(videoId);
                } else if (video.status === 'failed') {
                    clearInterval(pollInterval);
                    showError('Generarea a eșuat');
                } else if (attempts >= maxAttempts) {
                    clearInterval(pollInterval);
                    showError('Timpul de generare a expirat');
                }
            }
        } catch (error) {
            console.error('Eroare la polling:', error);
        }
    }, 2000);
}

function getCurrentStep(status) {
    switch(status) {
        case 'processing': return 1;
        default: return 1;
    }
}

function updateProgress(step) {
    const progressFill = document.getElementById('progress-fill');
    const progressText = document.getElementById('progress-text');
    
    // Activează pașii
    for (let i = 1; i <= step; i++) {
        document.getElementById(`step-${i}`).classList.add('active');
    }
    
    // Actualizează bara de progres
    const progress = (step / 4) * 100;
    progressFill.style.width = `${progress}%`;
    
    // Actualizează textul
    if (step <= 4) {
        progressText.textContent = progressTexts[step - 1];
    }
}

function showSuccess(videoId) {
    document.getElementById('progress-section').classList.add('hidden');
    document.getElementById('result-section').classList.remove('hidden');
    
    document.getElementById('result-id').textContent = `#${videoId}`;
    document.getElementById('result-status').textContent = 'Completat';
    document.getElementById('view-video-btn').href = `/video/${videoId}`;
}

function showError(message) {
    document.getElementById('progress-section').classList.add('hidden');
    document.getElementById('generate-form').classList.remove('hidden');
    
    alert(message);
}
