import { detectPlatform, startRecording, stopRecording } from './utils/recorder.js';
import { transcribeAudio } from './utils/openai.js';
import { generateSummary } from './utils/openai.js';
import { saveMeeting, getMeetings } from './utils/storage.js';

let isRecording = false;
let mediaRecorder = null;
let audioChunks = [];
let currentMeeting = null;

// Detectare platformă la încărcare
chrome.runtime.onInstalled.addListener(() => {
  console.log('Meeting Recorder Extension installed');
});

// Mesaje de la content script sau popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  handleMessage(request, sender, sendResponse);
  return true; // Pentru răspuns asincron
});

async function handleMessage(request, sender, sendResponse) {
  try {
    switch (request.action) {
      case 'detectPlatform':
        const platform = await detectPlatform();
        sendResponse({ success: true, platform });
        break;

      case 'startRecording':
        const result = await startRecordingSession();
        sendResponse(result);
        break;

      case 'stopRecording':
        const stopResult = await stopRecordingSession();
        sendResponse(stopResult);
        break;

      case 'getMeetings':
        const meetings = await getMeetings();
        sendResponse({ success: true, meetings });
        break;

      case 'deleteMeeting':
        await deleteMeeting(request.meetingId);
        sendResponse({ success: true });
        break;

      default:
        sendResponse({ success: false, error: 'Acțiune necunoscută' });
    }
  } catch (error) {
    console.error('Error handling message:', error);
    sendResponse({ success: false, error: error.message });
  }
}

async function startRecordingSession() {
  if (isRecording) {
    return { success: false, error: 'Înregistrarea este deja activă' };
  }

  try {
    // Obține tab-ul activ
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    // Detectează platforma
    const platform = await detectPlatform(tab.url);
    
    if (!platform) {
      return { success: false, error: 'Nu a fost detectată o platformă suportată' };
    }

    // Trimite mesaj către content script pentru a începe înregistrarea
    const response = await chrome.tabs.sendMessage(tab.id, { 
      action: 'startCapture' 
    });

    if (!response.success) {
      return response;
    }

    isRecording = true;
    audioChunks = [];
    
    currentMeeting = {
      id: Date.now().toString(),
      platform,
      tabId: tab.id,
      tabTitle: tab.title,
      startTime: new Date().toISOString(),
      status: 'recording'
    };

    // Salvează starea în storage
    await chrome.storage.local.set({ 
      isRecording: true,
      currentMeeting 
    });

    // Notifică userul
    chrome.action.setBadgeText({ text: 'REC' });
    chrome.action.setBadgeBackgroundColor({ color: '#FF0000' });

    return { 
      success: true, 
      meetingId: currentMeeting.id,
      platform 
    };
  } catch (error) {
    console.error('Error starting recording:', error);
    return { success: false, error: error.message };
  }
}

async function stopRecordingSession() {
  if (!isRecording) {
    return { success: false, error: 'Nicio înregistrare activă' };
  }

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    // Oprește capturarea în content script
    const response = await chrome.tabs.sendMessage(tab.id, { 
      action: 'stopCapture' 
    });

    if (!response.success || !response.audioBlob) {
      throw new Error('Eroare la oprirea înregistrării');
    }

    // Convertește blob în ArrayBuffer pentru procesare
    const audioArrayBuffer = await response.audioBlob.arrayBuffer();
    
    // Salvează audio local
    const audioFileName = `meeting_${currentMeeting.id}.webm`;
    await saveAudioFile(currentMeeting.id, audioArrayBuffer);

    // Transcrie audio folosind Whisper
    const transcription = await transcribeAudio(audioArrayBuffer);

    // Generează rezumat cu GPT
    const summary = await generateSummary(transcription);

    // Actualizează meeting-ul cu datele complete
    currentMeeting.endTime = new Date().toISOString();
    currentMeeting.status = 'completed';
    currentMeeting.transcription = transcription;
    currentMeeting.summary = summary;
    currentMeeting.audioFile = audioFileName;

    // Salvează în storage
    await saveMeeting(currentMeeting);

    // Curăță starea
    isRecording = false;
    audioChunks = [];
    
    await chrome.storage.local.set({ isRecording: false, currentMeeting: null });

    // Resetează badge-ul
    chrome.action.setBadgeText({ text: '' });

    return { 
      success: true, 
      meetingId: currentMeeting.id,
      transcription,
      summary 
    };
  } catch (error) {
    console.error('Error stopping recording:', error);
    isRecording = false;
    await chrome.storage.local.set({ isRecording: false, currentMeeting: null });
    chrome.action.setBadgeText({ text: '' });
    return { success: false, error: error.message };
  }
}

async function saveAudioFile(meetingId, audioData) {
  // Salvăm în storage sub formă de blob URL sau base64
  const base64Audio = arrayBufferToBase64(audioData);
  await chrome.storage.local.set({ 
    [`audio_${meetingId}`]: base64Audio 
  });
}

function arrayBufferToBase64(buffer) {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

async function deleteMeeting(meetingId) {
  const meetings = await getMeetings();
  const updatedMeetings = meetings.filter(m => m.id !== meetingId);
  await chrome.storage.local.set({ meetings: updatedMeetings });
  
  // Șterge și audio-ul asociat
  await chrome.storage.local.remove(`audio_${meetingId}`);
}
