// Meeting Cost Calculator - Content Script
// Detectează și monitorizează întâlnirile pe Google Meet, Zoom, Microsoft Teams

(function() {
  'use strict';

  // Stare globală
  let state = {
    isActive: false,
    platform: null,
    startTime: null,
    timerInterval: null,
    participantCount: 0,
    settings: {
      hourlyRate: 50,
      currency: 'USD'
    },
    overlayElement: null,
    isMinimized: false
  };

  // Configurare platforme
  const PLATFORM_CONFIG = {
    'google-meet': {
      domain: 'meet.google.com',
      selectors: {
        participants: '[data-is-recipient]',
        meetingEnd: '[data-tooltip="Leave call"], button[aria-label*="Leave"]',
        header: '[jsname="Nak1ld"], [class*="titleBar"]'
      },
      classPrefix: 'google-meet'
    },
    'zoom': {
      domain: 'zoom.us',
      selectors: {
        participants: '[class*="participant"], [data-testid="participant-item"]',
        meetingEnd: 'button[aria-label*="Leave"], button[class*="leave"]',
        header: '[class*="header"], [class*="title"]'
      },
      classPrefix: 'zoom'
    },
    'teams': {
      domain: 'teams.microsoft.com',
      selectors: {
        participants: '[class*="participant"], [data-tid="participant-item"]',
        meetingEnd: 'button[aria-label*="Leave"], button[data-tid="call-control-end-button"]',
        header: '[class*="header"], [data-tid="video-grid"]'
      },
      classPrefix: 'teams'
    }
  };

  // Detectează platforma curentă
  function detectPlatform() {
    const hostname = window.location.hostname;
    
    if (hostname.includes('meet.google.com')) {
      return 'google-meet';
    } else if (hostname.includes('zoom.us')) {
      return 'zoom';
    } else if (hostname.includes('teams.microsoft.com')) {
      return 'teams';
    }
    
    return null;
  }

  // Obține numărul de participanți
  function getParticipantCount(platform) {
    const config = PLATFORM_CONFIG[platform];
    if (!config) return 1;

    try {
      // Încearcă mai mulți selectori pentru fiecare platformă
      let elements;
      
      if (platform === 'google-meet') {
        // Google Meet: numără tile-urile video sau participant badges
        elements = document.querySelectorAll('[data-is-recipient]');
        if (elements.length === 0) {
          elements = document.querySelectorAll('[data-participant-id]');
        }
        if (elements.length === 0) {
          // Încearcă să găsească indicatorul de participanți
          const badgeText = document.querySelector('[aria-label*="people"]');
          if (badgeText) {
            const match = badgeText.textContent.match(/(\d+)/);
            if (match) return parseInt(match[1]);
          }
        }
      } else if (platform === 'zoom') {
        // Zoom: numără participant tiles
        elements = document.querySelectorAll('[class*="participant-item"], [data-testid="participant-item"]');
        if (elements.length === 0) {
          elements = document.querySelectorAll('[class*="video-item"]');
        }
      } else if (platform === 'teams') {
        // Teams: numără participant elements
        elements = document.querySelectorAll('[data-tid="participant-item"], [class*="participant"]');
        if (elements.length === 0) {
          elements = document.querySelectorAll('[class*="video-grid"] > div');
        }
      }

      // Include și utilizatorul curent
      return Math.max(1, elements.length);
    } catch (error) {
      console.error('Error counting participants:', error);
      return 1;
    }
  }

  // Formatează timpul
  function formatTime(ms) {
    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    const hStr = hours > 0 ? `${hours}:` : '';
    const mStr = hours > 0 
      ? String(minutes).padStart(2, '0') 
      : String(minutes);
    const sStr = String(seconds).padStart(2, '0');

    return `${hStr}${mStr}:${sStr}`;
  }

  // Calculează costul
  function calculateCost(durationMs, participants) {
    const hourlyRate = state.settings.hourlyRate;
    const durationHours = durationMs / (1000 * 60 * 60);
    
    // Cost total = rată orară × ore × număr participanți
    const totalCost = hourlyRate * durationHours * participants;
    const costPerParticipant = hourlyRate * durationHours;

    return {
      total: totalCost,
      perParticipant: costPerParticipant
    };
  }

  // Formatează moneda
  function formatCurrency(amount) {
    const symbols = {
      'USD': '$',
      'EUR': '€',
      'GBP': '£',
      'RON': 'lei'
    };
    
    const symbol = symbols[state.settings.currency] || '$';
    return `${symbol}${amount.toFixed(2)}`;
  }

  // Creează overlay-ul
  function createOverlay() {
    if (document.getElementById('meeting-cost-overlay')) {
      return;
    }

    const overlay = document.createElement('div');
    overlay.id = 'meeting-cost-overlay';
    overlay.innerHTML = `
      <div class="mco-header">
        <div class="mco-title">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/>
            <path d="M12 6v6l4 2"/>
          </svg>
          Meeting Cost
          <span class="mco-platform-badge ${state.platform}">${state.platform}</span>
        </div>
        <div class="mco-controls">
          <button class="mco-btn" id="mco-minimize" title="Minimize">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M6 9l6 6 6-6"/>
            </svg>
          </button>
          <button class="mco-btn" id="mco-close" title="Close">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M18 6L6 18M6 6l12 12"/>
            </svg>
          </button>
        </div>
      </div>
      <div class="overlay-content">
        <div class="mco-stat">
          <div class="mco-stat-label">Duration</div>
          <div class="mco-timer" id="mco-timer">00:00</div>
        </div>
        <div class="mco-stat">
          <div class="mco-stat-label">Total Cost</div>
          <div class="mco-stat-value" id="mco-total-cost">$0.00</div>
        </div>
        <div class="mco-cost-breakdown">
          <div class="mco-cost-item">
            <div class="label">Cost/Person</div>
            <div class="value" id="mco-cost-per-person">$0.00</div>
          </div>
          <div class="mco-cost-item">
            <div class="label">Cost/Minute</div>
            <div class="value" id="mco-cost-per-minute">$0.00</div>
          </div>
        </div>
        <div class="mco-participants">
          <span>Participants:</span>
          <span class="mco-participant-count" id="mco-participant-count">1</span>
        </div>
      </div>
    `;

    document.body.appendChild(overlay);
    state.overlayElement = overlay;

    // Adaugă event listeners
    document.getElementById('mco-minimize').addEventListener('click', toggleMinimize);
    document.getElementById('mco-close').addEventListener('click', closeOverlay);

    // Adaugă clasa specifică platformei la body
    document.body.classList.add(`${state.platform}-active`);
  }

  // Actualizează overlay-ul
  function updateOverlay() {
    if (!state.isActive || !state.startTime) return;

    const now = Date.now();
    const duration = now - state.startTime;
    const participants = getParticipantCount(state.platform);
    const cost = calculateCost(duration, participants);

    // Actualizează DOM
    const timerEl = document.getElementById('mco-timer');
    const totalCostEl = document.getElementById('mco-total-cost');
    const costPerPersonEl = document.getElementById('mco-cost-per-person');
    const costPerMinuteEl = document.getElementById('mco-cost-per-minute');
    const participantCountEl = document.getElementById('mco-participant-count');

    if (timerEl) timerEl.textContent = formatTime(duration);
    if (totalCostEl) {
      totalCostEl.textContent = formatCurrency(cost.total);
      totalCostEl.classList.add('updated');
      setTimeout(() => totalCostEl.classList.remove('updated'), 300);
    }
    if (costPerPersonEl) costPerPersonEl.textContent = formatCurrency(cost.perParticipant);
    if (costPerMinuteEl) {
      const costPerMinute = (state.settings.hourlyRate * participants) / 60;
      costPerMinuteEl.textContent = formatCurrency(costPerMinute);
    }
    if (participantCountEl) participantCountEl.textContent = participants;

    // Actualizează starea
    state.participantCount = participants;

    // Actualizează culorile în funcție de cost
    updateCostIndicators(cost.total);
  }

  // Actualizează indicatorii de cost
  function updateCostIndicators(totalCost) {
    const totalCostEl = document.getElementById('mco-total-cost');
    if (!totalCostEl) return;

    totalCostEl.classList.remove('warning', 'danger');
    
    if (totalCost > 500) {
      totalCostEl.classList.add('danger');
    } else if (totalCost > 100) {
      totalCostEl.classList.add('warning');
    }
  }

  // Toggle minimize
  function toggleMinimize() {
    if (!state.overlayElement) return;
    
    state.isMinimized = !state.isMinimized;
    state.overlayElement.classList.toggle('minimized', state.isMinimized);
  }

  // Închide overlay-ul (dar nu oprește tracking)
  function closeOverlay() {
    if (!state.overlayElement) return;
    state.overlayElement.classList.add('hidden');
  }

  // Pornește tracker-ul
  function startTracking() {
    if (state.isActive) return;

    state.isActive = true;
    state.startTime = Date.now();
    state.platform = detectPlatform();

    if (!state.platform) {
      console.log('No supported platform detected');
      return;
    }

    createOverlay();
    
    // Actualizează imediat
    updateOverlay();
    
    // Actualizează la fiecare secundă
    state.timerInterval = setInterval(updateOverlay, 1000);

    console.log(`Meeting Cost Calculator started for ${state.platform}`);
  }

  // Oprește tracker-ul și salvează datele
  function stopTracking() {
    if (!state.isActive) return;

    clearInterval(state.timerInterval);
    state.isActive = false;

    // Salvează întâlnirea
    if (state.startTime) {
      const duration = Date.now() - state.startTime;
      const cost = calculateCost(duration, state.participantCount);

      chrome.runtime.sendMessage({
        type: 'SAVE_MEETING',
        data: {
          platform: state.platform,
          startTime: new Date(state.startTime).toISOString(),
          endTime: new Date().toISOString(),
          duration: Math.round(duration / 60000), // minute
          participants: state.participantCount,
          totalCost: cost.total,
          costPerParticipant: cost.perParticipant
        }
      });

      console.log('Meeting saved:', {
        platform: state.platform,
        duration: Math.round(duration / 60000),
        cost: cost.total
      });
    }

    // Curăță overlay
    if (state.overlayElement) {
      state.overlayElement.remove();
      state.overlayElement = null;
    }

    // Remove platform class from body
    document.body.classList.remove(`${state.platform}-active`);

    // Reset state
    state.startTime = null;
    state.participantCount = 0;
  }

  // Încarcă setările
  async function loadSettings() {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage({ type: 'GET_SETTINGS' }, (response) => {
        if (response) {
          state.settings = {
            hourlyRate: response.hourlyRate,
            currency: response.currency
          };
        }
        resolve(state.settings);
      });
    });
  }

  // Monitorizează schimbările în DOM pentru participanți
  function setupMutationObserver() {
    const observer = new MutationObserver((mutations) => {
      if (state.isActive && state.overlayElement) {
        // Debounce actualizarea
        clearTimeout(state.observerTimeout);
        state.observerTimeout = setTimeout(() => {
          updateOverlay();
        }, 500);
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style']
    });
  }

  // Detectează când utilizatorul părăsește întâlnirea
  function setupLeaveDetection() {
    // Ascultă pentru click pe butonul de leave
    document.addEventListener('click', (e) => {
      const target = e.target.closest('button');
      if (!target) return;

      const ariaLabel = target.getAttribute('aria-label') || '';
      const textContent = target.textContent || '';
      
      if (ariaLabel.toLowerCase().includes('leave') || 
          textContent.toLowerCase().includes('leave') ||
          target.dataset.tid === 'call-control-end-button') {
        
        // Utilizatorul încearcă să părăsească întâlnirea
        setTimeout(() => {
          stopTracking();
        }, 2000);
      }
    }, true);

    // Detectează navigarea away din pagină
    window.addEventListener('beforeunload', () => {
      if (state.isActive) {
        stopTracking();
      }
    });
  }

  // Verifică dacă suntem într-o întâlnire activă
  function checkIfInMeeting() {
    const platform = detectPlatform();
    if (!platform) return false;

    // Verifică elemente specifice care indică o întâlnire activă
    const config = PLATFORM_CONFIG[platform];
    
    // Caută butonul de leave (indică o întâlnire activă)
    const leaveButton = document.querySelector(config.selectors.meetingEnd);
    
    return !!leaveButton;
  }

  // Inițializare
  async function init() {
    console.log('Meeting Cost Calculator initializing...');

    await loadSettings();
    setupMutationObserver();
    setupLeaveDetection();

    // Verifică periodic dacă suntem într-o întâlnire
    setInterval(() => {
      const platform = detectPlatform();
      if (platform && !state.isActive) {
        if (checkIfInMeeting()) {
          startTracking();
        }
      }
    }, 2000);

    // Verificare inițială
    setTimeout(() => {
      if (checkIfInMeeting()) {
        startTracking();
      }
    }, 1000);
  }

  // Pornește când DOM este gata
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Expune funcții globale pentru debugging
  window.MeetingCostCalculator = {
    start: startTracking,
    stop: stopTracking,
    getState: () => state
  };
})();
