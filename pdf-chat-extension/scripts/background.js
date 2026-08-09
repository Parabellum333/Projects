// Background Service Worker pentru PDF Chat AI
// Gestionează comunicația cu OpenAI API și storage-ul

// Ascultă mesajele de la popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'callOpenAI') {
        callOpenAI(request.messages, request.apiKey)
            .then(response => sendResponse({ success: true, data: response }))
            .catch(error => sendResponse({ success: false, error: error.message }));
        return true; // Pentru răspuns asincron
    }
    
    if (request.action === 'saveData') {
        chrome.storage.local.set(request.data)
            .then(() => sendResponse({ success: true }))
            .catch(error => sendResponse({ success: false, error: error.message }));
        return true;
    }
    
    if (request.action === 'getData') {
        chrome.storage.local.get(request.keys)
            .then(result => sendResponse({ success: true, data: result }))
            .catch(error => sendResponse({ success: false, error: error.message }));
        return true;
    }
});

// Funcție pentru apelarea OpenAI API
async function callOpenAI(messages, apiKey) {
    try {
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: 'gpt-3.5-turbo',
                messages: messages,
                max_tokens: 1000,
                temperature: 0.7
            })
        });
        
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error?.message || 'Eroare la apelarea API OpenAI');
        }
        
        const data = await response.json();
        return data.choices[0].message.content;
    } catch (error) {
        console.error('Eroare la apelarea OpenAI:', error);
        throw error;
    }
}

// Curățare periodică a datelor vechi (opțional)
chrome.alarms?.create('cleanup', { 
    periodInMinutes: 60 
});

chrome.alarms?.onAlarm.addListener((alarm) => {
    if (alarm.name === 'cleanup') {
        // Poți adăuga logică de curățare aici
        console.log('Curățare periodică...');
    }
});
