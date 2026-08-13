// Dashboard Customizat - Logică principală

// Configurare implicită
const defaultSettings = {
    layout: 'grid',
    background: {
        type: 'gradient',
        color: '#1a1a2e',
        gradientStart: '#667eea',
        gradientEnd: '#764ba2',
        imageUrl: ''
    },
    widgets: {
        weather: true,
        quicklinks: true,
        calendar: true,
        notifications: true
    },
    quickLinks: [
        { title: 'Google', url: 'https://google.com' },
        { title: 'YouTube', url: 'https://youtube.com' },
        { title: 'Gmail', url: 'https://gmail.com' }
    ],
    notifications: []
};

// Elemente DOM
let elements = {};

// Inițializare
document.addEventListener('DOMContentLoaded', () => {
    initializeElements();
    loadSettings();
    updateClock();
    updateGreeting();
    updateDate();
    setupEventListeners();
    renderCalendar();
    
    // Actualizează ceasul la fiecare secundă
    setInterval(updateClock, 1000);
});

// Inițializare elemente DOM
function initializeElements() {
    elements = {
        greetingText: document.getElementById('greeting-text'),
        currentDate: document.getElementById('current-date'),
        clockTime: document.getElementById('clock-time'),
        settingsBtn: document.getElementById('settings-btn'),
        dashboardContainer: document.getElementById('dashboard-container'),
        settingsModal: document.getElementById('settings-modal'),
        linkModal: document.getElementById('link-modal'),
        notificationModal: document.getElementById('notification-modal'),
        closeSettings: document.getElementById('close-settings'),
        saveSettings: document.getElementById('save-settings'),
        resetSettings: document.getElementById('reset-settings'),
        layoutSelect: document.getElementById('layout-select'),
        bgTypeRadios: document.querySelectorAll('input[name="bg-type"]'),
        bgColorPicker: document.getElementById('bg-color-picker'),
        bgGradientPicker: document.getElementById('bg-gradient-picker'),
        bgImagePicker: document.getElementById('bg-image-picker'),
        bgColor: document.getElementById('bg-color'),
        gradientStart: document.getElementById('gradient-start'),
        gradientEnd: document.getElementById('gradient-end'),
        bgImageUrl: document.getElementById('bg-image-url'),
        uploadBgBtn: document.getElementById('upload-bg-btn'),
        bgFileInput: document.getElementById('bg-file-input'),
        widgetToggles: document.querySelectorAll('[data-widget-toggle]'),
        addLinkBtn: document.getElementById('add-link-btn'),
        saveLink: document.getElementById('save-link'),
        linkTitle: document.getElementById('link-title'),
        linkUrl: document.getElementById('link-url'),
        quicklinksContainer: document.getElementById('quicklinks-container'),
        addNotificationBtn: document.getElementById('add-notification-btn'),
        saveNotification: document.getElementById('save-notification'),
        notificationTitle: document.getElementById('notification-title'),
        notificationMessage: document.getElementById('notification-message'),
        notificationsList: document.getElementById('notifications-list'),
        weatherTemp: document.getElementById('weather-temp'),
        weatherDesc: document.getElementById('weather-desc'),
        weatherLocation: document.getElementById('weather-location'),
        prevMonth: document.getElementById('prev-month'),
        nextMonth: document.getElementById('next-month'),
        calendarMonthYear: document.getElementById('calendar-month-year'),
        calendarDates: document.getElementById('calendar-dates')
    };
}

// Încarcă setările din chrome.storage
async function loadSettings() {
    try {
        const result = await chrome.storage.sync.get(['dashboardSettings']);
        const settings = result.dashboardSettings || defaultSettings;
        
        applySettings(settings);
        loadQuickLinks(settings.quickLinks);
        loadNotifications(settings.notifications);
        fetchWeather();
    } catch (error) {
        console.error('Eroare la încărcarea setărilor:', error);
        applySettings(defaultSettings);
    }
}

