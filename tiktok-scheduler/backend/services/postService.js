const db = require('../models/database');

class PostService {
  createPost(userId, videoPath, description, hashtags, scheduledTime) {
    const stmt = db.prepare(`
      INSERT INTO posts (user_id, video_path, description, hashtags, scheduled_time, status)
      VALUES (?, ?, ?, ?, ?, 'scheduled')
    `);
    
    const result = stmt.run(userId, videoPath, description, hashtags, scheduledTime);
    return this.getPostById(result.lastInsertRowid);
  }

  getPostById(postId) {
    const stmt = db.prepare('SELECT * FROM posts WHERE id = ?');
    return stmt.get(postId);
  }

  getAllPosts(userId) {
    const stmt = db.prepare(`
      SELECT * FROM posts 
      WHERE user_id = ? 
      ORDER BY scheduled_time DESC
    `);
    return stmt.all(userId);
  }

  getScheduledPosts() {
    const stmt = db.prepare(`
      SELECT * FROM posts 
      WHERE status = 'scheduled' AND scheduled_time <= ?
      ORDER BY scheduled_time ASC
    `);
    return stmt.all(new Date().toISOString());
  }

  updatePostStatus(postId, status, tiktokPostId = null) {
    const stmt = db.prepare(`
      UPDATE posts 
      SET status = ?, tiktok_post_id = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    return stmt.run(status, tiktokPostId, postId);
  }

  deletePost(postId, userId) {
    const stmt = db.prepare('DELETE FROM posts WHERE id = ? AND user_id = ?');
    return stmt.run(postId, userId);
  }

  getPostsByStatus(userId, status) {
    const stmt = db.prepare(`
      SELECT * FROM posts 
      WHERE user_id = ? AND status = ?
      ORDER BY scheduled_time DESC
    `);
    return stmt.all(userId, status);
  }

  recordAnalytics(userId, postId, views, likes, comments, shares, followersCount) {
    const engagementRate = ((likes + comments + shares) / views * 100) || 0;
    
    const stmt = db.prepare(`
      INSERT INTO analytics (user_id, post_id, views, likes, comments, shares, followers_count, engagement_rate)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    
    return stmt.run(userId, postId, views, likes, comments, shares, followersCount, engagementRate);
  }

  getAnalyticsByPost(postId) {
    const stmt = db.prepare(`
      SELECT * FROM analytics 
      WHERE post_id = ?
      ORDER BY recorded_at DESC
    `);
    return stmt.all(postId);
  }

  getUserAnalytics(userId, startDate, endDate) {
    const stmt = db.prepare(`
      SELECT 
        SUM(views) as total_views,
        SUM(likes) as total_likes,
        SUM(comments) as total_comments,
        SUM(shares) as total_shares,
        AVG(engagement_rate) as avg_engagement_rate,
        MAX(followers_count) as max_followers
      FROM analytics
      WHERE user_id = ? AND recorded_at BETWEEN ? AND ?
    `);
    
    return stmt.get(userId, startDate, endDate);
  }

  getDailyAnalytics(userId, days = 30) {
    const stmt = db.prepare(`
      SELECT 
        DATE(recorded_at) as date,
        SUM(views) as views,
        SUM(likes) as likes,
        SUM(comments) as comments,
        SUM(shares) as shares,
        AVG(engagement_rate) as engagement_rate
      FROM analytics
      WHERE user_id = ?
      GROUP BY DATE(recorded_at)
      ORDER BY date DESC
      LIMIT ?
    `);
    
    return stmt.all(userId, days);
  }
}

module.exports = new PostService();
