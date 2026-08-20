const axios = require('axios');
require('dotenv').config();

class TikTokAdsService {
    constructor() {
        this.baseURL = 'https://business-api.tiktok.com/open_api/v1.3';
        this.accessToken = process.env.TIKTOK_ACCESS_TOKEN;
        this.appId = process.env.TIKTOK_APP_ID;
        this.appSecret = process.env.TIKTOK_APP_SECRET;
    }

    // Get all active ads from TikTok Ads Manager
    async getActiveAds(adAccountId) {
        try {
            const response = await axios.get(
                `${this.baseURL}/ad/get/`,
                {
                    headers: {
                        'Access-Token': this.accessToken,
                        'Content-Type': 'application/json'
                    },
                    params: {
                        ad_account_id: adAccountId,
                        filtering: [
                            {
                                field_name: 'status',
                                filter_values: ['AD_STATUS_ENABLE']
                            }
                        ],
                        fields: [
                            'id',
                            'campaign_id',
                            'adgroup_id',
                            'creative_id',
                            'name',
                            'text',
                            'call_to_action',
                            'image_ids',
                            'video_ids',
                            'landing_page_url',
                            'status'
                        ]
                    }
                }
            );

            return response.data.data.list || [];
        } catch (error) {
            console.error('Error fetching active ads:', error.response?.data || error.message);
            throw error;
        }
    }

    // Get ad performance metrics
    async getAdMetrics(adAccountId, dateRange = { start_date: '7_days_ago', end_date: 'today' }) {
        try {
            const response = await axios.get(
                `${this.baseURL}/report/integration/get/`,
                {
                    headers: {
                        'Access-Token': this.accessToken,
                        'Content-Type': 'application/json'
                    },
                    params: {
                        ad_account_id: adAccountId,
                        service_type: 'AD',
                        dimensions: ['ad_id'],
                        metrics: [
                            'impressions',
                            'clicks',
                            'ctr',
                            'spend',
                            'conversion',
                            'cost_per_conversion'
                        ],
                        filters: [
                            {
                                field_name: 'status',
                                filter_values: ['AD_STATUS_ENABLE']
                            }
                        ],
                        ...dateRange
                    }
                }
            );

            return response.data.data.list || [];
        } catch (error) {
            console.error('Error fetching ad metrics:', error.response?.data || error.message);
            throw error;
        }
    }

    // Get competitor ads (by brand/account)
    async getCompetitorAds(competitorAccountId) {
        try {
            const response = await axios.get(
                `${this.baseURL}/ad/get/`,
                {
                    headers: {
                        'Access-Token': this.accessToken,
                        'Content-Type': 'application/json'
                    },
                    params: {
                        advertiser_ids: [competitorAccountId],
                        filtering: [
                            {
                                field_name: 'status',
                                filter_values: ['AD_STATUS_ENABLE']
                            }
                        ],
                        fields: [
                            'id',
                            'campaign_id',
                            'adgroup_id',
                            'creative_id',
                            'name',
                            'text',
                            'call_to_action',
                            'image_ids',
                            'video_ids',
                            'landing_page_url',
                            'status'
                        ]
                    }
                }
            );

            return response.data.data.list || [];
        } catch (error) {
            console.error('Error fetching competitor ads:', error.response?.data || error.message);
            throw error;
        }
    }

    // Get campaign details for budget information
    async getCampaignDetails(adAccountId, campaignIds) {
        try {
            const response = await axios.get(
                `${this.baseURL}/campaign/get/`,
                {
                    headers: {
                        'Access-Token': this.accessToken,
                        'Content-Type': 'application/json'
                    },
                    params: {
                        ad_account_id: adAccountId,
                        ids: campaignIds,
                        fields: ['id', 'name', 'budget', 'budget_mode', 'status']
                    }
                }
            );

            return response.data.data.list || [];
        } catch (error) {
            console.error('Error fetching campaign details:', error.response?.data || error.message);
            throw error;
        }
    }

    // Get ad group details for targeting info (country, etc.)
    async getAdGroupDetails(adAccountId, adGroupIds) {
        try {
            const response = await axios.get(
                `${this.baseURL}/adgroup/get/`,
                {
                    headers: {
                        'Access-Token': this.accessToken,
                        'Content-Type': 'application/json'
                    },
                    params: {
                        ad_account_id: adAccountId,
                        ids: adGroupIds,
                        fields: [
                            'id',
                            'name',
                            'targeting',
                            'budget',
                            'bid_type',
                            'status'
                        ]
                    }
                }
            );

            return response.data.data.list || [];
        } catch (error) {
            console.error('Error fetching ad group details:', error.response?.data || error.message);
            throw error;
        }
    }

    // Refresh access token (if using OAuth)
    async refreshAccessToken() {
        try {
            const response = await axios.post(
                'https://business-api.tiktok.com/open_api/v1.3/oauth2/access_token/',
                {},
                {
                    params: {
                        app_id: this.appId,
                        secret: this.appSecret,
                        grant_type: 'client_credentials'
                    }
                }
            );

            return response.data.data.access_token;
        } catch (error) {
            console.error('Error refreshing access token:', error.response?.data || error.message);
            throw error;
        }
    }

    // Format ad data for storage
    formatAdData(ad, metrics = {}, campaign = {}, adGroup = {}) {
        const targeting = adGroup.targeting || {};
        const locations = targeting.location || [];
        const country = locations.length > 0 ? locations[0] : 'Global';

        return {
            ad_id: ad.id,
            campaign_id: ad.campaign_id,
            ad_group_id: ad.adgroup_id,
            creative_id: ad.creative_id,
            headline: ad.name,
            text: ad.text,
            cta: ad.call_to_action?.type || 'N/A',
            image_url: ad.image_ids?.[0] ? `https://p16-sign-va.tiktokcdn.com/${ad.image_ids[0]}` : null,
            video_url: ad.video_ids?.[0] ? `https://v16-webapp.tiktok.com/${ad.video_ids[0]}` : null,
            landing_page_url: ad.landing_page_url,
            country: country,
            industry: 'N/A', // Would need additional API or manual classification
            budget: campaign.budget || 0,
            estimated_spend: metrics.spend || 0,
            impressions: metrics.impressions || 0,
            clicks: metrics.clicks || 0,
            ctr: metrics.ctr || 0,
            conversions: metrics.conversion || 0,
            cost_per_conversion: metrics.cost_per_conversion || 0,
            status: ad.status,
            start_date: null,
            end_date: null
        };
    }
}

module.exports = new TikTokAdsService();