// Aplică setările
function applySettings(settings) {
    // Aplică layout
    elements.dashboardContainer.className = `dashboard-container layout-${settings.layout}`;
    elements.layoutSelect.value = settings.layout;
    
    // Aplică fundal
    applyBackground(settings.background);
    
    // Aplică setări fundal în modal
    document.querySelector(`input[name="bg-type"][value="${settings.background.type}"]`).checked = true;
    elements.bgColor.value = settings.background.color;
    elements.gradientStart.value = settings.background.gradientStart;
    elements.gradientEnd.value = settings.background.gradientEnd;
    elements.bgImageUrl.value = settings.background.imageUrl;
    
    toggleBgOptions(settings.background.type);
    
    // Aplică vizibilitate widget-uri
    elements.widgetToggles.forEach(toggle => {
        const widgetName = toggle.dataset.widgetToggle;
        toggle.checked = settings.widgets[widgetName];
        toggleWidgetVisibility(widgetName, toggle.checked);
    });
}

// Aplică fundalul
function applyBackground(background) {
    const body = document.body;
    
    switch (background.type) {
        case 'color':
            body.style.background = background.color;
            body.style.backgroundSize = '';
            break;
        case 'gradient':
            body.style.background = `linear-gradient(135deg, ${background.gradientStart} 0%, ${background.gradientEnd} 100%)`;
            body.style.backgroundSize = '';
            break;
        case 'image':
            if (background.imageUrl) {
                body.style.background = `url(${background.imageUrl})`;
                body.style.backgroundSize = 'cover';
                body.style.backgroundPosition = 'center';
            }
            break;
    }
}

// Comută opțiunile de fundal
function toggleBgOptions(type) {
    elements.bgColorPicker.classList.add('hidden');
    elements.bgGradientPicker.classList.add('hidden');
    elements.bgImagePicker.classList.add('hidden');
    
    switch (type) {
        case 'color':
            elements.bgColorPicker.classList.remove('hidden');
            break;
        case 'gradient':
            elements.bgGradientPicker.classList.remove('hidden');
            break;
        case 'image':
            elements.bgImagePicker.classList.remove('hidden');
            break;
    }
}

// Salvează setările
async function saveSettings() {
    const settings = {
        layout: elements.layoutSelect.value,
        background: {
            type: document.querySelector('input[name="bg-type"]:checked').value,
            color: elements.bgColor.value,
            gradientStart: elements.gradientStart.value,
            gradientEnd: elements.gradientEnd.value,
            imageUrl: elements.bgImageUrl.value
        },
        widgets: {},
        quickLinks: getCurrentQuickLinks(),
        notifications: getCurrentNotifications()
    };
    
    elements.widgetToggles.forEach(toggle => {
        settings.widgets[toggle.dataset.widgetToggle] = toggle.checked;
    });
    
    try {
        await chrome.storage.sync.set({ dashboardSettings: settings });
        applySettings(settings);
        closeModal(elements.settingsModal);
        showNotificationToast('Setările au fost salvate!');
    } catch (error) {
        console.error('Eroare la salvarea setărilor:', error);
    }
}

// Resetează setările la default
async function resetSettings() {
    try {
        await chrome.storage.sync.remove(['dashboardSettings']);
        applySettings(defaultSettings);
        loadQuickLinks(defaultSettings.quickLinks);
        loadNotifications([]);
        closeModal(elements.settingsModal);
        showNotificationToast('Setările au fost resetate!');
    } catch (error) {
        console.error('Eroare la resetarea setărilor:', error);
    }
}

// Actualizează ceasul
function updateClock() {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    elements.clockTime.textContent = `${hours}:${minutes}`;
}

// Actualizează salutarea
function updateGreeting() {
    const hour = new Date().getHours();
    let greeting;
    
    if (hour < 12) {
        greeting = 'Bună dimineața!';
    } else if (hour < 18) {
        greeting = 'Bună ziua!';
    } else {
        greeting = 'Bună seara!';
    }
    
    elements.greetingText.textContent = greeting;
}

// Actualizează data
function updateDate() {
    const now = new Date();
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    elements.currentDate.textContent = now.toLocaleDateString('ro-RO', options);
}

