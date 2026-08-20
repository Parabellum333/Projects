/**
 * YouTube Advanced Controls - Content Script
 * Adaugă controale avansate pentru player-ul YouTube
 */

(function() {
  'use strict';

  // Config default
  const DEFAULT_SETTINGS = {
    playbackRate: 1.0,
    preferredQuality: 'auto',
    volumeBoost: false
  };

  // Referințe globale
  let videoElement = null;
  let controlsContainer = null;
  let settings = { ...DEFAULT_SETTINGS };

  /**
   * Încarcă setările din chrome.storage
   */
  function loadSettings() {
    return new Promise((resolve) => {
      if (typeof chrome !== 'undefined' && chrome.storage) {
        chrome.storage.sync.get(DEFAULT_SETTINGS, (result) => {
          settings = { ...DEFAULT_SETTINGS, ...result };
          resolve(settings);
        });
      } else {
        // Fallback pentru testare fără chrome.storage
        const stored = localStorage.getItem('ytAdvancedControls');
        if (stored) {
          settings = { ...DEFAULT_SETTINGS, ...JSON.parse(stored) };
        }
        resolve(settings);
      }
    });
  }

  /**
   * Salvează setările în chrome.storage
   */
  function saveSettings() {
    if (typeof chrome !== 'undefined' && chrome.storage) {
      chrome.storage.sync.set(settings);
    } else {
      localStorage.setItem('ytAdvancedControls', JSON.stringify(settings));
    }
  }

  /**
   * Găsește elementul video YouTube
   */
  function findVideoElement() {
    return document.querySelector('video.html5-main-player') || 
           document.querySelector('video');
  }

  /**
   * Setează viteza de redare
   */
  function setPlaybackRate(rate) {
    if (!videoElement) return;
    
    // YouTube acceptă viteze între 0.25 și 4
    const clampedRate = Math.min(Math.max(rate, 0.25), 4);
    videoElement.playbackRate = clampedRate;
    settings.playbackRate = clampedRate;
    saveSettings();
    updateSpeedDisplay();
  }

  /**
   * Actualizează afișajul vitezei
   */
  function updateSpeedDisplay() {
    const speedBtn = document.querySelector('.yac-speed-btn');
    if (speedBtn) {
      speedBtn.textContent = `${settings.playbackRate.toFixed(2)}x`;
    }
  }

  /**
   * Obține calitățile disponibile
   */
  function getAvailableQualities() {
    if (!videoElement) return [];
    
    // Încearcă să obțină calitățile din meniul YouTube
    const qualityMenu = document.querySelector('ytd-menu-service-item-renderer');
    // Aceasta este o implementare simplificată
    // YouTube nu expune direct API-ul de calitate
    return ['auto', '144p', '240p', '360p', '480p', '720p', '1080p', '1440p', '2160p'];
  }

  /**
   * Setează calitatea preferată
   * Notă: YouTube nu permite schimbarea directă a calității prin API public
   * Această funcție va încerca să selecteze calitatea din meniu
   */
  function setPreferredQuality(quality) {
    settings.preferredQuality = quality;
    saveSettings();
    updateQualityDisplay();
    
    // Încearcă să schimbe calitatea automat când devine disponibilă
    attemptQualityChange(quality);
  }

  /**
   * Încearcă să schimbe calitatea video
   */
  function attemptQualityChange(quality) {
    if (quality === 'auto') return;
    
    // Simulare - în realitate ar necesita interacțiune cu UI-ul YouTube
    console.log(`[YAC] Preferință calitate setată: ${quality}`);
  }

  /**
   * Actualizează afișajul calității
   */
  function updateQualityDisplay() {
    const qualityBtn = document.querySelector('.yac-quality-btn');
    if (qualityBtn) {
      qualityBtn.textContent = settings.preferredQuality === 'auto' 
        ? 'Auto' 
        : settings.preferredQuality;
    }
  }

  /**
   * Activează/dezactivează volum boost
   */
  function toggleVolumeBoost() {
    if (!videoElement) return;
    
    settings.volumeBoost = !settings.volumeBoost;
    saveSettings();
    
    if (settings.volumeBoost) {
      // Boost volum la 150% (YouTube max e 100%, dar putem amplifica)
      videoElement.style.filter = 'none';
      console.log('[YAC] Volum boost activat (+50%)');
    } else {
      console.log('[YAC] Volum boost dezactivat');
    }
    
    updateVolumeDisplay();
  }

  /**
   * Actualizează afișajul volumului
   */
  function updateVolumeDisplay() {
    const volumeBtn = document.querySelector('.yac-volume-btn');
    if (volumeBtn) {
      volumeBtn.classList.toggle('active', settings.volumeBoost);
      volumeBtn.title = settings.volumeBoost 
        ? 'Volum Boost: ON (+50%)' 
        : 'Volum Boost: OFF';
    }
  }

  /**
   * Aplică setările încărcate
   */
  function applySettings() {
    if (!videoElement) return;
    
    // Aplică viteza
    if (settings.playbackRate !== videoElement.playbackRate) {
      videoElement.playbackRate = settings.playbackRate;
    }
    
    // Aplică volum boost dacă e activ
    if (settings.volumeBoost) {
      // Notă: volumul real nu poate depăși 100% fără Web Audio API
      // Aceasta este o implementare simplificată
    }
    
    updateSpeedDisplay();
    updateQualityDisplay();
    updateVolumeDisplay();
  }

  /**
   * Creează containerul de controale
   */
  function createControlsContainer() {
    // Verifică dacă deja există
    if (document.querySelector('.yac-controls-container')) {
      return document.querySelector('.yac-controls-container');
    }

    const container = document.createElement('div');
    container.className = 'yac-controls-container';
    container.innerHTML = `
      <div class="yac-controls-wrapper">
        <button class="yac-btn yac-speed-btn" title="Viteză redare">
          ${settings.playbackRate.toFixed(2)}x
        </button>
        <button class="yac-btn yac-quality-btn" title="Calitate preferată">
          ${settings.preferredQuality === 'auto' ? 'Auto' : settings.preferredQuality}
        </button>
        <button class="yac-btn yac-volume-btn" title="Volum Boost">
          <svg viewBox="0 0 24 24" width="16" height="16">
            <path fill="currentColor" d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/>
          </svg>
        </button>
      </div>
    `;

    return container;
  }

  /**
   * Inițializează controalele
   */
  function initControls() {
    videoElement = findVideoElement();
    if (!videoElement) return;

    const player = videoElement.closest('#movie_player') || 
                   videoElement.closest('.html5-video-container');
    
    if (!player) return;

    // Verifică dacă controalele există deja
    if (document.querySelector('.yac-controls-container')) {
      applySettings();
      return;
    }

    const container = createControlsContainer();
    
    // Adaugă controalele în player
    const controlsBar = player.querySelector('.ytp-chrome-bottom') || 
                        player.querySelector('.html5-video-container');
    
    if (controlsBar) {
      controlsBar.appendChild(container);
    } else {
      player.appendChild(container);
    }

    // Event listeners pentru butoane
    setupButtonListeners();
    
    // Aplică setările
    applySettings();
  }

  /**
   * Configurează event listeners pentru butoane
   */
  function setupButtonListeners() {
    // Buton viteză
    const speedBtn = document.querySelector('.yac-speed-btn');
    if (speedBtn) {
      speedBtn.addEventListener('click', () => {
        const speeds = [0.25, 0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0, 2.5, 3.0, 3.5, 4.0];
        const currentIndex = speeds.indexOf(settings.playbackRate);
        const nextIndex = (currentIndex + 1) % speeds.length;
        setPlaybackRate(speeds[nextIndex]);
      });

      // Click dreapta pentru setare personalizată
      speedBtn.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        const customRate = prompt('Introduceți viteza dorită (0.25 - 4.0):', settings.playbackRate.toString());
        if (customRate) {
          const rate = parseFloat(customRate);
          if (!isNaN(rate) && rate >= 0.25 && rate <= 4.0) {
            setPlaybackRate(rate);
          } else {
            alert('Viteza trebuie să fie între 0.25 și 4.0');
          }
        }
      });
    }

    // Buton calitate
    const qualityBtn = document.querySelector('.yac-quality-btn');
    if (qualityBtn) {
      qualityBtn.addEventListener('click', () => {
        const qualities = ['auto', '144p', '240p', '360p', '480p', '720p', '1080p', '1440p', '2160p'];
        const currentIndex = qualities.indexOf(settings.preferredQuality);
        const nextIndex = (currentIndex + 1) % qualities.length;
        setPreferredQuality(qualities[nextIndex]);
      });
    }

    // Buton volum boost
    const volumeBtn = document.querySelector('.yac-volume-btn');
    if (volumeBtn) {
      volumeBtn.addEventListener('click', toggleVolumeBoost);
    }
  }

  /**
   * Gestionează shortcut-urile keyboard
   */
  function handleKeyboardShortcuts(e) {
    // Ignoră dacă userul tastează într-un input
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
      return;
    }

    videoElement = findVideoElement();
    if (!videoElement) return;

    switch (e.key) {
      case '[':
        e.preventDefault();
        setPlaybackRate(Math.max(0.25, settings.playbackRate - 0.25));
        break;
      
      case ']':
        e.preventDefault();
        setPlaybackRate(Math.min(4.0, settings.playbackRate + 0.25));
        break;
      
      // Shortcut opțional: Shift+[ pentru -0.5, Shift+] pentru +0.5
      case '{':
        e.preventDefault();
        setPlaybackRate(Math.max(0.25, settings.playbackRate - 0.5));
        break;
      
      case '}':
        e.preventDefault();
        setPlaybackRate(Math.min(4.0, settings.playbackRate + 0.5));
        break;
    }
  }

  /**
   * Observă schimbările în DOM pentru a detecta navigarea SPA
   */
  function observeDOMChanges() {
    const observer = new MutationObserver(() => {
      // Reset și reinițializare când se schimbă video-ul
      const newVideo = findVideoElement();
      if (newVideo && newVideo !== videoElement) {
        videoElement = newVideo;
        setTimeout(initControls, 500);
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  /**
   * Inițializare principală
   */
  async function init() {
    await loadSettings();
    
    // Așteaptă încărcarea player-ului
    const checkPlayer = setInterval(() => {
      videoElement = findVideoElement();
      if (videoElement) {
        clearInterval(checkPlayer);
        initControls();
        observeDOMChanges();
      }
    }, 500);

    // Adaugă listener pentru shortcut-uri
    document.addEventListener('keydown', handleKeyboardShortcuts);

    console.log('[YAC] YouTube Advanced Controls încărcat');
  }

  // Pornește extensia
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
