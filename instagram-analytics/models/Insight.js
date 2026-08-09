const db = require('../config/database');

class Insight {
  // Adaugă sau actualizează insight zilnic
  static upsert(accountId, insightData, callback) {
    const {
      date,
      reach = 0,
      impressions = 0,
      engagement = 0,
      likes = 0,
      comments = 0,
      saves = 0,
      shares = 0,
      profile_views = 0,
      follower_change = 0
    } = insightData;

    db.run(`
      INSERT INTO insights (
        account_id, date, reach, impressions, engagement,
        likes, comments, saves, shares, profile_views, follower_change
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(account_id, date) DO UPDATE SET
        reach = excluded.reach,
        impressions = excluded.impressions,
        engagement = excluded.engagement,
        likes = excluded.likes,
        comments = excluded.comments,
        saves = excluded.saves,
        shares = excluded.shares,
        profile_views = excluded.profile_views,
        follower_change = excluded.follower_change
      WHERE account_id = ? AND date = ?
    `, [
      accountId, date, reach, impressions, engagement,
      likes, comments, saves, shares, profile_views, follower_change,
      accountId, date
    ], function(err) {
      if (callback) callback(err, this);
    });
  }

  // Obține insights pentru o perioadă
  static getByPeriod(accountId, startDate, endDate, callback) {
    db.all(`
      SELECT * FROM insights 
      WHERE account_id = ? AND date BETWEEN ? AND ?
      ORDER BY date ASC
    `, [accountId, startDate, endDate], callback);
  }

  // Obține insights pentru ultimele N zile
  static getRecent(accountId, days = 30, callback) {
    db.all(`
      SELECT * FROM insights 
      WHERE account_id = ? AND date >= date('now', '-' || ? || ' days')
      ORDER BY date ASC
    `, [accountId, days], callback);
  }

  // Obține suma metricilor pentru o perioadă
  static getAggregated(accountId, startDate, endDate, callback) {
    db.get(`
      SELECT 
        SUM(reach) as total_reach,
        SUM(impressions) as total_impressions,
        SUM(engagement) as total_engagement,
        SUM(likes) as total_likes,
        SUM(comments) as total_comments,
        SUM(saves) as total_saves,
        SUM(shares) as total_shares,
        AVG(profile_views) as avg_profile_views,
        SUM(follower_change) as net_follower_change
      FROM insights
      WHERE account_id = ? AND date BETWEEN ? AND ?
    `, [accountId, startDate, endDate], callback);
  }

  // Compară două perioade
  static comparePeriods(accountId, period1Start, period1End, period2Start, period2End, callback) {
    db.all(`
      SELECT 
        'period1' as period,
        SUM(reach) as total_reach,
        SUM(impressions) as total_impressions,
        SUM(engagement) as total_engagement,
        SUM(follower_change) as net_follower_change
      FROM insights
      WHERE account_id = ? AND date BETWEEN ? AND ?
      
      UNION ALL
      
      SELECT 
        'period2' as period,
        SUM(reach) as total_reach,
        SUM(impressions) as total_impressions,
        SUM(engagement) as total_engagement,
        SUM(follower_change) as net_follower_change
      FROM insights
      WHERE account_id = ? AND date BETWEEN ? AND ?
    `, [
      accountId, period1Start, period1End,
      accountId, period2Start, period2End
    ], callback);
  }

  // Obține media zilnică
  static getDailyAverage(accountId, days = 30, callback) {
    db.get(`
      SELECT 
        AVG(reach) as avg_reach,
        AVG(impressions) as avg_impressions,
        AVG(engagement) as avg_engagement,
        AVG(likes) as avg_likes,
        AVG(comments) as avg_comments
      FROM insights
      WHERE account_id = ? AND date >= date('now', '-' || ? || ' days')
    `, [accountId, days], callback);
  }

  // Șterge insights vechi
  static deleteOlderThan(accountId, date, callback) {
    db.run(
      'DELETE FROM insights WHERE account_id = ? AND date < ?',
      [accountId, date],
      callback
    );
  }
}

module.exports = Insight;
