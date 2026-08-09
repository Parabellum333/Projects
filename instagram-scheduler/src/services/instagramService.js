const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');

class InstagramService {
  constructor() {
    this.baseURL = 'https://graph.facebook.com/v18.0';
    this.accessToken = process.env.INSTAGRAM_ACCESS_TOKEN;
    this.businessAccountId = process.env.INSTAGRAM_BUSINESS_ACCOUNT_ID;
  }

  /**
   * Get Instagram Business Account info
   */
  async getAccountInfo() {
    try {
      const response = await axios.get(`${this.baseURL}/${this.businessAccountId}`, {
        params: {
          fields: 'id,username,profile_picture_url,followers_count,follows_count,media_count',
          access_token: this.accessToken
        }
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching account info:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Create a container for a feed post
   */
  async createMediaContainer(imageUrl, caption = '') {
    try {
      const response = await axios.post(`${this.baseURL}/${this.businessAccountId}/media`, null, {
        params: {
          image_url: imageUrl,
          caption: caption,
          access_token: this.accessToken
        }
      });
      return response.data;
    } catch (error) {
      console.error('Error creating media container:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Create a container for a story
   */
  async createStoryContainer(imageUrl, stickers = []) {
    try {
      // Instagram Stories API supports limited sticker types
      // For simplicity, we'll create a basic story container
      const response = await axios.post(`${this.baseURL}/${this.businessAccountId}/media`, null, {
        params: {
          image_url: imageUrl,
          media_type: 'STORIES',
          access_token: this.accessToken
        }
      });
      return response.data;
    } catch (error) {
      console.error('Error creating story container:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Publish a media container
   */
  async publishMedia(containerId) {
    try {
      const response = await axios.post(`${this.baseURL}/${this.businessAccountId}/media_publish`, null, {
        params: {
          creation_id: containerId,
          access_token: this.accessToken
        }
      });
      return response.data;
    } catch (error) {
      console.error('Error publishing media:', error.response?.data || error.message);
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
          metric: 'impressions,reach,engagement,saved',
          access_token: this.accessToken
        }
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching media insights:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Get recent media from Instagram
   */
  async getRecentMedia(limit = 10) {
    try {
      const response = await axios.get(`${this.baseURL}/${this.businessAccountId}/media`, {
        params: {
          fields: 'id,caption,media_type,media_url,permalink,timestamp,like_count,comments_count',
          limit: limit,
          access_token: this.accessToken
        }
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching recent media:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Schedule and publish a post
   */
  async schedulePost(imageUrl, caption) {
    try {
      // Step 1: Create media container
      const containerData = await this.createMediaContainer(imageUrl, caption);
      
      // Step 2: Wait a bit for container processing (in production, use webhooks)
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      // Step 3: Publish the media
      const publishData = await this.publishMedia(containerData.id);
      
      return {
        success: true,
        mediaId: publishData.id,
        containerId: containerData.id
      };
    } catch (error) {
      console.error('Error scheduling post:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.error?.message || error.message
      };
    }
  }

  /**
   * Schedule and publish a story
   */
  async scheduleStory(imageUrl, stickers = []) {
    try {
      // Step 1: Create story container
      const containerData = await this.createStoryContainer(imageUrl, stickers);
      
      // Step 2: Wait a bit for container processing
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      // Step 3: Publish the story
      const publishData = await this.publishMedia(containerData.id);
      
      return {
        success: true,
        mediaId: publishData.id,
        containerId: containerData.id
      };
    } catch (error) {
      console.error('Error scheduling story:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.error?.message || error.message
      };
    }
  }

  /**
   * Validate access token
   */
  async validateToken() {
    try {
      const response = await axios.get(`${this.baseURL}/me`, {
        params: {
          access_token: this.accessToken
        }
      });
      return response.data;
    } catch (error) {
      console.error('Token validation failed:', error.response?.data || error.message);
      return null;
    }
  }

  /**
   * Refresh long-lived token (should be called periodically)
   */
  async refreshLongLivedToken() {
    try {
      const response = await axios.get(`${this.baseURL}/oauth/access_token`, {
        params: {
          grant_type: 'fb_exchange_token',
          client_id: process.env.INSTAGRAM_APP_ID,
          client_secret: process.env.INSTAGRAM_APP_SECRET,
          fb_exchange_token: this.accessToken
        }
      });
      return response.data;
    } catch (error) {
      console.error('Error refreshing token:', error.response?.data || error.message);
      throw error;
    }
  }
}

module.exports = new InstagramService();