// Setup event listeners
function setupEventListeners() {
    // Buton setări
    elements.settingsBtn.addEventListener('click', () => openModal(elements.settingsModal));
    elements.closeSettings.addEventListener('click', () => closeModal(elements.settingsModal));
    elements.saveSettings.addEventListener('click', saveSettings);
    elements.resetSettings.addEventListener('click', resetSettings);
    
    // Radio buttons pentru fundal
    elements.bgTypeRadios.forEach(radio => {
        radio.addEventListener('change', (e) => toggleBgOptions(e.target.value));
    });
    
    // Upload imagine fundal
    elements.uploadBgBtn.addEventListener('click', () => elements.bgFileInput.click());
    elements.bgFileInput.addEventListener('change', handleImageUpload);
    
    // Toggle widget-uri
    elements.widgetToggles.forEach(toggle => {
        toggle.addEventListener('change', (e) => {
            toggleWidgetVisibility(e.target.dataset.widgetToggle, e.target.checked);
        });
    });
    
    // Adaugă link
    elements.addLinkBtn.addEventListener('click', () => openModal(elements.linkModal));
    document.querySelectorAll('.close-modal-link').forEach(btn => {
        btn.addEventListener('click', () => closeModal(elements.linkModal));
    });
    elements.saveLink.addEventListener('click', saveQuickLink);
    
    // Adaugă notificare
    elements.addNotificationBtn.addEventListener('click', () => openModal(elements.notificationModal));
    document.querySelectorAll('.close-modal-notification').forEach(btn => {
        btn.addEventListener('click', () => closeModal(elements.notificationModal));
    });
    elements.saveNotification.addEventListener('click', saveNotification);
    
    // Închide modalele la click outside
    window.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal')) {
            closeModal(e.target);
        }
    });
    
    // Calendar navigation
    elements.prevMonth.addEventListener('click', () => navigateCalendar(-1));
    elements.nextMonth.addEventListener('click', () => navigateCalendar(1));
    
    // Widget close buttons
    document.querySelectorAll('.widget-close').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const widgetName = e.target.dataset.widget;
            const toggle = document.querySelector(`[data-widget-toggle="${widgetName}"]`);
            if (toggle) {
                toggle.checked = false;
                toggleWidgetVisibility(widgetName, false);
            }
        });
    });
}

// Gestionează upload imagine
async function handleImageUpload(e) {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = async (event) => {
            elements.bgImageUrl.value = event.target.result;
        };
        reader.readAsDataURL(file);
    }
}

// Comută vizibilitatea widget-urilor
function toggleWidgetVisibility(widgetName, visible) {
    const widget = document.querySelector(`[data-widget="${widgetName}"]`);
    if (widget) {
        widget.style.display = visible ? 'block' : 'none';
    }
}

// Deschide modal
function openModal(modal) {
    modal.classList.remove('hidden');
}

// Închide modal
function closeModal(modal) {
    modal.classList.add('hidden');
    clearModalInputs(modal);
}

// Șterge inputurile din modal
function clearModalInputs(modal) {
    const inputs = modal.querySelectorAll('input[type="text"], input[type="url"], textarea');
    inputs.forEach(input => input.value = '');
}

// Obține link-urile curente
function getCurrentQuickLinks() {
    const links = [];
    elements.quicklinksContainer.querySelectorAll('.quicklink-item').forEach(item => {
        links.push({
            title: item.dataset.title,
            url: item.dataset.url
        });
    });
    return links;
}

// Încarcă link-urile rapide
function loadQuickLinks(links) {
    elements.quicklinksContainer.innerHTML = '';
    links.forEach(link => addQuickLinkToDOM(link));
}

// Adaugă un link rapid în DOM
function addQuickLinkToDOM(link) {
    const item = document.createElement('a');
    item.className = 'quicklink-item';
    item.href = link.url;
    item.target = '_blank';
    item.dataset.title = link.title;
    item.dataset.url = link.url;
    
    const icon = getFaviconIcon(link.url);
    
    item.innerHTML = `
        <div class="quicklink-icon">${icon}</div>
        <div class="quicklink-title">${link.title}</div>
    `;
    
    elements.quicklinksContainer.appendChild(item);
}

// Obține favicon pentru un URL
function getFaviconIcon(url) {
    try {
        const domain = new URL(url).hostname;
        return `<img src="https://www.google.com/s2/favicons?domain=${domain}&sz=64" alt="" style="width: 32px; height: 32px;">`;
    } catch {
        return '🔗';
    }
}

