const axios = require('axios');

class TikTokAPIService {
  constructor() {
    this.clientKey = process.env.TIKTOK_CLIENT_KEY;
    this.clientSecret = process.env.TIKTOK_CLIENT_SECRET;
    this.redirectUri = process.env.TIKTOK_REDIRECT_URI;
    this.baseUrl = 'https://open.tiktokapis.com/v2';
    this.accessToken = null;
    this.tokenExpiry = null;
  }

  // Obține token de acces
  async getAccessToken(code) {
    try {
      const response = await axios.post(
        `${this.baseUrl}/oauth/token/`,
        {
          client_key: this.clientKey,
          client_secret: this.clientSecret,
          code: code,
          grant_type: 'authorization_code',
          redirect_uri: this.redirectUri
        },
        {
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );

      this.accessToken = response.data.access_token;
      this.tokenExpiry = Date.now() + (response.data.expires_in * 1000);
      
      return response.data;
    } catch (error) {
      console.error('Eroare la obținerea access token:', error.response?.data || error.message);
      throw error;
    }
  }

  // Verifică și reînnoiește token-ul dacă este necesar
  async ensureValidToken() {
    if (!this.accessToken || !this.tokenExpiry || Date.now() >= this.tokenExpiry) {
      // Aici ar trebui implementat refresh token logic
      console.log('Token expirat sau invalid. Necesită re-autentificare.');
      return false;
    }
    return true;
  }

  // Obține trend-uri pentru sunete
  async getTrendingSounds(country = 'US', count = 20) {
    try {
      await this.ensureValidToken();
      
      // Simulare date pentru demo (API-ul real necesită aprobare specială)
      const mockSounds = [
        { id: 'sound_1', name: 'Original Sound - Artist 1', views: 1500000, likes: 250000, video_count: 45000, category: 'music' },
        { id: 'sound_2', name: 'Viral Beat 2024', views: 2300000, likes: 380000, video_count: 67000, category: 'music' },
        { id: 'sound_3', name: 'Comedy Sound Effect', views: 890000, likes: 120000, video_count: 23000, category: 'comedy' },
        { id: 'sound_4', name: 'Dance Challenge Mix', views: 3100000, likes: 520000, video_count: 89000, category: 'dance' },
        { id: 'sound_5', name: 'Emotional Piano', views: 670000, likes: 95000, video_count: 18000, category: 'lifestyle' }
      ];

      // În producție, ați folosi endpoint-ul real:
      // const response = await axios.get(`${this.baseUrl}/research/music/overview/`, {
      //   params: { country_code: country, count: count },
      //   headers: { Authorization: `Bearer ${this.accessToken}` }
      // });

      return mockSounds.map(sound => ({
        ...sound,
        country: country.toLowerCase(),
        type: 'sound'
      }));
    } catch (error) {
      console.error('Eroare la obținerea sunetelor trending:', error.message);
      return [];
    }
  }

  // Obține trend-uri pentru hashtag-uri
  async getTrendingHashtags(country = 'US', count = 20) {
    try {
      await this.ensureValidToken();
      
      const mockHashtags = [
        { id: 'tag_1', name: '#fyp', views: 5000000000, likes: 850000000, video_count: 2500000, category: 'general' },
        { id: 'tag_2', name: '#viral', views: 3200000000, likes: 620000000, video_count: 1800000, category: 'general' },
        { id: 'tag_3', name: '#dance2024', views: 450000000, likes: 78000000, video_count: 340000, category: 'dance' },
        { id: 'tag_4', name: '#comedy', views: 890000000, likes: 145000000, video_count: 560000, category: 'comedy' },
        { id: 'tag_5', name: '#foodtiktok', views: 670000000, likes: 112000000, video_count: 420000, category: 'food' },
        { id: 'tag_6', name: '#fitness', views: 540000000, likes: 89000000, video_count: 380000, category: 'fitness' },
        { id: 'tag_7', name: '#beauty', views: 780000000, likes: 134000000, video_count: 490000, category: 'beauty' }
      ];

      return mockHashtags.map(tag => ({
        ...tag,
        country: country.toLowerCase(),
        type: 'hashtag'
      }));
    } catch (error) {
      console.error('Eroare la obținerea hashtag-urilor trending:', error.message);
      return [];
    }
  }

  // Obține trend-uri pentru efecte
  async getTrendingEffects(country = 'US', count = 20) {
    try {
      await this.ensureValidToken();
      
      const mockEffects = [
        { id: 'effect_1', name: 'Green Screen', views: 1200000000, likes: 180000000, video_count: 890000, category: 'editing' },
        { id: 'effect_2', name: 'Time Warp Scan', views: 890000000, likes: 145000000, video_count: 670000, category: 'fun' },
        { id: 'effect_3', name: 'Beauty Filter Pro', views: 2100000000, likes: 340000000, video_count: 1200000, category: 'beauty' },
        { id: 'effect_4', name: 'Cartoon Face', views: 560000000, likes: 89000000, video_count: 450000, category: 'fun' },
        { id: 'effect_5', name: 'Vintage Film', views: 340000000, likes: 56000000, video_count: 280000, category: 'editing' }
      ];

      return mockEffects.map(effect => ({
        ...effect,
        country: country.toLowerCase(),
        type: 'effect'
      }));
    } catch (error) {
      console.error('Eroare la obținerea efectelor trending:', error.message);
      return [];
    }
  }

  // Obține toate trend-urile combinate
  async getAllTrends(country = 'US') {
    const [sounds, hashtags, effects] = await Promise.all([
      this.getTrendingSounds(country),
      this.getTrendingHashtags(country),
      this.getTrendingEffects(country)
    ]);

    return [...sounds, ...hashtags, ...effects];
  }

  // Calculează scorul de trend
  calculateTrendScore(views, likes, videoCount, growthRate = 1) {
    const viewWeight = 0.4;
    const likeWeight = 0.3;
    const videoWeight = 0.3;

    const normalizedViews = Math.log10(views + 1);
    const normalizedLikes = Math.log10(likes + 1);
    const normalizedVideos = Math.log10(videoCount + 1);

    const score = (
      (normalizedViews * viewWeight) +
      (normalizedLikes * likeWeight) +
      (normalizedVideos * videoWeight)
    ) * growthRate * 100;

    return Math.round(score * 100) / 100;
  }
}

module.exports = new TikTokAPIService();
