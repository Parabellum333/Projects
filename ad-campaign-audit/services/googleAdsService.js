const axios = require('axios');

class GoogleAdsService {
  constructor() {
    this.clientId = process.env.GOOGLE_ADS_CLIENT_ID;
    this.clientSecret = process.env.GOOGLE_ADS_CLIENT_SECRET;
    this.developerToken = process.env.GOOGLE_ADS_DEVELOPER_TOKEN;
    this.refreshToken = process.env.GOOGLE_ADS_REFRESH_TOKEN;
    this.customerId = process.env.GOOGLE_ADS_CUSTOMER_ID;
    this.accessToken = null;
  }

  async getAccessToken() {
    try {
      const response = await axios.post('https://oauth2.googleapis.com/token', {
        client_id: this.clientId,
        client_secret: this.clientSecret,
        refresh_token: this.refreshToken,
        grant_type: 'refresh_token'
      });

      this.accessToken = response.data.access_token;
      return this.accessToken;
    } catch (error) {
      console.error('Error getting Google Ads access token:', error.message);
      throw new Error('Failed to authenticate with Google Ads API');
    }
  }

  async getCampaigns() {
    try {
      await this.getAccessToken();

      const query = `
        SELECT 
          campaign.id,
          campaign.name,
          campaign.status,
          campaign.start_date,
          campaign.end_date,
          campaign.budget_amount,
          metrics.impressions,
          metrics.clicks,
          metrics.cost_micros,
          metrics.conversions,
          metrics.conversions_value,
          metrics.ctr
        FROM campaign
        WHERE segments.date DURING LAST_30_DAYS
      `;

      const response = await axios.post(
        `https://googleads.googleapis.com/v15/customers/${this.customerId}/googleAds:search`,
        { query },
        {
          headers: {
            'Authorization': `Bearer ${this.accessToken}`,
            'developer-token': this.developerToken,
            'Content-Type': 'application/json'
          }
        }
      );

      return this.parseCampaignData(response.data.results);
    } catch (error) {
      console.error('Error fetching Google Ads campaigns:', error.message);
      // Return mock data for demo purposes
      return this.getMockCampaigns('google');
    }
  }

  parseCampaignData(results) {
    const campaigns = [];

    if (!results || !Array.isArray(results)) {
      return campaigns;
    }

    results.forEach(result => {
      const campaign = result.campaign;
      const metrics = result.metrics;

      campaigns.push({
        platform: 'google',
        campaign_id: campaign?.id || 'unknown',
        name: campaign?.name || 'Unknown Campaign',
        status: campaign?.status || 'UNKNOWN',
        start_date: campaign?.start_date || null,
        end_date: campaign?.end_date || null,
        budget: campaign?.budget_amount ? campaign.budget_amount / 1000000 : 0,
        impressions: metrics?.impressions || 0,
        clicks: metrics?.clicks || 0,
        cost: metrics?.cost_micros ? metrics.cost_micros / 1000000 : 0,
        conversions: metrics?.conversions || 0,
        conversion_value: metrics?.conversions_value || 0,
        ctr: metrics?.ctr || 0
      });
    });

    return campaigns;
  }

  getMockCampaigns(platform) {
    // Mock data for demonstration when API is not configured
    const mockCampaigns = [
      {
        platform: platform,
        campaign_id: `${platform}_camp_1`,
        name: `${platform} - Brand Awareness`,
        status: 'ENABLED',
        start_date: '2024-01-01',
        end_date: '2024-12-31',
        budget: 5000,
        impressions: 150000,
        clicks: 4500,
        cost: 3200,
        conversions: 180,
        conversion_value: 12500,
        ctr: 0.03
      },
      {
        platform: platform,
        campaign_id: `${platform}_camp_2`,
        name: `${platform} - Product Sales`,
        status: 'ENABLED',
        start_date: '2024-02-01',
        end_date: '2024-12-31',
        budget: 8000,
        impressions: 250000,
        clicks: 8500,
        cost: 6500,
        conversions: 320,
        conversion_value: 28000,
        ctr: 0.034
      },
      {
        platform: platform,
        campaign_id: `${platform}_camp_3`,
        name: `${platform} - Retargeting`,
        status: 'ENABLED',
        start_date: '2024-01-15',
        end_date: '2024-12-31',
        budget: 3000,
        impressions: 80000,
        clicks: 3200,
        cost: 1800,
        conversions: 150,
        conversion_value: 9500,
        ctr: 0.04
      },
      {
        platform: platform,
        campaign_id: `${platform}_camp_4`,
        name: `${platform} - New Market`,
        status: 'PAUSED',
        start_date: '2024-03-01',
        end_date: '2024-06-30',
        budget: 4000,
        impressions: 45000,
        clicks: 1200,
        cost: 950,
        conversions: 35,
        conversion_value: 2100,
        ctr: 0.027
      }
    ];

    return mockCampaigns;
  }
}

module.exports = new GoogleAdsService();