// Salvează un link rapid
async function saveQuickLink() {
    const title = elements.linkTitle.value.trim();
    let url = elements.linkUrl.value.trim();
    
    if (!title || !url) {
        alert('Completează titlul și URL-ul!');
        return;
    }
    
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
        url = 'https://' + url;
    }
    
    addQuickLinkToDOM({ title, url });
    
    // Salvează în storage
    const links = getCurrentQuickLinks();
    await saveQuickLinksToStorage(links);
    
    closeModal(elements.linkModal);
}

// Salvează link-urile în storage
async function saveQuickLinksToStorage(links) {
    try {
        const result = await chrome.storage.sync.get(['dashboardSettings']);
        const settings = result.dashboardSettings || defaultSettings;
        settings.quickLinks = links;
        await chrome.storage.sync.set({ dashboardSettings: settings });
    } catch (error) {
        console.error('Eroare la salvarea link-urilor:', error);
    }
}

// Obține notificările curente
function getCurrentNotifications() {
    const notifications = [];
    elements.notificationsList.querySelectorAll('.notification-item').forEach(item => {
        notifications.push({
            id: item.dataset.id,
            title: item.dataset.title,
            message: item.dataset.message,
            timestamp: item.dataset.timestamp
        });
    });
    return notifications;
}

// Încarcă notificările
function loadNotifications(notifications) {
    elements.notificationsList.innerHTML = '';
    notifications.forEach(notification => addNotificationToDOM(notification));
}

// Adaugă o notificare în DOM
function addNotificationToDOM(notification) {
    const item = document.createElement('div');
    item.className = 'notification-item';
    item.dataset.id = notification.id || Date.now().toString();
    item.dataset.title = notification.title;
    item.dataset.message = notification.message;
    item.dataset.timestamp = notification.timestamp;
    
    const timeAgo = getTimeAgo(new Date(notification.timestamp));
    
    item.innerHTML = `
        <button class="notification-delete">×</button>
        <div class="notification-title">${notification.title}</div>
        <div class="notification-message">${notification.message}</div>
        <div class="notification-time">${timeAgo}</div>
    `;
    
    // Ștergere notificare
    item.querySelector('.notification-delete').addEventListener('click', async () => {
        item.remove();
        const notifications = getCurrentNotifications();
        await saveNotificationsToStorage(notifications);
    });
    
    elements.notificationsList.appendChild(item);
}

// Salvează o notificare
async function saveNotification() {
    const title = elements.notificationTitle.value.trim();
    const message = elements.notificationMessage.value.trim();
    
    if (!title || !message) {
        alert('Completează titlul și mesajul!');
        return;
    }
    
    const notification = {
        id: Date.now().toString(),
        title,
        message,
        timestamp: new Date().toISOString()
    };
    
    addNotificationToDOM(notification);
    
    // Salvează în storage
    const notifications = getCurrentNotifications();
    await saveNotificationsToStorage(notifications);
    
    closeModal(elements.notificationModal);
}

// Salvează notificările în storage
async function saveNotificationsToStorage(notifications) {
    try {
        const result = await chrome.storage.sync.get(['dashboardSettings']);
        const settings = result.dashboardSettings || defaultSettings;
        settings.notifications = notifications;
        await chrome.storage.sync.set({ dashboardSettings: settings });
    } catch (error) {
        console.error('Eroare la salvarea notificărilor:', error);
    }
}

// Formatează timpul relativ
function getTimeAgo(date) {
    const seconds = Math.floor((new Date() - date) / 1000);
    
    if (seconds < 60) return 'Chiar acum';
    if (seconds < 3600) return `Acum ${Math.floor(seconds / 60)} minute`;
    if (seconds < 86400) return `Acum ${Math.floor(seconds / 3600)} ore`;
    return `Acum ${Math.floor(seconds / 86400)} zile`;
}

