const { google } = require('googleapis');
require('dotenv').config();

class YouTubeService {
  constructor(accessToken) {
    this.oauth2Client = new google.auth.OAuth2(
      process.env.YOUTUBE_CLIENT_ID,
      process.env.YOUTUBE_CLIENT_SECRET,
      process.env.YOUTUBE_REDIRECT_URI
    );
    this.oauth2Client.setCredentials({ access_token: accessToken });
    this.youtube = google.youtube({ version: 'v3', auth: this.oauth2Client });
    this.youtubeMembership = google.youtubeMembership({ version: 'v1', auth: this.oauth2Client });
  }

  // Get channel members
  async getChannelMembers(pageToken = null) {
    try {
      const response = await this.youtubeMembership.levelmemberships.list({
        part: 'snippet',
        channelId: await this.getChannelId(),
        pageToken: pageToken
      });

      return response.data;
    } catch (error) {
      console.error('Error fetching members:', error.message);
      throw error;
    }
  }

  // Get channel ID
  async getChannelId() {
    try {
      const response = await this.youtube.channels.list({
        part: 'id',
        mine: true
      });
      
      if (response.data.items && response.data.items.length > 0) {
        return response.data.items[0].id;
      }
      throw new Error('No channel found');
    } catch (error) {
      console.error('Error getting channel ID:', error.message);
      throw error;
    }
  }

  // Get member details
  async getMemberDetails(memberId) {
    try {
      const response = await this.youtube.memberships.get({
        part: 'snippet',
        memberId: memberId
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching member details:', error.message);
      throw error;
    }
  }

  // Get channel statistics
  async getChannelStats() {
    try {
      const channelId = await this.getChannelId();
      const response = await this.youtube.channels.list({
        part: 'statistics,snippet',
        id: channelId
      });
      return response.data.items[0];
    } catch (error) {
      console.error('Error fetching channel stats:', error.message);
      throw error;
    }
  }

  // Send welcome message via community post or comment
  async sendWelcomeMessage(memberName, memberId) {
    // Note: YouTube API doesn't support direct messaging
    // This would typically be implemented via email or external platform
    console.log(`Welcome message prepared for ${memberName}`);
    return { success: true, message: 'Welcome message logged' };
  }
}

module.exports = YouTubeService;
