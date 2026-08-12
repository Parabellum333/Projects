// Background service worker pentru Meeting Cost Calculator

// Inițializare storage la instalare
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    // Setări implicite
    chrome.storage.local.set({
      hourlyRate: 50, // salariu orar implicit în USD/EUR
      annualSalary: 104000, // salariu anual implicit
      currency: 'USD',
      meetingHistory: [],
      settings: {
        showSeconds: true,
        autoStart: true,
        exportFormat: 'csv'
      }
    });
  }
});

// Ascultă mesajele de la content script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'SAVE_MEETING') {
    saveMeetingData(message.data);
  } else if (message.type === 'GET_SETTINGS') {
    getSettings(sendResponse);
    return true; // Pentru răspuns asincron
  } else if (message.type === 'UPDATE_SETTINGS') {
    updateSettings(message.data);
  } else if (message.type === 'GET_HISTORY') {
    getMeetingHistory(sendResponse);
    return true;
  } else if (message.type === 'EXPORT_HISTORY') {
    exportHistory(message.format, sendResponse);
    return true;
  }
});

// Salvează datele întâlnirii în storage
async function saveMeetingData(data) {
  try {
    const result = await chrome.storage.local.get(['meetingHistory']);
    const history = result.meetingHistory || [];
    
    const meetingRecord = {
      id: Date.now(),
      platform: data.platform,
      startTime: data.startTime,
      endTime: data.endTime,
      duration: data.duration,
      participants: data.participants,
      totalCost: data.totalCost,
      costPerParticipant: data.costPerParticipant,
      timestamp: new Date().toISOString()
    };
    
    history.push(meetingRecord);
    await chrome.storage.local.set({ meetingHistory: history });
    
    console.log('Meeting saved:', meetingRecord);
  } catch (error) {
    console.error('Error saving meeting:', error);
  }
}

// Obține setările curente
async function getSettings(callback) {
  try {
    const result = await chrome.storage.local.get([
      'hourlyRate',
      'annualSalary',
      'currency',
      'settings'
    ]);
    callback({
      hourlyRate: result.hourlyRate || 50,
      annualSalary: result.annualSalary || 104000,
      currency: result.currency || 'USD',
      settings: result.settings || {}
    });
  } catch (error) {
    console.error('Error getting settings:', error);
    callback({ hourlyRate: 50, annualSalary: 104000, currency: 'USD', settings: {} });
  }
}

// Actualizează setările
async function updateSettings(newSettings) {
  try {
    await chrome.storage.local.set(newSettings);
    console.log('Settings updated:', newSettings);
  } catch (error) {
    console.error('Error updating settings:', error);
  }
}

// Obține istoricul întâlnirilor
async function getMeetingHistory(callback) {
  try {
    const result = await chrome.storage.local.get(['meetingHistory']);
    callback(result.meetingHistory || []);
  } catch (error) {
    console.error('Error getting history:', error);
    callback([]);
  }
}

// Exportă istoricul în format CSV sau JSON
async function exportHistory(format, callback) {
  try {
    const result = await chrome.storage.local.get(['meetingHistory']);
    const history = result.meetingHistory || [];
    
    if (format === 'json') {
      callback(JSON.stringify(history, null, 2));
    } else {
      // Format CSV
      const headers = ['ID,Platform,Start Time,End Time,Duration (min),Participants,Total Cost,Cost/Participant,Date'];
      const rows = history.map(m => 
        `${m.id},${m.platform},${m.startTime},${m.endTime},${m.duration},${m.participants},${m.totalCost.toFixed(2)},${m.costPerParticipant.toFixed(2)},${m.timestamp}`
      );
      callback([headers, ...rows].join('\n'));
    }
  } catch (error) {
    console.error('Error exporting history:', error);
    callback('');
  }
}

// Curăță istoricul vechi (opțional, rulează periodic)
chrome.alarms?.onAlarm.addListener((alarm) => {
  if (alarm.name === 'cleanupOldMeetings') {
    cleanupOldMeetings();
  }
});

// Setează alarmă pentru curățare săptămânală
chrome.alarms?.create('cleanupOldMeetings', {
  periodInMinutes: 7 * 24 * 60 // O dată pe săptămână
});

async function cleanupOldMeetings() {
  try {
    const result = await chrome.storage.local.get(['meetingHistory']);
    const history = result.meetingHistory || [];
    
    // Păstrează doar întâlnirile din ultimele 90 de zile
    const ninetyDaysAgo = Date.now() - (90 * 24 * 60 * 60 * 1000);
    const filteredHistory = history.filter(m => m.id > ninetyDaysAgo);
    
    if (filteredHistory.length !== history.length) {
      await chrome.storage.local.set({ meetingHistory: filteredHistory });
      console.log(`Cleaned up ${history.length - filteredHistory.length} old meetings`);
    }
  } catch (error) {
    console.error('Error cleaning up meetings:', error);
  }
}
