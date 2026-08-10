const axios = require('axios');

class MetaAdsService {
  constructor() {
    this.appId = process.env.META_APP_ID;
    this.appSecret = process.env.META_APP_SECRET;
    this.accessToken = process.env.META_ACCESS_TOKEN;
    this.adAccountId = process.env.META_AD_ACCOUNT_ID;
  }

  async getCampaigns() {
    try {
      const fields = [
        'id',
        'name',
        'status',
        'start_time',
        'stop_time',
        'daily_budget',
        'lifetime_budget'
      ].join(',');

      const insightsFields = [
        'impressions',
        'clicks',
        'spend',
        'conversions',
        'conversion_value',
        'ctr'
      ].join(',');

      const response = await axios.get(
        `https://graph.facebook.com/v18.0/act_${this.adAccountId}/campaigns`,
        {
          params: {
            fields: `${fields},insights.limit(30){${insightsFields}}`,
            access_token: this.accessToken
          }
        }
      );

      return this.parseCampaignData(response.data.data);
    } catch (error) {
      console.error('Error fetching Meta Ads campaigns:', error.message);
      // Return mock data for demo purposes
      return this.getMockCampaigns('meta');
    }
  }

  parseCampaignData(campaignsData) {
    const campaigns = [];

    if (!campaignsData || !Array.isArray(campaignsData)) {
      return campaigns;
    }

    campaignsData.forEach(campaign => {
      const insights = campaign.insights?.data || [];
      
      // Aggregate insights from all days
      let totalImpressions = 0;
      let totalClicks = 0;
      let totalCost = 0;
      let totalConversions = 0;
      let totalConversionValue = 0;
      let avgCtr = 0;

      insights.forEach(day => {
        totalImpressions += parseInt(day.impressions || 0);
        totalClicks += parseInt(day.clicks || 0);
        totalCost += parseFloat(day.spend || 0);
        totalConversions += parseFloat(day.conversions || 0);
        totalConversionValue += parseFloat(day.conversion_value || 0);
        avgCtr += parseFloat(day.ctr || 0);
      });

      if (insights.length > 0) {
        avgCtr = avgCtr / insights.length;
      }

      campaigns.push({
        platform: 'meta',
        campaign_id: campaign.id || 'unknown',
        name: campaign.name || 'Unknown Campaign',
        status: campaign.status || 'UNKNOWN',
        start_date: campaign.start_time || null,
        end_date: campaign.stop_time || null,
        budget: campaign.lifetime_budget ? campaign.lifetime_budget / 100 : 
                (campaign.daily_budget ? campaign.daily_budget / 100 : 0),
        impressions: totalImpressions,
        clicks: totalClicks,
        cost: totalCost,
        conversions: totalConversions,
        conversion_value: totalConversionValue,
        ctr: avgCtr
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
        name: `${platform} - Awareness Campaign`,
        status: 'ACTIVE',
        start_date: '2024-01-01',
        end_date: '2024-12-31',
        budget: 6000,
        impressions: 200000,
        clicks: 5500,
        cost: 4200,
        conversions: 220,
        conversion_value: 15000,
        ctr: 0.0275
      },
      {
        platform: platform,
        campaign_id: `${platform}_camp_2`,
        name: `${platform} - Conversion Campaign`,
        status: 'ACTIVE',
        start_date: '2024-02-01',
        end_date: '2024-12-31',
        budget: 9000,
        impressions: 180000,
        clicks: 7200,
        cost: 7800,
        conversions: 380,
        conversion_value: 32000,
        ctr: 0.04
      },
      {
        platform: platform,
        campaign_id: `${platform}_camp_3`,
        name: `${platform} - Lookalike Audience`,
        status: 'ACTIVE',
        start_date: '2024-01-15',
        end_date: '2024-12-31',
        budget: 4500,
        impressions: 95000,
        clicks: 3800,
        cost: 2400,
        conversions: 165,
        conversion_value: 11000,
        ctr: 0.04
      },
      {
        platform: platform,
        campaign_id: `${platform}_camp_4`,
        name: `${platform} - Testing Campaign`,
        status: 'PAUSED',
        start_date: '2024-03-01',
        end_date: '2024-05-31',
        budget: 2000,
        impressions: 35000,
        clicks: 980,
        cost: 680,
        conversions: 28,
        conversion_value: 1800,
        ctr: 0.028
      }
    ];

    return mockCampaigns;
  }
}

module.exports = new MetaAdsService();
