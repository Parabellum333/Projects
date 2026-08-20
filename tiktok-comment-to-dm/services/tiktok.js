const axios = require('axios');
const config = require('../config');

class TikTokService {
  constructor() {
    this.baseURL = 'https://open.tiktokapis.com/v2';
    this.accessToken = config.tiktok.accessToken;
  }

  /**
   * Get comments for a specific video
   * @param {string} videoId - The ID of the video
   * @param {number} maxResults - Maximum number of comments to fetch
   */
  async getVideoComments(videoId, maxResults = 50) {
    try {
      const response = await axios.get(
        `${this.baseURL}/video/comment/list/`,
        {
          headers: {
            'Authorization': `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json',
          },
          params: {
            video_id: videoId,
            max_results: Math.min(maxResults, 150), // TikTok API limit
          },
        }
      );

      return response.data?.data?.comments || [];
    } catch (error) {
      console.error('Error fetching TikTok comments:', error.response?.data || error.message);
      throw new Error(`Failed to fetch comments: ${error.message}`);
    }
  }

  /**
   * Send a direct message to a user
   * Note: TikTok API DM functionality requires special permissions
   * This is a placeholder implementation
   * @param {string} userId - The TikTok user ID
   * @param {string} message - The message to send
   */
  async sendDirectMessage(userId, message) {
    try {
      // TikTok's public API has limited DM capabilities
      // This would typically require business API access or alternative methods
      
      // Placeholder for actual implementation
      console.log(`Sending DM to user ${userId}: ${message}`);
      
      // In a real implementation, you would use TikTok's conversation API
      // if you have the necessary permissions
      const response = await axios.post(
        `${this.baseURL}/conversation/message/send/`,
        {
          receiver_id: userId,
          text: message,
        },
        {
          headers: {
            'Authorization': `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json',
          },
        }
      );

      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      console.error('Error sending TikTok DM:', error.response?.data || error.message);
      
      // For demo/testing purposes, simulate success
      // Remove this in production
      if (config.server.nodeEnv === 'development') {
        console.log('[DEV MODE] Simulating successful DM send');
        return {
          success: true,
          data: { message_id: 'demo_' + Date.now() },
        };
      }
      
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Get user information by ID
   * @param {string} userId - The TikTok user ID
   */
  async getUserInfo(userId) {
    try {
      const response = await axios.get(
        `${this.baseURL}/user/info/`,
        {
          headers: {
            'Authorization': `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json',
          },
          params: {
            user_ids: [userId],
          },
        }
      );

      return response.data?.data?.users?.[0] || null;
    } catch (error) {
      console.error('Error fetching TikTok user info:', error.response?.data || error.message);
      return null;
    }
  }

  /**
   * Validate access token
   */
  async validateToken() {
    try {
      const response = await axios.get(
        `${this.baseURL}/oauth/tokeninfo`,
        {
          headers: {
            'Authorization': `Bearer ${this.accessToken}`,
          },
        }
      );
      return response.data?.active === true;
    } catch (error) {
      console.error('Token validation failed:', error.message);
      return false;
    }
  }
}

module.exports = new TikTokService();
