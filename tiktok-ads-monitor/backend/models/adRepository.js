const db = require('../models/database');

class AdRepository {
    // Get all ads with optional filters
    getAllAds(filters = {}) {
        return new Promise((resolve, reject) => {
            let query = 'SELECT * FROM ads WHERE 1=1';
            const params = [];

            if (filters.country) {
                query += ' AND country = ?';
                params.push(filters.country);
            }

            if (filters.industry) {
                query += ' AND industry = ?';
                params.push(filters.industry);
            }

            if (filters.status) {
                query += ' AND status = ?';
                params.push(filters.status);
            }

            if (filters.minBudget !== undefined) {
                query += ' AND budget >= ?';
                params.push(filters.minBudget);
            }

            if (filters.maxBudget !== undefined) {
                query += ' AND budget <= ?';
                params.push(filters.maxBudget);
            }

            query += ' ORDER BY created_at DESC';

            db.all(query, params, (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });
    }

    // Get single ad by ID
    getAdById(adId) {
        return new Promise((resolve, reject) => {
            db.get('SELECT * FROM ads WHERE ad_id = ?', [adId], (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });
    }

    // Insert or update ad (upsert)
    upsertAd(adData) {
        return new Promise((resolve, reject) => {
            const query = `
                INSERT INTO ads (
                    ad_id, campaign_id, ad_group_id, creative_id, headline, text, cta,
                    image_url, video_url, landing_page_url, country, industry, budget,
                    estimated_spend, impressions, clicks, ctr, conversions,
                    cost_per_conversion, status, start_date, end_date, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
                ON CONFLICT(ad_id) DO UPDATE SET
                    campaign_id = excluded.campaign_id,
                    ad_group_id = excluded.ad_group_id,
                    creative_id = excluded.creative_id,
                    headline = excluded.headline,
                    text = excluded.text,
                    cta = excluded.cta,
                    image_url = excluded.image_url,
                    video_url = excluded.video_url,
                    landing_page_url = excluded.landing_page_url,
                    country = excluded.country,
                    industry = excluded.industry,
                    budget = excluded.budget,
                    estimated_spend = excluded.estimated_spend,
                    impressions = excluded.impressions,
                    clicks = excluded.clicks,
                    ctr = excluded.ctr,
                    conversions = excluded.conversions,
                    cost_per_conversion = excluded.cost_per_conversion,
                    status = excluded.status,
                    start_date = excluded.start_date,
                    end_date = excluded.end_date,
                    updated_at = CURRENT_TIMESTAMP
            `;

            const params = [
                adData.ad_id,
                adData.campaign_id,
                adData.ad_group_id,
                adData.creative_id,
                adData.headline,
                adData.text,
                adData.cta,
                adData.image_url,
                adData.video_url,
                adData.landing_page_url,
                adData.country,
                adData.industry,
                adData.budget,
                adData.estimated_spend,
                adData.impressions,
                adData.clicks,
                adData.ctr,
                adData.conversions,
                adData.cost_per_conversion,
                adData.status,
                adData.start_date,
                adData.end_date
            ];

            db.run(query, params, function(err) {
                if (err) reject(err);
                else resolve({ id: this.lastID, changes: this.changes });
            });
        });
    }

    // Insert multiple ads
    async insertMultipleAds(adsData) {
        const results = [];
        for (const ad of adsData) {
            try {
                const result = await this.upsertAd(ad);
                results.push(result);
            } catch (error) {
                console.error('Error inserting ad:', ad.ad_id, error);
            }
        }
        return results;
    }

    // Get top performing ads
    getTopPerformingAds(limit = 10, sortBy = 'ctr') {
        return new Promise((resolve, reject) => {
            const validSortColumns = ['ctr', 'conversions', 'clicks', 'impressions', 'estimated_spend'];
            const orderColumn = validSortColumns.includes(sortBy) ? sortBy : 'ctr';

            const query = `
                SELECT * FROM ads 
                WHERE status = 'AD_STATUS_ENABLE' 
                ORDER BY ${orderColumn} DESC 
                LIMIT ?
            `;

            db.all(query, [limit], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });
    }

    // Get competitor ads
    getCompetitorAds(brandName) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT a.* FROM ads a
                INNER JOIN competitors c ON a.country = c.country OR a.industry = c.industry
                WHERE c.brand_name = ? AND c.is_active = 1
                ORDER BY a.created_at DESC
            `;

            db.all(query, [brandName], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });
    }

    // Add competitor
    addCompetitor(competitorData) {
        return new Promise((resolve, reject) => {
            const query = `
                INSERT INTO competitors (brand_name, tiktok_account_id, industry, country, is_active)
                VALUES (?, ?, ?, ?, 1)
                ON CONFLICT(brand_name) DO UPDATE SET
                    tiktok_account_id = excluded.tiktok_account_id,
                    industry = excluded.industry,
                    country = excluded.country,
                    is_active = 1
            `;

            const params = [
                competitorData.brand_name,
                competitorData.tiktok_account_id,
                competitorData.industry,
                competitorData.country
            ];

            db.run(query, params, function(err) {
                if (err) reject(err);
                else resolve({ id: this.lastID });
            });
        });
    }

    // Get all competitors
    getAllCompetitors() {
        return new Promise((resolve, reject) => {
            db.all('SELECT * FROM competitors ORDER BY brand_name', [], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });
    }

    // Get performance trends (for dashboard)
    getPerformanceTrends(days = 30) {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    date(recorded_at) as date,
                    SUM(impressions) as total_impressions,
                    SUM(clicks) as total_clicks,
                    SUM(spend) as total_spend,
                    SUM(conversions) as total_conversions,
                    AVG(ctr) as avg_ctr
                FROM ad_performance_history
                WHERE recorded_at >= date('now', '-' || ? || ' days')
                GROUP BY date(recorded_at)
                ORDER BY date ASC
            `;

            db.all(query, [days], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });
    }

    // Get dashboard statistics
    getDashboardStats() {
        return new Promise((resolve, reject) => {
            const query = `
                SELECT 
                    COUNT(*) as total_ads,
                    SUM(CASE WHEN status = 'AD_STATUS_ENABLE' THEN 1 ELSE 0 END) as active_ads,
                    SUM(estimated_spend) as total_spend,
                    SUM(impressions) as total_impressions,
                    SUM(clicks) as total_clicks,
                    SUM(conversions) as total_conversions,
                    AVG(ctr) as avg_ctr,
                    COUNT(DISTINCT country) as countries_count,
                    COUNT(DISTINCT industry) as industries_count
                FROM ads
            `;

            db.get(query, [], (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });
    }

    // Get unique countries for filter
    getUniqueCountries() {
        return new Promise((resolve, reject) => {
            db.all('SELECT DISTINCT country FROM ads WHERE country IS NOT NULL ORDER BY country', [], (err, rows) => {
                if (err) reject(err);
                else resolve(rows.map(r => r.country));
            });
        });
    }

    // Get unique industries for filter
    getUniqueIndustries() {
        return new Promise((resolve, reject) => {
            db.all('SELECT DISTINCT industry FROM ads WHERE industry IS NOT NULL ORDER BY industry', [], (err, rows) => {
                if (err) reject(err);
                else resolve(rows.map(r => r.industry));
            });
        });
    }

    // Record performance history
    recordPerformanceHistory(adId, metrics) {
        return new Promise((resolve, reject) => {
            const query = `
                INSERT INTO ad_performance_history (ad_id, date, impressions, clicks, spend, conversions)
                VALUES (?, date('now'), ?, ?, ?, ?)
            `;

            const params = [
                adId,
                metrics.impressions || 0,
                metrics.clicks || 0,
                metrics.spend || 0,
                metrics.conversions || 0
            ];

            db.run(query, params, function(err) {
                if (err) reject(err);
                else resolve({ id: this.lastID });
            });
        });
    }

    // Delete ad
    deleteAd(adId) {
        return new Promise((resolve, reject) => {
            db.run('DELETE FROM ads WHERE ad_id = ?', [adId], function(err) {
                if (err) reject(err);
                else resolve({ changes: this.changes });
            });
        });
    }
}

module.exports = new AdRepository();
