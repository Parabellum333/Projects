const db = require('../models/database');
const axios = require('axios');
const fs = require('fs');
const path = require('path');

class TikTokService {
  async getAccessToken(userId) {
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
    if (!user) throw new Error('User not found');

    // Check if token is expired
    if (user.token_expires_at < Date.now()) {
      // Refresh token
      await this.refreshAccessToken(userId, user.refresh_token);
      return this.getAccessToken(userId);
    }

    return user.access_token;
  }

  async refreshAccessToken(userId, refreshToken) {
    try {
      const response = await axios.post(
        'https://open.tiktokapis.com/v2/oauth/token/',
        null,
        {
          params: {
            client_key: process.env.TIKTOK_CLIENT_ID,
            client_secret: process.env.TIKTOK_CLIENT_SECRET,
            grant_type: 'refresh_token',
            refresh_token: refreshToken
          }
        }
      );

      const { access_token, refresh_token, expires_in } = response.data;
      const tokenExpiresAt = Date.now() + (expires_in * 1000);

      db.prepare(`
        UPDATE users 
        SET access_token = ?, refresh_token = ?, token_expires_at = ?
        WHERE id = ?
      `).run(access_token, refresh_token || refreshToken, tokenExpiresAt, userId);

      return access_token;
    } catch (error) {
      console.error('Error refreshing token:', error.response?.data || error.message);
      throw error;
    }
  }

  async uploadVideo(userId, videoPath, description, hashtags) {
    const accessToken = await this.getAccessToken(userId);
    
    // Step 1: Initialize upload
    const initResponse = await axios.post(
      'https://open.tiktokapis.com/v2/post/publish/video/init/',
      {
        post_info: {
          title: description,
          privacy_level: 'PUBLIC_TO_EVERYONE',
          disable_duet: false,
          disable_comment: false,
          disable_stitch: false,
          brand_content_toggle: false,
          brand_organic_toggle: true
        },
        source_info: {
          source: 'FILE_UPLOAD',
          video_size: fs.statSync(videoPath).size,
          chunk_size: fs.statSync(videoPath).size,
          total_chunk_count: 1
        }
      },
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      }
    );

    const { publish_id, upload_url } = initResponse.data.data;

    // Step 2: Upload video file
    const videoBuffer = fs.readFileSync(videoPath);
    await axios.put(upload_url, videoBuffer, {
      headers: {
        'Content-Type': 'video/mp4'
      }
    });

    // Step 3: Create post
    const createResponse = await axios.post(
      'https://open.tiktokapis.com/v2/post/publish/video/create/',
      {
        publish_id: publish_id
      },
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      }
    );

    return createResponse.data;
  }

  async getAnalytics(userId, startDate, endDate) {
    const accessToken = await this.getAccessToken(userId);
    
    try {
      const response = await axios.get(
        'https://open.tiktokapis.com/v2/analytics/videos/',
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          params: {
            start_date: startDate,
            end_date: endDate,
            metrics: 'views,likes,comments,shares'
          }
        }
      );

      return response.data.data;
    } catch (error) {
      console.error('Error fetching analytics:', error.response?.data || error.message);
      throw error;
    }
  }

  async getUserStats(userId) {
    const accessToken = await this.getAccessToken(userId);
    
    try {
      const response = await axios.get(
        'https://open.tiktokapis.com/v2/user/stats/',
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          }
        }
      );

      return response.data.data;
    } catch (error) {
      console.error('Error fetching user stats:', error.response?.data || error.message);
      throw error;
    }
  }

  async getVideoById(videoId, accessToken) {
    try {
      const response = await axios.get(
        `https://open.tiktokapis.com/v2/video/query/`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
            'Content-Type': 'application/json'
          },
          params: {
            video_ids: videoId
          }
        }
      );

      return response.data.data;
    } catch (error) {
      console.error('Error fetching video:', error.response?.data || error.message);
      throw error;
    }
  }
}

module.exports = new TikTokService();
