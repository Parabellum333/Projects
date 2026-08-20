/**
 * Salvează meeting-ul în storage
 */
export async function saveMeeting(meeting) {
  const meetings = await getMeetings();
  meetings.unshift(meeting); // Adaugă la începutul listei
  
  // Limităm la ultimele 100 meeting-uri
  if (meetings.length > 100) {
    meetings.pop();
  }
  
  await chrome.storage.local.set({ meetings });
}

/**
 * Obține toate meeting-urile din storage
 */
export async function getMeetings() {
  return new Promise((resolve) => {
    chrome.storage.local.get(['meetings'], (result) => {
      resolve(result.meetings || []);
    });
  });
}

/**
 * Obține un meeting după ID
 */
export async function getMeetingById(meetingId) {
  const meetings = await getMeetings();
  return meetings.find(m => m.id === meetingId);
}

/**
 * Șterge un meeting după ID
 */
export async function deleteMeeting(meetingId) {
  const meetings = await getMeetings();
  const updatedMeetings = meetings.filter(m => m.id !== meetingId);
  await chrome.storage.local.set({ meetings: updatedMeetings });
  
  // Șterge și audio-ul asociat
  await chrome.storage.local.remove(`audio_${meetingId}`);
}

/**
 * Exportă meeting-ul ca fișier JSON
 */
export async function exportMeeting(meetingId) {
  const meeting = await getMeetingById(meetingId);
  if (!meeting) return null;
  
  // Obține audio-ul
  const audioData = await new Promise((resolve) => {
    chrome.storage.local.get([`audio_${meetingId}`], (result) => {
      resolve(result[`audio_${meetingId}`] || null);
    });
  });
  
  return {
    ...meeting,
    audioBase64: audioData
  };
}

/**
 * Descarcă meeting-ul ca fișier
 */
export function downloadMeeting(meeting) {
  const blob = new Blob([JSON.stringify(meeting, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `meeting_${meeting.id}_${meeting.platform}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
