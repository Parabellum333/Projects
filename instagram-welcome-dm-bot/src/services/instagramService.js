const axios = require('axios');

class InstagramService {
  constructor() {
    this.accessToken = process.env.INSTAGRAM_ACCESS_TOKEN;
    this.businessAccountId = process.env.INSTAGRAM_BUSINESS_ACCOUNT_ID;
    this.baseURL = 'https://graph.facebook.com/v18.0';
  }

  // Get followers list
  async getFollowers() {
    try {
      const response = await axios.get(`${this.baseURL}/${this.businessAccountId}/followers`, {
        params: {
          access_token: this.accessToken,
          fields: 'id,username'
        }
      });
      return response.data.data || [];
    } catch (error) {
      console.error('Error fetching followers:', error.response?.data || error.message);
      throw error;
    }
  }

  // Send DM to a follower
  async sendDM(recipientId, message) {
    try {
      const response = await axios.post(`${this.baseURL}/${this.businessAccountId}/messages`, {
        recipient: {
          id: recipientId
        },
        message: {
          text: message
        },
        messaging_type: 'MESSAGE_TAG',
        tag: 'ACCOUNT_UPDATE'
      }, {
        params: {
          access_token: this.accessToken
        }
      });
      return response.data;
    } catch (error) {
      console.error('Error sending DM:', error.response?.data || error.message);
      throw error;
    }
  }

  // Get conversation details (to track opens/clicks if available)
  async getConversations() {
    try {
      const response = await axios.get(`${this.baseURL}/${this.businessAccountId}/conversations`, {
        params: {
          access_token: this.accessToken,
          fields: 'id,messages{from,message,created_time}'
        }
      });
      return response.data.data || [];
    } catch (error) {
      console.error('Error fetching conversations:', error.response?.data || error.message);
      throw error;
    }
  }

  // Validate message template
  validateMessage(message) {
    if (!message || message.trim().length === 0) {
      throw new Error('Message cannot be empty');
    }
    if (message.length > 1000) {
      throw new Error('Message exceeds maximum length of 1000 characters');
    }
    return true;
  }
}

module.exports = new InstagramService();
