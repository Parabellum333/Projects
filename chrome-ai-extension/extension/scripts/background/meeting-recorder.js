// Meeting Recorder Module

export function setupMeetingRecorder() {
  console.log('Meeting recorder initialized');
}

export async function startRecording(meetingInfo) {
  return chrome.runtime.sendMessage({
    action: 'startMeeting',
    ...meetingInfo
  });
}

export async function stopRecording(meetingId) {
  return chrome.runtime.sendMessage({
    action: 'stopMeeting',
    meetingId
  });
}
