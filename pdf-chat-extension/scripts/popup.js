// PDF Chat AI - Popup Script
// Gestionează interacțiunea cu utilizatorul, încărcarea PDF-urilor și chat-ul

let pdfText = '';
let pdfName = '';
let conversationHistory = [];
let apiKey = '';

// Elemente DOM
const elements = {
    apiKeyInput: document.getElementById('api-key'),
    saveApiKeyBtn: document.getElementById('save-api-key'),
    apiStatus: document.getElementById('api-status'),
    pdfInput: document.getElementById('pdf-input'),
    dropZone: document.getElementById('drop-zone'),
    pdfInfo: document.getElementById('pdf-info'),
    pdfName: document.getElementById('pdf-name'),
    pdfPages: document.getElementById('pdf-pages'),
    clearPdfBtn: document.getElementById('clear-pdf'),
    chatSection: document.getElementById('chat-section'),
    chatMessages: document.getElementById('chat-messages'),
    userInput: document.getElementById('user-input'),
    sendBtn: document.getElementById('send-message'),
    loading: document.getElementById('loading'),
    clearConversationBtn: document.getElementById('clear-conversation'),
    exportConversationBtn: document.getElementById('export-conversation')
};

// Inițializare
document.addEventListener('DOMContentLoaded', async () => {
    await loadApiKey();
    await loadConversation();
    await loadPdfInfo();
    setupEventListeners();
    
    // Configurare PDF.js worker
    if (typeof pdfjsLib !== 'undefined') {
        pdfjsLib.GlobalWorkerOptions.workerSrc = chrome.runtime.getURL('lib/pdf.worker.min.js');
    }
});

// Salvare API Key
async function loadApiKey() {
    try {
        const result = await chrome.storage.local.get(['openaiApiKey']);
        if (result.openaiApiKey) {
            apiKey = result.openaiApiKey;
            elements.apiKeyInput.value = apiKey;
            showApiStatus('API Key încărcată!', 'success');
        }
    } catch (error) {
        console.error('Eroare la încărcarea API Key:', error);
    }
}

async function saveApiKey() {
    const key = elements.apiKeyInput.value.trim();
    if (!key) {
        showApiStatus('Introdu un API Key valid!', 'error');
        return;
    }
    
    try {
        await chrome.storage.local.set({ openaiApiKey: key });
        apiKey = key;
        showApiStatus('API Key salvată cu succes!', 'success');
    } catch (error) {
        showApiStatus('Eroare la salvare!', 'error');
    }
}

function showApiStatus(message, type) {
    elements.apiStatus.textContent = message;
    elements.apiStatus.className = `status-message ${type}`;
    setTimeout(() => {
        elements.apiStatus.textContent = '';
        elements.apiStatus.className = 'status-message';
    }, 3000);
}

// Încărcare PDF
async function handlePdfUpload(file) {
    if (!file || file.type !== 'application/pdf') {
        alert('Te rog să încarci un fișier PDF valid!');
        return;
    }
    
    showLoading(true);
    
    try {
        pdfName = file.name;
        const arrayBuffer = await file.arrayBuffer();
        
        // Extrage textul din PDF folosind PDF.js
        pdfText = await extractTextFromPdf(arrayBuffer);
        
        if (!pdfText) {
            throw new Error('Nu s-a putut extrage textul din PDF');
        }
        
        // Salvează informațiile despre PDF
        await chrome.storage.local.set({
            pdfName: pdfName,
            pdfText: pdfText,
            pdfUploaded: true
        });
        
        // Actualizează UI
        updatePdfInfo(pdfName, 'Extrase automat');
        elements.chatSection.classList.remove('hidden');
        
        // Adaugă mesaj de sistem
        addMessage('system', `PDF "${pdfName}" încărcat cu succes! Poți începe să pui întrebări.`);
        
        // Salvează conversația
        await saveConversation();
        
    } catch (error) {
        console.error('Eroare la procesarea PDF:', error);
        alert('Eroare la procesarea PDF: ' + error.message);
    } finally {
        showLoading(false);
    }
}

async function extractTextFromPdf(arrayBuffer) {
    try {
        const typedarray = new Uint8Array(arrayBuffer);
        const pdf = await pdfjsLib.getDocument(typedarray).promise;
        
        let fullText = '';
        const numPages = pdf.numPages;
        
        for (let i = 1; i <= numPages; i++) {
            const page = await pdf.getPage(i);
            const textContent = await page.getTextContent();
            const pageText = textContent.items.map(item => item.str).join(' ');
            fullText += `--- Pagina ${i} ---\n${pageText}\n\n`;
        }
        
        return fullText;
    } catch (error) {
        console.error('Eroare la extragerea textului:', error);
        throw error;
    }
}

function updatePdfInfo(name, pages) {
    elements.pdfName.textContent = name;
    elements.pdfPages.textContent = pages;
    elements.pdfInfo.classList.remove('hidden');
}

async function loadPdfInfo() {
    try {
        const result = await chrome.storage.local.get(['pdfName', 'pdfText', 'pdfUploaded']);
        if (result.pdfUploaded && result.pdfText) {
            pdfName = result.pdfName;
            pdfText = result.pdfText;
            updatePdfInfo(pdfName, 'Extrase automat');
            elements.chatSection.classList.remove('hidden');
            
            // Reîncarcă conversația
            await loadConversation();
        }
    } catch (error) {
        console.error('Eroare la încărcarea informațiilor PDF:', error);
    }
}

