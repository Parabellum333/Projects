/**
 * Content Script pentru Meeting Recorder
 * Gestionează capturarea audio și detectarea UI pentru platforme
 */

let mediaRecorder = null;
let audioChunks = [];
let isRecording = false;
let audioContext = null;
let mediaStreamSource = null;
let destination = null;

// Ascultă mesaje de la background script
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  handleMessage(request, sender, sendResponse);
  return true; // Pentru răspuns asincron
});

async function handleMessage(request, sender, sendResponse) {
  try {
    switch (request.action) {
      case 'startCapture':
        const startResult = await startAudioCapture();
        sendResponse(startResult);
        break;

      case 'stopCapture':
        const stopResult = await stopAudioCapture();
        sendResponse(stopResult);
        break;

      case 'getMeetingInfo':
        const meetingInfo = await getMeetingInfo(request.platform);
        sendResponse(meetingInfo);
        break;

      default:
        sendResponse({ success: false, error: 'Acțiune necunoscută' });
    }
  } catch (error) {
    console.error('Error in content script:', error);
    sendResponse({ success: false, error: error.message });
  }
}

/**
 * Începe capturarea audio folosind MediaRecorder API
 */
async function startAudioCapture() {
  if (isRecording) {
    return { success: false, error: 'Înregistrarea este deja activă' };
  }

  try {
    // Cere permisiunea pentru audio
    const stream = await navigator.mediaDevices.getDisplayMedia({
      video: false,
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        sampleRate: 44100
      }
    });

    // Filtrăm doar track-urile audio
    const audioTracks = stream.getAudioTracks();
    
    if (audioTracks.length === 0) {
      throw new Error('Nu s-a detectat niciun flux audio. Asigură-te că partajezi audio-ul sistemului.');
    }

    // Creează un nou stream doar cu audio
    const audioStream = new MediaStream(audioTracks);

    // Inițializează MediaRecorder
    const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') 
      ? 'audio/webm;codecs=opus' 
      : 'audio/webm';

    mediaRecorder = new MediaRecorder(audioStream, {
      mimeType,
      audioBitsPerSecond: 128000
    });

    audioChunks = [];

    mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        audioChunks.push(event.data);
      }
    };

    mediaRecorder.onstop = () => {
      console.log('Înregistrare oprită, chunks:', audioChunks.length);
    };

    // Începe înregistrarea
    mediaRecorder.start(1000); // Colectează date la fiecare secundă

    isRecording = true;

    // Stochează stream-ul pentru oprire ulterioară
    window.recordingStream = stream;

    console.log('Înregistrare audio începută');

    return { 
      success: true, 
      message: 'Înregistrare începută cu succes' 
    };
  } catch (error) {
    console.error('Eroare la pornirea înregistrării:', error);
    return { 
      success: false, 
      error: `Nu s-a putut începe înregistrarea: ${error.message}. Asigură-te că ai permis accesul la audio.` 
    };
  }
}

/**
 * Oprește capturarea audio
 */
async function stopAudioCapture() {
  if (!isRecording || !mediaRecorder) {
    return { success: false, error: 'Nicio înregistrare activă' };
  }

  return new Promise((resolve) => {
    mediaRecorder.onstop = async () => {
      // Creează blob din chunks
      const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });

      // Oprește toate track-urile
      if (window.recordingStream) {
        window.recordingStream.getTracks().forEach(track => track.stop());
        window.recordingStream = null;
      }

      isRecording = false;
      mediaRecorder = null;

      console.log('Înregistrare oprită, blob size:', audioBlob.size);

      resolve({ 
        success: true, 
        audioBlob,
        message: 'Înregistrare oprită cu succes' 
      });
    };

    mediaRecorder.stop();
  });
}

/**
 * Obține informații despre meeting din platformă
 */
async function getMeetingInfo(platform) {
  try {
    switch (platform) {
      case 'zoom':
        return getZoomMeetingInfo();
      case 'google-meet':
        return getGoogleMeetInfo();
      case 'teams':
        return getTeamsMeetingInfo();
      default:
        return null;
    }
  } catch (error) {
    console.warn('Eroare la obținerea informațiilor meeting:', error);
    return null;
  }
}

/**
 * Extrage informații din Zoom
 */
function getZoomMeetingInfo() {
  const titleElement = document.querySelector('[data-testid="meeting-title"]');
  const participantsElement = document.querySelector('[aria-label*="participant"]');
  
  return {
    title: titleElement?.textContent?.trim() || 'Meeting Zoom',
    participants: participantsElement?.textContent || 'Necunoscut'
  };
}

/**
 * Extrage informații din Google Meet
 */
function getGoogleMeetInfo() {
  const titleElement = document.querySelector('[data-meeting-title]');
  
  return {
    title: titleElement?.textContent?.trim() || document.title,
    url: window.location.href
  };
}

/**
 * Extrage informații din Microsoft Teams
 */
function getTeamsMeetingInfo() {
  const titleElement = document.querySelector('[class*="meeting-title"]');
  
  return {
    title: titleElement?.textContent?.trim() || document.title,
    url: window.location.href
  };
}

/**
 * Adaugă indicator vizual de înregistrare în pagină
 */
export function addRecordingIndicator() {
  const indicator = document.createElement('div');
  indicator.id = 'meeting-recorder-indicator';
  indicator.innerHTML = `
    <div style="
      position: fixed;
      top: 20px;
      right: 20px;
      background: #ff4444;
      color: white;
      padding: 10px 20px;
      border-radius: 8px;
      font-family: Arial, sans-serif;
      font-weight: bold;
      z-index: 999999;
      display: flex;
      align-items: center;
      gap: 8px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
    ">
      <span style="
        width: 12px;
        height: 12px;
        background: white;
        border-radius: 50%;
        animation: pulse 1s infinite;
      "></span>
      Înregistrare în curs...
    </div>
    <style>
      @keyframes pulse {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.3; }
      }
    </style>
  `;
  document.body.appendChild(indicator);
}

/**
 * Elimină indicatorul de înregistrare
 */
export function removeRecordingIndicator() {
  const indicator = document.getElementById('meeting-recorder-indicator');
  if (indicator) {
    indicator.remove();
  }
}

// Monitorizează starea de înregistrare
let previousRecordingState = false;

setInterval(async () => {
  const result = await chrome.storage.local.get(['isRecording']);
  const isRecording = result.isRecording || false;

  if (isRecording && !previousRecordingState) {
    addRecordingIndicator();
  } else if (!isRecording && previousRecordingState) {
    removeRecordingIndicator();
  }

  previousRecordingState = isRecording;
}, 1000);