// Afișează toast notification
function showNotificationToast(message) {
    const toast = document.createElement('div');
    toast.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: rgba(102, 126, 234, 0.9);
        color: white;
        padding: 1rem 2rem;
        border-radius: 10px;
        z-index: 2000;
        animation: slideIn 0.3s ease;
    `;
    toast.textContent = message;
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => toast.remove(), 300);
    }, 2000);
}

// Fetch vreme (folosind Open-Meteo API gratuit)
async function fetchWeather() {
    try {
        // Geolocație simplă (poate fi îmbunătățită)
        const response = await fetch('https://geocoding-api.open-meteo.com/v1/search?name=Bucharest&count=1&language=ro&format=json');
        const geoData = await response.json();
        
        if (geoData.results && geoData.results.length > 0) {
            const location = geoData.results[0];
            
            const weatherResponse = await fetch(
                `https://api.open-meteo.com/v1/forecast?latitude=${location.latitude}&longitude=${location.longitude}&current_weather=true&windspeed_unit=ms`
            );
            const weatherData = await weatherResponse.json();
            
            if (weatherData.current_weather) {
                const temp = Math.round(weatherData.current_weather.temperature);
                const weatherCode = weatherData.current_weather.weathercode;
                
                elements.weatherTemp.textContent = `${temp}°C`;
                elements.weatherDesc.textContent = getWeatherDescription(weatherCode);
                elements.weatherLocation.textContent = location.name;
            }
        }
    } catch (error) {
        console.error('Eroare la obținerea vremii:', error);
        elements.weatherTemp.textContent = '--°C';
        elements.weatherDesc.textContent = 'Indisponibil';
        elements.weatherLocation.textContent = 'Locație';
    }
}

// Descriere vreme bazată pe cod WMO
function getWeatherDescription(code) {
    const descriptions = {
        0: 'Cer senin',
        1: 'Predominant însorit',
        2: 'Parțial noros',
        3: 'Noros',
        45: 'Ceață',
        48: 'Ceață cu gheață',
        51: 'Burniță ușoară',
        53: 'Burniță moderată',
        55: 'Burniță densă',
        61: 'Ploaie ușoară',
        63: 'Ploaie moderată',
        65: 'Ploaie puternică',
        71: 'Ninsoare ușoară',
        73: 'Ninsoare moderată',
        75: 'Ninsoare puternică',
        80: 'Averse ușoare',
        81: 'Averse moderate',
        82: 'Averse puternice',
        95: 'Furtună',
        96: 'Furtună cu grindină',
        99: 'Furtună puternică cu grindină'
    };
    
    return descriptions[code] || 'Necunoscut';
}

// Variabile calendar
let currentCalendarDate = new Date();

// Randare calendar
function renderCalendar() {
    const year = currentCalendarDate.getFullYear();
    const month = currentCalendarDate.getMonth();
    
    // Actualizează header
    const monthNames = ['Ianuarie', 'Februarie', 'Martie', 'Aprilie', 'Mai', 'Iunie',
                       'Iulie', 'August', 'Septembrie', 'Octombrie', 'Noiembrie', 'Decembrie'];
    elements.calendarMonthYear.textContent = `${monthNames[month]} ${year}`;
    
    // Calculează zilele
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();
    
    // Ziua curentă
    const today = new Date();
    const isCurrentMonth = today.getFullYear() === year && today.getMonth() === month;
    
    let html = '';
    
    // Zile din luna anterioară
    for (let i = firstDay - 1; i >= 0; i--) {
        html += `<div class="calendar-date other-month">${daysInPrevMonth - i}</div>`;
    }
    
    // Zile din luna curentă
    for (let day = 1; day <= daysInMonth; day++) {
        const isToday = isCurrentMonth && day === today.getDate();
        html += `<div class="calendar-date${isToday ? ' today' : ''}">${day}</div>`;
    }
    
    // Zile din luna următoare
    const totalCells = firstDay + daysInMonth;
    const remainingCells = totalCells > 35 ? 42 - totalCells : 35 - totalCells;
    for (let i = 1; i <= remainingCells; i++) {
        html += `<div class="calendar-date other-month">${i}</div>`;
    }
    
    elements.calendarDates.innerHTML = html;
}

// Navigare calendar
function navigateCalendar(direction) {
    currentCalendarDate.setMonth(currentCalendarDate.getMonth() + direction);
    renderCalendar();
}

// Adaugă animații CSS
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);