async function clearPdf() {
    try {
        await chrome.storage.local.remove(['pdfName', 'pdfText', 'pdfUploaded']);
        pdfText = '';
        pdfName = '';
        elements.pdfInfo.classList.add('hidden');
        elements.chatSection.classList.add('hidden');
        elements.chatMessages.innerHTML = '';
        conversationHistory = [];
        await saveConversation();
    } catch (error) {
        console.error('Eroare la ștergerea PDF:', error);
    }
}

// Chat functionality
async function sendMessage() {
    const message = elements.userInput.value.trim();
    if (!message) return;
    
    if (!apiKey) {
        alert('Te rog să introduci OpenAI API Key mai întâi!');
        return;
    }
    
    if (!pdfText) {
        alert('Te rog să încarci un PDF mai întâi!');
        return;
    }
    
    // Adaugă mesajul utilizatorului
    addMessage('user', message);
    elements.userInput.value = '';
    
    // Pregătește contextul pentru AI
    const systemPrompt = `Ești un asistent AI care ajută utilizatorii să înțeleagă conținutul PDF-urilor. 
Răspunde în limba română. Fii concis și relevant.
    
Conținutul PDF-ului este:
${pdfText.substring(0, 15000)} // Limităm la primele 15000 caractere pentru a evita depășirea limitelor

Dacă întrebarea nu are legătură cu conținutul PDF-ului, menționează asta politicos.`;

    // Construiește mesajele pentru API
    const messages = [
        { role: 'system', content: systemPrompt },
        ...conversationHistory.filter(m => m.role !== 'system').map(m => ({
            role: m.role === 'user' ? 'user' : 'assistant',
            content: m.content
        })),
        { role: 'user', content: message }
    ];

    showLoading(true);
    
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
        const aiResponse = data.choices[0].message.content;
        
        // Adaugă răspunsul AI
        addMessage('ai', aiResponse);
        
        // Actualizează istoricul conversației
        conversationHistory.push({ role: 'user', content: message });
        conversationHistory.push({ role: 'assistant', content: aiResponse });
        
        // Salvează conversația
        await saveConversation();
        
    } catch (error) {
        console.error('Eroare la chat:', error);
        addMessage('system', 'Eroare: ' + error.message);
    } finally {
        showLoading(false);
    }
}

function addMessage(role, content) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${role}`;
    messageDiv.textContent = content;
    elements.chatMessages.appendChild(messageDiv);
    elements.chatMessages.scrollTop = elements.chatMessages.scrollHeight;
}

// Storage conversations
async function saveConversation() {
    try {
        await chrome.storage.local.set({
            conversationHistory: conversationHistory,
            pdfName: pdfName,
            pdfText: pdfText
        });
    } catch (error) {
        console.error('Eroare la salvarea conversației:', error);
    }
}

async function loadConversation() {
    try {
        const result = await chrome.storage.local.get(['conversationHistory']);
        if (result.conversationHistory) {
            conversationHistory = result.conversationHistory;
            elements.chatMessages.innerHTML = '';
            
            conversationHistory.forEach(msg => {
                if (msg.role !== 'system') {
                    addMessage(msg.role, msg.content);
                }
            });
        }
    } catch (error) {
        console.error('Eroare la încărcarea conversației:', error);
    }
}

async function clearConversation() {
    conversationHistory = [];
    elements.chatMessages.innerHTML = '';
    await saveConversation();
    addMessage('system', 'Conversația a fost ștearsă.');
}

async function exportConversation() {
    if (conversationHistory.length === 0) {
        alert('Nu există conversație de exportat!');
        return;
    }
    
    let exportText = `Conversație PDF Chat AI - ${pdfName}\n`;
    exportText += '='.repeat(50) + '\n\n';
    
    conversationHistory.forEach(msg => {
        const role = msg.role === 'user' ? 'Tu' : 'AI';
        exportText += `${role}: ${msg.content}\n\n`;
    });
    
    // Descarcă fișierul
    const blob = new Blob([exportText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `conversatie-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
}

// Loading indicator
function showLoading(show) {
    if (show) {
        elements.loading.classList.remove('hidden');
    } else {
        elements.loading.classList.add('hidden');
    }
}

// Setup event listeners
function setupEventListeners() {
    // API Key
    elements.saveApiKeyBtn.addEventListener('click', saveApiKey);
    
    // PDF Upload
    elements.pdfInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) handlePdfUpload(file);
    });
    
    // Drag and drop
    elements.dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        elements.dropZone.classList.add('dragover');
    });
    
    elements.dropZone.addEventListener('dragleave', () => {
        elements.dropZone.classList.remove('dragover');
    });
    
    elements.dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        elements.dropZone.classList.remove('dragover');
        const file = e.dataTransfer.files[0];
        if (file) handlePdfUpload(file);
    });
    
    // Clear PDF
    elements.clearPdfBtn.addEventListener('click', clearPdf);
    
    // Chat
    elements.sendBtn.addEventListener('click', sendMessage);
    elements.userInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });
    
    // Clear conversation
    elements.clearConversationBtn.addEventListener('click', clearConversation);
    
    // Export conversation
    elements.exportConversationBtn.addEventListener('click', exportConversation);
}
