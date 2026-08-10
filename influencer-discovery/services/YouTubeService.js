const axios = require('axios');

class YouTubeService {
  constructor() {
    this.apiKey = process.env.YOUTUBE_API_KEY;
    this.baseUrl = 'https://www.googleapis.com/youtube/v3';
  }

  async searchChannels(query, maxResults = 10) {
    try {
      const response = await axios.get(`${this.baseUrl}/search`, {
        params: {
          part: 'snippet',
          q: query,
          type: 'channel',
          maxResults,
          key: this.apiKey
        }
      });

      const channelIds = response.data.items.map(item => item.id.channelId);
      
      if (channelIds.length === 0) {
        return [];
      }

      // Get channel details with statistics
      const channelsResponse = await axios.get(`${this.baseUrl}/channels`, {
        params: {
          part: 'snippet,statistics,brandingSettings',
          id: channelIds.join(','),
          key: this.apiKey
        }
      });

      return channelsResponse.data.items.map(channel => ({
        platform: 'youtube',
        username: channel.snippet.customUrl || channel.snippet.title,
        display_name: channel.snippet.title,
        followers: parseInt(channel.statistics.subscriberCount) || 0,
        profile_url: `https://youtube.com/${channel.snippet.customUrl || channel.id}`,
        avatar_url: channel.snippet.thumbnails.high?.url || channel.snippet.thumbnails.default?.url,
        avg_views: this.calculateAvgViews(channel.statistics),
        engagement_rate: this.calculateEngagementRate(channel.statistics)
      }));
    } catch (error) {
      console.error('YouTube API Error:', error.response?.data || error.message);
      throw new Error('Failed to fetch data from YouTube API');
    }
  }

  calculateAvgViews(statistics) {
    const viewCount = parseInt(statistics.viewCount) || 0;
    const videoCount = parseInt(statistics.videoCount) || 1;
    return Math.round(viewCount / videoCount);
  }

  calculateEngagementRate(statistics) {
    // Simplified engagement rate calculation
    const subscriberCount = parseInt(statistics.subscriberCount) || 1;
    const viewCount = parseInt(statistics.viewCount) || 0;
    const videoCount = parseInt(statistics.videoCount) || 1;
    
    const avgViews = viewCount / videoCount;
    const engagementRate = (avgViews / subscriberCount) * 100;
    
    return Math.min(engagementRate, 100).toFixed(2);
  }
}

module.exports = YouTubeService;
