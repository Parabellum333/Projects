const axios = require('axios');

class InstagramService {
  constructor() {
    this.accessToken = process.env.INSTAGRAM_ACCESS_TOKEN;
    this.businessAccountId = process.env.INSTAGRAM_BUSINESS_ACCOUNT_ID;
    this.baseURL = 'https://graph.facebook.com/v18.0';
  }

  /**
   * Get comments for a specific post
   */
  async getPostComments(postId) {
    try {
      const response = await axios.get(`${this.baseURL}/${postId}/comments`, {
        params: {
          access_token: this.accessToken,
          fields: 'id,from,username,text,created_time,like_count',
          limit: 100
        }
      });

      return response.data.data || [];
    } catch (error) {
      console.error('Error fetching comments:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Get user information
   */
  async getUserInfo(userId) {
    try {
      const response = await axios.get(`${this.baseURL}/${userId}`, {
        params: {
          access_token: this.accessToken,
          fields: 'id,username,name'
        }
      });

      return response.data;
    } catch (error) {
      console.error('Error fetching user info:', error.response?.data || error.message);
      return null;
    }
  }

  /**
   * Send a Direct Message to a user
   */
  async sendDM(recipientId, message) {
    try {
      const response = await axios.post(
        `${this.baseURL}/${this.businessAccountId}/messages`,
        {
          recipient: { id: recipientId },
          message: { text: message }
        },
        {
          params: {
            access_token: this.accessToken
          }
        }
      );

      return response.data;
    } catch (error) {
      console.error('Error sending DM:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Reply to a comment
   */
  async replyToComment(commentId, message) {
    try {
      const response = await axios.post(
        `${this.baseURL}/${commentId}/comments`,
        {
          message: message
        },
        {
          params: {
            access_token: this.accessToken
          }
        }
      );

      return response.data;
    } catch (error) {
      console.error('Error replying to comment:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Get media insights
   */
  async getMediaInsights(mediaId) {
    try {
      const response = await axios.get(`${this.baseURL}/${mediaId}/insights`, {
        params: {
          access_token: this.accessToken,
          metric: 'comments,likes,saved,reach,impressions'
        }
      });

      return response.data.data || [];
    } catch (error) {
      console.error('Error fetching insights:', error.response?.data || error.message);
      return [];
    }
  }
}

module.exports = new InstagramService();
