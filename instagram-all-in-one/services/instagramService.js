require('dotenv').config();
const axios = require('axios');

const INSTAGRAM_API_VERSION = 'v18.0';
const INSTAGRAM_BASE_URL = `https://graph.instagram.com/${INSTAGRAM_API_VERSION}`;

class InstagramService {
  constructor(accessToken) {
    this.accessToken = accessToken;
    this.baseURL = INSTAGRAM_BASE_URL;
  }

  // Get user profile information
  async getUserProfile(userId) {
    try {
      const response = await axios.get(`${this.baseURL}/${userId}`, {
        params: {
          fields: 'id,username,account_type,name,profile_picture_url,biography,followers_count,follows_count,media_count,website',
          access_token: this.accessToken
        }
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching user profile:', error.response?.data || error.message);
      throw error;
    }
  }

  // Get user media (posts)
  async getUserMedia(userId, limit = 25) {
    try {
      const response = await axios.get(`${this.baseURL}/${userId}/media`, {
        params: {
          fields: 'id,caption,media_type,media_url,permalink,thumbnail_url,timestamp,like_count,comments_count',
          limit: limit,
          access_token: this.accessToken
        }
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching user media:', error.response?.data || error.message);
      throw error;
    }
  }

  // Get media insights
  async getMediaInsights(mediaId) {
    try {
      const response = await axios.get(`${this.baseURL}/${mediaId}/insights`, {
        params: {
          metric: 'impressions,reach,engagement,saved,video_views,likes,comments',
          access_token: this.accessToken
        }
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching media insights:', error.response?.data || error.message);
      throw error;
    }
  }

  // Get account insights
  async getAccountInsights(userId, metrics, period = 'day') {
    try {
      const response = await axios.get(`${this.baseURL}/${userId}/insights`, {
        params: {
          metric: metrics.join(','),
          period: period,
          access_token: this.accessToken
        }
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching account insights:', error.response?.data || error.message);
      throw error;
    }
  }

  // Create a container for media publishing
  async createMediaContainer(userId, caption, mediaUrls, mediaType = 'IMAGE') {
    try {
      let params = {
        caption: caption,
        access_token: this.accessToken
      };

      if (mediaType === 'CAROUSEL') {
        params.media_type = 'CAROUSEL';
        params.children = JSON.stringify(mediaUrls.map(url => ({ image_url: url })));
      } else if (mediaType === 'VIDEO' || mediaType === 'REEL') {
        params.media_type = 'REELS';
        params.video_url = mediaUrls[0];
      } else {
        params.image_url = mediaUrls[0];
      }

      const response = await axios.post(`${this.baseURL}/${userId}/media`, null, {
        params: params
      });
      return response.data;
    } catch (error) {
      console.error('Error creating media container:', error.response?.data || error.message);
      throw error;
    }
  }

  // Publish media container
  async publishMediaContainer(userId, containerId) {
    try {
      const response = await axios.post(`${this.baseURL}/${userId}/media_publish`, null, {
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

  // Create and publish story
  async createStory(userId, mediaUrl, mediaType = 'IMAGE') {
    try {
      const params = {
        image_url: mediaUrl,
        access_token: this.accessToken
      };

      if (mediaType === 'VIDEO') {
        params.media_type = 'STORIES';
        params.video_url = mediaUrl;
      }

      const response = await axios.post(`${this.baseURL}/${userId}/media`, null, {
        params: params
      });
      return response.data;
    } catch (error) {
      console.error('Error creating story:', error.response?.data || error.message);
      throw error;
    }
  }

  // Send direct message
  async sendDirectMessage(recipientId, message, mediaUrl = null) {
    try {
      // Note: Instagram Graph API has limited DM capabilities
      // This typically requires Instagram Basic Display API or Messenger API
      const payload = {
        recipient: { id: recipientId },
        message: { text: message }
      };

      if (mediaUrl) {
        payload.message.attachment = { type: 'image', payload: { url: mediaUrl } };
      }

      const response = await axios.post(
        `https://graph.facebook.com/${INSTAGRAM_API_VERSION}/me/messages`,
        payload,
        {
          params: { access_token: this.accessToken }
        }
      );
      return response.data;
    } catch (error) {
      console.error('Error sending DM:', error.response?.data || error.message);
      throw error;
    }
  }

  // Get comments on media
  async getMediaComments(mediaId, limit = 50) {
    try {
      const response = await axios.get(`${this.baseURL}/${mediaId}/comments`, {
        params: {
          fields: 'id,from,username,text,timestamp,like_count',
          limit: limit,
          access_token: this.accessToken
        }
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching comments:', error.response?.data || error.message);
      throw error;
    }
  }

  // Reply to comment
  async replyToComment(mediaId, commentId, replyText) {
    try {
      const response = await axios.post(`${this.baseURL}/${commentId}/replies`, null, {
        params: {
          message: replyText,
          access_token: this.accessToken
        }
      });
      return response.data;
    } catch (error) {
      console.error('Error replying to comment:', error.response?.data || error.message);
      throw error;
    }
  }

  // Get followers
  async getFollowers(userId, limit = 100) {
    try {
      const response = await axios.get(`${this.baseURL}/${userId}/followers`, {
        params: {
          fields: 'id,username,profile_picture_url',
          limit: limit,
          access_token: this.accessToken
        }
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching followers:', error.response?.data || error.message);
      throw error;
    }
  }

  // Get following
  async getFollowing(userId, limit = 100) {
    try {
      const response = await axios.get(`${this.baseURL}/${userId}/following`, {
        params: {
          fields: 'id,username,profile_picture_url',
          limit: limit,
          access_token: this.accessToken
        }
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching following:', error.response?.data || error.message);
      throw error;
    }
  }

  // Get story mentions and replies
  async getStoryReplies(userId) {
    try {
      const response = await axios.get(`${this.baseURL}/${userId}/stories`, {
        params: {
          fields: 'id,media_type,media_url,timestamp,story_replies,story_mentions',
          access_token: this.accessToken
        }
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching story replies:', error.response?.data || error.message);
      throw error;
    }
  }

  // Search hashtags
  async searchHashtags(query, limit = 10) {
    try {
      const response = await axios.get(`${this.baseURL}/ig_hashtag_search`, {
        params: {
          q: query,
          limit: limit,
          access_token: this.accessToken
        }
      });
      return response.data;
    } catch (error) {
      console.error('Error searching hashtags:', error.response?.data || error.message);
      throw error;
    }
  }

  // Get hashtag top media
  async getHashtagTopMedia(hashtagId, limit = 25) {
    try {
      const response = await axios.get(`${this.baseURL}/${hashtagId}/top_media`, {
        params: {
          fields: 'id,caption,media_type,media_url,like_count,comments_count',
          limit: limit,
          access_token: this.accessToken
        }
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching hashtag media:', error.response?.data || error.message);
      throw error;
    }
  }

  // Refresh access token
  async refreshAccessToken(shortLivedToken) {
    try {
      const response = await axios.get(`${this.baseURL}/refresh_access_token`, {
        params: {
          grant_type: 'ig_refresh_token',
          access_token: shortLivedToken
        }
      });
      return response.data;
    } catch (error) {
      console.error('Error refreshing token:', error.response?.data || error.message);
      throw error;
    }
  }

  // Validate access token
  async validateToken() {
    try {
      const response = await axios.get(`${this.baseURL}/me`, {
        params: {
          fields: 'id,username',
          access_token: this.accessToken
        }
      });
      return response.data;
    } catch (error) {
      console.error('Token validation failed:', error.response?.data || error.message);
      throw error;
    }
  }
}

module.exports = InstagramService;
