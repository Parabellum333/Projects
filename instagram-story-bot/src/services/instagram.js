const axios = require('axios');

class InstagramService {
  constructor(accessToken, businessAccountId) {
    this.accessToken = accessToken;
    this.businessAccountId = businessAccountId;
    this.baseURL = 'https://graph.facebook.com/v18.0';
  }

  // Get story mentions from Instagram Graph API
  async getStoryMentions() {
    try {
      const response = await axios.get(`${this.baseURL}/${this.businessAccountId}/stories`, {
        params: {
          fields: 'id,media_url,permalink,timestamp,story_mentions',
          access_token: this.accessToken
        }
      });

      return response.data.data || [];
    } catch (error) {
      console.error('Error fetching story mentions:', error.response?.data || error.message);
      throw error;
    }
  }

  // Get story replies (messages in response to stories)
  async getStoryReplies() {
    try {
      const response = await axios.get(`${this.baseURL}/${this.businessAccountId}/conversations`, {
        params: {
          fields: 'messages{from,message,created_time,story}',
          access_token: this.accessToken
        }
      });

      const conversations = response.data.data || [];
      const storyReplies = [];

      for (const conversation of conversations) {
        if (conversation.messages && conversation.messages.data) {
          for (const message of conversation.messages.data) {
            if (message.story && message.story.id) {
              storyReplies.push({
                conversationId: conversation.id,
                messageId: message.id,
                from: message.from,
                message: message.message,
                storyId: message.story.id,
                createdAt: message.created_time
              });
            }
          }
        }
      }

      return storyReplies;
    } catch (error) {
      console.error('Error fetching story replies:', error.response?.data || error.message);
      throw error;
    }
  }

  // Send a message to a user
  async sendMessage(recipientId, message) {
    try {
      const response = await axios.post(
        `${this.baseURL}/${this.businessAccountId}/messages`,
        {
          recipient: { id: recipientId },
          message: { text: message },
          messaging_type: 'RESPONSE'
        },
        {
          params: { access_token: this.accessToken }
        }
      );

      return response.data;
    } catch (error) {
      console.error('Error sending message:', error.response?.data || error.message);
      throw error;
    }
  }

  // Get user profile information
  async getUserProfile(userId) {
    try {
      const response = await axios.get(`${this.baseURL}/${userId}`, {
        params: {
          fields: 'username,name,profile_pic',
          access_token: this.accessToken
        }
      });

      return response.data;
    } catch (error) {
      console.error('Error fetching user profile:', error.response?.data || error.message);
      throw error;
    }
  }

  // Verify webhook subscription
  static verifyWebhook(mode, token, verifyToken) {
    return mode === 'subscribe' && token === verifyToken;
  }

  // Process incoming webhook notification
  static async processWebhookNotification(body, instagramService, databaseService) {
    const results = {
      mentions: [],
      replies: [],
      errors: []
    };

    try {
      // Handle story mention notifications
      if (body.entry) {
        for (const entry of body.entry) {
          if (entry.changes) {
            for (const change of entry.changes) {
              if (change.field === 'stories') {
                // Process story mention
                const mentionData = change.value;
                results.mentions.push(mentionData);
                
                // Save to database
                if (mentionData.from && mentionData.from.username) {
                  databaseService.saveInteraction({
                    instagramUserId: mentionData.from.id,
                    username: mentionData.from.username,
                    interactionType: 'mention',
                    storyId: mentionData.media_id
                  });
                  
                  const today = new Date().toISOString().split('T')[0];
                  databaseService.updateDailyStats(today, 'mention');
                }
              }
              
              if (change.field === 'messages') {
                // Process message (potential story reply)
                const messageData = change.value;
                if (messageData.story) {
                  results.replies.push(messageData);
                  
                  // Save to database
                  if (messageData.from && messageData.from.username) {
                    databaseService.saveInteraction({
                      instagramUserId: messageData.from.id,
                      username: messageData.from.username,
                      interactionType: 'reply',
                      storyId: messageData.story.id,
                      message: messageData.text
                    });
                    
                    const today = new Date().toISOString().split('T')[0];
                    databaseService.updateDailyStats(today, 'reply');
                  }
                }
              }
            }
          }
        }
      }
    } catch (error) {
      console.error('Error processing webhook:', error);
      results.errors.push(error.message);
    }

    return results;
  }
}

module.exports = InstagramService;
