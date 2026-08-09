/**
 * Detectează platforma de meeting bazat pe URL
 */
export function detectPlatform(url) {
  if (!url) return null;

  if (url.includes('zoom.us')) {
    return 'zoom';
  } else if (url.includes('meet.google.com')) {
    return 'google-meet';
  } else if (url.includes('teams.microsoft.com') || url.includes('microsoft.com') && url.includes('meet')) {
    return 'teams';
  }

  return null;
}

/**
 * Obține informații despre meeting din platformă
 */
export async function getMeetingInfo(platform, tab) {
  try {
    const response = await chrome.tabs.sendMessage(tab.id, {
      action: 'getMeetingInfo',
      platform
    });
    return response;
  } catch (error) {
    console.warn('Nu s-au putut obține informații despre meeting:', error);
    return null;
  }
}
