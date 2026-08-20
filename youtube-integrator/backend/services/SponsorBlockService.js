const axios = require('axios');

class SponsorBlockService {
  constructor(apiUrl) {
    this.apiUrl = apiUrl || 'https://sponsor.ajay.app/api';
  }

  async getSponsorSegments(videoId, categories = ['sponsor', 'selfpromo', 'interaction', 'intro', 'outro']) {
    try {
      const response = await axios.get(`${this.apiUrl}/skipSegments`, {
        params: {
          videoID: videoId,
          categories: JSON.stringify(categories)
        }
      });

      // Parse the response to extract segments
      const segments = [];
      if (Array.isArray(response.data)) {
        for (const item of response.data) {
          if (item.segment && item.category) {
            segments.push({
              category: item.category,
              startTime: item.segment[0],
              endTime: item.segment[1],
              votes: item.votes || 0,
              locked: item.locked || 0,
              UUID: item.UUID
            });
          }
        }
      }

      return segments.sort((a, b) => a.startTime - b.startTime);
    } catch (error) {
      console.error('Error fetching sponsor segments:', error.message);
      return [];
    }
  }

  async voteOnSegment(uuid, voteType) {
    try {
      // voteType: 1 for upvote, 0 for downvote
      const response = await axios.post(`${this.apiUrl}/api/voteOnSponsorTime`, {
        UUID: uuid,
        userID: this.generateUserID(),
        type: voteType
      });

      return response.data;
    } catch (error) {
      console.error('Error voting on segment:', error.message);
      throw error;
    }
  }

  async submitSegment(videoId, startTime, endTime, category) {
    try {
      const response = await axios.post(`${this.apiUrl}/api/skipSegments`, {
        videoID: videoId,
        segments: [{
          segment: [startTime, endTime],
          category: category
        }],
        userID: this.generateUserID()
      });

      return response.data;
    } catch (error) {
      console.error('Error submitting segment:', error.message);
      throw error;
    }
  }

  generateUserID() {
    // Generate a simple user ID (in production, use proper hashing)
    return 'user_' + Math.random().toString(36).substring(2, 15);
  }

  async getVideoStats(videoId) {
    try {
      const response = await axios.get(`${this.apiUrl}/api/getVideoStats`, {
        params: {
          videoID: videoId
        }
      });

      return response.data;
    } catch (error) {
      console.error('Error getting video stats:', error.message);
      return null;
    }
  }
}

module.exports = SponsorBlockService;
