const axios = require('axios');

class YouTubeService {
  constructor(apiKey) {
    this.apiKey = apiKey;
    this.baseURL = 'https://www.googleapis.com/youtube/v3';
  }

  async getVideoDetails(videoId) {
    try {
      const response = await axios.get(`${this.baseURL}/videos`, {
        params: {
          part: 'snippet,statistics,contentDetails,status',
          id: videoId,
          key: this.apiKey
        }
      });

      if (response.data.items && response.data.items.length > 0) {
        return response.data.items[0];
      }
      return null;
    } catch (error) {
      console.error('Error fetching video details:', error.message);
      throw error;
    }
  }

  async getChannelDetails(channelId) {
    try {
      const response = await axios.get(`${this.baseURL}/channels`, {
        params: {
          part: 'snippet,statistics,brandingSettings',
          id: channelId,
          key: this.apiKey
        }
      });

      if (response.data.items && response.data.items.length > 0) {
        return response.data.items[0];
      }
      return null;
    } catch (error) {
      console.error('Error fetching channel details:', error.message);
      throw error;
    }
  }

  async searchVideos(query, maxResults = 10) {
    try {
      const response = await axios.get(`${this.baseURL}/search`, {
        params: {
          part: 'snippet',
          q: query,
          type: 'video',
          maxResults,
          key: this.apiKey
        }
      });

      return response.data.items || [];
    } catch (error) {
      console.error('Error searching videos:', error.message);
      throw error;
    }
  }

  async getComments(videoId, maxResults = 20) {
    try {
      const response = await axios.get(`${this.baseURL}/commentThreads`, {
        params: {
          part: 'snippet',
          videoId: videoId,
          maxResults,
          key: this.apiKey
        }
      });

      return response.data.items || [];
    } catch (error) {
      console.error('Error fetching comments:', error.message);
      throw error;
    }
  }

  async getCaptions(videoId) {
    try {
      // First get caption tracks
      const captionListResponse = await axios.get(`${this.baseURL}/captions`, {
        params: {
          part: 'snippet',
          videoId: videoId,
          key: this.apiKey
        }
      });

      if (captionListResponse.data.items && captionListResponse.data.items.length > 0) {
        const captionId = captionListResponse.data.items[0].id;
        
        // Download caption file
        const captionDownloadResponse = await axios.get(`${this.baseURL}/captions/${captionId}`, {
          params: {
            key: this.apiKey
          },
          responseType: 'text'
        });

        return this.parseCaption(captionDownloadResponse.data);
      }
      return null;
    } catch (error) {
      console.error('Error fetching captions:', error.message);
      return null;
    }
  }

  parseCaption(captionText) {
    // Simple XML caption parser for SBV/SRT format
    const lines = captionText.split('\n');
    const captions = [];
    
    for (let i = 0; i < lines.length; i += 3) {
      if (lines[i] && lines[i + 1] && lines[i + 2]) {
        const timeMatch = lines[i].match(/(\d+:\d+:\d+\.\d+),(\d+:\d+:\d+\.\d+)/);
        if (timeMatch) {
          captions.push({
            startTime: this.timeToSeconds(timeMatch[1]),
            endTime: this.timeToSeconds(timeMatch[2]),
            text: lines[i + 2]
          });
        }
      }
    }
    
    return captions;
  }

  timeToSeconds(timeStr) {
    const parts = timeStr.split(':');
    const seconds = parseFloat(parts[2]);
    const minutes = parseInt(parts[1]);
    const hours = parseInt(parts[0]);
    return hours * 3600 + minutes * 60 + seconds;
  }

  async getMembers(channelId, accessToken) {
    // This would require YouTube Partner API access
    try {
      const response = await axios.get(
        'https://www.googleapis.com/youtube/v3/memberships',
        {
          params: {
            part: 'snippet',
            channelId: channelId
          },
          headers: {
            Authorization: `Bearer ${accessToken}`
          }
        }
      );
      return response.data.items || [];
    } catch (error) {
      console.error('Error fetching members:', error.message);
      return [];
    }
  }
}

module.exports = YouTubeService;
